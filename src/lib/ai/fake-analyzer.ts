import type { Briefer, NoteAnalyzer, ProfileSummarizer } from "./analyzer";

/**
 * Offline stand-in for Claude, used when LEAD_BRIDGE_FAKE_AI=1. It reads a few
 * explicit markers so tests can drive every kind of proposal:
 *   "회사: X" / "직함: X" / "이메일: X"  -> field changes
 *   "#태그"                              -> tags
 *   "[투자자]" "[고객]" "[파트너]" "[동료]" -> relationship types
 *   "할 일: X" (one per line)            -> follow-ups
 *   "!실패"                              -> throws (to test the failure path)
 */
export const fakeAnalyzer: NoteAnalyzer = async ({ note }) => {
  const body = note.body;
  if (body.includes("!실패")) throw new Error("가짜 분석기 실패 (테스트용)");

  const fieldChanges = [];
  for (const [label, field] of [
    ["회사", "company"],
    ["직함", "title"],
    ["이메일", "email"],
  ] as const) {
    const m = body.match(new RegExp(`${label}:\\s*([^\\n,]+)`));
    if (m) fieldChanges.push({ field, value: m[1].trim(), reason: `메모에 "${m[0].trim()}"` });
  }

  const typeMarkers = { 투자자: "investor", 고객: "customer", 파트너: "partner", 동료: "peer" } as const;
  const relationshipTypes = Object.entries(typeMarkers)
    .filter(([label]) => body.includes(`[${label}]`))
    .map(([, type]) => type);

  const tags = [...body.matchAll(/#([^\s#,]+)/g)].map((m) => m[1]);
  const followUps = [...body.matchAll(/할 일:\s*([^\n]+)/g)].map((m) => m[1].trim());

  return {
    summary: `(가짜 요약) ${body.replace(/\s+/g, " ").slice(0, 60)}`,
    fieldChanges,
    relationshipTypes,
    tags,
    followUps,
  };
};

/**
 * Offline profile summary: "(가짜 프로필 요약) 기록 N개 · 최근: <latest memo>".
 * Throws if any note contains "!요약실패".
 */
export const fakeSummarizer: ProfileSummarizer = async ({ person, notes }) => {
  if (notes.some((n) => n.body.includes("!요약실패"))) throw new Error("가짜 요약기 실패 (테스트용)");
  const latest = notes[0]?.body.replace(/\s+/g, " ").slice(0, 40) ?? "";
  return `(가짜 프로필 요약) ${person.name} · 기록 ${notes.length}개 · 최근: ${latest}`;
};

/**
 * Offline briefing built straight from the records. Throws if any note
 * contains "!브리핑실패".
 */
export const fakeBriefer: Briefer = async ({ person, notes, followUps, today }) => {
  if (notes.some((n) => n.body.includes("!브리핑실패"))) throw new Error("가짜 브리핑 실패 (테스트용)");
  const latest = notes[0];
  return {
    keyFacts: [
      `(가짜 브리핑) ${person.name}${person.company ? ` · ${person.company}` : ""}`,
      `기록 ${notes.length}개 · 오늘 ${today}`,
    ],
    lastMeeting: `${latest.metOn}: ${(latest.summary ?? latest.body).replace(/\s+/g, " ").slice(0, 60)}`,
    openThreads: followUps.map((f) => `챙길 일: ${f}`),
    talkingPoints: [`(가짜 질문) ${person.name}님, 그동안 어떻게 지내셨어요?`],
  };
};
