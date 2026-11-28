import { eq, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { people } from "@/db/schema";
import { AnalysisError, type ProfileSummarizer } from "./ai/analyzer";
import { listNotes } from "./notes";

/**
 * Rewrites a person's AI summary from all their notes. Never throws: on
 * failure the previous summary stays and `summaryError` says why. With no
 * notes left, the summary is cleared.
 */
export async function refreshProfileSummary(
  db: Db,
  personId: number,
  summarizer: ProfileSummarizer,
): Promise<void> {
  const person = db.select().from(people).where(eq(people.id, personId)).get();
  if (!person) return;
  const notes = listNotes(db, personId);

  if (notes.length === 0) {
    db.update(people)
      .set({ summary: null, summaryUpdatedAt: null, summaryError: null })
      .where(eq(people.id, personId))
      .run();
    return;
  }

  try {
    const summary = await summarizer({
      person,
      notes: notes.map((n) => ({ metOn: n.metOn, body: n.body, summary: n.summary })),
    });
    db.update(people)
      .set({ summary, summaryUpdatedAt: sql`(datetime('now'))`, summaryError: null })
      .where(eq(people.id, personId))
      .run();
  } catch (error) {
    const message =
      error instanceof AnalysisError
        ? error.message
        : `요약을 만들지 못했습니다: ${error instanceof Error ? error.message : String(error)}`;
    db.update(people).set({ summaryError: message }).where(eq(people.id, personId)).run();
  }
}
