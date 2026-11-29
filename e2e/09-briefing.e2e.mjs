// 09: pre-meeting briefing. The fake briefer builds it from the records:
// "(가짜 브리핑) <name>", "챙길 일: <follow-up>", "(가짜 질문) …"; "!브리핑실패" in a note fails.
import {
  abs,
  ADD_FOLLOW_UP_FORM,
  addPerson,
  addReviewedNote,
  deletePerson,
  submit,
  suite,
  text,
  visible,
} from "./lib.mjs";

const t = suite("09 briefing");
const PREPARE = "미팅 준비"; // the person page button
const REMAKE = "다시 만들기";

const kim = await addPerson("김철수", [["company", "에이비씨"]]);
const briefing = `${kim}/briefing`;

// 1. No notes -> explanation instead of a briefing
let res = await submit(kim, [], PREPARE);
t.check("미팅 준비 opens the briefing page", res.status === 303 && abs(res) === briefing);
t.check("no notes -> explanation", /아직\s*김철수\s*님과의 기록이 없어 브리핑을 만들 수 없습니다/.test(visible(await text(briefing))));

// 2. With a note and a follow-up
await addReviewedNote(kim, "2026-11-20", "투자 이야기\n할 일: 자료 보내기");
res = await submit(kim, [], PREPARE);
let page = visible(await text(briefing));
t.check("briefing made", res.status === 303 && page.includes("(가짜 브리핑) 김철수 · 에이비씨"));
t.check("four sections", ["핵심 정보", "지난 만남", "남은 약속과 이어 갈 이야기", "꺼낼 만한 주제와 질문"].every((s) => page.includes(s)));
t.check("last meeting from the latest note", page.includes("2026-11-20: 요약 2026-11-20"));
t.check("open follow-ups reflected", page.includes("챙길 일: 자료 보내기") && page.includes("완료 체크하면 바로 반영됩니다"));
t.check("talking points", page.includes("(가짜 질문) 김철수님"));
t.check("made-at time shown, not stale", /에 만든 브리핑/.test(page) && !page.includes("기록이나 할 일이 바뀌었습니다"));

// 3. Records change -> stale notice -> remake
await submit(kim, [["text", "새 할 일"]], ADD_FOLLOW_UP_FORM);
page = visible(await text(briefing));
t.check("stale after a new follow-up", page.includes("브리핑을 만든 뒤 기록이나 할 일이 바뀌었습니다."));
t.check("live follow-up list already shows it", page.includes("새 할 일"));
res = await submit(briefing, [], "최신 내용으로 다시 만들기");
page = visible(await text(briefing));
t.check("remade with the new follow-up", page.includes("챙길 일: 새 할 일") && !page.includes("기록이나 할 일이 바뀌었습니다"));

// 4. Checking off from the briefing page
await submit(briefing, [], "완료: 자료 보내기");
page = visible(await text(briefing));
t.check("done follow-up leaves the live list", !/완료:\s*자료 보내기/.test(await text(briefing)) && page.includes("기록이나 할 일이 바뀌었습니다"));

// 5. Failure keeps the previous briefing
await addReviewedNote(kim, "2026-11-25", "전화 통화 !브리핑실패");
res = await submit(briefing, [], REMAKE);
page = visible(await text(briefing));
t.check("failure explained, previous briefing kept", page.includes("가짜 브리핑 실패") && page.includes("(가짜 브리핑) 김철수"));

await deletePerson(kim);
process.exit(t.report() ? 0 : 1);
