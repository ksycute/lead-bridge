import fs from "node:fs";
import { Readable } from "node:stream";
import { eq } from "drizzle-orm";
import { connection } from "next/server";
import { getDb } from "@/db/client";
import { notes } from "@/db/schema";
import { recordingPath } from "@/lib/audio";
import { parseId } from "@/lib/people";

/** Streams a note's original recording, with Range support so players can seek. */
export async function GET(request: Request, { params }: RouteContext<"/api/notes/[noteId]/audio">) {
  await connection();
  const id = parseId((await params).noteId);
  const note = id === null ? undefined : getDb().select().from(notes).where(eq(notes.id, id)).get();
  if (!note?.audioFile) return new Response("Not found", { status: 404 });

  const file = recordingPath(note.audioFile);
  let size: number;
  try {
    size = fs.statSync(file).size;
  } catch {
    return new Response("Recording missing", { status: 404 });
  }

  const headers = {
    "Content-Type": note.audioMimeType ?? "application/octet-stream",
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, max-age=3600",
  };

  const range = request.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/);
  if (range && (range[1] || range[2])) {
    let start = range[1] ? Number(range[1]) : size - Number(range[2]);
    let end = range[1] && range[2] ? Number(range[2]) : size - 1;
    start = Math.max(0, start);
    end = Math.min(end, size - 1);
    if (start > end) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }
    const stream = Readable.toWeb(fs.createReadStream(file, { start, end })) as ReadableStream;
    return new Response(stream, {
      status: 206,
      headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) },
    });
  }

  const stream = Readable.toWeb(fs.createReadStream(file)) as ReadableStream;
  return new Response(stream, { headers: { ...headers, "Content-Length": String(size) } });
}
