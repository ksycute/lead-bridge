import { and, desc, eq, isNotNull } from "drizzle-orm";
import type { Db } from "@/db/client";
import {
  notes,
  people,
  STT_VERDICTS,
  sttComparisons,
  type SttComparison,
  type SttService,
  type SttVerdict,
} from "@/db/schema";
import { TranscriptionError, type Transcriber } from "./ai/transcriber";
import { recordingPath } from "./audio";

type Outcome = { text: string | null; error: string | null; ms: number };

async function runOne(transcriber: Transcriber, input: Parameters<Transcriber>[0]): Promise<Outcome> {
  const started = Date.now();
  try {
    const text = (await transcriber(input)).trim();
    return { text, error: null, ms: Date.now() - started };
  } catch (error) {
    const message =
      error instanceof TranscriptionError
        ? error.message
        : `변환 중 오류: ${error instanceof Error ? error.message : String(error)}`;
    return { text: null, error: message, ms: Date.now() - started };
  }
}

/**
 * Transcribes a note's recording with every service at once and stores the
 * results side by side. Never changes the note. Undefined if the note has no
 * recording.
 */
export async function compareTranscribers(
  db: Db,
  noteId: number,
  transcribers: Record<SttService, Transcriber>,
  keywords: string[],
): Promise<SttComparison | undefined> {
  const note = db.select().from(notes).where(eq(notes.id, noteId)).get();
  if (!note?.audioFile) return undefined;
  const input = {
    filePath: recordingPath(note.audioFile),
    fileName: note.audioFile,
    mimeType: note.audioMimeType ?? "application/octet-stream",
    keywords,
  };
  const [rtzr, openai] = await Promise.all([runOne(transcribers.rtzr, input), runOne(transcribers.openai, input)]);
  return db
    .insert(sttComparisons)
    .values({
      noteId,
      rtzrText: rtzr.text,
      rtzrError: rtzr.error,
      rtzrMs: rtzr.ms,
      openaiText: openai.text,
      openaiError: openai.error,
      openaiMs: openai.ms,
    })
    .returning()
    .get();
}

export function setVerdict(db: Db, comparisonId: number, verdict: SttVerdict | null): boolean {
  if (verdict !== null && !STT_VERDICTS.includes(verdict)) return false;
  return (
    db.update(sttComparisons).set({ verdict }).where(eq(sttComparisons.id, comparisonId)).returning({ id: sttComparisons.id }).all()
      .length > 0
  );
}

export type RecordingOption = { noteId: number; personName: string; metOn: string };

/** Notes with a recording, newest meeting first, for the comparison picker. */
export function listRecordings(db: Db): RecordingOption[] {
  return db
    .select({ noteId: notes.id, personName: people.name, metOn: notes.metOn })
    .from(notes)
    .innerJoin(people, eq(people.id, notes.personId))
    .where(isNotNull(notes.audioFile))
    .orderBy(desc(notes.metOn), desc(notes.id))
    .all();
}

export type ComparisonRow = SttComparison & { personName: string; metOn: string; noteBody: string };

/** All comparisons, newest first, with the note they belong to. */
export function listComparisons(db: Db, noteId?: number): ComparisonRow[] {
  return db
    .select({ c: sttComparisons, personName: people.name, metOn: notes.metOn, noteBody: notes.body })
    .from(sttComparisons)
    .innerJoin(notes, eq(notes.id, sttComparisons.noteId))
    .innerJoin(people, eq(people.id, notes.personId))
    .where(noteId === undefined ? undefined : and(eq(sttComparisons.noteId, noteId)))
    .orderBy(desc(sttComparisons.id))
    .all()
    .map((r) => ({ ...r.c, personName: r.personName, metOn: r.metOn, noteBody: r.noteBody }));
}

/** How many compared recordings each service won, using each recording's latest judged comparison. */
export function tallyVerdicts(rows: Pick<SttComparison, "noteId" | "verdict" | "id">[]): Record<SttVerdict, number> {
  const latestByNote = new Map<number, SttVerdict>();
  for (const row of [...rows].sort((a, b) => b.id - a.id)) {
    if (row.verdict && !latestByNote.has(row.noteId)) latestByNote.set(row.noteId, row.verdict);
  }
  const tally: Record<SttVerdict, number> = { rtzr: 0, openai: 0, tie: 0 };
  for (const v of latestByNote.values()) tally[v]++;
  return tally;
}
