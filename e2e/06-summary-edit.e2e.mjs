// 06: AI profile summary + editing/deleting notes (fake summarizer fails on "!요약실패").
import {
  abs,
  addPerson,
  addReviewedNote,
  deletePerson,
  NOTE_FORM,
  profileOf,
  REVIEW_FORM,
  submit,
  suite,
  summaryArea,
  text,
  TRASH,
} from "./lib.mjs";

const EDIT_FORM = REVIEW_FORM; // the note edit form also has name="summary"
const t = suite("06 summary + edit");
const kim = await addPerson("김철수");
const kimPath = new URL(kim).pathname;
const noteIds = (html) => [...new Set([...html.matchAll(new RegExp(`${kimPath}/notes/(\\d+)/(?:edit|review)`, "g"))].map((m) => m[1]))];

t.check("no summary before any note", !summaryArea(await text(kim)).includes("AI 요약"));
await addReviewedNote(kim, "2026-11-01", "첫 만남 회사: 디이에프 #반도체");
t.check("summary after approval", summaryArea(await text(kim)).includes("(가짜 프로필 요약) 김철수 · 기록 1개"));
await addReviewedNote(kim, "2026-11-20", "두 번째 만남");
t.check("summary refreshed", summaryArea(await text(kim)).includes("기록 2개 · 최근: 두 번째 만남"));

let html = await text(kim);
const [newest, oldest] = noteIds(html);
const editOldest = `${kim}/notes/${oldest}/edit`;
t.check("timeline links reviewed notes to edit", html.includes(`${kimPath}/notes/${oldest}/edit`));
html = await text(editOldest);
t.check("edit page prefilled", html.includes("첫 만남 회사: 디이에프 #반도체") && html.includes("요약 2026-11-01"));
let res = await submit(editOldest, [["metOn", "2026-11-02"], ["body", "   "], ["summary", ""]], EDIT_FORM);
t.check("edit rejects empty memo", (await res.text()).includes("기록 내용을 입력해 주세요."));
res = await submit(editOldest, [["metOn", "2026-11-02"], ["body", "고친 첫 메모"], ["summary", "고친 요약"]], EDIT_FORM);
t.check("edit saves and returns", res.status === 303 && abs(res) === kim);
html = await text(kim);
t.check("edited memo, date and summary shown", html.includes("고친 첫 메모") && html.includes("고친 요약") && html.includes("2026년 11월 2일"));
t.check("profile values unchanged by edit", profileOf(html).includes("디이에프") && profileOf(html).includes("반도체"));

await submit(editOldest, [["metOn", "2026-11-02"], ["body", "고친 첫 메모 !요약실패"], ["summary", "고친 요약"]], EDIT_FORM);
html = await text(kim);
let area = summaryArea(html);
t.check("edit saved even when summary fails", html.includes("고친 첫 메모 !요약실패"));
t.check("failure explained, previous summary kept", area.includes("요약을 갱신하지 못했습니다") && area.includes("가짜 요약기 실패") && area.includes("기록 2개"));
await submit(editOldest, [["metOn", "2026-11-02"], ["body", "고친 첫 메모"], ["summary", "고친 요약"]], EDIT_FORM);
t.check("error cleared on success", !summaryArea(await text(kim)).includes("요약을 갱신하지 못했습니다"));
res = await submit(kim, [], "다시 만들기");
t.check("manual refresh", res.status === 200 && summaryArea(await text(kim)).includes("기록 2개"));

res = await submit(kim, [["metOn", "2026-11-25"], ["body", "검토 전 메모"]], NOTE_FORM);
const pendingReview = abs(res);
const pendingId = pendingReview.match(/notes\/(\d+)\/review/)[1];
t.check("edit of unreviewed note goes to review", (await text(`${kim}/notes/${pendingId}/edit`)).includes(`${kimPath}/notes/${pendingId}/review`));
res = await submit(pendingReview, [], TRASH);
t.check("delete from review page", res.status === 303 && !(await text(kim)).includes("검토 전 메모"));

await submit(`${kim}/notes/${newest}/edit`, [], TRASH);
html = await text(kim);
t.check("deleted note gone, summary refreshed", !html.includes("두 번째 만남") && summaryArea(html).includes("기록 1개"));
t.check("profile values unchanged by delete", profileOf(html).includes("디이에프") && profileOf(html).includes("반도체"));
await submit(editOldest, [], TRASH);
html = await text(kim);
t.check("last note deleted -> summary gone", !summaryArea(html).includes("AI 요약") && html.includes("아직 기록이 없습니다."));

await deletePerson(kim);
process.exit(t.report() ? 0 : 1);
