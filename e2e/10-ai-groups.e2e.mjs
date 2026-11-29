// 10: AI industry / interest groups. The fake grouper makes one industry group
// per company ("<company> 업계") and one interest group per tag; it also returns
// an unknown member id and an empty group ("빈 그룹") that must be dropped.
// A person tagged "!그룹실패" makes it fail.
import { addPerson, BASE, decode, deletePerson, PERSON_FORM, submit, suite, text, visible } from "./lib.mjs";

const t = suite("10 ai groups");
const GROUPS = `${BASE}/groups`;
const tags = (s) => ["tags", s];

const kim = await addPerson("김철수", [["company", "에이비씨"], tags("골프, 반도체")]);
const lee = await addPerson("이영희", [["company", "에이비씨"], tags("골프")]);
const park = await addPerson("박민수", [tags("와인")]);

let page = visible(await text(GROUPS));
t.check("industry and interest sections", page.includes("업종") && page.includes("관심사"));
t.check("nothing built before the button", page.includes("아직 AI 그룹을 만들지 않았습니다.") && page.includes("AI 그룹을 만들면 여기에 나옵니다."));

let res = await submit(GROUPS, [], "AI 그룹 만들기");
page = visible(await text(GROUPS));
t.check("groups built", res.status === 200 && /에 만듦/.test(page));
t.check("industry group with members", /에이비씨 업계\s*2\s*명/.test(page));
t.check("interest groups; a person can be in several", /골프\s*2\s*명/.test(page) && /반도체\s*1\s*명/.test(page) && /와인\s*1\s*명/.test(page));
t.check("empty group dropped", !page.includes("빈 그룹"));
t.check("relationship groups still there", page.includes("관계 유형") && page.includes("미분류"));

// Detail page: members and reason
const html = await text(GROUPS);
const golfId = [...html.matchAll(/href="\/groups\/ai\/(\d+)"[\s\S]*?<\/a>/g)].find((m) => m[0].includes("골프"))?.[1];
const detail = await text(`${GROUPS}/ai/${golfId}`);
const table = visible((detail.match(/<table[\s\S]*?<\/table>/) ?? [""])[0]);
t.check("detail shows why", decode(visible(detail)).includes('(가짜 이유) 모두 "골프" 태그'));
t.check("detail lists members only", table.includes("김철수") && table.includes("이영희") && !table.includes("박민수"));
t.check("member links to person", detail.includes(`href="${new URL(kim).pathname}"`));
t.check("unknown group -> not found", (await text(`${GROUPS}/ai/999999`)).includes("찾을 수 없는 페이지입니다."));

// Groups only change on the button
const choi = await addPerson("최지원", [tags("등산")]);
t.check("new person not grouped until rebuild", !visible(await text(GROUPS)).includes("등산"));
await submit(GROUPS, [], "다시 만들기");
t.check("rebuild picks them up", /등산\s*1\s*명/.test(visible(await text(GROUPS))));

// Failure keeps existing groups
await submit(`${park}/edit`, [["name", "박민수"], tags("와인, !그룹실패")], PERSON_FORM);
await submit(GROUPS, [], "다시 만들기");
page = visible(await text(GROUPS));
t.check("failure explained, previous groups kept", page.includes("그룹을 새로 만들지 못했습니다") && page.includes("가짜 그룹 실패") && /등산\s*1\s*명/.test(page));

// Deleting a person removes them from groups
await deletePerson(park);
page = visible(await text(GROUPS));
t.check("deleted person leaves groups; emptied group hidden", !/와인\s*\d+\s*명/.test(page) && /골프\s*2\s*명/.test(page));

for (const p of [kim, lee, choi]) await deletePerson(p);
process.exit(t.report() ? 0 : 1);
