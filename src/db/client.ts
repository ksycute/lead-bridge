import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import * as schema from "./schema";

/**
 * The app's Drizzle database. Typed as the better-sqlite3 flavor; under Bun the
 * same synchronous API is backed by bun:sqlite (see openDb).
 */
export type Db = BetterSQLite3Database<typeof schema>;

const MIGRATIONS_DIR = path.join(process.cwd(), "drizzle");

/** All app data (DB, recordings) lives here. Back it up by copying the folder. */
export const DATA_DIR = process.env.LEAD_BRIDGE_DATA_DIR
  ? path.resolve(process.env.LEAD_BRIDGE_DATA_DIR)
  : path.join(process.cwd(), "data");

type BunSqlite = { run(sql: string): unknown };
type BunSqliteModule = { Database: new (filename: string, options?: { create?: boolean }) => BunSqlite };
type BunDrizzleModule = { drizzle: (client: BunSqlite, config: { schema: typeof schema }) => unknown };
type BunMigratorModule = { migrate: (db: unknown, config: { migrationsFolder: string }) => void };

/**
 * Under Bun (the Windows single-file build) better-sqlite3's native addon isn't
 * available, so the built-in bun:sqlite is used instead. Loaded at runtime from
 * the app folder's node_modules so the bundler never sees "bun:sqlite".
 */
function openWithBun(filename: string): Db {
  const load = createRequire(path.join(process.cwd(), "package.json"));
  const { Database: BunDatabase } = load("bun:sqlite") as BunSqliteModule;
  const { drizzle: bunDrizzle } = load("drizzle-orm/bun-sqlite") as BunDrizzleModule;
  const { migrate: bunMigrate } = load("drizzle-orm/bun-sqlite/migrator") as BunMigratorModule;
  const sqlite = new BunDatabase(filename, { create: true });
  sqlite.run("PRAGMA journal_mode = WAL");
  sqlite.run("PRAGMA foreign_keys = ON");
  const db = bunDrizzle(sqlite, { schema });
  bunMigrate(db, { migrationsFolder: MIGRATIONS_DIR });
  return db as unknown as Db;
}

/** Opens a SQLite database and brings its schema up to date. */
export function openDb(filename: string): Db {
  if (process.versions.bun) return openWithBun(filename);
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
