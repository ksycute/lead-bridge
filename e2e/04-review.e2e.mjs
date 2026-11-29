// 04: AI analysis + review (fake analyzer markers: "회사: X", "#태그", "[투자자]", "!실패").
import {
  abs,
  addPerson,
  BASE,
  deletePerson,
  NOTE_FORM,
  profileOf,
  REANALYZE_FORM,
  REVIEW_FORM,
  submit,
  suite,
  text,
  visible,
} from "./lib.mjs";

const t = suite("04 review");
const person = await addPerson("김철수", [["company", "에이비씨"], ["relationshipTypes", "partner"], ["tags", "골프"]]);

let res = await submit(
  person,
  [["metOn", "2026-11-20"], ["body", "회사: 디이에프, 직함: 대표\n#반도체 #술안마심 #골프 [투자자] [파트너] 투자 검토 중"]],
  NOTE_FORM,
);
t.check("note save redirects to review", res.status === 303 && /\/review$/.test(res.headers.get("location") ?? ""));
const review = abs(res);
let html = await text(review);
let page = visible(html);
t.check("review shows memo", page.includes("투자 검토 중"));
t.check("company change proposed", page.includes("에이비씨") && html.includes('value="디이에프"'));
t.check("title proposed", html.includes('value="대표"'));
t.check("only new tags proposed", /\+\s*반도체/.test(page) && /\+\s*술안마심/.test(page) && !/\+\s*골프/.test(page));
t.check("only new relationship type proposed", /\+\s*투자자/.test(page) && !/\+\s*파트너/.test(page));
t.check("summary proposed", page.includes("(가짜 요약)"));
t.check("person page shows 검토 필요", visible(await text(person)).includes("검토 필요"));
t.check("profile unchanged before approval", profileOf(await text(person)).includes("에이비씨"));

res = await submit(
  review,
  [
    ["summary", "디이에프로 옮겨 반도체 투자를 검토 중."],
    ["apply_field", "company"],
    ["value_company", "디이에프 코리아"],
    ["value_title", "대표"], // unchecked -> rejected
    ["relationshipType", "investor"],
    ["tag", "반도체"], // 술안마심 unchecked -> rejected
  ],
  REVIEW_FORM,
);
t.check("apply redirects to person page", res.status === 303 && abs(res) === person);
html = await text(person);
const profile = profileOf(html);
t.check("edited company applied", profile.includes("디이에프 코리아"));
t.check("rejected title not applied", !profile.includes("대표"));
t.check("investor added, partner kept", profile.includes("투자자") && profile.includes("파트너"));
t.check("approved tag only", profile.includes("반도체") && !profile.includes("술안마심"));
t.check("summary on timeline, memo kept", html.includes("디이에프로 옮겨 반도체 투자를 검토 중.") && html.includes("투자 검토 중"));
t.check("no 검토 필요 after apply", !visible(html).includes("검토 필요"));
t.check("review page closed", visible(await text(review)).includes("이미 검토해서 프로필에 반영한 기록입니다."));
t.check("groups reflect new type", /투자자\s*1\s*명/.test(visible(await text(`${BASE}/groups`))));

// Failure keeps the note; edit and re-analyze
res = await submit(person, [["metOn", "2026-11-25"], ["body", "통화함 !실패"]], NOTE_FORM);
const failed = abs(res);
html = await text(failed);
t.check("failed analysis explained", html.includes("AI 분석에 실패했습니다. 기록은 저장되어 있습니다.") && html.includes("가짜 분석기 실패"));
t.check("failed note on timeline with retry badge", visible(await text(person)).includes("분석 실패 · 다시 시도"));
res = await submit(failed, [["body", "통화함. #테스트태그"]], REANALYZE_FORM);
t.check("re-analysis from edited memo", res.status === 200 && /\+\s*테스트태그/.test(visible(await text(failed))));
res = await submit(failed, [["body", "   "]], REANALYZE_FORM);
t.check("empty memo rejected", (await res.text()).includes("기록 내용을 입력해 주세요."));

res = await submit(failed, [["tag", "테스트태그"]], REVIEW_FORM, "반영하지 않고 넘어가기");
t.check("skip redirects to person page", res.status === 303 && abs(res) === person);
t.check("skipped tag not added", !profileOf(await text(person)).includes("테스트태그"));
t.check("review for wrong person -> not found", (await text(`${BASE}/people/999/notes/1/review`)).includes("찾을 수 없는 페이지입니다."));

await deletePerson(person);
process.exit(t.report() ? 0 : 1);
