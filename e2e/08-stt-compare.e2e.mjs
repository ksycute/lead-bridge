// 08: OpenAI as a second speech-to-text service + side-by-side comparison.
// Fake transcribers: Returnzero -> "(가짜 변환) …", OpenAI -> "(가짜 OpenAI 변환) …",
// "!오픈AI실패" makes only OpenAI fail.
import { abs, addPerson, AUDIO_FORM, BASE, deletePerson, submit, suite, text, visible } from "./lib.mjs";

const t = suite("08 stt compare");
const SETTINGS = `${BASE}/settings`;
const COMPARE = `${BASE}/settings/compare`;
const SERVICE_FORM = 'name="service"';
const upload = (person, content) =>
  submit(person, [["metOn", "2026-11-28"], ["audio", new Blob([content], { type: "audio/mp4" }), "memo.m4a"]], AUDIO_FORM);
const noteIdOf = (url) => url.match(/notes\/(\d+)\/review/)[1];
const checkedService = (html) =>
  [...html.matchAll(/<input[^>]*name="service"[^>]*>/g)].map((m) => m[0]).find((tag) => tag.includes("checked"))?.match(/value="(\w+)"/)?.[1];

const kim = await addPerson("김철수");

// 1. Default service is Returnzero; settings show it and key status
let html = await text(SETTINGS);
t.check("default service is Returnzero", checkedService(html) === "rtzr");
t.check("key status shown without values", visible(html).includes("API 키 없음") && html.includes("OPENAI_API_KEY"));
t.check("settings links to the comparison page", html.includes('href="/settings/compare"'));
let res = await upload(kim, "첫 녹음 내용");
const first = abs(res);
t.check("upload uses Returnzero by default", (await text(first)).includes("(가짜 변환) 첫 녹음 내용"));

// 2. Switch to OpenAI
res = await submit(SETTINGS, [["service", "openai"]], SERVICE_FORM);
t.check("service saved", res.status === 200 && checkedService(await text(SETTINGS)) === "openai");
res = await upload(kim, "두 번째 녹음");
const second = abs(res);
t.check("upload now uses OpenAI", (await text(second)).includes("(가짜 OpenAI 변환) 두 번째 녹음"));
await submit(SETTINGS, [["service", "rtzr"]], SERVICE_FORM);

// 3. Compare a recording side by side
html = await text(COMPARE);
t.check("picker lists recordings", visible(html).includes("김철수") && html.includes(`value="${noteIdOf(first)}"`));
const firstCompare = `${COMPARE}?note=${noteIdOf(first)}`;
html = await text(firstCompare);
t.check("selected recording not compared yet", visible(html).includes("아직 비교하지 않았습니다") && /<audio[^>]*\/api\/notes\/\d+\/audio/.test(html));
res = await submit(firstCompare, [], "두 서비스로 변환해 비교");
html = visible(await text(firstCompare));
t.check("both results side by side", res.status === 200 && html.includes("(가짜 변환) 첫 녹음 내용") && html.includes("(가짜 OpenAI 변환) 첫 녹음 내용"));
t.check("timings shown", /\d+\.\d\s*초/.test(html));
t.check("comparison doesn't change the note", (await text(first)).includes("(가짜 변환) 첫 녹음 내용") && !(await text(first)).includes("(가짜 OpenAI 변환) 첫 녹음 내용"));

// 4. Verdicts and tally
res = await submit(firstCompare, [], "OpenAI가 더 정확");
html = await text(firstCompare);
t.check("verdict recorded", res.status === 200 && /aria-pressed="true"[^>]*>OpenAI가 더 정확|OpenAI가 더 정확/.test(html) && /OpenAI\s*1/.test(visible(html)));
t.check("tally counts judged recordings", /비교한 녹음\s*1\s*개/.test(visible(html)));
await submit(firstCompare, [], "OpenAI가 더 정확"); // pressing again clears it
t.check("verdict can be cleared", /비교한 녹음\s*0\s*개/.test(visible(await text(firstCompare))));

// 5. One service failing doesn't hide the other
res = await upload(kim, "긴 녹음 !오픈AI실패");
const third = abs(res);
const thirdCompare = `${COMPARE}?note=${noteIdOf(third)}`;
await submit(thirdCompare, [], "두 서비스로 변환해 비교");
html = visible(await text(thirdCompare));
t.check("one failure shown next to the other's result", html.includes("(가짜 변환) 긴 녹음") && html.includes("가짜 OpenAI 변환기 실패"));
t.check("history lists comparisons", (html.match(/판정 전/g) ?? []).length >= 2);

// 6. Comparisons go with their recordings
await deletePerson(kim);
t.check("no recordings -> empty state", visible(await text(COMPARE)).includes("아직 올린 녹음이 없습니다."));

process.exit(t.report() ? 0 : 1);
