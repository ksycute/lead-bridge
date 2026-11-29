import { createHash } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { people, type Briefing, type Person } from "@/db/schema";
import { AnalysisError, type BriefInput, type Briefer } from "./ai/analyzer";
import { listFollowUps } from "./follow-ups";
import { listNotes, todayInSeoul } from "./notes";

/** Everything a briefing is made from (minus today's date), and its hash. */
function gather(db: Db, person: Person) {
  const notes = listNotes(db, person.id).map((n) => ({ metOn: n.metOn, body: n.body, summary: n.summary }));
  const followUps = listFollowUps(db, person.id).map((f) => f.text);
  const hash = createHash("sha256")
    .update(
      JSON.stringify({
        profile: [
          person.name,
          person.company,
          person.title,
          person.firstMetPlace,
          person.firstMetDate,
          person.relationshipTypes,
          person.tags,
        ],
        notes,
        followUps,
      }),
    )
    .digest("hex");
  return { notes, followUps, hash };
}

/** True when there's no briefing yet or the records changed since it was made. */
export function isBriefingStale(db: Db, person: Person): boolean {
  return !person.briefing || person.briefingHash !== gather(db, person).hash;
}

function cleanList(items: string[], max: number): string[] {
  return items.map((s) => s.trim()).filter(Boolean).slice(0, max);
}

/** Trims the model's output and caps list lengths. */
export function normalizeBriefing(raw: Briefing): Briefing {
  return {
    keyFacts: cleanList(raw.keyFacts, 5),
    lastMeeting: raw.lastMeeting.trim(),
    openThreads: cleanList(raw.openThreads, 10),
    talkingPoints: cleanList(raw.talkingPoints, 5),
  };
}

export type PrepareResult = "no-person" | "no-notes" | "fresh" | "made" | "failed";

/**
 * Makes a briefing unless an up-to-date one exists (or `force`). Never
 * throws: on failure the previous briefing stays and `briefingError` says why.
 */
export async function prepareBriefing(
  db: Db,
  personId: number,
  briefer: Briefer,
  { force = false, today = todayInSeoul() }: { force?: boolean; today?: string } = {},
): Promise<PrepareResult> {
  const person = db.select().from(people).where(eq(people.id, personId)).get();
  if (!person) return "no-person";
  const { notes, followUps, hash } = gather(db, person);
  if (notes.length === 0) return "no-notes";
  if (!force && person.briefing && person.briefingHash === hash) return "fresh";

  const input: BriefInput = { person, notes, followUps, today };
  try {
    const briefing = normalizeBriefing(await briefer(input));
    db.update(people)
      .set({ briefing, briefingHash: hash, briefingAt: sql`(datetime('now'))`, briefingError: null })
      .where(eq(people.id, personId))
      .run();
    return "made";
  } catch (error) {
    const message =
      error instanceof AnalysisError
        ? error.message
        : `브리핑을 만들지 못했습니다: ${error instanceof Error ? error.message : String(error)}`;
    db.update(people).set({ briefingError: message }).where(eq(people.id, personId)).run();
    return "failed";
  }
}
