/* Gives an account a new random password: npm run set-password -- someone@example.com */
import { randomBytes } from "node:crypto";
import { hashPassword } from "./auth.js";
import { connect } from "./db.js";

const email = process.argv[2]?.trim().toLowerCase();
if (!email) throw new Error("Usage: npm run set-password -- someone@example.com");

const db = await connect(process.env.DATABASE_URL, ".data");
const password = randomBytes(12).toString("base64url");
const [user] = await db.query("UPDATE users SET password_hash = $1 WHERE email = $2 RETURNING id", [await hashPassword(password), email]);
if (user) await db.query("DELETE FROM sessions WHERE user_id = $1", [user.id]);
console.log(user ? `New password for ${email}: ${password}` : `No account uses ${email}`);
await db.close();
