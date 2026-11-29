// 01: add / view / edit / validate / delete a person.
import { abs, BASE, deletePerson, PERSON_FORM, profileOf, submit, suite, text, visible } from "./lib.mjs";

const t = suite("01 people");

t.check("empty list message", (await text(BASE)).includes("아직 등록된 사람이 없습니다."));

// Validation errors keep what was typed (streamed as action state)
let res = await submit(
  `${BASE}/people/new`,
  [["name", ""], ["company", "에이비씨"], ["email", "bad-email"], ["relationshipTypes", "investor"]],
  PERSON_FORM,
);
let html = await res.text();
t.check("invalid form is not saved", res.status === 200);
t.check("name required error", html.includes("이름을 입력해 주세요."));
t.check("email error", html.includes("이메일 형식이 아닙니다."));
t.check("typed values echoed", html.includes('"company":"에이비씨"') && html.includes('"relationshipTypes":["investor"]'));

res = await submit(
  `${BASE}/people/new`,
  [
    ["name", "김철수"],
    ["company", "에이비씨"],
    ["title", "대표"],
    ["email", "kim@example.com"],
    ["firstMetPlace", "판교 IR 행사"],
    ["firstMetDate", "2026-11-20"],
    ["relationshipTypes", "investor"],
    ["relationshipTypes", "partner"],
    ["tags", "골프, 반도체"],
  ],
  PERSON_FORM,
);
t.check(`create redirects to detail (${res.status})`, res.status === 303 && /\/people\/\d+$/.test(res.headers.get("location") ?? ""));
const person = abs(res);

let profile = profileOf(await text(person));
t.check("detail shows fields", ["에이비씨", "대표", "kim@example.com", "판교 IR 행사", "2026-11-20"].every((s) => profile.includes(s)));
t.check("detail shows both relationship types", profile.includes("투자자") && profile.includes("파트너"));
t.check("detail shows tags", profile.includes("골프") && profile.includes("반도체"));
t.check("list shows person", visible(await text(BASE)).includes("김철수"));

html = await text(`${person}/edit`);
t.check("edit form prefilled", html.includes('value="골프, 반도체"') && html.includes('value="kim@example.com"'));
res = await submit(
  `${person}/edit`,
  [["name", "김철수"], ["company", "에이비씨"], ["title", "이사"], ["email", "kim@example.com"], ["relationshipTypes", "partner"], ["tags", ""]],
  PERSON_FORM,
);
t.check("edit redirects to detail", res.status === 303 && abs(res) === person);
profile = profileOf(await text(person));
t.check("edit saved title", profile.includes("이사") && !profile.includes("대표"));
t.check("edit removed investor", !profile.includes("투자자") && profile.includes("파트너"));
t.check("edit cleared tags and first met place", profile.includes("태그가 없습니다.") && !profile.includes("판교 IR 행사"));

t.check("missing person -> not found", (await text(`${BASE}/people/99999`)).includes("찾을 수 없는 페이지입니다."));
t.check("bad id -> not found", (await text(`${BASE}/people/abc`)).includes("찾을 수 없는 페이지입니다."));

res = await deletePerson(person);
t.check("delete redirects home", res.status === 303 && new URL(abs(res)).pathname === "/");
t.check("list empty after delete", (await text(BASE)).includes("아직 등록된 사람이 없습니다."));

process.exit(t.report() ? 0 : 1);
