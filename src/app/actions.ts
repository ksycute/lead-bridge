"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { createNote, parseNoteForm, type NoteFieldErrors } from "@/lib/notes";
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
  const note = createNote(getDb(), personId, parsed.data);
  if (!note) redirect("/");
  revalidatePath(`/people/${personId}`);
  return { attempt: prev.attempt + 1 };
}

export async function deletePersonAction(id: number): Promise<void> {
  deletePerson(getDb(), id);
  revalidatePath("/");
  redirect("/");
}
