// 12: business card photo -> prefilled new-person form. The fake card reader
// reads the card from the file name: "이름_회사_직함_전화_이메일_기타….png";
// "명함아님" -> not a card, "!명함실패" -> reader error.
import sharp from "sharp";
import { abs, BASE, deletePerson, PERSON_FORM, profileOf, submit, suite, text, visible } from "./lib.mjs";

const t = suite("12 business card");
const NEW = `${BASE}/people/new`;
const CARD_FORM = 'name="card"';
const photo = (w = 3000, h = 1800) =>
  sharp({ create: { width: w, height: h, channels: 3, background: "#ffffff" } }).png().toBuffer();
const scan = async (fileName, bytes) =>
  submit(NEW, [["card", new Blob([bytes ?? (await photo())], { type: "image/png" }), fileName]], CARD_FORM);
const cardImageOf = (html) => html.match(/card-[0-9a-f]{16}\.jpg/)?.[0];

t.check("new-person page offers card scanning", (await text(NEW)).includes('name="card"') && visible(await text(NEW)).includes("명함 사진으로 채우기"));

// 1. Read a card -> values to prefill the form
let res = await scan("김철수_에이비씨 주식회사_대표이사_010-1234-5678_kim@abc.com_경영지원팀_www.abc.com.png");
let html = await res.text();
const image = cardImageOf(html);
t.check("card read into form values", res.status === 200 && ['"name":"김철수"', '"company":"에이비씨 주식회사"', '"title":"대표이사"', '"phone":"010-1234-5678"', '"email":"kim@abc.com"'].every((s) => html.includes(s)));
t.check("other card lines kept as details", html.includes("경영지원팀\\nwww.abc.com"));
t.check("no duplicates for a new person", html.includes('"duplicates":[]'));

// 2. The saved photo is served, shrunk for the model
res = await fetch(`${BASE}/api/cards/${image}`);
const meta = await sharp(Buffer.from(await res.arrayBuffer())).metadata();
t.check(`card photo saved and resized (${meta.width}x${meta.height})`, res.status === 200 && res.headers.get("content-type") === "image/jpeg" && meta.format === "jpeg" && meta.width === 1568);
t.check("bad card file names refused", (await fetch(`${BASE}/api/cards/..%2Fpeople.db`)).status === 404);

// 3. Save the (edited) person with the card
res = await submit(
  NEW,
  [
    ["name", "김철수"],
    ["company", "에이비씨"],
    ["title", "대표이사"],
    ["phone", "010-1234-5678"],
    ["email", "kim@abc.com"],
    ["cardImage", image],
    ["cardDetails", "경영지원팀\nwww.abc.com"],
  ],
  PERSON_FORM,
);
t.check("person created from the card", res.status === 303);
const kim = abs(res);
html = await text(kim);
const profile = profileOf(html);
t.check("profile has the (edited) values", profile.includes("에이비씨") && profile.includes("kim@abc.com") && profile.includes("대표이사"));
t.check("card row shows photo and details", profile.includes("명함") && html.includes(`src="/api/cards/${image}"`) && profile.includes("경영지원팀"));
t.check("edit form keeps the card details field", (await text(`${kim}/edit`)).includes('name="cardDetails"'));

// 4. Duplicates
res = await scan("김철수_에이비씨_이사__kim@ABC.com.png");
html = await res.text();
t.check("possible duplicate flagged with a link target", html.includes('"duplicates":[{"id":') && html.includes(`"id":${new URL(kim).pathname.split("/").pop()}`));

// 5. Not a card, reader failure, bad files
t.check("not a card -> explanation", (await (await scan("명함아님.png")).text()).includes("명함 사진이 아닌 것 같습니다"));
t.check("reader failure -> type it in", (await (await scan("!명함실패.png")).text()).includes("직접 입력해 주세요"));
t.check("HEIC explained", (await (await scan("IMG_0001.HEIC")).text()).includes("HEIC"));
t.check("other formats refused", (await (await scan("card.pdf")).text()).includes("JPG, PNG, WebP 사진만"));
t.check("broken image refused", (await (await scan("broken.png", Buffer.from("not an image"))).text()).includes("사진을 열지 못했습니다"));
res = await submit(NEW, [], CARD_FORM);
t.check("no file -> asks for one", (await res.text()).includes("명함 사진을 골라 주세요."));

// 6. A card name that wasn't really saved is ignored
res = await submit(NEW, [["name", "박민수"], ["cardImage", "card-0000000000000000.jpg"]], PERSON_FORM);
const park = abs(res);
t.check("forged card photo not attached", !(await text(park)).includes("/api/cards/card-0000000000000000.jpg"));

// 7. Deleting the person deletes the card photo
await deletePerson(kim);
t.check("card photo removed with the person", (await fetch(`${BASE}/api/cards/${image}`)).status === 404);
await deletePerson(park);

process.exit(t.report() ? 0 : 1);
