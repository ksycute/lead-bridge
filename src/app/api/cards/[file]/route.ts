import fs from "node:fs/promises";
import { connection } from "next/server";
import { cardPath, isCardFileName } from "@/lib/cards";

/** Serves a stored business card photo (data/cards). */
export async function GET(_request: Request, { params }: RouteContext<"/api/cards/[file]">) {
  await connection();
  const { file } = await params;
  if (!isCardFileName(file)) return new Response("Not found", { status: 404 });
  try {
    const bytes = await fs.readFile(cardPath(file));
    return new Response(new Uint8Array(bytes), {
      headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=86400" },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
