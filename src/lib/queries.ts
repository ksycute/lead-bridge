import "server-only";
import { connection } from "next/server";
import { getDb } from "@/db/client";
import { listAllFollowUps, listFollowUps } from "./follow-ups";
import { getKeywords } from "./keywords";
import { listNotes } from "./notes";
import { getPerson, listPeople } from "./people";
import { getNoteForReview } from "./review";

// better-sqlite3 is synchronous, so without connection() these reads would run
// once at build time and be frozen into the prerendered page.

export async function fetchPeople() {
  await connection();
  return listPeople(getDb());
}

export async function fetchPerson(id: number) {
  await connection();
  return getPerson(getDb(), id);
}

export async function fetchNotes(personId: number) {
  await connection();
  return listNotes(getDb(), personId);
}

export async function fetchNoteForReview(personId: number, noteId: number) {
  await connection();
  return getNoteForReview(getDb(), personId, noteId);
}

export async function fetchFollowUps(personId: number) {
  await connection();
  return listFollowUps(getDb(), personId, { includeDone: true });
}

export async function fetchAllFollowUps(includeDone: boolean) {
  await connection();
  return listAllFollowUps(getDb(), { includeDone });
}

export async function fetchKeywords() {
  await connection();
  return getKeywords(getDb());
}
