/** What a speech-to-text service gets: one recording on disk plus vocabulary hints. */
export type TranscribeInput = {
  filePath: string;
  fileName: string;
  mimeType: string;
  /** Names and terms to boost; each service uses the ones its rules accept. */
  keywords: string[];
};

/** Turns a recording into text. Implementations: Returnzero (RTZR), fake; more in ticket 08. */
export type Transcriber = (input: TranscribeInput) => Promise<string>;

/** An error whose message is safe and useful to show in the UI (Korean). */
export class TranscriptionError extends Error {}

/**
 * Picks the transcriber for this process. LEAD_BRIDGE_FAKE_AI=1 swaps in a
 * deterministic offline one for E2E tests.
 */
export async function getTranscriber(): Promise<Transcriber> {
  if (process.env.LEAD_BRIDGE_FAKE_AI === "1") {
    const { fakeTranscriber } = await import("./fake-transcriber");
    return fakeTranscriber;
  }
  const { rtzrTranscriber } = await import("./rtzr-transcriber");
  return rtzrTranscriber;
}
