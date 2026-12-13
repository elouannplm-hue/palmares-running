import { execSync } from "node:child_process";

function run(cmd) {
  execSync(cmd, { stdio: "inherit" });
}

run("npx prisma generate");

const dbUrl = process.env.DATABASE_URL || "";
if (dbUrl.startsWith("postgres://") || dbUrl.startsWith("postgresql://")) {
  console.log("[vercel-build] PostgreSQL DATABASE_URL détectée → prisma db push");
  run("npx prisma db push --skip-generate");
} else {
  console.log("[vercel-build] Pas de DATABASE_URL PostgreSQL → skip prisma db push");
}

run("npx next build");
