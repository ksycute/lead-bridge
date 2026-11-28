import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import * as schema from "./schema";

export type Db = BetterSQLite3Database<typeof schema>;

const MIGRATIONS_DIR = path.join(process.cwd(), "drizzle");

/** All app data (DB, recordings) lives here. Back it up by copying the folder. */
export const DATA_DIR = process.env.LEAD_BRIDGE_DATA_DIR
  ? path.resolve(process.env.LEAD_BRIDGE_DATA_DIR)
  : path.join(process.cwd(), "data");

/** Opens a SQLite database and brings its schema up to date. */
export function openDb(filename: string): Db {
  const sqlite = new Database(filename);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: MIGRATIONS_DIR });
  return db;
}

const globalForDb = globalThis as unknown as { leadBridgeDb?: Db };

/** The app's database, stored in DATA_DIR. One connection per server process. */
export function getDb(): Db {
  if (!globalForDb.leadBridgeDb) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    globalForDb.leadBridgeDb = openDb(path.join(DATA_DIR, "lead-bridge.db"));
  }
  return globalForDb.leadBridgeDb;
}
