import fs from "fs";
import path from "path";
import Database from "better-sqlite3";
import { runMigrations } from "./migrate";

const DB_PATH = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "app.db");

declare global {
  var __db: Database.Database | undefined;
}

function createClient(): Database.Database {
  if (DB_PATH !== ":memory:") {
    const dataDir = path.dirname(DB_PATH);
    if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  }
  const db = new Database(DB_PATH);
  if (DB_PATH !== ":memory:") db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  runMigrations(db);
  return db;
}

// Cache on globalThis so Next.js dev-mode module reloads don't open duplicate connections.
export const db = globalThis.__db ?? createClient();
if (process.env.NODE_ENV !== "production") globalThis.__db = db;
