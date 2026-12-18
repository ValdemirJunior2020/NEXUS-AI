import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import * as schema from "./schema";

const cache = globalThis as typeof globalThis & { nexusDb?: ReturnType<typeof open> };

function open() {
  const root = resolve(process.env.NEXUS_DATA_DIR || "data");
  mkdirSync(root, { recursive: true });
  const sqlite = new Database(resolve(root, "nexus.sqlite"));
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  sqlite.pragma("busy_timeout = 5000");
  sqlite.exec(`CREATE TABLE IF NOT EXISTS chats(id TEXT PRIMARY KEY,title TEXT NOT NULL,updated_at INTEGER NOT NULL,instructions TEXT NOT NULL DEFAULT '');
 CREATE TABLE IF NOT EXISTS messages(id TEXT PRIMARY KEY,chat_id TEXT NOT NULL REFERENCES chats(id) ON DELETE CASCADE,role TEXT NOT NULL CHECK(role IN ('user','assistant')),content TEXT NOT NULL,status TEXT NOT NULL,model TEXT NOT NULL,created_at INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS messages_chat_time ON messages(chat_id,created_at);
 CREATE TABLE IF NOT EXISTS runs(id TEXT PRIMARY KEY,chat_id TEXT NOT NULL REFERENCES chats(id) ON DELETE CASCADE,message_id TEXT NOT NULL REFERENCES messages(id) ON DELETE CASCADE,mode TEXT NOT NULL,status TEXT NOT NULL,created_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS memories(id TEXT PRIMARY KEY,content TEXT NOT NULL,created_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY AUTOINCREMENT,run_id TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,stage TEXT NOT NULL,status TEXT NOT NULL,summary TEXT NOT NULL);`);
  sqlite.transaction(() => {
    for (const table of ["chats", "memories"]) {
      const cols = sqlite.pragma("table_info(" + table + ")") as { name: string }[];
      if (!cols.some((c) => c.name === "owner_id")) {
        sqlite.exec("ALTER TABLE " + table + " ADD COLUMN owner_id TEXT NOT NULL DEFAULT 'legacy'");
      }
    }
    sqlite.exec(`CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE,password_hash TEXT NOT NULL,role TEXT NOT NULL CHECK(role IN ('admin','member')),active INTEGER NOT NULL DEFAULT 1,created_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,expires_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS invites(id TEXT PRIMARY KEY,email TEXT NOT NULL,expires_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS skills(owner_id TEXT NOT NULL DEFAULT 'legacy',id TEXT PRIMARY KEY,name TEXT NOT NULL,description TEXT NOT NULL,triggers TEXT NOT NULL DEFAULT '[]',markdown TEXT NOT NULL,uses_count INTEGER NOT NULL DEFAULT 0,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS pending_improvements(owner_id TEXT NOT NULL DEFAULT 'legacy',id TEXT PRIMARY KEY,run_id TEXT NOT NULL,kind TEXT NOT NULL CHECK(kind IN ('skill','memory')),title TEXT NOT NULL,summary TEXT NOT NULL,payload_json TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),created_at INTEGER NOT NULL,reviewed_at INTEGER);
 CREATE INDEX IF NOT EXISTS chats_owner ON chats(owner_id);
 CREATE INDEX IF NOT EXISTS memories_owner ON memories(owner_id);
 CREATE INDEX IF NOT EXISTS skills_owner_idx ON skills(owner_id);
 CREATE INDEX IF NOT EXISTS pending_owner_status_idx ON pending_improvements(owner_id,status);`);
  })();
  return drizzle(sqlite, { schema });
}

export function db() {
  return (cache.nexusDb ??= open());
}