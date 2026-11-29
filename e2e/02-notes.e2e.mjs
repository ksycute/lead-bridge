// 02: text notes + timeline.
import { addPerson, deletePerson, NOTE_FORM, submit, suite, text } from "./lib.mjs";

const t = suite("02 notes");
const person = await addPerson("김철수");
const other = await addPerson("홍길동");

let html = await text(person);
t.check("empty timeline message", html.includes("아직 기록이 없습니다."));
const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(new Date());
t.check(`date defaults to today in Korea (${today})`, html.includes(`value="${today}"`));

let res = await submit(person, [["metOn", today], ["body", "   "]], NOTE_FORM);
t.check("empty body rejected", (await res.text()).includes("기록 내용을 입력해 주세요."));
res = await submit(person, [["metOn", "2026-02-30"], ["body", "내용"]], NOTE_FORM);
html = await res.text();
t.check("impossible date rejected", html.includes("만난 날짜를 입력해 주세요."));
t.check("typed body echoed after error", html.includes('"body":"내용"'));
t.check("nothing saved after errors", (await text(person)).includes("아직 기록이 없습니다."));

await submit(person, [["metOn", "2026-11-01"], ["body", "첫 만남: 판교 IR 행사\r\n골프 좋아함"]], NOTE_FORM);
await submit(person, [["metOn", "2026-11-20"], ["body", "두 번째 만남"]], NOTE_FORM);
res = await submit(person, [["metOn", "2026-11-10"], ["body", "중간 통화"]], NOTE_FORM);
t.check("save goes to the review page", res.status === 303 && /\/notes\/\d+\/review$/.test(res.headers.get("location") ?? ""));

html = await text(person);
const order = ["두 번째 만남", "중간 통화", "첫 만남: 판교 IR 행사"].map((s) => html.indexOf(s));
t.check(`timeline newest first (${order})`, order.every((i) => i > 0) && order[0] < order[1] && order[1] < order[2]);
t.check("Korean date with weekday", html.includes("2026년 11월 20일 금요일"));
t.check("CRLF stored as plain line breaks", html.includes("첫 만남: 판교 IR 행사\n골프 좋아함"));
t.check("other person's page has no notes", (await text(other)).includes("아직 기록이 없습니다."));

await deletePerson(person);
t.check("notes gone with person", !(await text(person)).includes("두 번째 만남"));
await deletePerson(other);

process.exit(t.report() ? 0 : 1);
