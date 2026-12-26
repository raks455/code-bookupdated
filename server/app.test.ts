import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import type { Catalogue } from "../shared/types.js";
import { createApp } from "./app.js";
import { ensureAdmin } from "./auth.js";
import { connect, prepare, type Db } from "./db.js";

let db: Db;
let base: string;
let stop: () => void;

before(async () => {
  // Uses a real PostgreSQL server when TEST_DATABASE_URL is set, as in CI.
  db = await connect(process.env.TEST_DATABASE_URL);
  await prepare(db);
  await prepare(db); // A restart must not duplicate anything.
  await ensureAdmin(db, "Admin@example.com", "correct horse battery");
  const server = createApp(db, { origins: ["https://codebook.example"] }).listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://localhost:${(server.address() as AddressInfo).port}/api`;
  stop = () => server.close();
});

after(async () => {
  stop();
  await db.close();
});

/** A tiny browser: remembers its cookie between calls. */
function client() {
  let cookie = "";
  return async (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
    const raw = body instanceof Uint8Array;
    const res = await fetch(base + path, {
      method,
      headers: { cookie, ...(body === undefined ? {} : { "content-type": raw ? "application/pdf" : "application/json" }), ...headers },
      body: body === undefined ? undefined : raw ? (body as BodyInit) : JSON.stringify(body),
    });
    const set = res.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0]!;
    const json = res.headers.get("content-type")?.includes("json") ? await res.json() : null;
    return { status: res.status, body: json, res };
  };
}

async function signedUp(email: string) {
  const call = client();
  assert.equal((await call("POST", "/signup", { name: "Asha", email, password: "password123" })).status, 201);
  return call;
}

async function admin() {
  const call = client();
  assert.equal((await call("POST", "/login", { email: "admin@example.com", password: "correct horse battery" })).status, 200);
  return call;
}

test("the catalogue is seeded once and every subject's book exists", async () => {
  const { body } = (await client()("GET", "/catalogue")) as { body: Catalogue };
  assert.equal(body.subjects.length, 107);
  const ids = new Set(body.books.map((b) => b.id));
  assert.ok(body.subjects.every((s) => s.bookId === null || ids.has(s.bookId)));
});

test("sign up, log out and log back in", async () => {
  const call = await signedUp("flow@example.com");
  assert.equal((await call("GET", "/session")).body.user.email, "flow@example.com");
  await call("POST", "/logout");
  assert.equal((await call("GET", "/session")).body.user, null);
  assert.equal((await call("POST", "/login", { email: "FLOW@example.com ", password: "wrong" })).status, 401);
  assert.equal((await call("POST", "/login", { email: "FLOW@example.com ", password: "password123" })).status, 200);
});

test("sign up rejects bad input and duplicate emails", async () => {
  const call = client();
  assert.equal((await call("POST", "/signup", { name: "A", email: "nope", password: "password123" })).status, 400);
  assert.equal((await call("POST", "/signup", { name: "A", email: "a@example.com", password: "short" })).status, 400);
  await signedUp("dupe@example.com");
  assert.equal((await call("POST", "/signup", { name: "A", email: "Dupe@Example.com", password: "password123" })).status, 409);
});

test("logging out invalidates the session on the server", async () => {
  const call = await signedUp("token@example.com");
  const stolen = client();
  const { res } = await call("POST", "/login", { email: "token@example.com", password: "password123" });
  const cookie = res.headers.get("set-cookie")!;
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
  await call("POST", "/logout");
  assert.equal((await stolen("GET", "/session", undefined, { cookie: cookie.split(";")[0]! })).body.user, null);
});

test("saved books belong to one person", async () => {
  const [one, two] = [await signedUp("one@example.com"), await signedUp("two@example.com")];
  assert.deepEqual((await one("PUT", "/saved/java")).body.saved, ["java"]);
  assert.deepEqual((await one("PUT", "/saved/java")).body.saved, ["java"]);
  assert.deepEqual((await two("GET", "/session")).body.saved, []);
  assert.deepEqual((await one("DELETE", "/saved/java")).body.saved, []);
  assert.equal((await one("PUT", "/saved/missing")).status, 404);
  assert.equal((await client()("PUT", "/saved/java")).status, 401);
});

test("changing a password logs out other devices", async () => {
  const phone = await signedUp("pw@example.com");
  const laptop = client();
  await laptop("POST", "/login", { email: "pw@example.com", password: "password123" });
  assert.equal((await phone("PUT", "/account/password", { current: "wrong", next: "new-password" })).status, 403);
  assert.equal((await phone("PUT", "/account/password", { current: "password123", next: "new-password" })).status, 200);
  assert.ok((await phone("GET", "/session")).body.user);
  assert.equal((await laptop("GET", "/session")).body.user, null);
});

test("deleting an account needs the password and removes it", async () => {
  const call = await signedUp("gone@example.com");
  assert.equal((await call("DELETE", "/account", { password: "wrong" })).status, 403);
  assert.equal((await call("DELETE", "/account", { password: "password123" })).status, 200);
  assert.equal((await client()("POST", "/login", { email: "gone@example.com", password: "password123" })).status, 401);
});

test("students and visitors can't use admin routes", async () => {
  const student = await signedUp("student@example.com");
  for (const [method, path] of [["GET", "/admin/messages"], ["POST", "/admin/books"], ["DELETE", "/admin/books/java"], ["POST", "/admin/notes/file"]] as const) {
    assert.equal((await student(method, path)).status, 403);
    assert.equal((await client()(method, path)).status, 401);
  }
});

test("contact messages reach the admin", async () => {
  const visitor = client();
  assert.equal((await visitor("POST", "/messages", { name: "Bibek", email: "b@example.com", message: "  " })).status, 400);
  assert.equal((await visitor("POST", "/messages", { name: "Bibek", email: "b@example.com", message: "Hello" })).status, 201);
  const call = await admin();
  const [message] = (await call("GET", "/admin/messages")).body;
  assert.equal(message.message, "Hello");
  await call("DELETE", `/admin/messages/${message.id}`);
  assert.equal((await call("GET", "/admin/messages")).body.length, 0);
});

test("admin adds a book, assigns it and removes it", async () => {
  const call = await admin();
  const book = { title: "Python", author: "Someone", cover: null, freeUrl: "https://example.com/python" };
  assert.equal((await call("POST", "/admin/books", { ...book, freeUrl: "javascript:alert(1)" })).status, 400);
  const { id } = (await call("POST", "/admin/books", book)).body;
  const subject = "bim-s5-programming-with-python";
  const assigned = async () => ((await call("GET", "/catalogue")).body as Catalogue).subjects.find((s) => s.id === subject)!.bookId;
  assert.equal((await call("PUT", `/admin/subjects/${subject}/book`, { bookId: id })).status, 200);
  assert.equal(await assigned(), id);
  assert.equal((await call("PUT", `/admin/books/${id}`, { ...book, title: "Python 2" })).status, 200);
  await call("DELETE", `/admin/books/${id}`);
  assert.equal(await assigned(), null);
});

test("admin uploads a PDF note that anyone can open", async () => {
  const call = await admin();
  const pdf = Buffer.from("%PDF-1.4\n\xff\x00 test", "latin1");
  const query = "?subjectId=csit-s1-physics&title=Unit%201%20%22waves%22";
  assert.equal((await call("POST", `/admin/notes/file${query}`, Buffer.from("<html>"))).status, 400);
  assert.equal((await call("POST", `/admin/notes/file${query}`, Buffer.alloc(4 * 1024 * 1024 + 1))).status, 413);
  assert.equal((await call("POST", "/admin/notes/file?subjectId=nope&title=x", pdf)).status, 404);
  assert.equal((await call("POST", `/admin/notes/file${query}`, pdf)).status, 201);
  const catalogue = (await call("GET", "/catalogue")).body as Catalogue;
  const [note] = catalogue.subjects.find((s) => s.id === "csit-s1-physics")!.notes;
  const file = await fetch(new URL(note!.url, base));
  assert.equal(file.headers.get("content-type"), "application/pdf");
  assert.deepEqual(Buffer.from(await file.arrayBuffer()), pdf);
  await call("DELETE", `/admin/notes/${note!.id}`);
  assert.equal((await fetch(new URL(note!.url, base))).status, 404);
});

test("requests from other sites are refused", async () => {
  const body = { name: "x", email: "x@example.com", message: "hi" };
  assert.equal((await client()("POST", "/messages", body, { origin: "https://evil.example" })).status, 403);
  assert.equal((await client()("POST", "/messages", body, { origin: "https://codebook.example" })).status, 201);
});

test("repeated wrong passwords lock that account's login", async () => {
  await signedUp("target@example.com");
  const call = client();
  for (let i = 0; i < 10; i++) assert.equal((await call("POST", "/login", { email: "target@example.com", password: "guess" })).status, 401);
  assert.equal((await call("POST", "/login", { email: "target@example.com", password: "password123" })).status, 429);
});

test("a squatted admin email is taken over by the real admin", async () => {
  const squatter = await signedUp("boss@example.com");
  await ensureAdmin(db, "boss@example.com", "a much longer password");
  assert.equal((await squatter("GET", "/session")).body.user, null);
  assert.equal((await client()("POST", "/login", { email: "boss@example.com", password: "password123" })).status, 401);
});
