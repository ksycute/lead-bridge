import { beforeEach, describe, expect, it } from "vitest";
import { openDb, type Db } from "@/db/client";
import { createNote } from "./notes";
import { createPerson, type PersonInput } from "./people";
import { analyzeNote, applyReview } from "./review";
import { cleanQuery, search, snippetOf } from "./search";

const base: PersonInput = {
  name: "",
  company: null,
  title: null,
  phone: null,
  email: null,
  firstMetPlace: null,
  firstMetDate: null,
  relationshipTypes: [],
  tags: [],
};

describe("cleanQuery", () => {
  it("trims and collapses whitespace, rejects blanks", () => {
    expect(cleanQuery("  반도  체 ")).toBe("반도 체");
    expect(cleanQuery("   ")).toBeNull();
    expect(cleanQuery(null)).toBeNull();
    expect(cleanQuery("가".repeat(150))).toHaveLength(100);
  });
});

describe("snippetOf", () => {
  it("cuts around the first match, case-insensitively, keeping the original case", () => {
    expect(snippetOf("우리는 ABC Capital과 만났다", "abc")).toEqual({ before: "우리는 ", match: "ABC", after: " Capital과 만났다" });
    const long = `${"가".repeat(50)}반도체${"나".repeat(50)}`;
    const s = snippetOf(long, "반도")!;
    expect(s.before.startsWith("…")).toBe(true);
    expect(s.after.endsWith("…")).toBe(true);
    expect(s.match).toBe("반도");
    expect(snippetOf("없음", "반도")).toBeNull();
  });
});

describe("search", () => {
  let db: Db;
  let kim: number;
  let lee: number;
  let park: number;

  beforeEach(() => {
    db = openDb(":memory:");
    kim = createPerson(db, { ...base, name: "김철수", company: "반도체소재", tags: ["골프"] }).id;
    lee = createPerson(db, { ...base, name: "이영희", title: "Fintech 리드", tags: ["반도체 투자"] }).id;
    park = createPerson(db, { ...base, name: "박반도" }).id;
    createNote(db, lee, { metOn: "2026-11-01", body: "반도체 업황 이야기를 길게 나눔" });
  });

  it("finds partial Korean matches in name, company, tags and notes", () => {
    const results = search(db, "반도");
    expect(results.map((r) => r.person.id)).toEqual([park, kim, lee]); // name match first
    const byName = Object.fromEntries(results.map((r) => [r.person.name, r.matches]));
    expect(byName["박반도"]).toEqual([{ kind: "field", label: "이름", snippet: { before: "박", match: "반도", after: "" } }]);
    expect(byName["김철수"].map((m) => m.kind === "field" && m.label)).toEqual(["회사"]);
    expect(byName["이영희"].map((m) => (m.kind === "field" ? m.label : "기록"))).toEqual(["태그", "기록"]);
    const note = byName["이영희"].find((m) => m.kind === "note")!;
    expect(note).toMatchObject({ kind: "note", metOn: "2026-11-01" });
  });

  it("matches Latin letters case-insensitively", () => {
    expect(search(db, "fintech").map((r) => r.person.id)).toEqual([lee]);
  });

  it("finds reviewed conversation summaries", async () => {
    const n = createNote(db, kim, { metOn: "2026-11-20", body: "메모" })!;
    await analyzeNote(db, n.id, async () => ({ summary: "", fieldChanges: [], relationshipTypes: [], tags: [], followUps: [] }));
    applyReview(db, n.id, { summary: "와인 모임 이야기", fields: {}, relationshipTypes: [], tags: [], followUps: [] });
    const [result] = search(db, "와인");
    expect(result.person.id).toBe(kim);
    expect(result.matches[0]).toMatchObject({ kind: "note", snippet: { match: "와인" } });
  });

  it("treats % and _ literally and returns nothing when nothing matches", () => {
    expect(search(db, "%")).toEqual([]);
    expect(search(db, "_")).toEqual([]);
    createPerson(db, { ...base, name: "100%_완료" });
    expect(search(db, "%_").map((r) => r.person.name)).toEqual(["100%_완료"]);
    expect(search(db, "없는말")).toEqual([]);
  });

  it("doesn't match tag JSON syntax", () => {
    expect(search(db, '"')).toEqual([]);
    expect(search(db, "[")).toEqual([]);
  });
});
