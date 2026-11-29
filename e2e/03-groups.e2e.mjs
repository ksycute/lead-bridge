// 03: relationship-type groups.
import { addPerson, BASE, deletePerson, PERSON_FORM, submit, suite, text, visible } from "./lib.mjs";

const t = suite("03 groups");
const types = (...ts) => ts.map((x) => ["relationshipTypes", x]);
const kim = await addPerson("김철수", [["company", "에이비씨"], ...types("investor", "partner")]);
const lee = await addPerson("이영희", types("customer"));
const park = await addPerson("박민수");
const choi = await addPerson("최지원", types("investor"));

let page = visible(await text(`${BASE}/groups`));
t.check("relationship axis shown", page.includes("관계 유형"));
t.check("investor 2", /투자자\s*2\s*명/.test(page));
t.check("customer 1", /고객\s*1\s*명/.test(page));
t.check("partner 1", /파트너\s*1\s*명/.test(page));
t.check("empty peer group shown with 0", /동료\s*0\s*명/.test(page));
t.check("unclassified 1", /미분류\s*1\s*명/.test(page));
const html = await text(`${BASE}/groups`);
for (const key of ["investor", "customer", "partner", "peer", "other", "unclassified"]) {
  t.check(`card links to ${key}`, html.includes(`href="/groups/relationship/${key}"`));
}

// Member tables only (the sidebar's streamed people list lands outside <aside>)
const table = (h) => visible((h.match(/<table[\s\S]*?<\/table>/) ?? [""])[0]);
page = table(await text(`${BASE}/groups/relationship/investor`));
t.check("investor detail lists 김철수 and 최지원 only", page.includes("김철수") && page.includes("최지원") && !page.includes("이영희") && !page.includes("박민수"));
const partner = await text(`${BASE}/groups/relationship/partner`);
t.check("multi-type person also in partner", table(partner).includes("김철수"));
t.check("member links to person page", partner.includes(`href="${new URL(kim).pathname}"`));
t.check("unclassified lists 박민수", table(await text(`${BASE}/groups/relationship/unclassified`)).includes("박민수"));
t.check("empty group explains itself", visible(await text(`${BASE}/groups/relationship/peer`)).includes("이 그룹에 속한 사람이 없습니다."));
t.check("unknown group -> not found", (await text(`${BASE}/groups/relationship/boss`)).includes("찾을 수 없는 페이지입니다."));

await submit(`${park}/edit`, [["name", "박민수"], ...types("peer")], PERSON_FORM);
page = visible(await text(`${BASE}/groups`));
t.check("after edit: peer 1, unclassified card hidden", /동료\s*1\s*명/.test(page) && !page.includes("미분류"));
t.check("sidebar links to /groups", (await text(BASE)).includes('href="/groups"'));

for (const p of [kim, lee, park, choi]) await deletePerson(p);
process.exit(t.report() ? 0 : 1);
