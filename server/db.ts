import pg from "pg";
import { BOOKS, SUBJECTS } from "./seed-data.js";
import { LIBRARY } from "./seed-library.js";
import { NOTE_LINKS } from "./seed-notes.js";
import { BITM, CSIT_CODES, READINGS, TEXTBOOKS } from "./seed-syllabus.js";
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
    program TEXT NOT NULL,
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
  `ALTER TABLE messages ADD COLUMN IF NOT EXISTS is_read BOOLEAN NOT NULL DEFAULT false`,
  // The ADMIN_PASSWORD last applied, to notice when it changes.
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS env_password_hash TEXT`,
  // Names of one-time data additions already made, so deleted rows never come back.
  // The API checks program names; an older version also did so here, without BITM.
  `ALTER TABLE subjects DROP CONSTRAINT IF EXISTS subjects_program_check`,
  `ALTER TABLE subjects ADD COLUMN IF NOT EXISTS code TEXT`,
  `ALTER TABLE books ADD COLUMN IF NOT EXISTS licence TEXT, ADD COLUMN IF NOT EXISTS source_url TEXT`,
  `ALTER TABLE notes ADD COLUMN IF NOT EXISTS author TEXT, ADD COLUMN IF NOT EXISTS licence TEXT, ADD COLUMN IF NOT EXISTS source_url TEXT`,
  `CREATE TABLE IF NOT EXISTS applied_seeds (name TEXT PRIMARY KEY)`,
];

export const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-");

/** Creates missing tables and fills an empty catalogue. Safe to run on every start. */
export async function prepare(db: Db): Promise<void> {
  await db.transaction(async (query) => {
    for (const statement of SCHEMA) await query(statement);
    if (!(await query("SELECT 1 FROM subjects LIMIT 1")).length) await addCatalogue(query);
    // Later additions run once each, in order, on new and existing databases alike.
    const once = async (name: string, add: (query: Query) => Promise<void>) => {
      if ((await query("INSERT INTO applied_seeds VALUES ($1) ON CONFLICT DO NOTHING RETURNING name", [name])).length) await add(query);
    };
    await once("note-links", addNoteLinks);
    await once("syllabus-2079-and-bitm", updateSyllabus);
    await once("library", addLibrary);
  });
}

const addSubject = (query: Query, id: string, program: Program, semester: number, position: number, name: string, elective: boolean, bookId: string | null, code: string | null) =>
  query(
    `INSERT INTO subjects (id, program, semester, position, name, elective, code, book_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, (SELECT id FROM books WHERE id = $8)) ON CONFLICT (id) DO NOTHING`,
    [id, program, semester, position, name, elective, code, bookId]);

async function updateSyllabus(query: Query) {
  await addSubject(query, "csit-s8-real-time-systems", "csit", 8, 90, "Real Time Systems", true, null, null);
  await query("UPDATE subjects SET semester = 8, position = 91 WHERE id = 'csit-s7-network-and-system-administration' AND semester = 7");
  for (const [id, code] of Object.entries(CSIT_CODES)) await query("UPDATE subjects SET code = $1 WHERE id = $2", [code, id]);
  for (const [i, list] of BITM.entries()) {
    for (const [position, [code, name, book, like, elective]] of list.entries()) {
      const id = `bitm-s${i + 1}-${slug(name)}`;
      await addSubject(query, id, "bitm", i + 1, position, name, !!elective, book ?? null, code);
      for (const [title, url] of NOTE_LINKS[like ?? ""] ?? []) {
        // A page for a whole semester of the older course would not match this one.
        if (!title.includes("whole semester")) await query("INSERT INTO notes (subject_id, title, url) SELECT id, $2, $3 FROM subjects WHERE id = $1", [id, title, url]);
      }
    }
  }
}

async function addLibrary(query: Query) {
  for (const [key, book] of Object.entries(TEXTBOOKS)) {
    const r = LIBRARY[key as keyof typeof LIBRARY];
    // Leaves the book alone if an admin has changed its reading link.
    await query("UPDATE books SET free_url = $1, licence = $2, source_url = $3 WHERE id = $4 AND free_url = $5", [r.url, r.licence, r.source, book, BOOKS[book]!.free]);
  }
  for (const [key, subjects] of READINGS) {
    const r = LIBRARY[key];
    // Lecture notes are never a textbook, even when their key matches a book's id.
    const bookId = r.author.endsWith("MIT OpenCourseWare") ? null : TEXTBOOKS[key] ?? key;
    for (const id of subjects) {
      const [subject] = await query("SELECT book_id FROM subjects WHERE id = $1", [id]);
      if (!subject || (bookId && subject.book_id === bookId)) continue;
      if (bookId && !subject.book_id) {
        await query("INSERT INTO books (id, title, author, free_url, licence, source_url) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (id) DO NOTHING", [bookId, r.title, r.author, r.url, r.licence, r.source]);
        await query("UPDATE subjects SET book_id = $1 WHERE id = $2", [bookId, id]);
      } else {
        await query("INSERT INTO notes (subject_id, title, url, author, licence, source_url) VALUES ($1, $2, $3, $4, $5, $6)", [id, r.title, r.url, r.author, r.licence, r.source]);
      }
    }
  }
}

async function addNoteLinks(query: Query) {
  for (const [subjectId, links] of Object.entries(NOTE_LINKS)) {
    for (const [title, url] of links) {
      // Skips subjects an admin has removed.
      await query("INSERT INTO notes (subject_id, title, url) SELECT id, $2, $3 FROM subjects WHERE id = $1", [subjectId, title, url]);
    }
  }
}

async function addCatalogue(query: Query) {
  for (const [id, b] of Object.entries(BOOKS)) {
    await query(
      `INSERT INTO books (id, title, author, cover, free_url, preview_label, preview_url, mega, search, no_search)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [id, b.title, b.author, b.cover, b.free ?? null, b.preview?.label ?? null, b.preview?.url ?? null, b.mega ?? null, b.search ?? null, b.noSearch ?? false],
    );
  }
  for (const program of Object.keys(SUBJECTS) as (keyof typeof SUBJECTS)[]) {
    for (const [i, list] of SUBJECTS[program].semesters.entries()) {
      for (const [position, [name, bookId, elective]] of list.entries()) {
        await addSubject(query, `${program}-s${i + 1}-${slug(name)}`, program, i + 1, position, name, !!elective, bookId, null);
      }
    }
  }
}
