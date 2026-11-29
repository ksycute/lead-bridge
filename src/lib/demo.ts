import { eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { settings } from "@/db/schema";

const KEY = "demo";

/** True for databases made by scripts/seed-demo.ts (real data never has this flag). */
export function isDemoData(db: Db): boolean {
  return db.select().from(settings).where(eq(settings.key, KEY)).get()?.value === true;
}

/** Marks a database as demo data so every screen shows the "not facts" banner. */
export function markAsDemoData(db: Db): void {
  db.insert(settings)
    .values({ key: KEY, value: true })
    .onConflictDoUpdate({ target: settings.key, set: { value: true } })
    .run();
}
