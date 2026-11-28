import { z } from "zod";
import {
  PROPOSABLE_FIELDS,
  RELATIONSHIP_TYPES,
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
