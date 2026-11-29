import { randomBytes } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { DATA_DIR } from "@/db/client";

/** Formats Returnzero accepts (mp4 audio included), with the MIME type we serve them as. */
export const AUDIO_TYPES: Record<string, string> = {
  m4a: "audio/mp4",
  mp4: "audio/mp4",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  flac: "audio/flac",
  amr: "audio/amr",
};

/** Kept under the server action body limit (100mb) with room for multipart overhead. */
export const MAX_AUDIO_BYTES = 95 * 1024 * 1024;

export const RECORDINGS_DIR = path.join(DATA_DIR, "recordings");

export type AudioCheck = { ok: true; ext: string; mimeType: string } | { ok: false; error: string };

export function checkAudioUpload(file: unknown): AudioCheck {
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "녹음 파일을 골라 주세요." };
  const ext = path.extname(file.name).slice(1).toLowerCase();
  const mimeType = AUDIO_TYPES[ext];
  if (!mimeType) {
    return { ok: false, error: "m4a, mp3, wav, flac, amr, mp4 파일만 올릴 수 있습니다." };
  }
  if (file.size > MAX_AUDIO_BYTES) return { ok: false, error: "95MB보다 큰 파일은 올릴 수 없습니다." };
  return { ok: true, ext, mimeType };
}

/** Saves an upload as "<noteId>-<random>.<ext>" and returns that file name. */
export async function saveRecording(noteId: number, file: File, ext: string): Promise<string> {
  await fs.mkdir(RECORDINGS_DIR, { recursive: true });
  const name = `${noteId}-${randomBytes(6).toString("hex")}.${ext}`;
  await fs.writeFile(path.join(RECORDINGS_DIR, name), Buffer.from(await file.arrayBuffer()));
  return name;
}

/** Absolute path of a stored recording; rejects anything that isn't a plain file name. */
export function recordingPath(fileName: string): string {
  if (fileName !== path.basename(fileName) || fileName.startsWith(".")) {
    throw new Error(`bad recording name: ${fileName}`);
  }
  return path.join(RECORDINGS_DIR, fileName);
}

/** Best-effort removal of recordings whose notes are gone. */
export async function removeRecordings(fileNames: (string | null)[]): Promise<void> {
  await Promise.all(
    fileNames
      .filter((n): n is string => !!n)
      .map((n) => fs.rm(recordingPath(n), { force: true }).catch(() => undefined)),
  );
}
