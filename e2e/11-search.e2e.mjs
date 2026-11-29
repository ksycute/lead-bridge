// 11: search by name, company, tags and note text.
import { addPerson, addReviewedNote, BASE, deletePerson, suite, text, visible } from "./lib.mjs";

const t = suite("11 search");
const searchPage = (q) => text(`${BASE}/search?q=${encodeURIComponent(q)}`);
const results = (html) => {
  // Visible text of the results list only (the sidebar lists everyone).
  const start = html.indexOf("검색 결과");
  return start < 0 ? "" : visible(html.slice(start));
};

const kim = await addPerson("김철수", [["company", "반도체소재"], ["tags", "골프"]]);
const lee = await addPerson("이영희", [["title", "Fintech 리드"], ["tags", "반도체 투자"]]);
const park = await addPerson("박반도");
const other = await addPerson("최지원", [["company", "무관"]]);
await addReviewedNote(lee, "2026-11-01", "반도체 업황 이야기를 길게 나눔");

t.check("sidebar has a search box", /<form[^>]*action="\/search"/.test(await text(BASE)) && (await text(BASE)).includes('name="q"'));
t.check("empty query asks for input", visible(await searchPage("  ")).includes("검색어를 입력해 주세요."));

let html = await searchPage("반도");
let list = results(html);
t.check("partial Korean match finds three people", /사람\s*3\s*명/.test(list));
const order = ["박반도", "김철수", "이영희"].map((n) => list.indexOf(n));
t.check(`name matches first (${order})`, order.every((i) => i >= 0) && order[0] < order[1] && order[1] < order[2]);
t.check("unrelated person not listed", !list.includes("최지원"));
t.check("matched fields labelled", list.includes("이름") && list.includes("회사") && list.includes("태그"));
t.check("match highlighted", /<mark[^>]*>반도<\/mark>/.test(html));
const leeId = new URL(lee).pathname.split("/").pop();
const noteLink = html.match(new RegExp(`/people/${leeId}#note-(\\d+)`));
t.check("note match links to the note on the timeline", !!noteLink && list.includes("2026년 11월 1일"));
t.check("timeline has the anchor", (await text(lee)).includes(`id="note-${noteLink?.[1]}"`));
t.check("results link to person pages", html.includes(`href="${new URL(park).pathname}"`) && html.includes(`href="${new URL(kim).pathname}"`));

t.check("Latin letters case-insensitive", /사람\s*1\s*명/.test(results(await searchPage("fintech"))) && results(await searchPage("fintech")).includes("이영희"));
t.check("reviewed summary is searchable", results(await searchPage("요약 2026-11-01")).includes("이영희"));
t.check("no match message", visible(await searchPage("없는말")).includes("일치하는 사람이나 기록이 없습니다."));
t.check("% is literal", visible(await searchPage("%")).includes("일치하는 사람이나 기록이 없습니다."));

html = await searchPage("<b>x</b>");
t.check("query is shown as text, not markup", !html.includes("<b>x</b>") && html.includes("&lt;b&gt;x&lt;/b&gt;"));

for (const p of [kim, lee, park, other]) await deletePerson(p);
t.check("deleted people disappear from search", visible(await searchPage("반도")).includes("일치하는 사람이나 기록이 없습니다."));

process.exit(t.report() ? 0 : 1);
