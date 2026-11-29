import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "lead-bridge-cards-"));
vi.stubEnv("LEAD_BRIDGE_DATA_DIR", dataDir);
afterAll(() => fs.rmSync(dataDir, { recursive: true, force: true }));

const { openDb } = await import("@/db/client");
const cards = await import("./cards");
const { createPerson, getPerson, parsePersonForm, updatePerson } = await import("./people");

const base = {
  name: "",
  company: null,
  title: null,
  phone: null,
  email: null,
  firstMetPlace: null,
  firstMetDate: null,
  relationshipTypes: [],
  tags: [],
};

const png = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: "#ffffff" } }).png().toBuffer();

describe("checkCardUpload", () => {
  it("accepts JPG/PNG/WebP and explains HEIC, other formats, empty and huge files", () => {
    expect(cards.checkCardUpload(new File(["x"], "card.JPG")).ok).toBe(true);
    expect(cards.checkCardUpload(new File(["x"], "card.webp")).ok).toBe(true);
    const heic = cards.checkCardUpload(new File(["x"], "IMG_0001.HEIC"));
    expect(heic.ok === false && heic.error).toContain("HEIC");
    expect(cards.checkCardUpload(new File(["x"], "card.pdf")).ok).toBe(false);
    expect(cards.checkCardUpload(new File([], "card.png")).ok).toBe(false);
    expect(cards.checkCardUpload(null).ok).toBe(false);
  });
});

describe("prepareCardImage", () => {
  it("shrinks large photos to 1568px on the long edge, as JPEG", async () => {
    const out = await cards.prepareCardImage(await png(4000, 2400));
    const meta = await sharp(out).metadata();
    expect([meta.format, meta.width, meta.height]).toEqual(["jpeg", 1568, 941]);
  });

  it("keeps small photos at their size and rejects non-images", async () => {
    const meta = await sharp(await cards.prepareCardImage(await png(800, 500))).metadata();
    expect([meta.width, meta.height]).toEqual([800, 500]);
    await expect(cards.prepareCardImage(Buffer.from("not an image"))).rejects.toThrow();
  });

  it("saves under DATA_DIR/cards with a safe name, and removes it", async () => {
    const name = await cards.saveCardImage(await cards.prepareCardImage(await png(10, 10)));
    expect(cards.isCardFileName(name)).toBe(true);
    expect(await cards.cardExists(name)).toBe(true);
    expect(cards.cardPath(name)).toBe(path.join(dataDir, "cards", name));
    expect(() => cards.cardPath("../people.db")).toThrow();
    expect(await cards.cardExists("../x")).toBe(false);
    await cards.removeCardImage(name);
    expect(await cards.cardExists(name)).toBe(false);
  });
});

describe("normalizeCard", () => {
  it("trims, removes spaces inside a readable email, dedupes details", () => {
    expect(
      cards.normalizeCard({
        isBusinessCard: true,
        name: " 김철수 ",
        company: "에이비씨  주식회사",
        title: "대표이사",
        phone: "010-1234-5678",
        email: "kim @ abc.com",
        details: ["경영지원팀", "  ", "경영지원팀", "www.abc.com"],
      }),
    ).toEqual({
      name: "김철수",
      company: "에이비씨 주식회사",
      title: "대표이사",
      phone: "010-1234-5678",
      email: "kim@abc.com",
      details: "경영지원팀\nwww.abc.com",
    });
  });

  it("moves an unreadable email to details instead of dropping it", () => {
    const card = cards.normalizeCard({
      isBusinessCard: true,
      name: "김철수",
      company: "",
      title: "",
      phone: "",
      email: "kim(at)abc",
      details: [],
    });
    expect([card.email, card.details]).toEqual(["", "이메일(확인 필요): kim(at)abc"]);
  });
});

describe("findPossibleDuplicates", () => {
  let db: ReturnType<typeof openDb>;
  beforeEach(() => {
    db = openDb(":memory:");
    createPerson(db, { ...base, name: "김철수", company: "에이비씨", phone: "010-1234-5678", email: "Kim@abc.com" });
    createPerson(db, { ...base, name: "김철수", company: "다른회사" });
    createPerson(db, { ...base, name: "이영희" });
  });
  const names = (list: { name: string; company: string | null }[]) => list.map((p) => `${p.name}/${p.company}`);

  it("matches by email (case-insensitive), phone digits, or name at the same company", () => {
    expect(names(cards.findPossibleDuplicates(db, { name: "", company: "", phone: "", email: "kim@ABC.com" }))).toEqual(["김철수/에이비씨"]);
    expect(names(cards.findPossibleDuplicates(db, { name: "", company: "", phone: "+82 010 1234 5678".replace("+82 ", ""), email: "" }))).toEqual([
      "김철수/에이비씨",
    ]);
    expect(names(cards.findPossibleDuplicates(db, { name: "김철수", company: "에이비씨", phone: "", email: "" }))).toEqual(["김철수/에이비씨"]);
    expect(names(cards.findPossibleDuplicates(db, { name: "이영희", company: "아무회사", phone: "", email: "" }))).toEqual(["이영희/null"]);
    expect(cards.findPossibleDuplicates(db, { name: "박민수", company: "", phone: "", email: "" })).toEqual([]);
  });
});

describe("person form card fields", () => {
  const form = (entries: [string, string][]) => {
    const fd = new FormData();
    for (const [k, v] of entries) fd.append(k, v);
    return fd;
  };

  it("takes a valid card file name and details; ignores bad names", () => {
    const ok = parsePersonForm(form([["name", "김철수"], ["cardImage", "card-0123456789abcdef.jpg"], ["cardDetails", "경영지원팀\r\n주소"]]));
    expect(ok.ok && [ok.data.cardImage, ok.data.cardDetails]).toEqual(["card-0123456789abcdef.jpg", "경영지원팀\n주소"]);
    const bad = parsePersonForm(form([["name", "김철수"], ["cardImage", "../../etc/passwd"]]));
    expect(bad.ok && "cardImage" in bad.data).toBe(false);
  });

  it("editing without card fields leaves them alone", () => {
    const db = openDb(":memory:");
    const p = createPerson(db, { ...base, name: "김철수", cardImage: "card-0123456789abcdef.jpg", cardDetails: "주소" });
    const parsed = parsePersonForm(form([["name", "김철수"], ["title", "이사"]]));
    if (!parsed.ok) throw new Error("parse failed");
    updatePerson(db, p.id, parsed.data);
    expect(getPerson(db, p.id)).toMatchObject({ title: "이사", cardImage: "card-0123456789abcdef.jpg", cardDetails: "주소" });
  });
});
