import type { SttService } from "@/db/schema";

/** What a speech-to-text service gets: one recording on disk plus vocabulary hints. */
export type TranscribeInput = {
  filePath: string;
  fileName: string;
  mimeType: string;
  /** Names and terms to boost; each service uses the ones its rules accept. */
  keywords: string[];
};

/** Turns a recording into text. Implementations: Returnzero (RTZR), OpenAI, fake. */
export type Transcriber = (input: TranscribeInput) => Promise<string>;

/** An error whose message is safe and useful to show in the UI (Korean). */
export class TranscriptionError extends Error {}

/**
 * The transcriber for a service. LEAD_BRIDGE_FAKE_AI=1 swaps in deterministic
 * offline ones for E2E tests.
 */
export async function getTranscriber(service: SttService): Promise<Transcriber> {
  if (process.env.LEAD_BRIDGE_FAKE_AI === "1") {
    const { fakeTranscriberFor } = await import("./fake-transcriber");
    return fakeTranscriberFor(service);
  }
  if (service === "openai") {
    const { openaiTranscriber } = await import("./openai-transcriber");
    return openaiTranscriber;
  }
  const { rtzrTranscriber } = await import("./rtzr-transcriber");
  return rtzrTranscriber;
}
