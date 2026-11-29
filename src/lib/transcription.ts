import { and, eq, isNotNull, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { notes, people, type Note } from "@/db/schema";
import { TranscriptionError, type Transcriber } from "./ai/transcriber";
import { recordingPath } from "./audio";

/**
 * Creates the note for an uploaded recording before the file is saved or
 * converted, so nothing is lost if either step fails. Undefined if the person
 * doesn't exist.
 */
export function createAudioNote(db: Db, personId: number, metOn: string): Note | undefined {
  return db.transaction((tx) => {
    const exists = tx.select({ id: people.id }).from(people).where(eq(people.id, personId)).get();
    if (!exists) return undefined;
    return tx
      .insert(notes)
      .values({ personId, metOn, body: "", analysisStatus: "pending", transcriptionStatus: "pending" })
      .returning()
      .get();
  });
}

export function attachRecording(db: Db, noteId: number, audioFile: string, audioMimeType: string): void {
  db.update(notes).set({ audioFile, audioMimeType }).where(eq(notes.id, noteId)).run();
}

/**
 * Converts a note's recording to text and puts it in the note body. Never
 * throws: returns whether it worked, and on failure records why.
 */
export async function transcribeNote(
  db: Db,
  noteId: number,
  transcriber: Transcriber,
  keywords: string[],
): Promise<boolean> {
  const note = db.select().from(notes).where(eq(notes.id, noteId)).get();
  if (!note?.audioFile) return false;

  try {
    const text = (
      await transcriber({
        filePath: recordingPath(note.audioFile),
        fileName: note.audioFile,
        mimeType: note.audioMimeType ?? "application/octet-stream",
        keywords,
      })
    ).trim();
    if (!text) throw new TranscriptionError("녹음에서 말소리를 찾지 못했습니다.");
    db.update(notes)
      .set({
        body: text,
        transcriptionStatus: "done",
        transcriptionError: null,
        analysisStatus: "pending",
        proposal: null,
        updatedAt: sql`(datetime('now'))`,
      })
      .where(eq(notes.id, noteId))
      .run();
    return true;
  } catch (error) {
    const message =
      error instanceof TranscriptionError
        ? error.message
        : `음성 변환 중 오류가 났습니다: ${error instanceof Error ? error.message : String(error)}`;
    db.update(notes)
      .set({ transcriptionStatus: "failed", transcriptionError: message, updatedAt: sql`(datetime('now'))` })
      .where(eq(notes.id, noteId))
      .run();
    return false;
  }
}

/** Recording file names for a person's notes (to remove the files when the person is deleted). */
export function recordingsOfPerson(db: Db, personId: number): string[] {
  return db
    .select({ audioFile: notes.audioFile })
    .from(notes)
    .where(and(eq(notes.personId, personId), isNotNull(notes.audioFile)))
    .all()
    .map((r) => r.audioFile!);
}
