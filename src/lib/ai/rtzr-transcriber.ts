import "server-only";
import fs from "node:fs/promises";
import { rtzrKeywords } from "../keywords";
import { TranscriptionError, type Transcriber } from "./transcriber";

// Returnzero (RTZR) file STT: https://developers.rtzr.ai/docs/stt-file/
const API = "https://openapi.vito.ai";
const POLL_INTERVAL_MS = 5_000; // the docs' recommended interval; faster can get 429
const MAX_WAIT_MS = 15 * 60_000;

type Token = { value: string; expiresAtMs: number };
let token: Token | undefined;

function credentials() {
  const id = process.env.RTZR_CLIENT_ID;
  const secret = process.env.RTZR_CLIENT_SECRET;
  if (!id || !secret) {
    throw new TranscriptionError(
      "리턴제로 API 키가 설정되어 있지 않습니다. .env.local에 RTZR_CLIENT_ID와 RTZR_CLIENT_SECRET을 넣고 앱을 다시 시작해 주세요.",
    );
  }
  return { id, secret };
}

/** Fetches a token (valid 6 hours), reusing it until 10 minutes before it expires. */
async function getToken(force = false): Promise<string> {
  if (!force && token && token.expiresAtMs - Date.now() > 10 * 60_000) return token.value;
  const { id, secret } = credentials();
  const res = await call(`${API}/v1/authenticate`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: id, client_secret: secret }),
  });
  if (res.status === 401 || res.status === 400) {
    throw new TranscriptionError("리턴제로 API 키가 올바르지 않습니다. .env.local의 RTZR_CLIENT_ID / RTZR_CLIENT_SECRET을 확인해 주세요.");
  }
  if (!res.ok) throw await apiError(res);
  const body = (await res.json()) as { access_token: string; expire_at?: number };
  // expire_at looks like epoch seconds, but the docs don't say; fall back to the documented 6 hours.
  const fromApi = typeof body.expire_at === "number" ? body.expire_at * 1000 : NaN;
  const expiresAtMs =
    Number.isFinite(fromApi) && fromApi > Date.now() ? fromApi : Date.now() + 6 * 60 * 60_000;
  token = { value: body.access_token, expiresAtMs };
  return token.value;
}

async function call(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch {
    throw new TranscriptionError("리턴제로 서버에 연결하지 못했습니다. 인터넷 연결을 확인한 뒤 다시 변환해 주세요.");
  }
}

/** Calls the API with the bearer token, re-authenticating once on 401. */
async function authed(url: string, init: RequestInit = {}): Promise<Response> {
  const send = async (t: string) =>
    call(url, { ...init, headers: { ...init.headers, Authorization: `Bearer ${t}`, accept: "application/json" } });
  let res = await send(await getToken());
  if (res.status === 401) res = await send(await getToken(true));
  return res;
}

const ERROR_MESSAGES: Record<string, string> = {
  H0010: "지원하지 않는 파일 형식입니다. m4a, mp3, wav, flac, amr, mp4 파일을 올려 주세요.",
  H0005: "파일이 너무 큽니다.",
  H0006: "녹음이 너무 깁니다 (최대 4시간).",
  A0001: "리턴제로 사용량 한도를 넘었습니다. 콘솔에서 사용량을 확인해 주세요.",
  A0002: "리턴제로 동시 처리 한도를 넘었습니다. 잠시 후 다시 변환해 주세요.",
  A0003: "리턴제로 요청이 너무 많습니다. 잠시 후 다시 변환해 주세요.",
  H0007: "변환 결과가 만료되었습니다 (3일 보관). 다시 변환해 주세요.",
};

async function apiError(res: Response): Promise<TranscriptionError> {
  let code = "";
  try {
    code = ((await res.json()) as { code?: string }).code ?? "";
  } catch {}
  return new TranscriptionError(
    ERROR_MESSAGES[code] ?? `리턴제로 API 오류(${res.status}${code ? ` ${code}` : ""})가 났습니다. 잠시 후 다시 변환해 주세요.`,
  );
}

type JobResult =
  | { status: "transcribing" }
  | { status: "completed"; results: { utterances: { msg: string }[] } }
  | { status: "failed"; error?: { code?: string; message?: string } };

export const rtzrTranscriber: Transcriber = async ({ filePath, fileName, mimeType, keywords }) => {
  credentials();
  const bytes = await fs.readFile(filePath);

  const form = new FormData();
  form.append("file", new Blob([bytes], { type: mimeType }), fileName);
  form.append(
    "config",
    JSON.stringify({
      model_name: "sommers",
      language: "ko",
      use_diarization: false, // one speaker: a memo recorded alone after the meeting
      use_itn: true,
      use_disfluency_filter: true,
      use_profanity_filter: false,
      use_paragraph_splitter: true,
      keywords: rtzrKeywords(keywords),
    }),
  );

  const submitted = await authed(`${API}/v1/transcribe`, { method: "POST", body: form });
  if (!submitted.ok) throw await apiError(submitted);
  const { id } = (await submitted.json()) as { id: string };

  const deadline = Date.now() + MAX_WAIT_MS;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
    const res = await authed(`${API}/v1/transcribe/${encodeURIComponent(id)}`);
    if (res.status === 429) continue; // polled too fast; wait and retry
    if (!res.ok) throw await apiError(res);
    const job = (await res.json()) as JobResult;
    if (job.status === "completed") {
      const text = job.results.utterances.map((u) => u.msg.trim()).filter(Boolean).join("\n");
      if (!text) throw new TranscriptionError("녹음에서 말소리를 찾지 못했습니다. 파일을 확인해 주세요.");
      return text;
    }
    if (job.status === "failed") {
      throw new TranscriptionError(
        `리턴제로 변환에 실패했습니다${job.error?.code ? ` (${job.error.code})` : ""}. 다시 변환해 주세요.`,
      );
    }
  }
  throw new TranscriptionError("변환이 15분 넘게 끝나지 않았습니다. 잠시 후 다시 변환해 주세요.");
};
