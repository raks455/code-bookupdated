import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import express, { type NextFunction, type Request, type Response } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import helmet from "helmet";
import { z } from "zod";
import { MAX_NOTE_BYTES, type AdminBook, type Book, type BookLink, type Catalogue, type Message, type Session, type Subject, type User } from "../shared/types.js";
import { hashPassword, sessions, verifyPassword } from "./auth.js";
import type { Db } from "./db.js";

export interface AppOptions {
  /** Extra sites allowed to call the API, such as the Vercel address. */
  origins?: string[];
  secureCookies?: boolean;
  megaLinksWork?: boolean;
  trustProxy?: number;
  /** Folder with the built React app, when one server hosts both. */
  clientDir?: string;
}

class HttpError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

const text = (label: string, max: number) =>
  z.string({ error: `${label} is required` }).trim().min(1, `${label} is required`).max(max, `${label} is too long`);
const email = z.string({ error: "Email is required" }).trim().toLowerCase().max(254).pipe(z.email("Enter a valid email address"));
const newPassword = z.string({ error: "Password is required" }).min(8, "Password needs at least 8 characters").max(200, "Password is too long");
const link = z.url({ protocol: /^https?$/, error: "Enter a full link starting with https://" }).max(2000);

const signupBody = z.object({ name: text("Name", 80), email, password: newPassword });
const loginBody = z.object({ email, password: z.string().max(200) });
const passwordBody = z.object({ current: z.string().max(200), next: newPassword });
const deleteBody = z.object({ password: z.string().max(200) });
const messageBody = z.object({ name: text("Name", 80), email, message: text("Message", 5000) });
const noteFields = { subjectId: text("Subject", 200), title: text("Title", 150) };
const noteLinkBody = z.object({ ...noteFields, url: link });
const noteFileQuery = z.object(noteFields);
const bookBody = z.object({
  title: text("Title", 200),
  author: text("Author", 200),
  cover: z.union([z.string().regex(/^[\w-]+\.\w+$/), link], "Enter a full link to the cover image").nullable(),
  freeUrl: link.nullable(),
});
const assignBody = z.object({ bookId: z.string().max(100).nullable() });
const idParam = z.coerce.number().int().positive().max(2 ** 31 - 1);

function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new HttpError(400, result.error.issues[0]?.message ?? "Invalid request");
  return result.data;
}

interface BookRow {
  id: string; title: string; author: string; cover: string | null; free_url: string | null;
  preview_label: string | null; preview_url: string | null; mega: string | null; search: string | null; no_search: boolean;
}

function bookLink(b: BookRow, megaLinksWork: boolean): BookLink | null {
  if (b.free_url) return { label: "Read free", url: b.free_url, free: true };
  if (b.preview_url) return { label: b.preview_label ?? "Preview", url: b.preview_url, free: false };
  if (megaLinksWork && b.mega) return { label: "Open book", url: `https://mega.nz/file/${b.mega}`, free: false };
  if (b.no_search) return null;
  const words = b.search ?? `${b.title.split(":")[0]} ${b.author.split(/,| & /)[0]}`;
  return { label: "Find a copy", url: `https://openlibrary.org/search?q=${encodeURIComponent(words)}`, free: false };
}

export function createApp(db: Db, options: AppOptions = {}) {
  const { origins = [], secureCookies = false, megaLinksWork = false, trustProxy = 0, clientDir } = options;
  const session = sessions(db, secureCookies);
  const app = express();
  app.set("trust proxy", trustProxy);
  app.use(helmet({
    contentSecurityPolicy: { directives: { "img-src": ["'self'", "data:", "https:"], "upgrade-insecure-requests": null } },
  }));

  const api = express.Router();
  app.use("/api", api);

  api.get("/health", async (_req, res) => {
    await db.query("SELECT 1");
    res.json({ ok: true });
  });

  // SameSite cookies plus this check stop other sites from acting as a logged-in user.
  api.use((req, _res, next) => {
    const origin = req.headers.origin;
    if (req.method !== "GET" && origin && !origins.includes(origin)) {
      if (!URL.canParse(origin) || new URL(origin).host !== req.headers.host) throw new HttpError(403, "This site may not call the API");
    }
    next();
  });
  api.use(express.json({ limit: "50kb" }));
  api.use(session.load);

  const limiter = (limit: number, minutes: number, extra: Partial<Parameters<typeof rateLimit>[0]> = {}) =>
    rateLimit({
      limit, windowMs: minutes * 60_000, standardHeaders: "draft-8", legacyHeaders: false,
      message: { error: "Too many attempts. Please wait a while and try again." }, ...extra,
    });
  // Whole campuses can share one address, so the per-address limits are loose
  // and password guessing is limited per account as well.
  const loginLimits = [
    limiter(100, 15, { skipSuccessfulRequests: true }),
    limiter(10, 15, {
      skipSuccessfulRequests: true,
      keyGenerator: (req) => (typeof req.body?.email === "string" ? `email:${req.body.email.trim().toLowerCase().slice(0, 254)}` : ipKeyGenerator(req.ip ?? "")),
    }),
  ];
  // Checks a logged-in person's own password, so count by account.
  const passwordLimit = limiter(10, 15, { skipSuccessfulRequests: true, keyGenerator: (req) => `user:${(req as Request).user?.id}` });

  const currentUser = (req: Request): User => {
    if (!req.user) throw new HttpError(401, "Please log in first");
    return req.user;
  };
  const requireUser = (req: Request, _res: Response, next: NextFunction) => {
    currentUser(req);
    next();
  };
  const checkPassword = async (user: User, password: string) => {
    const [row] = await db.query("SELECT password_hash FROM users WHERE id = $1", [user.id]);
    if (!(await verifyPassword(password, row?.password_hash))) throw new HttpError(403, "That password isn’t right");
  };
  const sessionFor = async (user: User | null): Promise<Session> => ({
    user,
    saved: user ? (await db.query("SELECT book_id FROM saved_books WHERE user_id = $1", [user.id])).map((r) => r.book_id) : [],
  });

  /* ---------- Catalogue ---------- */
  api.get("/catalogue", async (_req, res) => {
    const [books, subjects, notes] = await Promise.all([
      db.query<BookRow>("SELECT * FROM books ORDER BY title"),
      db.query("SELECT * FROM subjects ORDER BY program, semester, position"),
      db.query("SELECT id, subject_id, title, url FROM notes ORDER BY created_at, id"),
    ]);
    const body: Catalogue = {
      books: books.map((b): Book => ({ id: b.id, title: b.title, author: b.author, cover: b.cover, link: bookLink(b, megaLinksWork) })),
      subjects: subjects.map((s): Subject => ({
        id: s.id, program: s.program, semester: s.semester, name: s.name, elective: s.elective, bookId: s.book_id,
        notes: notes.filter((n) => n.subject_id === s.id).map((n) => ({ id: n.id, title: n.title, url: n.url ?? `/api/notes/${n.id}/file` })),
      })),
    };
    res.json(body);
  });

  api.get("/notes/:id/file", async (req, res) => {
    const [note] = await db.query("SELECT title, file FROM notes WHERE id = $1 AND file IS NOT NULL", [parse(idParam, req.params.id)]);
    if (!note) throw new HttpError(404, "That note no longer exists");
    const name = `${note.title}.pdf`;
    res.set({
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="note.pdf"; filename*=UTF-8''${encodeURIComponent(name).replace(/['()*]/g, (c: string) => `%${c.charCodeAt(0).toString(16)}`)}`,
    }).send(Buffer.from(note.file));
  });

  api.post("/messages", limiter(20, 60), async (req, res) => {
    const m = parse(messageBody, req.body);
    await db.query("INSERT INTO messages (name, email, message) VALUES ($1, $2, $3)", [m.name, m.email, m.message]);
    res.status(201).json({ ok: true });
  });

  /* ---------- Accounts ---------- */
  api.get("/session", async (req, res) => {
    res.json(await sessionFor(req.user));
  });

  api.post("/signup", limiter(50, 60), async (req, res) => {
    const body = parse(signupBody, req.body);
    const [user] = await db.query<User>(
      `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)
       ON CONFLICT (email) DO NOTHING RETURNING id, name, email, role`,
      [body.name, body.email, await hashPassword(body.password)]);
    if (!user) throw new HttpError(409, "An account with that email already exists. Try logging in.");
    await session.start(res, user.id);
    res.status(201).json(await sessionFor(user));
  });

  api.post("/login", loginLimits, async (req, res) => {
    const body = parse(loginBody, req.body);
    const [row] = await db.query("SELECT id, name, email, role, password_hash FROM users WHERE email = $1", [body.email]);
    const valid = await verifyPassword(body.password, row?.password_hash);
    if (!row || !valid) throw new HttpError(401, "That email and password don’t match");
    await session.start(res, row.id);
    res.json(await sessionFor({ id: row.id, name: row.name, email: row.email, role: row.role }));
  });

  api.post("/logout", async (req, res) => {
    await session.end(req, res);
    res.json({ user: null, saved: [] } satisfies Session);
  });

  api.put("/account/password", requireUser, passwordLimit, async (req, res) => {
    const user = currentUser(req);
    const body = parse(passwordBody, req.body);
    await checkPassword(user, body.current);
    await db.query("UPDATE users SET password_hash = $1 WHERE id = $2", [await hashPassword(body.next), user.id]);
    // Log out every other device, then keep this one logged in.
    await db.query("DELETE FROM sessions WHERE user_id = $1", [user.id]);
    await session.start(res, user.id);
    res.json({ ok: true });
  });

  api.delete("/account", requireUser, passwordLimit, async (req, res) => {
    const user = currentUser(req);
    if (user.role === "admin") throw new HttpError(400, "The admin account can’t be deleted here");
    await checkPassword(user, parse(deleteBody, req.body).password);
    await session.end(req, res);
    await db.query("DELETE FROM users WHERE id = $1", [user.id]);
    res.json({ user: null, saved: [] } satisfies Session);
  });

  api.put("/saved/:bookId", requireUser, async (req, res) => {
    const user = currentUser(req);
    const [book] = await db.query("SELECT id FROM books WHERE id = $1", [req.params.bookId]);
    if (!book) throw new HttpError(404, "That book no longer exists");
    await db.query("INSERT INTO saved_books VALUES ($1, $2) ON CONFLICT DO NOTHING", [user.id, book.id]);
    res.json(await sessionFor(user));
  });

  api.delete("/saved/:bookId", requireUser, async (req, res) => {
    const user = currentUser(req);
    await db.query("DELETE FROM saved_books WHERE user_id = $1 AND book_id = $2", [user.id, req.params.bookId]);
    res.json(await sessionFor(user));
  });

  /* ---------- Admin ---------- */
  const admin = express.Router();
  api.use("/admin", admin);
  admin.use((req, _res, next) => {
    if (currentUser(req).role !== "admin") throw new HttpError(403, "Only admins can do that");
    next();
  });

  admin.get("/messages", async (_req, res) => {
    const rows = await db.query("SELECT * FROM messages ORDER BY created_at DESC, id DESC LIMIT 200");
    res.json(rows.map((m): Message => ({ id: m.id, name: m.name, email: m.email, message: m.message, createdAt: new Date(m.created_at).toISOString() })));
  });

  admin.delete("/messages/:id", async (req, res) => {
    await db.query("DELETE FROM messages WHERE id = $1", [parse(idParam, req.params.id)]);
    res.json({ ok: true });
  });

  const requireSubject = async (id: string) => {
    if (!(await db.query("SELECT 1 FROM subjects WHERE id = $1", [id])).length) throw new HttpError(404, "That subject doesn’t exist");
  };

  admin.post("/notes/link", async (req, res) => {
    const note = parse(noteLinkBody, req.body);
    await requireSubject(note.subjectId);
    await db.query("INSERT INTO notes (subject_id, title, url) VALUES ($1, $2, $3)", [note.subjectId, note.title, note.url]);
    res.status(201).json({ ok: true });
  });

  admin.post("/notes/file", express.raw({ type: "application/pdf", limit: MAX_NOTE_BYTES }), async (req, res) => {
    const note = parse(noteFileQuery, req.query);
    if (!Buffer.isBuffer(req.body) || req.body.subarray(0, 5).toString("latin1") !== "%PDF-") throw new HttpError(400, "Choose a PDF file");
    await requireSubject(note.subjectId);
    await db.query("INSERT INTO notes (subject_id, title, file) VALUES ($1, $2, $3)", [note.subjectId, note.title, req.body]);
    res.status(201).json({ ok: true });
  });

  admin.delete("/notes/:id", async (req, res) => {
    await db.query("DELETE FROM notes WHERE id = $1", [parse(idParam, req.params.id)]);
    res.json({ ok: true });
  });

  admin.get("/books", async (_req, res) => {
    const rows = await db.query<BookRow>("SELECT * FROM books ORDER BY title");
    res.json(rows.map((b): AdminBook => ({ id: b.id, title: b.title, author: b.author, cover: b.cover, freeUrl: b.free_url })));
  });

  admin.post("/books", async (req, res) => {
    const b = parse(bookBody, req.body);
    const id = randomUUID();
    await db.query("INSERT INTO books (id, title, author, cover, free_url) VALUES ($1, $2, $3, $4, $5)", [id, b.title, b.author, b.cover, b.freeUrl]);
    res.status(201).json({ id });
  });

  admin.put("/books/:id", async (req, res) => {
    const b = parse(bookBody, req.body);
    const rows = await db.query("UPDATE books SET title = $1, author = $2, cover = $3, free_url = $4 WHERE id = $5 RETURNING id", [b.title, b.author, b.cover, b.freeUrl, req.params.id]);
    if (!rows.length) throw new HttpError(404, "That book no longer exists");
    res.json({ ok: true });
  });

  admin.delete("/books/:id", async (req, res) => {
    await db.query("DELETE FROM books WHERE id = $1", [req.params.id]);
    res.json({ ok: true });
  });

  admin.put("/subjects/:id/book", async (req, res) => {
    const { bookId } = parse(assignBody, req.body);
    await requireSubject(req.params.id);
    if (bookId && !(await db.query("SELECT 1 FROM books WHERE id = $1", [bookId])).length) throw new HttpError(404, "That book no longer exists");
    await db.query("UPDATE subjects SET book_id = $1 WHERE id = $2", [bookId, req.params.id]);
    res.json({ ok: true });
  });

  api.use(() => {
    throw new HttpError(404, "Not found");
  });

  if (clientDir && existsSync(clientDir)) {
    app.use(express.static(clientDir));
    app.get("/{*path}", (_req, res) => res.sendFile("index.html", { root: clientDir }));
  }

  app.use((error: any, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) return next(error);
    if (error instanceof HttpError) return void res.status(error.status).json({ error: error.message });
    if (error?.type === "entity.too.large") return void res.status(413).json({ error: "That file is too large. The limit is 4 MB." });
    if (error?.status >= 400 && error.status < 500) return void res.status(error.status).json({ error: "Invalid request" });
    console.error(error);
    res.status(500).json({ error: "Something went wrong on our side. Please try again." });
  });

  return app;
}
