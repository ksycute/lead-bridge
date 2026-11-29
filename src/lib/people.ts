import { asc, eq, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import {
  people,
  RELATIONSHIP_TYPES,
  type Person,
  type RelationshipType,
} from "@/db/schema";
import { EMAIL_RE, isCardFileName, isIsoDate } from "./validate";

export type PersonInput = {
  name: string;
  company: string | null;
  title: string | null;
  phone: string | null;
  email: string | null;
  firstMetPlace: string | null;
  firstMetDate: string | null;
  relationshipTypes: RelationshipType[];
  tags: string[];
  /** Business card photo (data/cards file name); only set when creating from a card. */
  cardImage?: string | null;
  /** Other lines from the business card; left unchanged when the form doesn't send it. */
  cardDetails?: string | null;
};

export type FieldErrors = Partial<Record<keyof PersonInput, string>>;

export type ParseResult =
  | { ok: true; data: PersonInput }
  | { ok: false; errors: FieldErrors };

function optionalText(value: FormDataEntryValue | null): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

/** Splits "골프, 반도체,골프" into ["골프", "반도체"]. */
export function parseTags(raw: string): string[] {
  const seen = new Set<string>();
  for (const part of raw.split(/[,\n]/)) {
    const tag = part.trim().replace(/^#/, "").trim();
    if (tag) seen.add(tag);
  }
  return [...seen];
}


/** Reads and validates the person form. */
export function parsePersonForm(formData: FormData): ParseResult {
  const errors: FieldErrors = {};

  const name = optionalText(formData.get("name"));
  if (!name) errors.name = "이름을 입력해 주세요.";

  const email = optionalText(formData.get("email"));
  if (email && !EMAIL_RE.test(email)) errors.email = "이메일 형식이 아닙니다.";

  const firstMetDate = optionalText(formData.get("firstMetDate"));
  if (firstMetDate && !isIsoDate(firstMetDate)) {
    errors.firstMetDate = "날짜 형식이 아닙니다.";
  }

  const relationshipTypes: RelationshipType[] = [];
  for (const value of formData.getAll("relationshipTypes")) {
    if (typeof value !== "string") continue;
    if (!(RELATIONSHIP_TYPES as readonly string[]).includes(value)) {
      errors.relationshipTypes = "알 수 없는 관계 유형입니다.";
      continue;
    }
    if (!relationshipTypes.includes(value as RelationshipType)) {
      relationshipTypes.push(value as RelationshipType);
    }
  }
  // Keep a stable order regardless of form order.
  relationshipTypes.sort(
    (a, b) => RELATIONSHIP_TYPES.indexOf(a) - RELATIONSHIP_TYPES.indexOf(b),
  );

  const rawTags = formData.get("tags");
  const tags = typeof rawTags === "string" ? parseTags(rawTags) : [];

  if (Object.keys(errors).length > 0 || !name) return { ok: false, errors };

  return {
    ok: true,
    data: {
      name,
      company: optionalText(formData.get("company")),
      title: optionalText(formData.get("title")),
      phone: optionalText(formData.get("phone")),
      email,
      firstMetPlace: optionalText(formData.get("firstMetPlace")),
      firstMetDate,
      relationshipTypes,
      tags,
      ...cardFields(formData),
    },
  };
}

/** Card fields are only included when the form has them, so other forms never clear them. */
function cardFields(formData: FormData): Pick<PersonInput, "cardImage" | "cardDetails"> {
  const out: Pick<PersonInput, "cardImage" | "cardDetails"> = {};
  const image = formData.get("cardImage");
  if (isCardFileName(image)) out.cardImage = image;
  const details = formData.get("cardDetails");
  if (typeof details === "string") out.cardDetails = details.replace(/\r\n?/g, "\n").trim() || null;
  return out;
}

export function listPeople(db: Db): Person[] {
  return db
    .select()
    .from(people)
    .orderBy(asc(people.name))
    .all();
}

export function getPerson(db: Db, id: number): Person | undefined {
  return db.select().from(people).where(eq(people.id, id)).get();
}

export function createPerson(db: Db, input: PersonInput): Person {
  return db.insert(people).values(input).returning().get();
}

export function updatePerson(
  db: Db,
  id: number,
  input: PersonInput,
): Person | undefined {
  return db
    .update(people)
    .set({ ...input, updatedAt: sql`(datetime('now'))` })
    .where(eq(people.id, id))
    .returning()
    .get();
}

/** Returns true if a person was deleted. */
export function deletePerson(db: Db, id: number): boolean {
  const deleted = db
    .delete(people)
    .where(eq(people.id, id))
    .returning({ id: people.id })
    .all();
  return deleted.length > 0;
}

/** Parses a route/form id; returns null for anything that isn't a positive integer. */
export function parseId(raw: unknown): number | null {
  if (typeof raw !== "string" || !/^\d+$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}
