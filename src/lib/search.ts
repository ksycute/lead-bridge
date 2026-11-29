import { and, desc, eq, or, sql, type SQL } from "drizzle-orm";
import type { SQLiteColumn } from "drizzle-orm/sqlite-core";
import type { Db } from "@/db/client";
import { notes, people, type Person } from "@/db/schema";

export const MAX_QUERY_LENGTH = 100;
const MAX_PEOPLE = 50;
const MAX_NOTE_MATCHES_PER_PERSON = 3;
const SNIPPET_RADIUS = 30;

/** Trims and collapses whitespace; null if nothing is left. */
export function cleanQuery(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const q = raw.replace(/\s+/g, " ").trim().slice(0, MAX_QUERY_LENGTH);
  return q || null;
}

/** `column LIKE %q%`, treating % _ and \ in the query literally. */
function contains(column: SQLiteColumn | SQL, q: string): SQL {
  const escaped = q.replace(/[\\%_]/g, (c) => `\\${c}`);
  return sql`${column} LIKE ${`%${escaped}%`} ESCAPE '\\'`;
}

const includes = (text: string | null | undefined, q: string) =>
  !!text && text.toLowerCase().includes(q.toLowerCase());

/** A piece of text around the first match, split so the UI can highlight it. */
export type Snippet = { before: string; match: string; after: string };

export function snippetOf(text: string, q: string): Snippet | null {
  const flat = text.replace(/\s+/g, " ");
  const at = flat.toLowerCase().indexOf(q.toLowerCase());
  if (at < 0) return null;
  const start = Math.max(0, at - SNIPPET_RADIUS);
  const end = Math.min(flat.length, at + q.length + SNIPPET_RADIUS);
  return {
    before: (start > 0 ? "…" : "") + flat.slice(start, at),
    match: flat.slice(at, at + q.length),
    after: flat.slice(at + q.length, end) + (end < flat.length ? "…" : ""),
  };
}

export type SearchMatch =
  | { kind: "field"; label: string; snippet: Snippet }
  | { kind: "note"; noteId: number; metOn: string; snippet: Snippet };

export type SearchResult = { person: Person; matches: SearchMatch[] };

const PERSON_FIELDS = [
  ["name", "이름"],
  ["company", "회사"],
  ["title", "직함"],
] as const;

/**
 * Finds people whose name, company, title, tags or notes (memo or summary)
 * contain the query (partial, case-insensitive for Latin letters). People
 * matching by name come first, then by name order.
 */
export function search(db: Db, q: string): SearchResult[] {
  const byPerson = new Map<number, SearchResult>();
  const resultFor = (person: Person) => {
    let r = byPerson.get(person.id);
    if (!r) byPerson.set(person.id, (r = { person, matches: [] }));
    return r;
  };

  const direct = db
    .select()
    .from(people)
    .where(or(contains(people.name, q), contains(people.company, q), contains(people.title, q), contains(people.tags, q)))
    .all();
  for (const person of direct) {
    const r = resultFor(person);
    for (const [key, label] of PERSON_FIELDS) {
      const snippet = includes(person[key], q) ? snippetOf(person[key]!, q) : null;
      if (snippet) r.matches.push({ kind: "field", label, snippet });
    }
    for (const tag of person.tags.filter((t) => includes(t, q))) {
      r.matches.push({ kind: "field", label: "태그", snippet: snippetOf(tag, q)! });
    }
  }

  const noteRows = db
    .select({ note: notes, person: people })
    .from(notes)
    .innerJoin(people, eq(people.id, notes.personId))
    .where(or(contains(notes.body, q), and(sql`${notes.summary} IS NOT NULL`, contains(notes.summary, q))))
    .orderBy(desc(notes.metOn), desc(notes.id))
    .all();
  for (const { note, person } of noteRows) {
    const r = resultFor(person);
    if (r.matches.filter((m) => m.kind === "note").length >= MAX_NOTE_MATCHES_PER_PERSON) continue;
    const snippet = snippetOf(note.summary && includes(note.summary, q) ? note.summary : note.body, q);
    if (snippet) r.matches.push({ kind: "note", noteId: note.id, metOn: note.metOn, snippet });
  }

  return [...byPerson.values()]
    .filter((r) => r.matches.length > 0)
    .sort((a, b) => {
      const an = includes(a.person.name, q) ? 0 : 1;
      const bn = includes(b.person.name, q) ? 0 : 1;
      return an - bn || a.person.name.localeCompare(b.person.name, "ko");
    })
    .slice(0, MAX_PEOPLE);
}
