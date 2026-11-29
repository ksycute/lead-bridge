import { z } from "zod";
import {
  PROPOSABLE_FIELDS,
  RELATIONSHIP_TYPES,
  type Briefing,
  type Person,
} from "@/db/schema";

/** What the model returns, before it's checked against the person's profile. */
export const RawProposalSchema = z.object({
  summary: z.string(),
  fieldChanges: z.array(
    z.object({
      field: z.enum(PROPOSABLE_FIELDS),
      value: z.string(),
      reason: z.string(),
    }),
  ),
  relationshipTypes: z.array(z.enum(RELATIONSHIP_TYPES)),
  tags: z.array(z.string()),
  followUps: z.array(z.string()),
});

export type RawProposal = z.infer<typeof RawProposalSchema>;

export type AnalyzeInput = {
  person: Person;
  note: { metOn: string; body: string };
};

/** Reads one meeting note and suggests profile updates. */
export type NoteAnalyzer = (input: AnalyzeInput) => Promise<RawProposal>;

export type SummarizeInput = {
  person: Person;
  /** Newest first. `summary` is the reviewed conversation summary, if any. */
  notes: { metOn: string; body: string; summary: string | null }[];
};

/** Writes a short summary of everything recorded about a person. */
export type ProfileSummarizer = (input: SummarizeInput) => Promise<string>;

export const ProfileSummarySchema = z.object({ summary: z.string() });

export type BriefInput = {
  person: Person;
  /** Newest first. */
  notes: { metOn: string; body: string; summary: string | null }[];
  /** Open follow-ups, oldest first. */
  followUps: string[];
  /** Today in Korea (YYYY-MM-DD), so the model can reason about elapsed time. */
  today: string;
};

/** Writes a pre-meeting briefing about a person. */
export type Briefer = (input: BriefInput) => Promise<Briefing>;

export const BriefingSchema = z.object({
  keyFacts: z.array(z.string()),
  lastMeeting: z.string(),
  openThreads: z.array(z.string()),
  talkingPoints: z.array(z.string()),
});

/** What the grouper sees about each person (ids are the ones it must answer with). */
export type GroupInputPerson = {
  id: number;
  name: string;
  company: string | null;
  title: string | null;
  relationshipTypes: string[];
  tags: string[];
  summary: string | null;
};

const RawGroupSchema = z.object({
  name: z.string(),
  reason: z.string(),
  memberIds: z.array(z.number()),
});

export const RawGroupsSchema = z.object({
  industry: z.array(RawGroupSchema),
  interest: z.array(RawGroupSchema),
});

export type RawGroups = z.infer<typeof RawGroupsSchema>;

/** Groups everyone by industry and by interests. */
export type Grouper = (people: GroupInputPerson[]) => Promise<RawGroups>;

export const RawCardSchema = z.object({
  /** False when the photo isn't a business card (or can't be read). */
  isBusinessCard: z.boolean(),
  name: z.string(),
  company: z.string(),
  title: z.string(),
  phone: z.string(),
  email: z.string(),
  /** Everything else worth keeping: department, address, website, other numbers, name in other scripts. */
  details: z.array(z.string()),
});

export type RawCard = z.infer<typeof RawCardSchema>;

export type CardInput = {
  /** JPEG bytes, already resized for the model. */
  image: Buffer;
  /** The uploaded file's name (the fake reader reads test data from it). */
  fileName: string;
};

/** Reads a business card photo. */
export type CardReader = (input: CardInput) => Promise<RawCard>;

/** An error whose message is safe and useful to show in the UI (Korean). */
export class AnalysisError extends Error {}

/**
 * Picks the analyzer for this process. LEAD_BRIDGE_FAKE_AI=1 swaps in a
 * deterministic offline analyzer for E2E tests and demos without an API key.
 */
export async function getAnalyzer(): Promise<NoteAnalyzer> {
  if (process.env.LEAD_BRIDGE_FAKE_AI === "1") {
    const { fakeAnalyzer } = await import("./fake-analyzer");
    return fakeAnalyzer;
  }
  const { claudeAnalyzer } = await import("./claude-analyzer");
  return claudeAnalyzer;
}

/** Same switch as getAnalyzer, for profile summaries. */
export async function getSummarizer(): Promise<ProfileSummarizer> {
  if (process.env.LEAD_BRIDGE_FAKE_AI === "1") {
    const { fakeSummarizer } = await import("./fake-analyzer");
    return fakeSummarizer;
  }
  const { claudeSummarizer } = await import("./claude-analyzer");
  return claudeSummarizer;
}

/** Same switch as getAnalyzer, for pre-meeting briefings. */
export async function getBriefer(): Promise<Briefer> {
  if (process.env.LEAD_BRIDGE_FAKE_AI === "1") {
    const { fakeBriefer } = await import("./fake-analyzer");
    return fakeBriefer;
  }
  const { claudeBriefer } = await import("./claude-analyzer");
  return claudeBriefer;
}

/** Same switch as getAnalyzer, for AI groups. */
export async function getGrouper(): Promise<Grouper> {
  if (process.env.LEAD_BRIDGE_FAKE_AI === "1") {
    const { fakeGrouper } = await import("./fake-analyzer");
    return fakeGrouper;
  }
  const { claudeGrouper } = await import("./claude-analyzer");
  return claudeGrouper;
}

/** Same switch as getAnalyzer, for business cards. */
export async function getCardReader(): Promise<CardReader> {
  if (process.env.LEAD_BRIDGE_FAKE_AI === "1") {
    const { fakeCardReader } = await import("./fake-analyzer");
    return fakeCardReader;
  }
  const { claudeCardReader } = await import("./claude-analyzer");
  return claudeCardReader;
}
