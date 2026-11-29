// 05: follow-ups (fake analyzer marker: "할 일: X").
import {
  abs,
  ADD_FOLLOW_UP_FORM,
  addPerson,
  BASE,
  deletePerson,
  followUpSection,
  NOTE_FORM,
  REVIEW_FORM,
  submit,
  suite,
  text,
  visible,
} from "./lib.mjs";

const t = suite("05 follow-ups");
const kim = await addPerson("김철수");
const hong = await addPerson("홍길동");

let res = await submit(kim, [["metOn", "2026-11-20"], ["body", "할 일: 자료 보내기\n할 일: B 대표 소개해 주기\n투자 이야기"]], NOTE_FORM);
const review = abs(res);
let html = await text(review);
t.check("follow-ups proposed", html.includes('value="자료 보내기"') && html.includes('value="B 대표 소개해 주기"'));
res = await submit(review, [["summary", "요약"], ["apply_followup", "0"], ["followup_0", "투자 자료 보내기"], ["followup_1", "B 대표 소개해 주기"]], REVIEW_FORM);
let section = followUpSection(await text(kim));
t.check("approved (edited) follow-up saved", res.status === 303 && section.includes("투자 자료 보내기"));
t.check("rejected follow-up not saved", !section.includes("B 대표 소개해 주기"));

res = await submit(kim, [["text", "점심 약속 잡기"]], ADD_FOLLOW_UP_FORM);
t.check("add by hand", res.status === 200);
res = await submit(kim, [["text", "   "]], ADD_FOLLOW_UP_FORM);
t.check("blank rejected", (await res.text()).includes("할 일을 200자 이내로 입력해 주세요."));
section = followUpSection(await text(kim));
t.check("both open with count", section.includes("투자 자료 보내기") && section.includes("점심 약속 잡기") && /할 일\s*2/.test(section));
await submit(hong, [["text", "견적서 보내기"]], ADD_FOLLOW_UP_FORM);

let page = visible(await text(`${BASE}/follow-ups`));
t.check("overview lists everyone with names", ["김철수", "홍길동", "투자 자료 보내기", "점심 약속 잡기", "견적서 보내기"].every((s) => page.includes(s)));
t.check("sidebar links to /follow-ups", (await text(BASE)).includes('href="/follow-ups"'));

res = await submit(kim, [], "완료: 점심 약속 잡기");
section = followUpSection(await text(kim));
t.check("done item collapsed", res.status === 200 && /완료한 할 일\s*1\s*개/.test(section) && /할 일\s*1/.test(section));
t.check("done hidden from overview", !visible(await text(`${BASE}/follow-ups`)).includes("점심 약속 잡기"));
html = await text(`${BASE}/follow-ups?done=1`);
t.check("done shown with filter, marked done", visible(html).includes("점심 약속 잡기") && /aria-pressed="true"/.test(html));

await submit(kim, [], "완료 취소: 점심 약속 잡기");
t.check("undo brings it back", visible(await text(`${BASE}/follow-ups`)).includes("점심 약속 잡기"));
await submit(kim, [], "삭제: 점심 약속 잡기");
t.check("deleted item gone", !visible(await text(`${BASE}/follow-ups?done=1`)).includes("점심 약속 잡기"));

await deletePerson(hong);
page = visible(await text(`${BASE}/follow-ups`));
t.check("person's follow-ups removed with them", !page.includes("견적서 보내기") && page.includes("투자 자료 보내기"));
await deletePerson(kim);
t.check("empty overview message", visible(await text(`${BASE}/follow-ups`)).includes("남은 할 일이 없습니다."));

process.exit(t.report() ? 0 : 1);
