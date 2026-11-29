// Creates a demo database with ~100 fictional people, their meeting notes,
// follow-ups and AI results (note summaries, profile summaries, briefings, AI
// groups), so the app's value shows without any API key.
//
//   npm run demo:seed                    -> ./demo-data
//   npm run demo:seed -- --out dist/data -> next to the Windows exe
//
// It goes through the app's own functions (createPerson, createNote, analyzeNote,
// applyReview, refreshProfileSummary, prepareBriefing, rebuildAiGroups) with the AI
// replaced by prewritten results, so the data looks exactly like real usage.
// It refuses to touch a folder that isn't an earlier demo folder.
import fs from "node:fs";
import path from "node:path";
import { count, eq } from "drizzle-orm";
import { openDb, type Db } from "@/db/client";
import { aiGroups, followUps, notes, people, type Briefing, type RelationshipType } from "@/db/schema";
import type { RawGroups } from "@/lib/ai/analyzer";
import { rebuildAiGroups } from "@/lib/ai-groups";
import { prepareBriefing } from "@/lib/briefing";
import { addFollowUp, setFollowUpDone } from "@/lib/follow-ups";
import { setKeywords } from "@/lib/keywords";
import { createNote, todayInSeoul } from "@/lib/notes";
import { createPerson } from "@/lib/people";
import { refreshProfileSummary } from "@/lib/profile-summary";
import { analyzeNote } from "@/lib/review";
import {
  GIVEN_NAMES,
  INDUSTRIES,
  INTERESTS,
  PLACES,
  PROMISES,
  SHOWCASE,
  SURNAME_ROMAN,
  SURNAMES,
  TRAITS,
  type DemoPerson,
  type IndustrySpec,
} from "./demo-data";

const GENERATED_COUNT = 92;
const MARKER = ".lead-bridge-demo";

// --- arguments & safety ---------------------------------------------------------------
function outArg(): string {
  const args = process.argv.slice(2);
  const inline = args.find((a) => a.startsWith("--out="));
  if (inline) return inline.slice("--out=".length);
  const i = args.indexOf("--out");
  return i >= 0 && args[i + 1] ? args[i + 1] : "demo-data";
}
const out = path.resolve(outArg());
if (fs.existsSync(out) && fs.readdirSync(out).length > 0 && !fs.existsSync(path.join(out, MARKER))) {
  console.error(`✖ ${out} 폴더가 비어 있지 않고 데모 폴더도 아닙니다. 실제 데이터일 수 있어 건드리지 않습니다.`);
  process.exit(1);
}
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, MARKER), "Lead Bridge demo data. Safe to delete.\n");

// --- deterministic randomness ---------------------------------------------------------
let seed = 20261129;
function rand(): number {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = <T,>(list: readonly T[]): T => list[Math.floor(rand() * list.length)];
const int = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));
const chance = (p: number) => rand() < p;
const digits = (n: number) => Array.from({ length: n }, () => int(0, 9)).join("");

/** "팀장" -> "팀장으로", "CTO" -> "CTO로", "이사" -> "이사로" (ㄹ받침 -> 로). */
function withRo(word: string): string {
  const last = word.charCodeAt(word.length - 1);
  if (last < 0xac00 || last > 0xd7a3) return `${word}로`;
  const jong = (last - 0xac00) % 28;
  return jong === 0 || jong === 8 ? `${word}로` : `${word}으로`;
}

const today = todayInSeoul();
const dateDaysAgo = (days: number) => {
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
};

// --- generated people -----------------------------------------------------------------
// Weighted so the groups page has a few big industries and a long tail.
const INDUSTRY_WEIGHTS: Record<string, number> = {
  "벤처캐피털": 3, "AI·소프트웨어": 3, "제조": 3, "반도체·소재": 2, "핀테크": 2, "헬스케어·바이오": 2,
  "커머스·리테일": 2, "모빌리티": 1, "콘텐츠·미디어": 1, "공공·정책": 1, "법률·회계": 1, "부동산·공간": 1,
};
const weighted: IndustrySpec[] = INDUSTRIES.flatMap((ind) => Array<IndustrySpec>(INDUSTRY_WEIGHTS[ind.name] ?? 1).fill(ind));

function generatePeople(): DemoPerson[] {
  const used = new Set(SHOWCASE.map((p) => p.name));
  const people: DemoPerson[] = [];
  while (people.length < GENERATED_COUNT) {
    const name = pick(SURNAMES) + pick(GIVEN_NAMES);
    if (used.has(name)) continue;
    used.add(name);

    const industry = pick(weighted);
    const company = pick(industry.companies);
    const title = pick(industry.titles);
    const types: RelationshipType[] = [pick(industry.types)];
    if (industry.types.length > 1 && chance(0.2)) types.push(industry.types.find((t) => t !== types[0])!);

    const interests = chance(0.35) ? [pick(INTERESTS), pick(INTERESTS)] : [pick(INTERESTS)];
    const uniqueInterests = [...new Map(interests.map((i) => [i.tag, i])).values()];
    const trait = chance(0.5) ? pick(TRAITS) : undefined;
    const tags = [industry.tags[0], ...uniqueInterests.map((i) => i.tag), ...(trait ? [trait.tag] : [])];

    // 1-4 meetings over the last ~18 months, oldest first.
    const count = pick([1, 1, 2, 2, 2, 3, 3, 4]);
    const firstDaysAgo = int(20 + count * 25, 540);
    const days = [firstDaysAgo];
    for (let i = 1; i < count; i++) days.push(Math.max(1, days[i - 1] - int(20, Math.max(25, Math.floor(firstDaysAgo / count)))));
    const firstMetPlace = pick(["컨퍼런스 네트워킹", "지인 소개", "업계 세미나", "스타트업 행사", "협회 조찬 모임"]);

    const demoNotes: DemoPerson["notes"] = [];
    const followUps: DemoPerson["followUps"] = [];
    const personalAt = int(0, count - 1);
    days.forEach((daysAgo, i) => {
      const topic = industry.topics[(i + people.length) % industry.topics.length];
      const place = i === 0 ? firstMetPlace : pick(PLACES);
      const parts: string[] = [];
      parts.push(i === 0 ? `${place}에서 처음 인사. ${company.name} ${title}.` : `${place}.`);
      parts.push(`${topic[0]}.`);
      if (i === personalAt) {
        parts.push(`${uniqueInterests[0].memo}.`);
        if (trait) parts.push(`${trait.memo}.`);
      }
      let summary = `${topic[1]} 이야기를 나눔.`;
      if (i === personalAt) summary += ` ${uniqueInterests[0].phrase}.`;
      if (chance(0.6)) {
        const [promise, followUp] = pick(PROMISES);
        parts.push(`${promise}.`);
        summary += ` ${promise}.`;
        followUps.push({ text: followUp, done: daysAgo > 45 ? chance(0.8) : chance(0.1), fromNote: i });
      }
      demoNotes.push({ daysAgo, place, body: parts.join(" "), summary });
    });

    const latest = industry.topics[(count - 1 + people.length) % industry.topics.length][1];
    const roman = SURNAME_ROMAN[name[0]];
    people.push({
      name,
      company: company.name,
      title,
      industry: industry.name,
      phone: `010-0${digits(3)}-${digits(4)}`,
      email: `${roman}${digits(2)}@${company.domain}.example`,
      firstMetPlace,
      relationshipTypes: types,
      tags,
      cardDetails: chance(0.3) ? `${pick(["경영지원본부", "사업개발실", "영업본부", "전략기획팀"])}\n${pick(["서울시 강남구", "경기도 성남시 분당구", "서울시 영등포구", "부산시 해운대구"])} (가상 주소)` : undefined,
      notes: demoNotes,
      followUps,
      summary: `${company.name} ${withRo(title)} ${industry.name} 분야에서 일한다. 최근에는 ${latest} 이야기를 나눴다. ${uniqueInterests.map((i) => i.phrase).join(", ")}.${trait ? ` ${trait.phrase}.` : ""}`,
    });
  }
  return people;
}

// --- writing ----------------------------------------------------------------------------
async function writePerson(db: Db, p: DemoPerson): Promise<number> {
  const firstMet = p.notes[0]?.daysAgo;
  const person = createPerson(db, {
    name: p.name,
    company: p.company,
    title: p.title,
    phone: p.phone,
    email: p.email,
    firstMetPlace: p.firstMetPlace,
    firstMetDate: firstMet === undefined ? null : dateDaysAgo(firstMet),
    relationshipTypes: p.relationshipTypes,
    tags: p.tags,
    cardDetails: p.cardDetails ?? null,
  });

  const noteIds: number[] = [];
  for (const n of p.notes) {
    const note = createNote(db, person.id, { metOn: dateDaysAgo(n.daysAgo), body: n.body })!;
    const at = `${dateDaysAgo(n.daysAgo)} 09:00:00`;
    db.update(notes)
      .set({ analysisStatus: "applied", summary: n.summary, createdAt: at, updatedAt: at })
      .where(eq(notes.id, note.id))
      .run();
    noteIds.push(note.id);
  }

  for (const f of p.followUps) {
    const followUp = addFollowUp(db, person.id, f.text, f.fromNote === undefined ? null : noteIds[f.fromNote])!;
    if (f.done) setFollowUpDone(db, followUp.id, true);
  }

  // Prewritten AI results, written through the app's own functions.
  await refreshProfileSummary(db, person.id, async () => p.summary);
  if (p.pendingReview) {
    const r = p.pendingReview;
    const note = createNote(db, person.id, { metOn: dateDaysAgo(r.daysAgo), body: r.body })!;
    await analyzeNote(db, note.id, async () => r.proposal);
  }
  // Last, so the briefing counts as up to date with every note above.
  if (p.briefing) {
    const briefing: Briefing = p.briefing;
    await prepareBriefing(db, person.id, async () => briefing, { force: true });
  }
  return person.id;
}

function groupsFor(all: { id: number; p: DemoPerson }[]): RawGroups {
  const industry = INDUSTRIES.map((ind) => ({
    name: ind.name,
    reason: ind.groupReason,
    memberIds: all.filter((x) => x.p.industry === ind.name).map((x) => x.id),
  }));
  const alias: Record<string, string> = { 마라톤: "러닝" };
  const interest = INTERESTS.map((it) => ({
    name: it.tag,
    reason: it.reason,
    memberIds: all.filter((x) => x.p.tags.some((t) => (alias[t] ?? t) === it.tag)).map((x) => x.id),
  }))
    .filter((g) => g.memberIds.length >= 2)
    .sort((a, b) => b.memberIds.length - a.memberIds.length)
    .slice(0, 12);
  return { industry, interest };
}

async function main() {
  const db = openDb(path.join(out, "lead-bridge.db"));
  const everyone = [...SHOWCASE, ...generatePeople()];
  const written: { id: number; p: DemoPerson }[] = [];
  for (const p of everyone) written.push({ id: await writePerson(db, p), p });

  const groups = groupsFor(written);
  await rebuildAiGroups(db, async () => groups);
  setKeywords(db, [...new Set([...SHOWCASE.map((p) => p.name), ...INDUSTRIES.flatMap((i) => i.companies.map((c) => c.name))])]);

  const total = (table: typeof people | typeof notes | typeof followUps | typeof aiGroups) =>
    db.select({ n: count() }).from(table).get()!.n;
  const open = db.select({ n: count() }).from(followUps).where(eq(followUps.done, false)).get()!.n;
  console.log(`✔ 데모 데이터를 만들었습니다: ${out}`);
  console.log(
    `  사람 ${total(people)}명 · 기록 ${total(notes)}개 · 할 일 ${total(followUps)}개 (남은 일 ${open}개) · AI 그룹 ${total(aiGroups)}개`,
  );
  console.log(`  미팅 브리핑이 준비된 사람: ${SHOWCASE.filter((p) => p.briefing).map((p) => p.name).join(", ")}`);
  console.log(`  검토 대기 기록: ${SHOWCASE.filter((p) => p.pendingReview).map((p) => p.name).join(", ")}`);
}

await main();
