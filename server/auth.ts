import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import type { CookieOptions, NextFunction, Request, Response } from "express";
import type { User } from "../shared/types.js";
import type { Db } from "./db.js";

const COOKIE = "codebook_session";
const SESSION_DAYS = 30;
const COST = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

declare global {
  namespace Express {
    interface Request {
      user: User | null;
    }
  }
}

const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, 32, COST, (error, key) => (error ? reject(error) : resolve(key))));

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await derive(password, salt)).toString("hex")}`;
}

// Compared against when the email is unknown, so both cases take the same time.
const DUMMY_HASH = `${"0".repeat(32)}:${"0".repeat(64)}`;

export async function verifyPassword(password: string, stored: string = DUMMY_HASH): Promise<boolean> {
  const [salt = "", key = ""] = stored.split(":");
  return timingSafeEqual(await derive(password, Buffer.from(salt, "hex")), Buffer.from(key, "hex"));
}

// Only a hash is stored, so a leaked database does not leak usable sessions.
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

function readToken(req: Request): string | undefined {
  return req.headers.cookie?.split("; ").find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
}

export function sessions(db: Db, secure: boolean) {
  const cookie: CookieOptions = { httpOnly: true, sameSite: "lax", secure, path: "/" };
  return {
    async start(res: Response, userId: number) {
      const token = randomBytes(32).toString("base64url");
      const maxAge = SESSION_DAYS * 86_400_000;
      await db.query("DELETE FROM sessions WHERE expires_at < now()");
      await db.query("INSERT INTO sessions VALUES ($1, $2, $3)", [hashToken(token), userId, new Date(Date.now() + maxAge)]);
      res.cookie(COOKIE, token, { ...cookie, maxAge });
    },
    async end(req: Request, res: Response) {
      const token = readToken(req);
      if (token) await db.query("DELETE FROM sessions WHERE token_hash = $1", [hashToken(token)]);
      res.clearCookie(COOKIE, cookie);
    },
    async load(req: Request, _res: Response, next: NextFunction) {
      const token = readToken(req);
      const [user] = token
        ? await db.query<User>(
            `SELECT u.id, u.name, u.email, u.role FROM sessions s JOIN users u ON u.id = s.user_id
             WHERE s.token_hash = $1 AND s.expires_at > now()`, [hashToken(token)])
        : [];
      req.user = user ?? null;
      next();
    },
  };
}

/**
 * Makes sure the admin named in the environment exists and can log in with that password.
 * Changing ADMIN_PASSWORD resets the password at the next start. Otherwise a password
 * changed on the Account page is left alone.
 */
export async function ensureAdmin(db: Db, email: string | undefined, password: string | undefined) {
  if (!email || !password) return;
  if (password.length < 12) throw new Error("ADMIN_PASSWORD must be at least 12 characters");
  const address = email.trim().toLowerCase();
  const [user] = await db.query("SELECT id, role, env_password_hash FROM users WHERE email = $1", [address]);
  if (user?.role === "admin" && user.env_password_hash && (await verifyPassword(password, user.env_password_hash))) return;
  const hash = await hashPassword(password);
  // Also covers someone else having signed up with this address first.
  if (user) await db.query("DELETE FROM sessions WHERE user_id = $1", [user.id]);
  await db.query(
    `INSERT INTO users (name, email, password_hash, env_password_hash, role) VALUES ('Admin', $1, $2, $2, 'admin')
     ON CONFLICT (email) DO UPDATE SET password_hash = $2, env_password_hash = $2, role = 'admin'`, [address, hash]);
}
