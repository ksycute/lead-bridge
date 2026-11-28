import { beforeEach, describe, expect, it } from "vitest";
import { openDb, type Db } from "@/db/client";
import {
  createPerson,
  deletePerson,
  getPerson,
  listPeople,
  parseId,
  parsePersonForm,
  parseTags,
  updatePerson,
  type PersonInput,
} from "./people";

function form(entries: [string, string][]): FormData {
  const fd = new FormData();
  for (const [k, v] of entries) fd.append(k, v);
  return fd;
}

const base: PersonInput = {
  name: "김철수",
  company: "에이비씨",
  title: "대표",
  phone: null,
  email: null,
  firstMetPlace: null,
  firstMetDate: null,
  relationshipTypes: [],
  tags: [],
};

describe("parsePersonForm", () => {
  it("requires a name", () => {
    const result = parsePersonForm(form([["name", "   "]]));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.name).toBeDefined();
  });

  it("trims text, turns blanks into null, and reads every field", () => {
    const result = parsePersonForm(
      form([
        ["name", " 김철수 "],
        ["company", "에이비씨"],
        ["title", ""],
        ["phone", "010-1234-5678"],
        ["email", "kim@example.com"],
        ["firstMetPlace", "판교 IR 행사"],
        ["firstMetDate", "2026-11-20"],
        ["relationshipTypes", "partner"],
        ["relationshipTypes", "investor"],
        ["tags", "골프, #반도체, 골프"],
      ]),
    );
    expect(result).toEqual({
      ok: true,
      data: {
        name: "김철수",
        company: "에이비씨",
        title: null,
        phone: "010-1234-5678",
        email: "kim@example.com",
        firstMetPlace: "판교 IR 행사",
        firstMetDate: "2026-11-20",
        relationshipTypes: ["investor", "partner"],
        tags: ["골프", "반도체"],
      },
    });
  });

  it("rejects unknown relationship types, bad emails and bad dates", () => {
    const result = parsePersonForm(
      form([
        ["name", "김철수"],
        ["email", "not-an-email"],
        ["firstMetDate", "11/20"],
        ["relationshipTypes", "boss"],
      ]),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(Object.keys(result.errors).sort()).toEqual([
        "email",
        "firstMetDate",
        "relationshipTypes",
      ]);
    }
  });
});

describe("parseTags", () => {
  it("splits on commas and newlines, dedupes, drops blanks", () => {
    expect(parseTags("술 안 마심,\n골프,, 골프 ")).toEqual(["술 안 마심", "골프"]);
  });
});

describe("parseId", () => {
  it("accepts positive integers only", () => {
    expect(parseId("12")).toBe(12);
    expect(parseId("0")).toBeNull();
    expect(parseId("-1")).toBeNull();
    expect(parseId("1.5")).toBeNull();
    expect(parseId("abc")).toBeNull();
    expect(parseId(undefined)).toBeNull();
  });
});

describe("people store", () => {
  let db: Db;
  beforeEach(() => {
    db = openDb(":memory:");
  });

  it("creates and reads a person with relationship types and tags", () => {
    const created = createPerson(db, {
      ...base,
      relationshipTypes: ["investor", "partner"],
      tags: ["골프"],
    });
    const found = getPerson(db, created.id);
    expect(found).toMatchObject({
      name: "김철수",
      company: "에이비씨",
      relationshipTypes: ["investor", "partner"],
      tags: ["골프"],
    });
  });

  it("lists people by name", () => {
    createPerson(db, { ...base, name: "홍길동" });
    createPerson(db, { ...base, name: "김철수" });
    expect(listPeople(db).map((p) => p.name)).toEqual(["김철수", "홍길동"]);
  });

  it("updates every field, including clearing them", () => {
    const created = createPerson(db, {
      ...base,
      relationshipTypes: ["customer"],
      tags: ["골프"],
    });
    const updated = updatePerson(db, created.id, {
      ...base,
      name: "김철수",
      company: null,
      title: "이사",
      relationshipTypes: [],
      tags: [],
    });
    expect(updated).toMatchObject({
      company: null,
      title: "이사",
      relationshipTypes: [],
      tags: [],
    });
    expect(getPerson(db, created.id)?.title).toBe("이사");
  });

  it("returns undefined when updating a missing person", () => {
    expect(updatePerson(db, 999, base)).toBeUndefined();
  });

  it("deletes a person", () => {
    const created = createPerson(db, base);
    expect(deletePerson(db, created.id)).toBe(true);
    expect(getPerson(db, created.id)).toBeUndefined();
    expect(deletePerson(db, created.id)).toBe(false);
  });

  it("keeps data after reopening the database file", async () => {
    const fs = await import("node:fs");
    const os = await import("node:os");
    const path = await import("node:path");
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lead-bridge-"));
    const file = path.join(dir, "test.db");
    try {
      createPerson(openDb(file), base);
      expect(listPeople(openDb(file)).map((p) => p.name)).toEqual(["김철수"]);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
