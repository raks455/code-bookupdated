import { fileURLToPath } from "node:url";
import { createApp } from "./app.js";
import { ensureAdmin } from "./auth.js";
import { connect, prepare } from "./db.js";

const { DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD, CLIENT_ORIGIN = "", MEGA_LINKS_WORK, NODE_ENV, PORT = "4000", TRUST_PROXY } = process.env;
const production = NODE_ENV === "production";
if (production && !DATABASE_URL) throw new Error("Set DATABASE_URL to a PostgreSQL connection string");

const db = await connect(DATABASE_URL, ".data");
await prepare(db);
await ensureAdmin(db, ADMIN_EMAIL, ADMIN_PASSWORD);

const app = createApp(db, {
  origins: [...CLIENT_ORIGIN.split(",").map((o) => o.trim().replace(/\/$/, "")).filter(Boolean), ...(production ? [] : ["http://localhost:5173"])],
  secureCookies: production,
  megaLinksWork: MEGA_LINKS_WORK === "true",
  trustProxy: Number(TRUST_PROXY ?? (production ? 1 : 0)),
  clientDir: fileURLToPath(new URL("../client", import.meta.url)),
});
const server = app.listen(Number(PORT), (error) => {
  if (error) throw error; // For example, the port is already in use.
  console.log(`CodeBook API on http://localhost:${PORT}`);
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => server.close(() => void db.close().then(() => process.exit(0))));
}
