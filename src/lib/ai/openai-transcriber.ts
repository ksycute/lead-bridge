import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { openaiKeywords } from "../keywords";
import { TranscriptionError, type Transcriber } from "./transcriber";

// OpenAI speech-to-text: https://developers.openai.com/api/docs/guides/speech-to-text
const URL = "https://api.openai.com/v1/audio/transcriptions";
const MODEL = "gpt-transcribe";
export const OPENAI_MAX_BYTES = 25 * 1024 * 1024;
const SUPPORTED = new Set(["flac", "mp3", "mp4", "mpeg", "mpga", "m4a", "ogg", "wav", "webm"]);

export const openaiTranscriber: Transcriber = async ({ filePath, fileName, mimeType, keywords }) => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new TranscriptionError(
      "OpenAI API 키가 설정되어 있지 않습니다. .env.local에 OPENAI_API_KEY를 넣고 앱을 다시 시작해 주세요.",
    );
  }
  const ext = path.extname(fileName).slice(1).toLowerCase();
  if (!SUPPORTED.has(ext)) {
    throw new TranscriptionError(`OpenAI는 ${ext} 형식을 변환하지 못합니다. m4a, mp3, wav 파일을 써 주세요.`);
  }
  const bytes = await fs.readFile(filePath);
  if (bytes.byteLength > OPENAI_MAX_BYTES) {
    throw new TranscriptionError("OpenAI는 25MB까지만 변환할 수 있습니다. 리턴제로로 변환해 주세요.");
  }

  const form = new FormData();
  form.append("file", new Blob([bytes], { type: mimeType }), fileName);
  form.append("model", MODEL);
  form.append("languages[]", "ko"); // gpt-transcribe takes `languages`, not `language`
  for (const word of openaiKeywords(keywords)) form.append("keywords[]", word);

  let res: Response;
  try {
    res = await fetch(URL, { method: "POST", headers: { Authorization: `Bearer ${apiKey}` }, body: form });
  } catch {
    throw new TranscriptionError("OpenAI 서버에 연결하지 못했습니다. 인터넷 연결을 확인한 뒤 다시 변환해 주세요.");
  }

  if (!res.ok) {
    let detail = "";
    try {
      detail = ((await res.json()) as { error?: { message?: string } }).error?.message ?? "";
    } catch {}
    if (res.status === 401) {
      throw new TranscriptionError("OpenAI API 키가 올바르지 않습니다. .env.local의 OPENAI_API_KEY를 확인해 주세요.");
    }
    if (res.status === 429) {
      throw new TranscriptionError("OpenAI 사용량 한도에 걸렸습니다. 잠시 후 다시 변환하거나 결제 상태를 확인해 주세요.");
    }
    throw new TranscriptionError(`OpenAI API 오류(${res.status})가 났습니다.${detail ? ` ${detail}` : ""}`);
  }

  const text = ((await res.json()) as { text?: string }).text?.trim();
  if (!text) throw new TranscriptionError("녹음에서 말소리를 찾지 못했습니다. 파일을 확인해 주세요.");
  return text;
};
