import { beforeEach, describe, expect, it } from "vitest";
import { openDb, type Db } from "@/db/client";
import type { ProfileSummarizer, SummarizeInput } from "./ai/analyzer";
import { addFollowUp, listFollowUps } from "./follow-ups";
import { createNote, deleteNote, listNotes, parseNoteEditForm, updateNote } from "./notes";
import { createPerson, getPerson, type PersonInput } from "./people";
import { refreshProfileSummary } from "./profile-summary";
import { analyzeNote, applyReview } from "./review";

const base: PersonInput = {
  name: "김철수",
  company: "에이비씨",
  title: null,
  phone: null,
  email: null,
  firstMetPlace: null,
  firstMetDate: null,
  relationshipTypes: [],
  tags: ["골프"],
};

function form(entries: [string, string][]): FormData {
  const fd = new FormData();
  for (const [k, v] of entries) fd.append(k, v);
  return fd;
}

/** Records what it was given and returns a summary naming the latest memo. */
function recordingSummarizer() {
  const calls: SummarizeInput[] = [];
  const summarizer: ProfileSummarizer = async (input) => {
    calls.push(input);
    return `요약: ${input.notes.map((n) => n.body).join(" / ")}`;
  };
  return { calls, summarizer };
}

const failing: ProfileSummarizer = async () => {
  throw new Error("down");
};

describe("refreshProfileSummary", () => {
  let db: Db;
  let personId: number;

  beforeEach(() => {
    db = openDb(":memory:");
    personId = createPerson(db, base).id;
  });

  it("summarizes all notes, newest first, including reviewed summaries", async () => {
    createNote(db, personId, { metOn: "2026-11-01", body: "첫 만남" });
    const second = createNote(db, personId, { metOn: "2026-11-20", body: "두 번째" })!;
    await analyzeNote(db, second.id, async () => ({
      summary: "",
      fieldChanges: [],
      relationshipTypes: [],
      tags: [],
      followUps: [],
    }));
    applyReview(db, second.id, { summary: "검토 요약", fields: {}, relationshipTypes: [], tags: [], followUps: [] });

    const { calls, summarizer } = recordingSummarizer();
    await refreshProfileSummary(db, personId, summarizer);

    expect(calls[0].person.name).toBe("김철수");
    expect(calls[0].notes).toEqual([
      { metOn: "2026-11-20", body: "두 번째", summary: "검토 요약" },
      { metOn: "2026-11-01", body: "첫 만남", summary: null },
    ]);
    const person = getPerson(db, personId)!;
    expect(person.summary).toBe("요약: 두 번째 / 첫 만남");
    expect(person.summaryUpdatedAt).not.toBeNull();
    expect(person.summaryError).toBeNull();
  });

  it("keeps the previous summary and records the error when the summarizer fails", async () => {
    createNote(db, personId, { metOn: "2026-11-01", body: "첫 만남" });
    await refreshProfileSummary(db, personId, recordingSummarizer().summarizer);
    await refreshProfileSummary(db, personId, failing);
    const person = getPerson(db, personId)!;
    expect(person.summary).toBe("요약: 첫 만남");
    expect(person.summaryError).toContain("down");

    await refreshProfileSummary(db, personId, recordingSummarizer().summarizer);
    expect(getPerson(db, personId)!.summaryError).toBeNull();
  });

  it("clears the summary without calling AI when no notes are left", async () => {
    const note = createNote(db, personId, { metOn: "2026-11-01", body: "첫 만남" })!;
    await refreshProfileSummary(db, personId, recordingSummarizer().summarizer);
    deleteNote(db, personId, note.id);
    const { calls, summarizer } = recordingSummarizer();
    await refreshProfileSummary(db, personId, summarizer);
    expect(calls).toHaveLength(0);
    expect(getPerson(db, personId)!.summary).toBeNull();
  });
});

describe("editing and deleting notes", () => {
  let db: Db;
  let personId: number;
  let noteId: number;

  beforeEach(async () => {
    db = openDb(":memory:");
    personId = createPerson(db, base).id;
    noteId = createNote(db, personId, { metOn: "2026-11-20", body: "디이에프로 이직" })!.id;
    await analyzeNote(db, noteId, async () => ({
      summary: "",
      fieldChanges: [{ field: "company", value: "디이에프", reason: "" }],
      relationshipTypes: [],
      tags: ["반도체"],
      followUps: [],
    }));
    applyReview(db, noteId, {
      summary: "이직 소식",
      fields: { company: "디이에프" },
      relationshipTypes: [],
      tags: ["반도체"],
      followUps: [],
    });
  });

  it("parses the edit form, with an optional summary", () => {
    expect(parseNoteEditForm(form([["metOn", "2026-11-21"], ["body", "고친 메모"], ["summary", "  "]]))).toEqual({
      ok: true,
      data: { metOn: "2026-11-21", body: "고친 메모", summary: null },
    });
    const bad = parseNoteEditForm(form([["metOn", "x"], ["body", ""]]));
    expect(bad.ok).toBe(false);
  });

  it("edits a reviewed note without touching profile values", () => {
    expect(updateNote(db, personId, noteId, { metOn: "2026-11-21", body: "고친 메모", summary: "고친 요약" })).toBe(true);
    const note = listNotes(db, personId)[0];
    expect([note.metOn, note.body, note.summary]).toEqual(["2026-11-21", "고친 메모", "고친 요약"]);
    const person = getPerson(db, personId)!;
    expect(person.company).toBe("디이에프");
    expect(person.tags).toEqual(["골프", "반도체"]);
  });

  it("won't edit through another person's id or a note still under review", () => {
    const other = createPerson(db, { ...base, name: "홍길동" }).id;
    expect(updateNote(db, other, noteId, { metOn: "2026-11-21", body: "x", summary: null })).toBe(false);
    const pending = createNote(db, personId, { metOn: "2026-11-22", body: "검토 전" })!;
    expect(updateNote(db, personId, pending.id, { metOn: "2026-11-22", body: "x", summary: null })).toBe(false);
  });

  it("deletes a note without touching profile values, keeping its follow-ups", () => {
    addFollowUp(db, personId, "자료 보내기", noteId);
    expect(deleteNote(db, personId, noteId)).toBe(true);
    expect(listNotes(db, personId)).toEqual([]);
    expect(getPerson(db, personId)!.company).toBe("디이에프");
    expect(listFollowUps(db, personId).map((f) => [f.text, f.noteId])).toEqual([["자료 보내기", null]]);
    expect(deleteNote(db, personId, noteId)).toBe(false);
  });
});
