import { beforeEach, describe, expect, it } from "vitest";
import { openDb, type Db } from "@/db/client";
import type { Briefing } from "@/db/schema";
import type { BriefInput, Briefer } from "./ai/analyzer";
import { isBriefingStale, normalizeBriefing, prepareBriefing } from "./briefing";
import { addFollowUp, setFollowUpDone } from "./follow-ups";
import { createNote } from "./notes";
import { createPerson, getPerson, updatePerson, type PersonInput } from "./people";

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

const sample: Briefing = {
  keyFacts: ["에이비씨 대표", "골프를 좋아함"],
  lastMeeting: "지난주에 투자 이야기를 나눔",
  openThreads: ["자료 보내기"],
  talkingPoints: ["투자 검토 결과 묻기"],
};

function recording(result: Briefing = sample) {
  const calls: BriefInput[] = [];
  const briefer: Briefer = async (input) => {
    calls.push(input);
    return result;
  };
  return { calls, briefer };
}

describe("normalizeBriefing", () => {
  it("trims, drops blanks and caps list lengths", () => {
    const b = normalizeBriefing({
      keyFacts: [" a ", "", "b", "c", "d", "e", "f"],
      lastMeeting: "  지난 만남  ",
      openThreads: ["  "],
      talkingPoints: Array.from({ length: 8 }, (_, i) => `q${i}`),
    });
    expect(b).toEqual({
      keyFacts: ["a", "b", "c", "d", "e"],
      lastMeeting: "지난 만남",
      openThreads: [],
      talkingPoints: ["q0", "q1", "q2", "q3", "q4"],
    });
  });
});

describe("prepareBriefing", () => {
  let db: Db;
  let personId: number;

  beforeEach(() => {
    db = openDb(":memory:");
    personId = createPerson(db, base).id;
  });

  it("does nothing for a person without notes", async () => {
    const { calls, briefer } = recording();
    expect(await prepareBriefing(db, personId, briefer)).toBe("no-notes");
    expect(calls).toHaveLength(0);
    expect(await prepareBriefing(db, 999, briefer)).toBe("no-person");
  });

  it("passes notes (newest first), open follow-ups only, and today", async () => {
    createNote(db, personId, { metOn: "2026-11-01", body: "첫 만남" });
    createNote(db, personId, { metOn: "2026-11-20", body: "두 번째" });
    addFollowUp(db, personId, "자료 보내기");
    const done = addFollowUp(db, personId, "끝난 일")!;
    setFollowUpDone(db, done.id, true);

    const { calls, briefer } = recording();
    expect(await prepareBriefing(db, personId, briefer, { today: "2026-11-29" })).toBe("made");
    expect(calls[0].notes.map((n) => n.body)).toEqual(["두 번째", "첫 만남"]);
    expect(calls[0].followUps).toEqual(["자료 보내기"]);
    expect(calls[0].today).toBe("2026-11-29");

    const person = getPerson(db, personId)!;
    expect(person.briefing).toEqual(sample);
    expect(person.briefingAt).not.toBeNull();
    expect(isBriefingStale(db, person)).toBe(false);
  });

  it("reuses an up-to-date briefing, and remakes it when records change or when forced", async () => {
    createNote(db, personId, { metOn: "2026-11-01", body: "첫 만남" });
    const { calls, briefer } = recording();
    await prepareBriefing(db, personId, briefer);
    expect(await prepareBriefing(db, personId, briefer)).toBe("fresh");
    expect(calls).toHaveLength(1);

    expect(await prepareBriefing(db, personId, briefer, { force: true })).toBe("made");
    expect(calls).toHaveLength(2);

    addFollowUp(db, personId, "새 할 일");
    expect(isBriefingStale(db, getPerson(db, personId)!)).toBe(true);
    expect(await prepareBriefing(db, personId, briefer)).toBe("made");

    updatePerson(db, personId, { ...base, company: "디이에프" });
    expect(isBriefingStale(db, getPerson(db, personId)!)).toBe(true);
  });

  it("keeps the previous briefing and records why when the briefer fails", async () => {
    createNote(db, personId, { metOn: "2026-11-01", body: "첫 만남" });
    await prepareBriefing(db, personId, recording().briefer);
    const failing: Briefer = async () => {
      throw new Error("down");
    };
    expect(await prepareBriefing(db, personId, failing, { force: true })).toBe("failed");
    const person = getPerson(db, personId)!;
    expect(person.briefing).toEqual(sample);
    expect(person.briefingError).toContain("down");

    await prepareBriefing(db, personId, recording().briefer, { force: true });
    expect(getPerson(db, personId)!.briefingError).toBeNull();
  });
});
