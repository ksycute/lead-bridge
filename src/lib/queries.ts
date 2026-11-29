import "server-only";
import { connection } from "next/server";
import { getDb } from "@/db/client";
import { listAllFollowUps, listFollowUps } from "./follow-ups";
import { getAiGroupsMeta, listAiGroups } from "./ai-groups";
import { isBriefingStale } from "./briefing";
import { isDemoData } from "./demo";
import { getKeywords, getSttService } from "./keywords";
import { listNotes } from "./notes";
import { getPerson, listPeople } from "./people";
import { getNoteForReview } from "./review";
import { search } from "./search";
import { listComparisons, listRecordings } from "./stt-compare";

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

export async function fetchSttService() {
  await connection();
  return getSttService(getDb());
}

/** Which speech-to-text services have credentials in the environment (never the values). */
export async function fetchSttKeyStatus() {
  await connection();
  return {
    rtzr: !!(process.env.RTZR_CLIENT_ID && process.env.RTZR_CLIENT_SECRET),
    openai: !!process.env.OPENAI_API_KEY,
  };
}

export async function fetchRecordings() {
  await connection();
  return listRecordings(getDb());
}

export async function fetchComparisons(noteId?: number) {
  await connection();
  return listComparisons(getDb(), noteId);
}

/** Everything the briefing page shows: the person, their briefing state and open follow-ups. */
export async function fetchBriefingView(personId: number) {
  await connection();
  const db = getDb();
  const person = getPerson(db, personId);
  if (!person) return undefined;
  return {
    person,
    hasNotes: listNotes(db, personId).length > 0,
    stale: isBriefingStale(db, person),
    followUps: listFollowUps(db, personId),
  };
}

export async function fetchAiGroups() {
  await connection();
  const db = getDb();
  return { groups: listAiGroups(db), meta: getAiGroupsMeta(db) };
}

export async function fetchSearch(q: string) {
  await connection();
  return search(getDb(), q);
}

export async function fetchIsDemoData() {
  await connection();
  return isDemoData(getDb());
}
