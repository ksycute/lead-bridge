import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { openDb, type Db } from "@/db/client";
import { notes } from "@/db/schema";
import {
  addFollowUp,
  deleteFollowUp,
  listAllFollowUps,
  listFollowUps,
  parseFollowUpText,
  setFollowUpDone,
} from "./follow-ups";
import { createNote } from "./notes";
import { createPerson, deletePerson, type PersonInput } from "./people";

const base: PersonInput = {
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

describe("parseFollowUpText", () => {
  it("trims and collapses line breaks, rejects blank and overly long text", () => {
    expect(parseFollowUpText("  자료 보내기\n다음 주  ")).toBe("자료 보내기 다음 주");
    expect(parseFollowUpText("   ")).toBeNull();
    expect(parseFollowUpText(null)).toBeNull();
    expect(parseFollowUpText("가".repeat(201))).toBeNull();
  });
});

describe("follow-ups store", () => {
  let db: Db;
  let kim: number;
  let hong: number;

  beforeEach(() => {
    db = openDb(":memory:");
    kim = createPerson(db, base).id;
    hong = createPerson(db, { ...base, name: "홍길동" }).id;
  });

  it("adds by hand and lists open items oldest first", () => {
    addFollowUp(db, kim, "자료 보내기");
    addFollowUp(db, kim, "B 대표 소개해 주기");
    expect(listFollowUps(db, kim).map((f) => f.text)).toEqual(["자료 보내기", "B 대표 소개해 주기"]);
  });

  it("returns undefined when the person doesn't exist", () => {
    expect(addFollowUp(db, 999, "x")).toBeUndefined();
  });

  it("can link to the note it came from", () => {
    const note = createNote(db, kim, { metOn: "2026-11-20", body: "메모" })!;
    const f = addFollowUp(db, kim, "자료 보내기", note.id)!;
    expect(f.noteId).toBe(note.id);
  });

  it("checking off hides an item from the open list and records when", () => {
    const f = addFollowUp(db, kim, "자료 보내기")!;
    expect(setFollowUpDone(db, f.id, true)).toBe(true);
    expect(listFollowUps(db, kim)).toEqual([]);
    const all = listFollowUps(db, kim, { includeDone: true });
    expect(all[0].done).toBe(true);
    expect(all[0].doneAt).not.toBeNull();

    setFollowUpDone(db, f.id, false);
    const reopened = listFollowUps(db, kim)[0];
    expect(reopened.done).toBe(false);
    expect(reopened.doneAt).toBeNull();
  });

  it("deletes", () => {
    const f = addFollowUp(db, kim, "x")!;
    expect(deleteFollowUp(db, f.id)).toBe(true);
    expect(listFollowUps(db, kim, { includeDone: true })).toEqual([]);
    expect(deleteFollowUp(db, f.id)).toBe(false);
  });

  it("lists everyone's open items with the person's name", () => {
    addFollowUp(db, kim, "자료 보내기");
    const done = addFollowUp(db, hong, "끝난 일")!;
    setFollowUpDone(db, done.id, true);
    addFollowUp(db, hong, "점심 약속 잡기");
    expect(listAllFollowUps(db).map((f) => [f.personName, f.text])).toEqual([
      ["김철수", "자료 보내기"],
      ["홍길동", "점심 약속 잡기"],
    ]);
    expect(listAllFollowUps(db, { includeDone: true })).toHaveLength(3);
  });

  it("goes away with the person, but survives its note being deleted", () => {
    const note = createNote(db, kim, { metOn: "2026-11-20", body: "메모" })!;
    addFollowUp(db, kim, "남는 할 일", note.id);
    db.delete(notes).where(eq(notes.id, note.id)).run();
    expect(listFollowUps(db, kim)[0].noteId).toBeNull();
    deletePerson(db, kim);
    expect(listAllFollowUps(db, { includeDone: true })).toEqual([]);
  });
});
