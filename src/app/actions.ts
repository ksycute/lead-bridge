"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import type { SttVerdict } from "@/db/schema";
import {
  AnalysisError,
  getAnalyzer,
  getBriefer,
  getCardReader,
  getGrouper,
  getSummarizer,
} from "@/lib/ai/analyzer";
import {
  cardExists,
  checkCardUpload,
  findPossibleDuplicates,
  normalizeCard,
  prepareCardImage,
  removeCardImage,
  saveCardImage,
  type CardFields,
} from "@/lib/cards";
import { rebuildAiGroups } from "@/lib/ai-groups";
import { prepareBriefing } from "@/lib/briefing";
import { getTranscriber } from "@/lib/ai/transcriber";
import { checkAudioUpload, removeRecordings, saveRecording } from "@/lib/audio";
import { getKeywords, getSttService, parseKeywords, setKeywords, setSttService } from "@/lib/keywords";
import { compareTranscribers, setVerdict } from "@/lib/stt-compare";
import {
  attachRecording,
  createAudioNote,
  recordingsOfPerson,
  transcribeNote,
} from "@/lib/transcription";
import { isIsoDate } from "@/lib/validate";
import {
  addFollowUp,
  deleteFollowUp,
  getFollowUp,
  parseFollowUpText,
  setFollowUpDone,
} from "@/lib/follow-ups";
import {
  createNote,
  deleteNote,
  parseNoteEditForm,
  parseNoteForm,
  updateNote,
  type NoteFieldErrors,
} from "@/lib/notes";
import { refreshProfileSummary } from "@/lib/profile-summary";
import {
  analyzeNote,
  applyReview,
  getNoteForReview,
  parseReviewForm,
  skipReview,
  updateNoteBody,
} from "@/lib/review";
import {
  createPerson,
  deletePerson,
  getPerson,
  parsePersonForm,
  updatePerson,
  type FieldErrors,
} from "@/lib/people";

export type PersonFormState = {
  errors?: FieldErrors;
  /** What the user typed, so the form can be refilled after a validation error. */
  values?: {
    text: Record<string, string>;
    relationshipTypes: string[];
  };
  attempt: number;
};

function echo(formData: FormData): PersonFormState["values"] {
  const text: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string" && key !== "relationshipTypes" && !key.startsWith("$")) {
      text[key] = value;
    }
  }
  const relationshipTypes = formData
    .getAll("relationshipTypes")
    .filter((v): v is string => typeof v === "string");
  return { text, relationshipTypes };
}

export async function createPersonAction(
  prev: PersonFormState,
  formData: FormData,
): Promise<PersonFormState> {
  const parsed = parsePersonForm(formData);
  if (!parsed.ok) {
    return { errors: parsed.errors, values: echo(formData), attempt: prev.attempt + 1 };
  }
  const data = { ...parsed.data };
  // Only attach a card photo that was really saved by the card scanner.
  if (data.cardImage && !(await cardExists(data.cardImage))) delete data.cardImage;
  const person = createPerson(getDb(), data);
  revalidatePath("/", "layout");
  redirect(`/people/${person.id}`);
}

export type CardScanState = {
  attempt: number;
  error?: string;
  /** Prefill for the new-person form, plus the saved card photo. */
  card?: CardFields & { image: string };
  duplicates?: { id: number; name: string; company: string | null }[];
};

/** Reads an uploaded business card photo and returns values to prefill the new-person form. */
export async function scanCardAction(prev: CardScanState, formData: FormData): Promise<CardScanState> {
  const attempt = prev.attempt + 1;
  const file = formData.get("card");
  const check = checkCardUpload(file);
  if (!check.ok) return { attempt, error: check.error };

  let jpeg: Buffer;
  try {
    jpeg = await prepareCardImage(Buffer.from(await (file as File).arrayBuffer()));
  } catch {
    return { attempt, error: "사진을 열지 못했습니다. 다른 JPG나 PNG 사진으로 다시 올려 주세요." };
  }

  let raw;
  try {
    raw = await (await getCardReader())({ image: jpeg, fileName: (file as File).name });
  } catch (error) {
    const message = error instanceof AnalysisError ? error.message : "명함을 읽는 중 오류가 났습니다.";
    return { attempt, error: `${message} 아래에 직접 입력해 주세요.` };
  }
  if (!raw.isBusinessCard) {
    return { attempt, error: "명함 사진이 아닌 것 같습니다. 명함이 잘 보이게 다시 찍어 올려 주세요." };
  }

  const image = await saveCardImage(jpeg);
  const card = normalizeCard(raw);
  const duplicates = findPossibleDuplicates(getDb(), card).map((p) => ({ id: p.id, name: p.name, company: p.company }));
  return { attempt, card: { ...card, image }, duplicates };
}

export async function updatePersonAction(
  id: number,
  prev: PersonFormState,
  formData: FormData,
): Promise<PersonFormState> {
  const parsed = parsePersonForm(formData);
  if (!parsed.ok) {
    return { errors: parsed.errors, values: echo(formData), attempt: prev.attempt + 1 };
  }
  const person = updatePerson(getDb(), id, parsed.data);
  if (!person) redirect("/");
  revalidatePath("/");
  revalidatePath(`/people/${id}`);
  redirect(`/people/${id}`);
}

export type NoteFormState = {
  errors?: NoteFieldErrors;
  /** What the user typed, so the form can be refilled after a validation error. */
  values?: { metOn: string; body: string };
  /** Bumped after every submit; the form remounts on change (clears it after a save). */
  attempt: number;
};

export async function createNoteAction(
  personId: number,
  prev: NoteFormState,
  formData: FormData,
): Promise<NoteFormState> {
  const parsed = parseNoteForm(formData);
  if (!parsed.ok) {
    const str = (key: string) => {
      const v = formData.get(key);
      return typeof v === "string" ? v : "";
    };
    return {
      errors: parsed.errors,
      values: { metOn: str("metOn"), body: str("body") },
      attempt: prev.attempt + 1,
    };
  }
  const db = getDb();
  const note = createNote(db, personId, parsed.data);
  if (!note) redirect("/");
  // The note is saved before analysis, so a failed analysis never loses it.
  await analyzeNote(db, note.id, await getAnalyzer());
  revalidatePath(`/people/${personId}`);
  redirect(reviewPath(personId, note.id));
}

function reviewPath(personId: number, noteId: number) {
  return `/people/${personId}/notes/${noteId}/review`;
}

export type ReanalyzeState = { error?: string; attempt: number };

/** Saves an edited memo and runs the AI analysis again. */
export async function reanalyzeNoteAction(
  personId: number,
  noteId: number,
  prev: ReanalyzeState,
  formData: FormData,
): Promise<ReanalyzeState> {
  const db = getDb();
  if (!getNoteForReview(db, personId, noteId)) redirect(`/people/${personId}`);
  const raw = formData.get("body");
  const body = typeof raw === "string" ? raw.replace(/\r\n?/g, "\n").trim() : "";
  if (!body) return { error: "기록 내용을 입력해 주세요.", attempt: prev.attempt + 1 };
  if (!updateNoteBody(db, noteId, body)) {
    return { error: "이미 검토를 마친 기록은 다시 분석할 수 없습니다.", attempt: prev.attempt + 1 };
  }
  await analyzeNote(db, noteId, await getAnalyzer());
  revalidatePath(`/people/${personId}`);
  revalidatePath(reviewPath(personId, noteId));
  return { attempt: prev.attempt + 1 };
}

/** Applies the approved suggestions to the profile. */
export async function applyReviewAction(personId: number, noteId: number, formData: FormData) {
  const db = getDb();
  const found = getNoteForReview(db, personId, noteId);
  if (found?.note.analysisStatus === "ready" && found.note.proposal) {
    if (applyReview(db, noteId, parseReviewForm(formData, found.note.proposal))) {
      await refreshProfileSummary(db, personId, await getSummarizer());
    }
  }
  revalidatePath("/", "layout");
  redirect(`/people/${personId}`);
}

/** Closes the review without changing the profile. */
export async function skipReviewAction(personId: number, noteId: number) {
  const db = getDb();
  if (getNoteForReview(db, personId, noteId) && skipReview(db, noteId)) {
    // The memo still counts as a record of this person.
    await refreshProfileSummary(db, personId, await getSummarizer());
  }
  revalidatePath(`/people/${personId}`);
  redirect(`/people/${personId}`);
}

export type NoteEditState = {
  errors?: NoteFieldErrors;
  values?: { metOn: string; body: string; summary: string };
  attempt: number;
};

/** Saves an edited (already reviewed) note, then refreshes the profile summary. */
export async function updateNoteAction(
  personId: number,
  noteId: number,
  prev: NoteEditState,
  formData: FormData,
): Promise<NoteEditState> {
  const parsed = parseNoteEditForm(formData);
  if (!parsed.ok) {
    const str = (key: string) => {
      const v = formData.get(key);
      return typeof v === "string" ? v : "";
    };
    return {
      errors: parsed.errors,
      values: { metOn: str("metOn"), body: str("body"), summary: str("summary") },
      attempt: prev.attempt + 1,
    };
  }
  const db = getDb();
  if (updateNote(db, personId, noteId, parsed.data)) {
    await refreshProfileSummary(db, personId, await getSummarizer());
  }
  revalidatePath(`/people/${personId}`);
  redirect(`/people/${personId}`);
}

/** Deletes a note (any state), then refreshes the profile summary. */
export async function deleteNoteAction(personId: number, noteId: number): Promise<void> {
  const db = getDb();
  const audioFile = getNoteForReview(db, personId, noteId)?.note.audioFile ?? null;
  if (deleteNote(db, personId, noteId)) {
    await removeRecordings([audioFile]);
    await refreshProfileSummary(db, personId, await getSummarizer());
  }
  revalidatePath(`/people/${personId}`);
  revalidatePath("/follow-ups");
  redirect(`/people/${personId}`);
}

/** Rebuilds the AI profile summary on demand (e.g. after a failure). */
export async function refreshSummaryAction(personId: number): Promise<void> {
  await refreshProfileSummary(getDb(), personId, await getSummarizer());
  revalidatePath(`/people/${personId}`);
}

export async function deletePersonAction(id: number): Promise<void> {
  const db = getDb();
  const recordings = recordingsOfPerson(db, id);
  const card = getPerson(db, id)?.cardImage ?? null;
  if (deletePerson(db, id)) {
    await removeRecordings(recordings);
    await removeCardImage(card);
  }
  revalidatePath("/", "layout");
  redirect("/");
}

export type AddFollowUpState = { error?: string; attempt: number };

export async function addFollowUpAction(
  personId: number,
  prev: AddFollowUpState,
  formData: FormData,
): Promise<AddFollowUpState> {
  const text = parseFollowUpText(formData.get("text"));
  if (!text) return { error: "할 일을 200자 이내로 입력해 주세요.", attempt: prev.attempt + 1 };
  if (!addFollowUp(getDb(), personId, text)) redirect("/");
  revalidatePath(`/people/${personId}`);
  revalidatePath("/follow-ups");
  return { attempt: prev.attempt + 1 };
}

export async function setFollowUpDoneAction(id: number, done: boolean): Promise<void> {
  const db = getDb();
  const followUp = getFollowUp(db, id);
  if (!followUp) return;
  setFollowUpDone(db, id, done);
  revalidatePath(`/people/${followUp.personId}`, "layout");
  revalidatePath("/follow-ups");
}

export async function deleteFollowUpAction(id: number): Promise<void> {
  const db = getDb();
  const followUp = getFollowUp(db, id);
  if (!followUp) return;
  deleteFollowUp(db, id);
  revalidatePath(`/people/${followUp.personId}`, "layout");
  revalidatePath("/follow-ups");
}

export type AudioUploadState = { error?: string; attempt: number };

/**
 * Saves an uploaded recording as a new note, converts it to text and analyzes
 * it, then opens the review page. The note and file are kept even if
 * conversion or analysis fails.
 */
export async function uploadAudioNoteAction(
  personId: number,
  prev: AudioUploadState,
  formData: FormData,
): Promise<AudioUploadState> {
  const fail = (error: string) => ({ error, attempt: prev.attempt + 1 });
  const metOn = formData.get("metOn");
  if (typeof metOn !== "string" || !isIsoDate(metOn)) return fail("만난 날짜를 입력해 주세요.");
  const file = formData.get("audio");
  const check = checkAudioUpload(file);
  if (!check.ok) return fail(check.error);

  const db = getDb();
  const note = createAudioNote(db, personId, metOn);
  if (!note) redirect("/");
  try {
    const name = await saveRecording(note.id, file as File, check.ext);
    attachRecording(db, note.id, name, check.mimeType);
  } catch {
    deleteNote(db, personId, note.id);
    return fail("녹음 파일을 저장하지 못했습니다. 디스크 공간을 확인한 뒤 다시 올려 주세요.");
  }

  if (await transcribeNote(db, note.id, await getTranscriber(getSttService(db)), getKeywords(db))) {
    await analyzeNote(db, note.id, await getAnalyzer());
  }
  revalidatePath(`/people/${personId}`);
  redirect(reviewPath(personId, note.id));
}

/** Retries speech-to-text for a recording, then analyzes the new text. */
export async function retranscribeNoteAction(personId: number, noteId: number): Promise<void> {
  const db = getDb();
  const found = getNoteForReview(db, personId, noteId);
  const closed = found?.note.analysisStatus === "applied" || found?.note.analysisStatus === "skipped";
  if (found?.note.audioFile && !closed) {
    if (await transcribeNote(db, noteId, await getTranscriber(getSttService(db)), getKeywords(db))) {
      await analyzeNote(db, noteId, await getAnalyzer());
    }
  }
  revalidatePath(`/people/${personId}`);
  revalidatePath(reviewPath(personId, noteId));
}

export type KeywordsState = { saved?: boolean; tooLong?: string[]; overLimit?: boolean; attempt: number };

export async function saveKeywordsAction(prev: KeywordsState, formData: FormData): Promise<KeywordsState> {
  const raw = formData.get("keywords");
  const parsed = parseKeywords(typeof raw === "string" ? raw : "");
  setKeywords(getDb(), parsed.keywords);
  revalidatePath("/settings");
  return { saved: true, tooLong: parsed.tooLong, overLimit: parsed.overLimit, attempt: prev.attempt + 1 };
}

/** Picks the speech-to-text service used for new uploads. */
export async function setSttServiceAction(formData: FormData): Promise<void> {
  const service = formData.get("service");
  if (service === "rtzr" || service === "openai") setSttService(getDb(), service);
  revalidatePath("/settings", "layout");
}

/** Runs a recording through both services side by side (the note itself is not changed). */
export async function compareRecordingAction(noteId: number): Promise<void> {
  const db = getDb();
  const [rtzr, openai] = await Promise.all([getTranscriber("rtzr"), getTranscriber("openai")]);
  await compareTranscribers(db, noteId, { rtzr, openai }, getKeywords(db));
  revalidatePath("/settings/compare");
}

export async function setVerdictAction(comparisonId: number, verdict: SttVerdict | null): Promise<void> {
  setVerdict(getDb(), comparisonId, verdict);
  revalidatePath("/settings/compare");
}

/** "미팅 준비": makes a briefing if there's no up-to-date one, then opens it. */
export async function prepareBriefingAction(personId: number): Promise<void> {
  const result = await prepareBriefing(getDb(), personId, await getBriefer());
  if (result === "no-person") redirect("/");
  redirect(`/people/${personId}/briefing`);
}

/** Remakes the briefing even if the records haven't changed. */
export async function remakeBriefingAction(personId: number): Promise<void> {
  await prepareBriefing(getDb(), personId, await getBriefer(), { force: true });
  revalidatePath(`/people/${personId}/briefing`);
}

/** Rebuilds the AI industry / interest groups from everyone's profile. */
export async function rebuildAiGroupsAction(): Promise<void> {
  await rebuildAiGroups(getDb(), await getGrouper());
  revalidatePath("/groups", "layout");
}
