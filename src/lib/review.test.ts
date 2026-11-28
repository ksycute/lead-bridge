import { beforeEach, describe, expect, it } from "vitest";
import { openDb, type Db } from "@/db/client";
import type { Person } from "@/db/schema";
import type { NoteAnalyzer, RawProposal } from "./ai/analyzer";
import { listFollowUps } from "./follow-ups";
import { createNote, listNotes } from "./notes";
import { createPerson, getPerson, type PersonInput } from "./people";
import {
  analyzeNote,
  applyReview,
  normalizeProposal,
  parseReviewForm,
  skipReview,
  updateNoteBody,
} from "./review";

const base: PersonInput = {
  name: "김철수",
  company: "에이비씨",
  title: null,
  phone: null,
  email: null,
  firstMetPlace: null,
  firstMetDate: null,
  relationshipTypes: ["partner"],
  tags: ["골프"],
};

function form(entries: [string, string][]): FormData {
  const fd = new FormData();
  for (const [k, v] of entries) fd.append(k, v);
  return fd;
}

const raw = (overrides: Partial<RawProposal> = {}): RawProposal => ({
  summary: "  반도체 투자 이야기를 나눔.  ",
  fieldChanges: [],
  relationshipTypes: [],
  tags: [],
  followUps: [],
  ...overrides,
});

describe("normalizeProposal", () => {
  const person = { ...base, id: 1 } as Person;

  it("keeps real changes and trims values", () => {
    const p = normalizeProposal(
      person,
      raw({
        fieldChanges: [
          { field: "company", value: " 디이에프 ", reason: "이직했다고 함" },
          { field: "title", value: "대표", reason: "명함" },
        ],
      }),
    );
    expect(p.summary).toBe("반도체 투자 이야기를 나눔.");
    expect(p.fieldChanges).toEqual([
      { field: "company", value: "디이에프", reason: "이직했다고 함" },
      { field: "title", value: "대표", reason: "명함" },
    ]);
  });

  it("drops changes equal to the current value, blank values, bad emails/dates and repeats", () => {
    const p = normalizeProposal(
      person,
      raw({
        fieldChanges: [
          { field: "company", value: "에이비씨", reason: "same" },
          { field: "title", value: "  ", reason: "blank" },
          { field: "email", value: "not-email", reason: "bad" },
          { field: "firstMetDate", value: "어제", reason: "bad" },
          { field: "phone", value: "010-1111-2222", reason: "first" },
          { field: "phone", value: "010-3333-4444", reason: "second" },
        ],
      }),
    );
    expect(p.fieldChanges.map((c) => c.value)).toEqual(["010-1111-2222"]);
  });

  it("drops relationship types and tags the person already has, and dedupes", () => {
    const p = normalizeProposal(
      person,
      raw({
        relationshipTypes: ["partner", "investor", "investor"],
        tags: ["골프", " #반도체 ", "반도체", "", "술 안 마심"],
      }),
    );
    expect(p.relationshipTypes).toEqual(["investor"]);
    expect(p.tags).toEqual(["반도체", "술 안 마심"]);
  });
});

describe("normalizeProposal follow-ups", () => {
  it("trims, drops blanks and duplicates, caps the count", () => {
    const person = { ...base, id: 1 } as Person;
    const p = normalizeProposal(
      person,
      raw({ followUps: [" 자료 보내기 ", "", "자료 보내기", ...Array.from({ length: 12 }, (_, i) => `일 ${i}`)] }),
    );
    expect(p.followUps?.[0]).toBe("자료 보내기");
    expect(p.followUps).toHaveLength(10);
  });
});

describe("parseReviewForm", () => {
  const proposal = {
    summary: "요약",
    fieldChanges: [
      { field: "company" as const, value: "디이에프", reason: "" },
      { field: "title" as const, value: "대표", reason: "" },
    ],
    relationshipTypes: ["investor" as const],
    tags: ["반도체", "술 안 마심"],
    followUps: ["자료 보내기", "B 대표 소개"],
  };

  it("takes only checked items, with edited values", () => {
    const decision = parseReviewForm(
      form([
        ["summary", " 수정한 요약 "],
        ["apply_field", "company"],
        ["value_company", "디이에프 코리아"],
        ["value_title", "대표"], // unchecked -> ignored
        ["tag", "반도체"],
      ]),
      proposal,
    );
    expect(decision).toEqual({
      summary: "수정한 요약",
      fields: { company: "디이에프 코리아" },
      relationshipTypes: [],
      tags: ["반도체"],
      followUps: [],
    });
  });

  it("takes checked follow-ups with edited text, ignoring blanks and unknown indexes", () => {
    const decision = parseReviewForm(
      form([
        ["apply_followup", "0"],
        ["followup_0", " 투자 자료 보내기 "],
        ["followup_1", "B 대표 소개"], // unchecked
        ["apply_followup", "5"],
        ["followup_5", "끼워 넣은 할 일"],
      ]),
      proposal,
    );
    expect(decision.followUps).toEqual(["투자 자료 보내기"]);
  });

  it("ignores items that weren't proposed and blank edited values", () => {
    const decision = parseReviewForm(
      form([
        ["summary", "요약"],
        ["apply_field", "email"],
        ["value_email", "x@y.com"],
        ["apply_field", "title"],
        ["value_title", "   "],
        ["relationshipType", "investor"],
        ["relationshipType", "customer"],
        ["tag", "해킹"],
      ]),
      proposal,
    );
    expect(decision.fields).toEqual({});
    expect(decision.relationshipTypes).toEqual(["investor"]);
    expect(decision.tags).toEqual([]);
  });
});

describe("analysis and review flow", () => {
  let db: Db;
  let personId: number;
  let noteId: number;

  beforeEach(() => {
    db = openDb(":memory:");
    personId = createPerson(db, base).id;
    noteId = createNote(db, personId, { metOn: "2026-11-20", body: "디이에프로 이직. 반도체 투자 검토 중." })!.id;
  });

  const fake =
    (result: RawProposal): NoteAnalyzer =>
    async () =>
      result;

  it("new notes start pending", () => {
    expect(listNotes(db, personId)[0].analysisStatus).toBe("pending");
  });

  it("stores a cleaned proposal and marks the note ready", async () => {
    await analyzeNote(
      db,
      noteId,
      fake(raw({ tags: ["골프", "반도체"], relationshipTypes: ["investor"] })),
    );
    const note = listNotes(db, personId)[0];
    expect(note.analysisStatus).toBe("ready");
    expect(note.proposal).toEqual({
      summary: "반도체 투자 이야기를 나눔.",
      fieldChanges: [],
      relationshipTypes: ["investor"],
      tags: ["반도체"],
      followUps: [],
    });
  });

  it("passes the person and note to the analyzer", async () => {
    let seen: Parameters<NoteAnalyzer>[0] | undefined;
    await analyzeNote(db, noteId, async (input) => {
      seen = input;
      return raw();
    });
    expect(seen?.person.name).toBe("김철수");
    expect(seen?.note).toEqual({ metOn: "2026-11-20", body: "디이에프로 이직. 반도체 투자 검토 중." });
  });

  it("marks the note failed with a message when the analyzer throws, keeping the note", async () => {
    await analyzeNote(db, noteId, async () => {
      throw new Error("boom");
    });
    const note = listNotes(db, personId)[0];
    expect(note.analysisStatus).toBe("failed");
    expect(note.analysisError).toContain("boom");
    expect(note.body).toContain("디이에프");
  });

  it("applies only approved changes to the profile", async () => {
    await analyzeNote(
      db,
      noteId,
      fake(
        raw({
          fieldChanges: [
            { field: "company", value: "디이에프", reason: "" },
            { field: "title", value: "대표", reason: "" },
          ],
          relationshipTypes: ["investor"],
          tags: ["반도체", "술 안 마심"],
          followUps: ["투자 자료 보내기", "B 대표 소개"],
        }),
      ),
    );
    const note = listNotes(db, personId)[0];
    const decision = parseReviewForm(
      form([
        ["summary", "디이에프로 옮겨 반도체 투자를 검토 중."],
        ["apply_field", "company"],
        ["value_company", "디이에프"],
        ["relationshipType", "investor"],
        ["tag", "반도체"],
        ["apply_followup", "1"],
        ["followup_1", "B 대표 소개해 주기"],
      ]),
      note.proposal!,
    );
    expect(applyReview(db, noteId, decision)).toBe(true);
    expect(listFollowUps(db, personId).map((f) => [f.text, f.noteId])).toEqual([["B 대표 소개해 주기", noteId]]);

    const person = getPerson(db, personId)!;
    expect(person.company).toBe("디이에프");
    expect(person.title).toBeNull(); // rejected
    expect(person.relationshipTypes).toEqual(["investor", "partner"]);
    expect(person.tags).toEqual(["골프", "반도체"]); // "술 안 마심" rejected

    const applied = listNotes(db, personId)[0];
    expect(applied.analysisStatus).toBe("applied");
    expect(applied.summary).toBe("디이에프로 옮겨 반도체 투자를 검토 중.");
    expect(applied.proposal).toBeNull();
    expect(applied.body).toContain("디이에프"); // original kept
  });

  it("won't apply a note that isn't ready", () => {
    expect(
      applyReview(db, noteId, { summary: "x", fields: { company: "z" }, relationshipTypes: [], tags: [], followUps: [] }),
    ).toBe(false);
    expect(getPerson(db, personId)!.company).toBe("에이비씨");
  });

  it("skipping keeps the profile unchanged", async () => {
    await analyzeNote(db, noteId, fake(raw({ tags: ["반도체"] })));
    expect(skipReview(db, noteId)).toBe(true);
    expect(getPerson(db, personId)!.tags).toEqual(["골프"]);
    expect(listNotes(db, personId)[0].analysisStatus).toBe("skipped");
  });

  it("editing the body of an unreviewed note is allowed; of an applied one is not", async () => {
    expect(updateNoteBody(db, noteId, "고친 내용")).toBe(true);
    expect(listNotes(db, personId)[0].body).toBe("고친 내용");
    await analyzeNote(db, noteId, fake(raw()));
    applyReview(db, noteId, { summary: "s", fields: {}, relationshipTypes: [], tags: [], followUps: [] });
    expect(updateNoteBody(db, noteId, "또 고침")).toBe(false);
  });
});
