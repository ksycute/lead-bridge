// 07: recording upload + speech-to-text. The fake transcriber returns the
// uploaded file's text: "!변환실패" fails, "!키워드" echoes the keywords.
import {
  abs,
  addPerson,
  AUDIO_FORM,
  BASE,
  deletePerson,
  inputs,
  profileOf,
  REANALYZE_FORM,
  REVIEW_FORM,
  submit,
  suite,
  text,
  TRASH,
  visible,
} from "./lib.mjs";

const t = suite("07 audio");
const recording = (content) => new Blob([content], { type: "audio/mp4" });
const upload = (person, content, name = "memo.m4a", metOn = "2026-11-28") =>
  submit(person, [["metOn", metOn], ["audio", recording(content), name]], AUDIO_FORM);
const audioUrlOf = (html) => html.match(/\/api\/notes\/\d+\/audio/)?.[0];

const kim = await addPerson("김철수");
t.check("person page has text and audio tabs", visible(await text(kim)).includes("녹음") && (await text(kim)).includes('name="audio"'));

// 1. Upload -> transcribe -> analyze -> review
const content = "회사: 디이에프\n#반도체\n할 일: 자료 보내기";
let res = await upload(kim, content);
t.check(`upload redirects to review (${res.status})`, res.status === 303 && /\/review$/.test(res.headers.get("location") ?? ""));
const review = abs(res);
let html = await text(review);
t.check("review has the recording player", /<audio[^>]*src="\/api\/notes\/\d+\/audio"/.test(html));
t.check("transcript in the editable memo", html.includes("(가짜 변환) 회사: 디이에프"));
t.check("analysis ran on the transcript", html.includes('value="디이에프"') && /\+\s*반도체/.test(visible(html)));

// 2. Original is kept and served with Range support
const audioUrl = `${BASE}${audioUrlOf(html)}`;
res = await fetch(audioUrl);
const bytes = new Uint8Array(await res.arrayBuffer());
t.check("recording served", res.status === 200 && res.headers.get("content-type") === "audio/mp4" && new TextDecoder().decode(bytes) === content);
res = await fetch(audioUrl, { headers: { Range: "bytes=0-3" } });
t.check("range request -> 206", res.status === 206 && res.headers.get("content-range") === `bytes 0-3/${bytes.length}` && (await res.arrayBuffer()).byteLength === 4);

// 3. Apply; timeline keeps a player
const entries = [["summary", "녹음 요약"]];
for (const i of inputs(html)) {
  if (["apply_field", "tag", "apply_followup"].includes(i.name)) entries.push([i.name, i.value]);
  else if (i.name?.startsWith("value_") || i.name?.startsWith("followup_")) entries.push([i.name, i.value ?? ""]);
}
res = await submit(review, entries, REVIEW_FORM);
html = await text(kim);
t.check("apply works for audio notes", res.status === 303 && profileOf(html).includes("디이에프"));
t.check("timeline has the player", html.includes(audioUrlOf(html) ?? "missing") && /<audio/.test(html));

// 4. Conversion failure keeps note + recording; typing the text by hand recovers
res = await upload(kim, "잡음뿐 !변환실패");
const failed = abs(res);
html = await text(failed);
t.check("failure explained with retry", html.includes("음성을 텍스트로 바꾸지 못했습니다. 녹음은 저장되어 있습니다.") && html.includes("가짜 변환기 실패") && html.includes("다시 변환"));
t.check("AI waits for the transcript", html.includes("음성이 텍스트로 바뀌면 AI 제안이 나옵니다."));
t.check("failed recording still playable", (await fetch(`${BASE}${audioUrlOf(html)}`)).status === 200);
t.check("timeline badge", visible(await text(kim)).includes("변환 실패 · 다시 시도"));
res = await submit(failed, [], "다시 변환");
t.check("retry runs (and fails again for this file)", res.status === 200 && (await text(failed)).includes("가짜 변환기 실패"));
res = await submit(failed, [["body", "직접 적은 내용 #수동"]], REANALYZE_FORM);
html = await text(failed);
t.check("hand-typed text counts as transcript and gets analyzed", !html.includes("음성을 텍스트로 바꾸지 못했습니다") && /\+\s*수동/.test(visible(html)));

// 5. Validation
res = await submit(kim, [["metOn", "2026-11-28"]], AUDIO_FORM);
t.check("no file -> error", (await res.text()).includes("녹음 파일을 골라 주세요."));
res = await upload(kim, "x", "memo.ogg");
t.check("unsupported format -> error", (await res.text()).includes("m4a, mp3, wav, flac, amr, mp4 파일만 올릴 수 있습니다."));
res = await upload(kim, "x", "memo.m4a", "2026-02-30");
t.check("bad date -> error", (await res.text()).includes("만난 날짜를 입력해 주세요."));

// 6. Keywords in settings reach the transcriber
res = await submit(`${BASE}/settings`, [["keywords", "디이에프\nSTT\n디이에프\n" + "가".repeat(21)]], 'name="keywords"');
t.check("keywords saved", res.status === 200 && (await res.text()).includes('"saved":true'));
html = await text(`${BASE}/settings`);
t.check("settings shows keywords and which Returnzero skips", html.includes("디이에프\nSTT") && /저장된 키워드\s*2\s*개/.test(visible(html)) && visible(html).includes("STT"));
res = await upload(kim, "!키워드 테스트");
t.check("transcriber got the keywords", (await text(abs(res))).includes("[키워드: 디이에프, STT]"));
t.check("sidebar links to settings", (await text(BASE)).includes('href="/settings"'));

// 7. Deleting a note / person removes recordings
const keywordReview = abs(res);
const keywordAudio = `${BASE}${audioUrlOf(await text(keywordReview))}`;
await submit(keywordReview, [], TRASH);
t.check("deleting a note removes its recording", (await fetch(keywordAudio)).status === 404);
await deletePerson(kim);
t.check("deleting a person removes their recordings", (await fetch(audioUrl)).status === 404);

await submit(`${BASE}/settings`, [["keywords", ""]], 'name="keywords"');
process.exit(t.report() ? 0 : 1);
