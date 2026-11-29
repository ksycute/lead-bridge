import { beforeEach, describe, expect, it } from "vitest";
import { openDb, type Db } from "@/db/client";
import type { GroupInputPerson, Grouper, RawGroups } from "./ai/analyzer";
import { getAiGroupsMeta, listAiGroups, normalizeGroups, rebuildAiGroups } from "./ai-groups";
import { createPerson, deletePerson, type PersonInput } from "./people";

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

describe("normalizeGroups", () => {
  it("drops unknown ids, duplicates, empty and unnamed groups; merges same names per axis", () => {
    const raw: RawGroups = {
      industry: [
        { name: " 반도체 ", reason: "반도체 회사", memberIds: [1, 1, 2, 999] },
        { name: "반도체", reason: "또", memberIds: [3] },
        { name: "  ", reason: "이름 없음", memberIds: [1] },
        { name: "유령", reason: "없는 사람만", memberIds: [999] },
      ],
      interest: [{ name: "반도체", reason: "관심사 쪽은 별개", memberIds: [2] }],
    };
    expect(normalizeGroups(raw, new Set([1, 2, 3]))).toEqual([
      { axis: "industry", name: "반도체", reason: "반도체 회사", memberIds: [1, 2, 3] },
      { axis: "interest", name: "반도체", reason: "관심사 쪽은 별개", memberIds: [2] },
    ]);
  });

  it("keeps at most 12 groups per axis", () => {
    const raw: RawGroups = {
      industry: Array.from({ length: 15 }, (_, i) => ({ name: `g${i}`, reason: "", memberIds: [1] })),
      interest: [],
    };
    expect(normalizeGroups(raw, new Set([1]))).toHaveLength(12);
  });
});

describe("rebuildAiGroups", () => {
  let db: Db;
  let kim: number;
  let lee: number;

  beforeEach(() => {
    db = openDb(":memory:");
    kim = createPerson(db, { ...base, name: "김철수", company: "에이비씨", tags: ["골프", "반도체"] }).id;
    lee = createPerson(db, { ...base, name: "이영희", tags: ["골프"] }).id;
  });

  const grouper =
    (result: RawGroups, seen?: GroupInputPerson[][]): Grouper =>
    async (input) => {
      seen?.push(input);
      return result;
    };

  it("sends everyone's profile and stores groups with members; one person can be in several", async () => {
    const seen: GroupInputPerson[][] = [];
    const ok = await rebuildAiGroups(
      db,
      grouper(
        {
          industry: [{ name: "반도체·소재", reason: "반도체 업계", memberIds: [kim] }],
          interest: [
            { name: "골프", reason: "둘 다 골프", memberIds: [kim, lee] },
            { name: "반도체 투자", reason: "관심", memberIds: [kim] },
          ],
        },
        seen,
      ),
    );
    expect(ok).toBe(true);
    expect(seen[0].map((p) => p.name).sort()).toEqual(["김철수", "이영희"]);
    expect(seen[0].find((p) => p.id === kim)).toMatchObject({ company: "에이비씨", tags: ["골프", "반도체"] });

    const groups = listAiGroups(db);
    expect(groups.map((g) => [g.axis, g.label, g.members.map((m) => m.name)])).toEqual([
      ["industry", "반도체·소재", ["김철수"]],
      ["interest", "골프", ["김철수", "이영희"]],
      ["interest", "반도체 투자", ["김철수"]],
    ]);
    expect(groups[1].reason).toBe("둘 다 골프");
    expect(getAiGroupsMeta(db)).toMatchObject({ error: null });
    expect(getAiGroupsMeta(db).generatedAt).not.toBeNull();
  });

  it("replaces the previous groups on rebuild", async () => {
    await rebuildAiGroups(db, grouper({ industry: [{ name: "옛 그룹", reason: "", memberIds: [kim] }], interest: [] }));
    await rebuildAiGroups(db, grouper({ industry: [{ name: "새 그룹", reason: "", memberIds: [lee] }], interest: [] }));
    expect(listAiGroups(db).map((g) => g.label)).toEqual(["새 그룹"]);
  });

  it("keeps existing groups and records the error when the grouper fails", async () => {
    await rebuildAiGroups(db, grouper({ industry: [{ name: "유지될 그룹", reason: "", memberIds: [kim] }], interest: [] }));
    const before = getAiGroupsMeta(db).generatedAt;
    const ok = await rebuildAiGroups(db, async () => {
      throw new Error("down");
    });
    expect(ok).toBe(false);
    expect(listAiGroups(db).map((g) => g.label)).toEqual(["유지될 그룹"]);
    expect(getAiGroupsMeta(db)).toEqual({ generatedAt: before, error: expect.stringContaining("down") });
  });

  it("drops deleted people from groups and hides groups left empty", async () => {
    await rebuildAiGroups(
      db,
      grouper({
        industry: [{ name: "에이비씨", reason: "", memberIds: [kim] }],
        interest: [{ name: "골프", reason: "", memberIds: [kim, lee] }],
      }),
    );
    deletePerson(db, kim);
    expect(listAiGroups(db).map((g) => [g.label, g.members.map((m) => m.name)])).toEqual([["골프", ["이영희"]]]);
  });

  it("explains when there's nobody to group", async () => {
    const empty = openDb(":memory:");
    expect(await rebuildAiGroups(empty, grouper({ industry: [], interest: [] }))).toBe(false);
    expect(getAiGroupsMeta(empty).error).toContain("사람이 없습니다");
  });
});
