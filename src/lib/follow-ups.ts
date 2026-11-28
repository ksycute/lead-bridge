import { and, asc, eq, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { followUps, people, type FollowUp } from "@/db/schema";

const MAX_LENGTH = 200;

/** Cleans follow-up text (one line); null if it's blank or too long. */
export function parseFollowUpText(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const text = raw.replace(/\s+/g, " ").trim();
  return text && text.length <= MAX_LENGTH ? text : null;
}

/** A person's follow-ups, oldest first. Done items only with `includeDone`. */
export function listFollowUps(
  db: Db,
  personId: number,
  { includeDone = false }: { includeDone?: boolean } = {},
): FollowUp[] {
  return db
    .select()
    .from(followUps)
    .where(includeDone ? eq(followUps.personId, personId) : and(eq(followUps.personId, personId), eq(followUps.done, false)))
    .orderBy(asc(followUps.done), asc(followUps.id))
    .all();
}

export type FollowUpWithPerson = FollowUp & { personName: string };

/** Everyone's follow-ups (open only unless `includeDone`), grouped by person name, oldest first. */
export function listAllFollowUps(
  db: Db,
  { includeDone = false }: { includeDone?: boolean } = {},
): FollowUpWithPerson[] {
  const rows = db
    .select({ followUp: followUps, personName: people.name })
    .from(followUps)
    .innerJoin(people, eq(people.id, followUps.personId))
    .where(includeDone ? undefined : eq(followUps.done, false))
    .orderBy(asc(people.name), asc(followUps.done), asc(followUps.id))
    .all();
  return rows.map((r) => ({ ...r.followUp, personName: r.personName }));
}

/** Returns undefined if the person doesn't exist. */
export function addFollowUp(
  db: Db,
  personId: number,
  text: string,
  noteId: number | null = null,
): FollowUp | undefined {
  const exists = db.select({ id: people.id }).from(people).where(eq(people.id, personId)).get();
  if (!exists) return undefined;
  return db.insert(followUps).values({ personId, noteId, text }).returning().get();
}

export function setFollowUpDone(db: Db, id: number, done: boolean): boolean {
  const updated = db
    .update(followUps)
    .set({ done, doneAt: done ? sql`(datetime('now'))` : null })
    .where(eq(followUps.id, id))
    .returning({ id: followUps.id })
    .all();
  return updated.length > 0;
}

export function deleteFollowUp(db: Db, id: number): boolean {
  return db.delete(followUps).where(eq(followUps.id, id)).returning({ id: followUps.id }).all().length > 0;
}

export function getFollowUp(db: Db, id: number): FollowUp | undefined {
  return db.select().from(followUps).where(eq(followUps.id, id)).get();
}
