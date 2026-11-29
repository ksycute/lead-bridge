import { and, eq, inArray, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import {
  followUps as followUpsTable,
  notes,
  people,
  PROPOSABLE_FIELDS,
  RELATIONSHIP_TYPES,
  type Person,
  type Proposal,
  type ProposableField,
  type RelationshipType,
} from "@/db/schema";
import { AnalysisError, type NoteAnalyzer, type RawProposal } from "./ai/analyzer";
import { parseFollowUpText } from "./follow-ups";
import { EMAIL_RE, isIsoDate } from "./validate";


function cleanTag(tag: string): string {
  return tag.trim().replace(/^#/, "").trim();
}

/** True if `value` is acceptable for `field` (format checks only). */
function validFieldValue(field: ProposableField, value: string): boolean {
  if (!value) return false;
  if (field === "email") return EMAIL_RE.test(value);
  if (field === "firstMetDate") return isIsoDate(value);
  return value.length <= 200;
}

/**
 * Turns the model's raw output into a proposal worth showing: only real
 * changes in valid formats, no duplicates, nothing the person already has.
 */
export function normalizeProposal(person: Person, raw: RawProposal): Proposal {
  const fieldChanges: Proposal["fieldChanges"] = [];
  for (const change of raw.fieldChanges) {
    const value = change.value.trim();
    if (!validFieldValue(change.field, value)) continue;
    if ((person[change.field] ?? "") === value) continue;
    if (fieldChanges.some((c) => c.field === change.field)) continue;
    fieldChanges.push({ field: change.field, value, reason: change.reason.trim() });
  }

  const relationshipTypes = RELATIONSHIP_TYPES.filter(
    (type) => raw.relationshipTypes.includes(type) && !person.relationshipTypes.includes(type),
  );

  const tags: string[] = [];
  for (const tag of raw.tags.map(cleanTag)) {
    if (tag && tag.length <= 30 && !person.tags.includes(tag) && !tags.includes(tag)) tags.push(tag);
  }

  const followUps: string[] = [];
  for (const item of raw.followUps) {
    const text = parseFollowUpText(item);
    if (text && !followUps.includes(text) && followUps.length < 10) followUps.push(text);
  }

  return { summary: raw.summary.trim(), fieldChanges, relationshipTypes, tags, followUps };
}

/**
 * Runs the analyzer on a note and records the result. Never throws: on failure
 * the note is kept and marked "failed" with a message for the UI.
 */
export async function analyzeNote(db: Db, noteId: number, analyzer: NoteAnalyzer): Promise<void> {
  const note = db.select().from(notes).where(eq(notes.id, noteId)).get();
  if (!note) return;
  const person = db.select().from(people).where(eq(people.id, note.personId)).get();
  if (!person) return;

  try {
    const raw = await analyzer({ person, note: { metOn: note.metOn, body: note.body } });
    const proposal = normalizeProposal(person, raw);
    db.update(notes)
      .set({ analysisStatus: "ready", proposal, analysisError: null, updatedAt: sql`(datetime('now'))` })
      .where(eq(notes.id, noteId))
      .run();
  } catch (error) {
    const message =
      error instanceof AnalysisError
        ? error.message
        : `AI 분석 중 오류가 났습니다: ${error instanceof Error ? error.message : String(error)}`;
    db.update(notes)
      .set({ analysisStatus: "failed", analysisError: message, updatedAt: sql`(datetime('now'))` })
      .where(eq(notes.id, noteId))
      .run();
  }
}

export type ReviewDecision = {
  summary: string;
  fields: Partial<Record<ProposableField, string>>;
  relationshipTypes: RelationshipType[];
  tags: string[];
  followUps: string[];
};

/**
 * Reads the review form. Only items that were actually proposed can be
 * applied; field values may be edited but not blanked.
 *   apply_field=<field> (checked) + value_<field>, relationshipType=<type>, tag=<tag>,
 *   apply_followup=<index> (checked) + followup_<index> (editable text), summary
 */
export function parseReviewForm(formData: FormData, proposal: Proposal): ReviewDecision {
  const all = (key: string) =>
    formData.getAll(key).filter((v): v is string => typeof v === "string");

  const fields: ReviewDecision["fields"] = {};
  const checked = new Set(all("apply_field"));
  for (const change of proposal.fieldChanges) {
    if (!checked.has(change.field)) continue;
    const raw = formData.get(`value_${change.field}`);
    const value = typeof raw === "string" ? raw.trim() : "";
    if (validFieldValue(change.field, value)) fields[change.field] = value;
  }

  const pickedFollowUps = new Set(all("apply_followup"));
  const followUps: string[] = [];
  (proposal.followUps ?? []).forEach((_, i) => {
    if (!pickedFollowUps.has(String(i))) return;
    const text = parseFollowUpText(formData.get(`followup_${i}`));
    if (text && !followUps.includes(text)) followUps.push(text);
  });

  const pickedTypes = new Set(all("relationshipType"));
  const pickedTags = new Set(all("tag"));
  const summary = formData.get("summary");

  return {
    summary: typeof summary === "string" ? summary.replace(/\r\n?/g, "\n").trim() : proposal.summary,
    fields,
    relationshipTypes: proposal.relationshipTypes.filter((t) => pickedTypes.has(t)),
    tags: proposal.tags.filter((t) => pickedTags.has(t)),
    followUps,
  };
}

/** Applies a review to the person and closes it. False if the note isn't awaiting review. */
export function applyReview(db: Db, noteId: number, decision: ReviewDecision): boolean {
  return db.transaction((tx) => {
    const note = tx
      .select()
      .from(notes)
      .where(and(eq(notes.id, noteId), eq(notes.analysisStatus, "ready")))
      .get();
    if (!note) return false;
    const person = tx.select().from(people).where(eq(people.id, note.personId)).get();
    if (!person) return false;

    const relationshipTypes = RELATIONSHIP_TYPES.filter(
      (t) => person.relationshipTypes.includes(t) || decision.relationshipTypes.includes(t),
    );
    const tags = [...person.tags, ...decision.tags.filter((t) => !person.tags.includes(t))];
    const fields = Object.fromEntries(
      Object.entries(decision.fields).filter(([k]) => (PROPOSABLE_FIELDS as readonly string[]).includes(k)),
    );

    tx.update(people)
      .set({ ...fields, relationshipTypes, tags, updatedAt: sql`(datetime('now'))` })
      .where(eq(people.id, person.id))
      .run();
    if (decision.followUps.length > 0) {
      tx.insert(followUpsTable)
        .values(decision.followUps.map((text) => ({ personId: person.id, noteId, text })))
        .run();
    }
    tx.update(notes)
      .set({
        analysisStatus: "applied",
        summary: decision.summary || null,
        proposal: null,
        analysisError: null,
        updatedAt: sql`(datetime('now'))`,
      })
      .where(eq(notes.id, noteId))
      .run();
    return true;
  });
}

/** Dismisses the review without touching the profile. */
export function skipReview(db: Db, noteId: number): boolean {
  const done = db
    .update(notes)
    .set({ analysisStatus: "skipped", proposal: null, updatedAt: sql`(datetime('now'))` })
    .where(and(eq(notes.id, noteId), inArray(notes.analysisStatus, ["ready", "failed", "pending"])))
    .returning({ id: notes.id })
    .all();
  return done.length > 0;
}

/** Edits the text of a note that hasn't been reviewed yet (before re-analysis), e.g. fixing a transcript. */
export function updateNoteBody(db: Db, noteId: number, body: string): boolean {
  const done = db
    .update(notes)
    .set({
      body,
      analysisStatus: "pending",
      proposal: null,
      // For an audio note, text typed or corrected by hand counts as its transcript.
      transcriptionStatus: sql`CASE WHEN ${notes.transcriptionStatus} IS NULL THEN NULL ELSE 'done' END`,
      transcriptionError: null,
      updatedAt: sql`(datetime('now'))`,
    })
    .where(and(eq(notes.id, noteId), inArray(notes.analysisStatus, ["ready", "failed", "pending"])))
    .returning({ id: notes.id })
    .all();
  return done.length > 0;
}

/** A note together with its person, or undefined if either is missing or they don't match. */
export function getNoteForReview(db: Db, personId: number, noteId: number) {
  const note = db
    .select()
    .from(notes)
    .where(and(eq(notes.id, noteId), eq(notes.personId, personId)))
    .get();
  if (!note) return undefined;
  const person = db.select().from(people).where(eq(people.id, personId)).get();
  return person ? { note, person } : undefined;
}
