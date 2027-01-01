import fs from "node:fs";
import path from "node:path";

const file = process.env.SQLITE_PATH?.trim() || path.join(process.cwd(), "data", "eval.sqlite");
for (const suffix of ["", "-wal", "-shm"]) {
  const target = `${file}${suffix}`;
  if (fs.existsSync(target)) fs.unlinkSync(target);
}
console.log(`reset: removed ${file}`);
