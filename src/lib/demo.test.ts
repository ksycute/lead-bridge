import { describe, expect, it } from "vitest";
import { openDb } from "@/db/client";
import { isDemoData, markAsDemoData } from "./demo";

describe("demo flag", () => {
  it("is off for a normal database and on only after marking", () => {
    const db = openDb(":memory:");
    expect(isDemoData(db)).toBe(false);
    markAsDemoData(db);
    expect(isDemoData(db)).toBe(true);
  });
});
