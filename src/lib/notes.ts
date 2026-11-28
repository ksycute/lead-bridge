import { desc, eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { notes, people, type Note } from "@/db/schema";

export type NoteInput = { metOn: string; body: string };

export type NoteFieldErrors = Partial<Record<keyof NoteInput, string>>;

export type NoteParseResult =
  | { ok: true; data: NoteInput }
  | { ok: false; errors: NoteFieldErrors };

/** True for a real calendar date written as YYYY-MM-DD. */
function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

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
      .values({ personId, ...input })
      .returning()
      .get();
  });
}
