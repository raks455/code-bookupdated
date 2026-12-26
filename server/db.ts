import pg from "pg";
import { BOOKS, SUBJECTS } from "./seed-data.js";
import type { Program } from "../shared/types.js";

type Row = Record<string, any>;
type Query = <T extends Row = Row>(sql: string, params?: unknown[]) => Promise<T[]>;

export interface Db {
  query: Query;
  transaction<T>(work: (query: Query) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

/** PostgreSQL when a URL is given; otherwise an embedded copy for development and tests. */
export async function connect(url: string | undefined, localDir?: string): Promise<Db> {
  if (url) {
    const pool = new pg.Pool({ connectionString: url, max: 5 });
    // An idle connection dropped by the host must not crash the process.
    pool.on("error", (error) => console.error("Idle database connection lost:", error.message));
    return {
      query: async (sql, params) => (await pool.query(sql, params)).rows,
      async transaction(work) {
        const client = await pool.connect();
        try {
          await client.query("BEGIN");
          const result = await work(async (sql, params) => (await client.query(sql, params)).rows);
          await client.query("COMMIT");
          return result;
        } catch (error) {
          await client.query("ROLLBACK");
          throw error;
        } finally {
          client.release();
        }
      },
      close: () => pool.end(),
    };
  }

  const { PGlite } = await import("@electric-sql/pglite");
  const lite = await PGlite.create(localDir);
  return {
    query: async (sql, params) => (await lite.query(sql, params)).rows as any[],
    transaction: (work) => lite.transaction((tx) => work(async (sql, params) => (await tx.query(sql, params)).rows as any[])),
    close: () => lite.close(),
  };
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS sessions_user ON sessions (user_id)`,
  `CREATE TABLE IF NOT EXISTS books (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    author TEXT NOT NULL,
    cover TEXT,
    free_url TEXT,
    preview_label TEXT,
    preview_url TEXT,
    mega TEXT,
    search TEXT,
    no_search BOOLEAN NOT NULL DEFAULT false)`,
  `CREATE TABLE IF NOT EXISTS subjects (
    id TEXT PRIMARY KEY,
    program TEXT NOT NULL CHECK (program IN ('csit', 'bim')),
    semester INT NOT NULL CHECK (semester BETWEEN 1 AND 8),
    position INT NOT NULL,
    name TEXT NOT NULL,
    elective BOOLEAN NOT NULL,
    book_id TEXT REFERENCES books ON DELETE SET NULL)`,
  `CREATE TABLE IF NOT EXISTS notes (
    id SERIAL PRIMARY KEY,
    subject_id TEXT NOT NULL REFERENCES subjects ON DELETE CASCADE,
    title TEXT NOT NULL,
    url TEXT,
    file BYTEA,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK ((url IS NULL) <> (file IS NULL)))`,
  `CREATE TABLE IF NOT EXISTS saved_books (
    user_id INT NOT NULL REFERENCES users ON DELETE CASCADE,
    book_id TEXT NOT NULL REFERENCES books ON DELETE CASCADE,
    PRIMARY KEY (user_id, book_id))`,
  `CREATE TABLE IF NOT EXISTS messages (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now())`,
];

const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-");

/** Creates missing tables and fills an empty catalogue. Safe to run on every start. */
export async function prepare(db: Db): Promise<void> {
  await db.transaction(async (query) => {
    for (const statement of SCHEMA) await query(statement);
    if ((await query("SELECT 1 FROM subjects LIMIT 1")).length) return;

    for (const [id, b] of Object.entries(BOOKS)) {
      await query(
        `INSERT INTO books (id, title, author, cover, free_url, preview_label, preview_url, mega, search, no_search)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [id, b.title, b.author, b.cover, b.free ?? null, b.preview?.label ?? null, b.preview?.url ?? null, b.mega ?? null, b.search ?? null, b.noSearch ?? false],
      );
    }
    for (const program of Object.keys(SUBJECTS) as Program[]) {
      for (const [i, list] of SUBJECTS[program].semesters.entries()) {
        for (const [position, [name, bookId, elective]] of list.entries()) {
          await query(
            "INSERT INTO subjects (id, program, semester, position, name, elective, book_id) VALUES ($1, $2, $3, $4, $5, $6, $7)",
            [`${program}-s${i + 1}-${slug(name)}`, program, i + 1, position, name, !!elective, bookId],
          );
        }
      }
    }
  });
}
