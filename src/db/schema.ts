import { sql } from "drizzle-orm";
import { index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const RELATIONSHIP_TYPES = [
  "investor",
  "customer",
  "partner",
  "peer",
  "other",
] as const;

export type RelationshipType = (typeof RELATIONSHIP_TYPES)[number];

export const RELATIONSHIP_LABELS: Record<RelationshipType, string> = {
  investor: "투자자",
  customer: "고객",
  partner: "파트너",
  peer: "동료",
  other: "기타",
};

/** AI pre-meeting briefing for one person. */
export type Briefing = {
  /** 3-5 short lines: who this person is. */
  keyFacts: string[];
  /** What happened the last time we met. */
  lastMeeting: string;
  /** Unfinished promises and conversations to pick up. */
  openThreads: string[];
  /** Topics and questions worth raising this time. */
  talkingPoints: string[];
};

export const people = sqliteTable("people", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  company: text("company"),
  title: text("title"),
  phone: text("phone"),
  email: text("email"),
  firstMetPlace: text("first_met_place"),
  /** YYYY-MM-DD */
  firstMetDate: text("first_met_date"),
  relationshipTypes: text("relationship_types", { mode: "json" })
    .$type<RelationshipType[]>()
    .notNull()
    .default(sql`'[]'`),
  tags: text("tags", { mode: "json" })
    .$type<string[]>()
    .notNull()
    .default(sql`'[]'`),
  /** Business card photo file name inside DATA_DIR/cards. */
  cardImage: text("card_image"),
  /** Other lines read from the business card (department, address, website, ...). */
  cardDetails: text("card_details"),
  /** AI summary of everything recorded about this person. */
  summary: text("summary"),
  summaryUpdatedAt: text("summary_updated_at"),
  /** Why the last summary refresh failed; the previous summary is kept. */
  summaryError: text("summary_error"),
  /** Latest pre-meeting briefing (see Briefing), when it was made, and from what input. */
  briefing: text("briefing", { mode: "json" }).$type<Briefing>(),
  briefingAt: text("briefing_at"),
  /** Hash of the records the briefing was made from; a different hash means it's out of date. */
  briefingHash: text("briefing_hash"),
  briefingError: text("briefing_error"),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

export type Person = typeof people.$inferSelect;

/** Fixed text fields of a person that AI may propose changes to. */
export const PROPOSABLE_FIELDS = [
  "company",
  "title",
  "phone",
  "email",
  "firstMetPlace",
  "firstMetDate",
] as const;

export type ProposableField = (typeof PROPOSABLE_FIELDS)[number];

/**
 * AI suggestions for one note, already cleaned against the person's current
 * profile (only real changes, valid formats, no duplicates).
 */
export type Proposal = {
  summary: string;
  fieldChanges: { field: ProposableField; value: string; reason: string }[];
  relationshipTypes: RelationshipType[];
  tags: string[];
  /** Missing on proposals stored before follow-ups existed. */
  followUps?: string[];
};

/**
 * - pending: saved, analysis not finished
 * - ready: proposal waiting for review
 * - failed: analysis errored; can be retried
 * - applied: reviewed and applied to the profile
 * - skipped: not analyzed / review dismissed
 */
export const ANALYSIS_STATUSES = ["pending", "ready", "failed", "applied", "skipped"] as const;

export type AnalysisStatus = (typeof ANALYSIS_STATUSES)[number];

/**
 * - pending: recording saved, not converted yet (or interrupted)
 * - done: transcript is in the note body
 * - failed: conversion errored; can be retried
 */
export const TRANSCRIPTION_STATUSES = ["pending", "done", "failed"] as const;

export type TranscriptionStatus = (typeof TRANSCRIPTION_STATUSES)[number];

/** One meeting with one person. */
export const notes = sqliteTable(
  "notes",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    personId: integer("person_id")
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    /** Date of the meeting, YYYY-MM-DD. */
    metOn: text("met_on").notNull(),
    body: text("body").notNull(),
    /** AI summary of the conversation, set when the review is applied. */
    summary: text("summary"),
    /**
     * Where the note is in the AI review flow. Notes written before AI analysis
     * existed default to "skipped".
     */
    analysisStatus: text("analysis_status", { enum: ANALYSIS_STATUSES })
      .notNull()
      .default("skipped"),
    /** AI suggestions waiting for review (status "ready"). */
    proposal: text("proposal", { mode: "json" }).$type<Proposal>(),
    /** Why the last analysis failed (status "failed"). */
    analysisError: text("analysis_error"),
    /** Recording file name inside DATA_DIR/recordings, for notes made from audio. */
    audioFile: text("audio_file"),
    audioMimeType: text("audio_mime_type"),
    /** Speech-to-text state for audio notes; null for text notes. */
    transcriptionStatus: text("transcription_status", { enum: TRANSCRIPTION_STATUSES }),
    transcriptionError: text("transcription_error"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (t) => [index("notes_person_met_on_idx").on(t.personId, t.metOn)],
);

export type Note = typeof notes.$inferSelect;

/** Something to do for a person: a promise I made, something they asked for, something to check. */
export const followUps = sqliteTable(
  "follow_ups",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    personId: integer("person_id")
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    /** The note it came from; null when added by hand. Kept if the note is deleted. */
    noteId: integer("note_id").references(() => notes.id, { onDelete: "set null" }),
    text: text("text").notNull(),
    done: integer("done", { mode: "boolean" }).notNull().default(false),
    doneAt: text("done_at"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (t) => [index("follow_ups_person_done_idx").on(t.personId, t.done)],
);

export type FollowUp = typeof followUps.$inferSelect;

/** App settings as JSON values by key (e.g. speech-to-text keywords). */
export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value", { mode: "json" }).$type<unknown>().notNull(),
});

export const STT_SERVICES = ["rtzr", "openai"] as const;

export type SttService = (typeof STT_SERVICES)[number];

export const STT_SERVICE_LABELS: Record<SttService, string> = {
  rtzr: "리턴제로",
  openai: "OpenAI",
};

/** "Which service transcribed this recording better?" */
export const STT_VERDICTS = ["rtzr", "openai", "tie"] as const;

export type SttVerdict = (typeof STT_VERDICTS)[number];

/**
 * One side-by-side run of a recording through every speech-to-text service.
 * Used only to pick a default service; never changes the note.
 */
export const sttComparisons = sqliteTable(
  "stt_comparisons",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    noteId: integer("note_id")
      .notNull()
      .references(() => notes.id, { onDelete: "cascade" }),
    rtzrText: text("rtzr_text"),
    rtzrError: text("rtzr_error"),
    rtzrMs: integer("rtzr_ms"),
    openaiText: text("openai_text"),
    openaiError: text("openai_error"),
    openaiMs: integer("openai_ms"),
    verdict: text("verdict", { enum: STT_VERDICTS }),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (t) => [index("stt_comparisons_note_idx").on(t.noteId)],
);

export type SttComparison = typeof sttComparisons.$inferSelect;

/** Axes the AI groups people along (relationship type is grouped without AI). */
export const AI_GROUP_AXES = ["industry", "interest"] as const;

export type AiGroupAxis = (typeof AI_GROUP_AXES)[number];

export const AI_GROUP_AXIS_LABELS: Record<AiGroupAxis, string> = {
  industry: "업종",
  interest: "관심사",
};

/** A group the AI formed, e.g. 업종 → "반도체·소재". Replaced as a whole on each rebuild. */
export const aiGroups = sqliteTable("ai_groups", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  axis: text("axis", { enum: AI_GROUP_AXES }).notNull(),
  name: text("name").notNull(),
  /** Why these people belong together. */
  reason: text("reason").notNull(),
  position: integer("position").notNull(),
});

export type AiGroup = typeof aiGroups.$inferSelect;

export const aiGroupMembers = sqliteTable(
  "ai_group_members",
  {
    groupId: integer("group_id")
      .notNull()
      .references(() => aiGroups.id, { onDelete: "cascade" }),
    personId: integer("person_id")
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.groupId, t.personId] })],
);
