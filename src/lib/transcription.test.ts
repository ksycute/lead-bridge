import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

// Recordings go to a temp data dir for these tests.
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "lead-bridge-audio-"));
vi.stubEnv("LEAD_BRIDGE_DATA_DIR", dataDir);
afterAll(() => fs.rmSync(dataDir, { recursive: true, force: true }));

const { openDb } = await import("@/db/client");
const { checkAudioUpload, recordingPath, removeRecordings, saveRecording } = await import("./audio");
const { TranscriptionError } = await import("./ai/transcriber");
const { isRtzrKeyword, parseKeywords, rtzrKeywords, getKeywords, setKeywords } = await import("./keywords");
const { listNotes } = await import("./notes");
const { createPerson } = await import("./people");
const { updateNoteBody } = await import("./review");
const { attachRecording, createAudioNote, recordingsOfPerson, transcribeNote } = await import("./transcription");

type Db = ReturnType<typeof openDb>;
type Transcriber = import("./ai/transcriber").Transcriber;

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

describe("checkAudioUpload", () => {
  it("accepts supported formats and rejects others, empty files and missing files", () => {
    expect(checkAudioUpload(new File(["x"], "memo.M4A"))).toEqual({ ok: true, ext: "m4a", mimeType: "audio/mp4" });
    expect(checkAudioUpload(new File(["x"], "memo.mp3")).ok).toBe(true);
    expect(checkAudioUpload(new File(["x"], "memo.ogg")).ok).toBe(false);
    expect(checkAudioUpload(new File([], "memo.m4a")).ok).toBe(false);
    expect(checkAudioUpload(null).ok).toBe(false);
  });
});

describe("recordingPath", () => {
  it("only accepts plain file names", () => {
    expect(recordingPath("1-abc.m4a")).toBe(path.join(dataDir, "recordings", "1-abc.m4a"));
    expect(() => recordingPath("../secret")).toThrow();
    expect(() => recordingPath("a/b.m4a")).toThrow();
  });
});

describe("keywords", () => {
  it("parses one per line or comma, dedupes and flags overly long words", () => {
    const parsed = parseKeywords("디이에프\n에스티티, 디이에프\n\n" + "가".repeat(21));
    expect(parsed.keywords).toEqual(["디이에프", "에스티티"]);
    expect(parsed.tooLong).toHaveLength(1);
  });

  it("Returnzero only gets all-Hangul keywords", () => {
    expect(isRtzrKeyword("에스티티")).toBe(true);
    expect(isRtzrKeyword("STT")).toBe(false);
    expect(isRtzrKeyword("에스티티2")).toBe(false);
    expect(isRtzrKeyword("에스 티티")).toBe(false);
    expect(rtzrKeywords(["디이에프", "DEF", "반도체"])).toEqual(["디이에프", "반도체"]);
  });

  it("are stored in settings", () => {
    const db = openDb(":memory:");
    expect(getKeywords(db)).toEqual([]);
    setKeywords(db, ["디이에프"]);
    setKeywords(db, ["디이에프", "반도체"]);
    expect(getKeywords(db)).toEqual(["디이에프", "반도체"]);
  });
});

describe("audio notes", () => {
  let db: Db;
  let personId: number;

  beforeEach(() => {
    db = openDb(":memory:");
    personId = createPerson(db, person).id;
  });

  async function withRecording(content = "녹음") {
    const note = createAudioNote(db, personId, "2026-11-28")!;
    const name = await saveRecording(note.id, new File([content], "memo.m4a"), "m4a");
    attachRecording(db, note.id, name, "audio/mp4");
    return { note, name };
  }

  it("creates a pending note for a missing person only when the person exists", () => {
    expect(createAudioNote(db, 999, "2026-11-28")).toBeUndefined();
    const note = createAudioNote(db, personId, "2026-11-28")!;
    expect([note.body, note.transcriptionStatus, note.analysisStatus]).toEqual(["", "pending", "pending"]);
  });

  it("saves the recording under DATA_DIR/recordings", async () => {
    const { name } = await withRecording("파일 내용");
    expect(name).toMatch(/^\d+-[0-9a-f]{12}\.m4a$/);
    expect(fs.readFileSync(recordingPath(name), "utf8")).toBe("파일 내용");
  });

  it("puts the transcript in the body and passes the file and keywords", async () => {
    const { note, name } = await withRecording();
    let seen: Parameters<Transcriber>[0] | undefined;
    const ok = await transcribeNote(
      db,
      note.id,
      async (input) => {
        seen = input;
        return "  디이에프로 이직했다고 함  ";
      },
      ["디이에프"],
    );
    expect(ok).toBe(true);
    expect(seen).toEqual({ filePath: recordingPath(name), fileName: name, mimeType: "audio/mp4", keywords: ["디이에프"] });
    const saved = listNotes(db, personId)[0];
    expect([saved.body, saved.transcriptionStatus, saved.transcriptionError]).toEqual(["디이에프로 이직했다고 함", "done", null]);
  });

  it("keeps the note and recording and records why when conversion fails", async () => {
    const { note, name } = await withRecording();
    const ok = await transcribeNote(db, note.id, async () => {
      throw new TranscriptionError("리턴제로 오류");
    }, []);
    expect(ok).toBe(false);
    const saved = listNotes(db, personId)[0];
    expect([saved.transcriptionStatus, saved.transcriptionError, saved.audioFile]).toEqual(["failed", "리턴제로 오류", name]);
    expect(fs.existsSync(recordingPath(name))).toBe(true);
  });

  it("treats an empty transcript as a failure", async () => {
    const { note } = await withRecording();
    expect(await transcribeNote(db, note.id, async () => "  ", [])).toBe(false);
    expect(listNotes(db, personId)[0].transcriptionStatus).toBe("failed");
  });

  it("typing the text by hand after a failure counts as transcribed", async () => {
    const { note } = await withRecording();
    await transcribeNote(db, note.id, async () => {
      throw new Error("x");
    }, []);
    expect(updateNoteBody(db, note.id, "직접 적은 내용")).toBe(true);
    const saved = listNotes(db, personId)[0];
    expect([saved.body, saved.transcriptionStatus, saved.transcriptionError]).toEqual(["직접 적은 내용", "done", null]);
  });

  it("lists a person's recordings and removes files", async () => {
    const { name } = await withRecording();
    expect(recordingsOfPerson(db, personId)).toEqual([name]);
    await removeRecordings([name, null]);
    expect(fs.existsSync(recordingPath(name))).toBe(false);
  });
});
