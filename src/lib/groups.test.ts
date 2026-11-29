import { describe, expect, it } from "vitest";
import type { Person, RelationshipType } from "@/db/schema";
import { groupByRelationship, parseRelationshipGroupKey } from "./groups";

let nextId = 1;
function person(name: string, relationshipTypes: RelationshipType[]): Person {
  return {
    id: nextId++,
    name,
    company: null,
    title: null,
    phone: null,
    email: null,
    firstMetPlace: null,
    firstMetDate: null,
    relationshipTypes,
    tags: [],
    cardImage: null,
    cardDetails: null,
    summary: null,
    summaryUpdatedAt: null,
    summaryError: null,
    briefing: null,
    briefingAt: null,
    briefingHash: null,
    briefingError: null,
    createdAt: "",
    updatedAt: "",
  };
}

const names = (g: { members: Person[] }) => g.members.map((p) => p.name);

describe("groupByRelationship", () => {
  const people = [
    person("김철수", ["investor", "partner"]),
    person("이영희", ["customer"]),
    person("박민수", []),
    person("최지원", ["investor"]),
  ];
  const groups = groupByRelationship(people);

  it("has one group per relationship type, in the fixed order, then unclassified", () => {
    expect(groups.map((g) => g.key)).toEqual([
      "investor",
      "customer",
      "partner",
      "peer",
      "other",
      "unclassified",
    ]);
    expect(groups.map((g) => g.label)).toEqual(["투자자", "고객", "파트너", "동료", "기타", "미분류"]);
  });

  it("puts a person with several types in each of those groups", () => {
    const byKey = Object.fromEntries(groups.map((g) => [g.key, g]));
    expect(names(byKey.investor)).toEqual(["김철수", "최지원"]);
    expect(names(byKey.partner)).toEqual(["김철수"]);
    expect(names(byKey.customer)).toEqual(["이영희"]);
  });

  it("keeps empty groups, so every type is always shown", () => {
    const byKey = Object.fromEntries(groups.map((g) => [g.key, g]));
    expect(byKey.peer.members).toEqual([]);
    expect(byKey.other.members).toEqual([]);
  });

  it("collects people with no type into unclassified", () => {
    expect(names(groups.at(-1)!)).toEqual(["박민수"]);
  });

  it("keeps the input order (the people list is already sorted by name)", () => {
    const g = groupByRelationship([person("나", ["peer"]), person("가", ["peer"])]);
    expect(names(g.find((x) => x.key === "peer")!)).toEqual(["나", "가"]);
  });
});

describe("parseRelationshipGroupKey", () => {
  it("accepts relationship types and unclassified only", () => {
    expect(parseRelationshipGroupKey("investor")).toBe("investor");
    expect(parseRelationshipGroupKey("unclassified")).toBe("unclassified");
    expect(parseRelationshipGroupKey("boss")).toBeNull();
    expect(parseRelationshipGroupKey("")).toBeNull();
  });
});
