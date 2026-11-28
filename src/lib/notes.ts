import { and, desc, eq, inArray, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { notes, people, type Note } from "@/db/schema";
import { isIsoDate } from "./validate";

export type NoteInput = { metOn: string; body: string };

export type NoteFieldErrors = Partial<Record<keyof NoteInput, string>>;

export type NoteParseResult =
  | { ok: true; data: NoteInput }
  | { ok: false; errors: NoteFieldErrors };

export function parseNoteForm(formData: FormData): NoteParseResult {
  const rawDate = formData.get("metOn");
  const metOn = typeof rawDate === "string" ? rawDate.trim() : "";
  const rawBody = formData.get("body");
  // Browsers submit textarea line breaks as CRLF; store plain LF.
  const body = typeof rawBody === "string" ? rawBody.replace(/\r\n?/g, "\n").trim() : "";

  const errors: NoteFieldErrors = {};
  if (!isIsoDate(metOn)) errors.metOn = "만난 날짜를 입력해 주세요.";
  if (!body) errors.body = "기록 내용을 입력해 주세요.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, data: { metOn, body } };
}

/** Today's date (YYYY-MM-DD) in Korea, whatever the server's time zone is. */
export function todayInSeoul(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(now);
}

/** "2026-11-20" -> "2026년 11월 20일 금요일" */
export function formatMetOn(metOn: string): string {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "UTC",
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  }).format(new Date(`${metOn}T00:00:00Z`));
}

/** Newest meeting first; for the same day, the most recently written first. */
export function listNotes(db: Db, personId: number): Note[] {
  return db
    .select()
    .from(notes)
    .where(eq(notes.personId, personId))
    .orderBy(desc(notes.metOn), desc(notes.id))
    .all();
}

/** Returns undefined if the person doesn't exist. */
export function createNote(db: Db, personId: number, input: NoteInput): Note | undefined {
  return db.transaction((tx) => {
    const exists = tx.select({ id: people.id }).from(people).where(eq(people.id, personId)).get();
    if (!exists) return undefined;
    return tx
      .insert(notes)
      .values({ personId, ...input, analysisStatus: "pending" })
      .returning()
      .get();
  });
}

export type NoteEdit = NoteInput & { summary: string | null };

/** Reads the note edit form: date and memo as for a new note, plus an optional summary. */
export function parseNoteEditForm(
  formData: FormData,
): { ok: true; data: NoteEdit } | { ok: false; errors: NoteFieldErrors } {
  const parsed = parseNoteForm(formData);
  if (!parsed.ok) return parsed;
  const raw = formData.get("summary");
  const summary = typeof raw === "string" ? raw.replace(/\r\n?/g, "\n").trim() : "";
  return { ok: true, data: { ...parsed.data, summary: summary || null } };
}

/**
 * Edits a reviewed note (applied or skipped). Notes still under review are
 * edited on the review page instead. Profile values are never touched.
 */
export function updateNote(db: Db, personId: number, noteId: number, edit: NoteEdit): boolean {
  const updated = db
    .update(notes)
    .set({ ...edit, updatedAt: sql`(datetime('now'))` })
    .where(
      and(
        eq(notes.id, noteId),
        eq(notes.personId, personId),
        inArray(notes.analysisStatus, ["applied", "skipped"]),
      ),
    )
    .returning({ id: notes.id })
    .all();
  return updated.length > 0;
}

/** Deletes a note in any state. Its follow-ups stay (unlinked). Profile values are never touched. */
export function deleteNote(db: Db, personId: number, noteId: number): boolean {
  const deleted = db
    .delete(notes)
    .where(and(eq(notes.id, noteId), eq(notes.personId, personId)))
    .returning({ id: notes.id })
    .all();
  return deleted.length > 0;
}
