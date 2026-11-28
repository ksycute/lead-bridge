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
