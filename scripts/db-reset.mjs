// Deletes the local SQLite database (and uploaded files with --uploads).
// The app recreates the schema and the synthetic seed data on its next request.
import fs from "node:fs";
import path from "node:path";

const db = path.resolve(process.env.DATABASE_PATH || "./data/pahunch.db");
for (const f of [db, `${db}-wal`, `${db}-shm`]) {
  if (fs.existsSync(f)) {
    fs.rmSync(f);
    console.log("removed", path.relative(process.cwd(), f));
  }
}
if (process.argv.includes("--uploads")) {
  const dir = path.resolve(process.env.UPLOAD_DIR || "./data/uploads");
  fs.rmSync(dir, { recursive: true, force: true });
  console.log("removed", path.relative(process.cwd(), dir));
}
console.log("Database reset. Start the app and it will migrate and seed itself.");
