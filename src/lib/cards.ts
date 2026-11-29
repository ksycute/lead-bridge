import { randomBytes } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { or, sql } from "drizzle-orm";
import { DATA_DIR, type Db } from "@/db/client";
import { people, type Person } from "@/db/schema";
import type { RawCard } from "./ai/analyzer";
import { EMAIL_RE, isCardFileName } from "./validate";

export { isCardFileName };

export const CARDS_DIR = path.join(DATA_DIR, "cards");
export const MAX_CARD_BYTES = 20 * 1024 * 1024;
/** Long edge sent to the model; larger photos only cost more. */
const MAX_EDGE = 1568;

export type CardCheck = { ok: true } | { ok: false; error: string };

export function checkCardUpload(file: unknown): CardCheck {
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "명함 사진을 골라 주세요." };
  const ext = path.extname(file.name).slice(1).toLowerCase();
  if (ext === "heic" || ext === "heif") {
    return {
      ok: false,
      error: "아이폰 HEIC 사진은 읽을 수 없습니다. 사진 앱에서 JPG로 내보내거나 '호환성 우선'으로 찍어 올려 주세요.",
    };
  }
  if (!["jpg", "jpeg", "png", "webp"].includes(ext)) {
    return { ok: false, error: "JPG, PNG, WebP 사진만 올릴 수 있습니다." };
  }
  if (file.size > MAX_CARD_BYTES) return { ok: false, error: "20MB보다 큰 사진은 올릴 수 없습니다." };
  return { ok: true };
}

/**
 * Rotates per EXIF, shrinks to the model's useful size and re-encodes as JPEG.
 * Throws if it isn't an image. sharp (native) is loaded only here, so a missing
 * or broken binary only affects card scanning, never the whole app.
 */
export async function prepareCardImage(bytes: Buffer): Promise<Buffer> {
  const { default: sharp } = await import("sharp");
  return sharp(bytes)
    .rotate()
    .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 85 })
    .toBuffer();
}

/** Saves a prepared card image and returns its file name. */
export async function saveCardImage(jpeg: Buffer): Promise<string> {
  await fs.mkdir(CARDS_DIR, { recursive: true });
  const name = `card-${randomBytes(8).toString("hex")}.jpg`;
  await fs.writeFile(path.join(CARDS_DIR, name), jpeg);
  return name;
}

export function cardPath(name: string): string {
  if (!isCardFileName(name)) throw new Error(`bad card name: ${name}`);
  return path.join(CARDS_DIR, name);
}

export async function cardExists(name: unknown): Promise<boolean> {
  if (!isCardFileName(name)) return false;
  try {
    await fs.access(cardPath(name));
    return true;
  } catch {
    return false;
  }
}

export async function removeCardImage(name: string | null): Promise<void> {
  if (isCardFileName(name)) await fs.rm(cardPath(name), { force: true }).catch(() => undefined);
}

/** What the new-person form gets prefilled with. */
export type CardFields = {
  name: string;
  company: string;
  title: string;
  phone: string;
  email: string;
  details: string;
};

/** Trims everything; an invalid email moves to the details instead of being dropped. */
export function normalizeCard(raw: RawCard): CardFields {
  const t = (s: string) => s.replace(/\s+/g, " ").trim();
  const details = raw.details.map(t).filter(Boolean);
  let email = t(raw.email).replace(/\s/g, "");
  if (email && !EMAIL_RE.test(email)) {
    details.push(`이메일(확인 필요): ${email}`);
    email = "";
  }
  return {
    name: t(raw.name),
    company: t(raw.company),
    title: t(raw.title),
    phone: t(raw.phone),
    email,
    details: [...new Set(details)].join("\n"),
  };
}

const digits = (s: string | null) => (s ?? "").replace(/\D/g, "");

/**
 * People who may be the same person as the card: same email, same phone
 * number (digits only), or same name at the same company.
 */
export function findPossibleDuplicates(db: Db, card: Pick<CardFields, "name" | "company" | "phone" | "email">): Person[] {
  const phone = digits(card.phone);
  const conditions = [];
  if (card.email) conditions.push(sql`lower(${people.email}) = ${card.email.toLowerCase()}`);
  if (card.name) conditions.push(sql`${people.name} = ${card.name}`);
  if (phone.length >= 7) conditions.push(sql`${people.phone} IS NOT NULL`);
  if (conditions.length === 0) return [];
  return db
    .select()
    .from(people)
    .where(or(...conditions))
    .all()
    .filter(
      (p) =>
        (card.email && p.email?.toLowerCase() === card.email.toLowerCase()) ||
        (phone.length >= 7 && digits(p.phone) === phone) ||
        (card.name && p.name === card.name && (!card.company || !p.company || p.company === card.company)),
    );
}
