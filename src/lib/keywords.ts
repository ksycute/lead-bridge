import { eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { settings } from "@/db/schema";

const KEY = "stt_keywords";
export const MAX_KEYWORDS = 500;
export const MAX_KEYWORD_LENGTH = 20;

/** One keyword per line (commas also split). Trims, dedupes, drops blanks. */
export function parseKeywords(raw: string): { keywords: string[]; tooLong: string[]; overLimit: boolean } {
  const keywords: string[] = [];
  const tooLong: string[] = [];
  for (const part of raw.split(/[\n,]/)) {
    const word = part.trim();
    if (!word || keywords.includes(word)) continue;
    if ([...word].length > MAX_KEYWORD_LENGTH) tooLong.push(word);
    else keywords.push(word);
  }
  return { keywords: keywords.slice(0, MAX_KEYWORDS), tooLong, overLimit: keywords.length > MAX_KEYWORDS };
}

/** Returnzero's sommers model only takes keywords written entirely in Hangul ("에스티티", not "STT"). */
export function isRtzrKeyword(word: string): boolean {
  return /^[가-힣]+$/.test(word) && [...word].length <= MAX_KEYWORD_LENGTH;
}

export function rtzrKeywords(keywords: string[]): string[] {
  return keywords.filter(isRtzrKeyword).slice(0, MAX_KEYWORDS);
}

export function getKeywords(db: Db): string[] {
  const row = db.select().from(settings).where(eq(settings.key, KEY)).get();
  return Array.isArray(row?.value) ? (row.value as string[]) : [];
}

export function setKeywords(db: Db, keywords: string[]): void {
  db.insert(settings)
    .values({ key: KEY, value: keywords })
    .onConflictDoUpdate({ target: settings.key, set: { value: keywords } })
    .run();
}
