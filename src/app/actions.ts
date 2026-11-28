"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { getAnalyzer } from "@/lib/ai/analyzer";
import {
  addFollowUp,
  deleteFollowUp,
  getFollowUp,
  parseFollowUpText,
  setFollowUpDone,
} from "@/lib/follow-ups";
import { createNote, parseNoteForm, type NoteFieldErrors } from "@/lib/notes";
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
  const person = createPerson(getDb(), parsed.data);
  revalidatePath("/");
  redirect(`/people/${person.id}`);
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
    applyReview(db, noteId, parseReviewForm(formData, found.note.proposal));
  }
  revalidatePath("/", "layout");
  redirect(`/people/${personId}`);
}

/** Closes the review without changing the profile. */
export async function skipReviewAction(personId: number, noteId: number) {
  const db = getDb();
  if (getNoteForReview(db, personId, noteId)) skipReview(db, noteId);
  revalidatePath(`/people/${personId}`);
  redirect(`/people/${personId}`);
}

export async function deletePersonAction(id: number): Promise<void> {
  deletePerson(getDb(), id);
  revalidatePath("/");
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
  revalidatePath(`/people/${followUp.personId}`);
  revalidatePath("/follow-ups");
}

export async function deleteFollowUpAction(id: number): Promise<void> {
  const db = getDb();
  const followUp = getFollowUp(db, id);
  if (!followUp) return;
  deleteFollowUp(db, id);
  revalidatePath(`/people/${followUp.personId}`);
  revalidatePath("/follow-ups");
}
