import fs from "node:fs/promises";
import { TranscriptionError, type Transcriber } from "./transcriber";

/**
 * Offline stand-in for speech-to-text (LEAD_BRIDGE_FAKE_AI=1). Tests upload a
 * small text file as the "recording"; its text becomes the transcript.
 *   "!변환실패" in the file -> fails
 *   "!키워드" in the file   -> appends the keywords it was given
 */
export const fakeTranscriber: Transcriber = async ({ filePath, keywords }) => {
  const text = (await fs.readFile(filePath, "utf8")).trim();
  if (text.includes("!변환실패")) throw new TranscriptionError("가짜 변환기 실패 (테스트용)");
  const suffix = text.includes("!키워드") ? `\n[키워드: ${keywords.join(", ")}]` : "";
  return `(가짜 변환) ${text}${suffix}`;
};
