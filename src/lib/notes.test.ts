import { count } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { openDb, type Db } from "@/db/client";
import { notes } from "@/db/schema";
import { createNote, formatMetOn, listNotes, parseNoteForm, todayInSeoul } from "./notes";
import { createPerson, deletePerson, type PersonInput } from "./people";

function form(entries: [string, string][]): FormData {
  const fd = new FormData();
  for (const [k, v] of entries) fd.append(k, v);
  return fd;
}

const person: PersonInput = {
  name: "김철수",
  company: null,
  title: null,
  phone: null,
  email: null,
  firstMetPlace: null,
  firstMetDate: null,
  relationshipTypes: [],
  tags: [],
};

describe("parseNoteForm", () => {
  it("accepts a date and body, trimming the body but keeping inner line breaks", () => {
    expect(
      parseNoteForm(form([["metOn", "2026-11-20"], ["body", "  골프 좋아함\n\n다음 주 자료 보내기  "]])),
    ).toEqual({ ok: true, data: { metOn: "2026-11-20", body: "골프 좋아함\n\n다음 주 자료 보내기" } });
  });

  it("normalizes CRLF line breaks from browser form submissions", () => {
    const result = parseNoteForm(form([["metOn", "2026-11-20"], ["body", "첫 줄\r\n둘째 줄\r셋째 줄"]]));
    expect(result.ok && result.data.body).toBe("첫 줄\n둘째 줄\n셋째 줄");
  });

  it("requires a body", () => {
    const result = parseNoteForm(form([["metOn", "2026-11-20"], ["body", "   "]]));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors)).toEqual(["body"]);
  });

  it("requires a real calendar date", () => {
    for (const metOn of ["", "11/20", "2026-02-30", "2026-13-01"]) {
      const result = parseNoteForm(form([["metOn", metOn], ["body", "내용"]]));
      expect(result.ok, metOn).toBe(false);
      if (!result.ok) expect(Object.keys(result.errors)).toEqual(["metOn"]);
    }
  });
});

describe("dates", () => {
  it("gives today's date in Korea", () => {
    // 2026-11-28 20:00 UTC is already 2026-11-29 in Seoul.
    expect(todayInSeoul(new Date("2026-11-28T20:00:00Z"))).toBe("2026-11-29");
    expect(todayInSeoul(new Date("2026-11-28T10:00:00Z"))).toBe("2026-11-28");
  });

  it("formats a meeting date in Korean with the weekday", () => {
    expect(formatMetOn("2026-11-20")).toBe("2026년 11월 20일 금요일");
  });
});

describe("notes store", () => {
  let db: Db;
  let personId: number;
  beforeEach(() => {
    db = openDb(":memory:");
    personId = createPerson(db, person).id;
  });

  it("lists a person's notes newest meeting first, then newest written first", () => {
    createNote(db, personId, { metOn: "2026-11-01", body: "첫 만남" });
    createNote(db, personId, { metOn: "2026-11-20", body: "두 번째 (오전)" });
    createNote(db, personId, { metOn: "2026-11-20", body: "두 번째 (오후)" });
    createNote(db, personId, { metOn: "2026-11-10", body: "중간" });
    expect(listNotes(db, personId).map((n) => n.body)).toEqual([
      "두 번째 (오후)",
      "두 번째 (오전)",
      "중간",
      "첫 만남",
    ]);
  });

  it("only lists notes for that person", () => {
    const other = createPerson(db, { ...person, name: "홍길동" }).id;
    createNote(db, personId, { metOn: "2026-11-01", body: "철수 기록" });
    createNote(db, other, { metOn: "2026-11-01", body: "길동 기록" });
    expect(listNotes(db, personId).map((n) => n.body)).toEqual(["철수 기록"]);
  });

  it("returns undefined when the person doesn't exist", () => {
    expect(createNote(db, 999, { metOn: "2026-11-01", body: "x" })).toBeUndefined();
  });

  it("deletes a person's notes along with the person", () => {
    createNote(db, personId, { metOn: "2026-11-01", body: "기록" });
    deletePerson(db, personId);
    expect(listNotes(db, personId)).toEqual([]);
    expect(db.select({ n: count() }).from(notes).get()?.n).toBe(0);
  });
});
