import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "lead-bridge-compare-"));
vi.stubEnv("LEAD_BRIDGE_DATA_DIR", dataDir);
afterAll(() => fs.rmSync(dataDir, { recursive: true, force: true }));

const { openDb } = await import("@/db/client");
const { saveRecording } = await import("./audio");
const { TranscriptionError } = await import("./ai/transcriber");
const { getSttService, openaiKeywords, setSttService } = await import("./keywords");
const { createNote, listNotes } = await import("./notes");
const { createPerson } = await import("./people");
const { attachRecording, createAudioNote } = await import("./transcription");
const { compareTranscribers, listComparisons, listRecordings, setVerdict, tallyVerdicts } = await import("./stt-compare");

const person = {
  name: "김철수",
  company: null,
  title: null,
  phone: null,
  email: null,
  firstMetPlace: null,
  firstMetDate: null,
  relationshipTypes: [],
  tags: [],
};

describe("service setting and keyword rules", () => {
  it("defaults to Returnzero and remembers the choice", () => {
    const db = openDb(":memory:");
    expect(getSttService(db)).toBe("rtzr");
    setSttService(db, "openai");
    expect(getSttService(db)).toBe("openai");
  });

  it("OpenAI gets mixed-language keywords but not ones with < > or line breaks", () => {
    expect(openaiKeywords(["STT", "디이에프", "a<b", "x\ny"])).toEqual(["STT", "디이에프"]);
  });
});

describe("comparing transcribers", () => {
  let db: ReturnType<typeof openDb>;
  let personId: number;
  let noteId: number;

  beforeEach(async () => {
    db = openDb(":memory:");
    personId = createPerson(db, person).id;
    const note = createAudioNote(db, personId, "2026-11-28")!;
    attachRecording(db, note.id, await saveRecording(note.id, new File(["녹음"], "m.m4a"), "m4a"), "audio/mp4");
    noteId = note.id;
  });

  it("runs both services with the same input, stores both, and leaves the note alone", async () => {
    const seen: string[] = [];
    const row = await compareTranscribers(
      db,
      noteId,
      {
        rtzr: async (input) => {
          seen.push(`rtzr:${input.keywords.join(",")}`);
          return " 리턴제로 결과 ";
        },
        openai: async (input) => {
          seen.push(`openai:${input.keywords.join(",")}`);
          return "오픈AI 결과";
        },
      },
      ["디이에프"],
    );
    expect(seen.sort()).toEqual(["openai:디이에프", "rtzr:디이에프"]);
    expect(row).toMatchObject({ rtzrText: "리턴제로 결과", openaiText: "오픈AI 결과", rtzrError: null, openaiError: null });
    expect(row!.rtzrMs).toBeGreaterThanOrEqual(0);
    const note = listNotes(db, personId)[0];
    expect([note.body, note.transcriptionStatus]).toEqual(["", "pending"]);
  });

  it("records one service's failure without losing the other's result", async () => {
    const row = await compareTranscribers(
      db,
      noteId,
      {
        rtzr: async () => "괜찮음",
        openai: async () => {
          throw new TranscriptionError("25MB 초과");
        },
      },
      [],
    );
    expect(row).toMatchObject({ rtzrText: "괜찮음", openaiText: null, openaiError: "25MB 초과" });
  });

  it("refuses notes without a recording", async () => {
    const textNote = createNote(db, personId, { metOn: "2026-11-28", body: "텍스트" })!;
    const never = async () => {
      throw new Error("should not run");
    };
    expect(await compareTranscribers(db, textNote.id, { rtzr: never, openai: never }, [])).toBeUndefined();
  });

  it("lists recordings and comparisons, and tallies the latest verdict per recording", async () => {
    const t = { rtzr: async () => "a", openai: async () => "b" };
    const first = (await compareTranscribers(db, noteId, t, []))!;
    const second = (await compareTranscribers(db, noteId, t, []))!;
    expect(listRecordings(db)).toEqual([{ noteId, personName: "김철수", metOn: "2026-11-28" }]);
    expect(listComparisons(db, noteId).map((c) => c.id)).toEqual([second.id, first.id]);

    setVerdict(db, first.id, "openai");
    setVerdict(db, second.id, "rtzr");
    expect(tallyVerdicts(listComparisons(db))).toEqual({ rtzr: 1, openai: 0, tie: 0 });
    expect(setVerdict(db, second.id, "boss" as never)).toBe(false);
  });
});
