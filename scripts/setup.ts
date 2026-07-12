import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const major = Number(process.versions.node.split(".")[0]);
if (major < 22) throw new Error("LeadPilot Local requires Node.js 22 or newer.");

const envPath = resolve(root, ".env");
if (!existsSync(envPath)) {
  const template = readFileSync(resolve(root, ".env.example"), "utf8")
    .replace("replace-with-at-least-32-random-characters", randomBytes(32).toString("hex"))
    .replace("replace-with-64-hex-characters", randomBytes(32).toString("hex"));
  writeFileSync(envPath, template, { mode: 0o600 });
}

for (const directory of ["storage/proposals", "storage/exports", "storage/logs", "storage/backups"]) {
  mkdirSync(resolve(root, directory), { recursive: true });
}

const run = (args: string[]): void => execFileSync("pnpm", args, { cwd: root, stdio: "inherit", env: { ...process.env } });
run(["exec", "prisma", "generate"]);
run(["exec", "prisma", "migrate", "deploy"]);
run(["db:seed"]);

console.log("\nLeadPilot Local setup complete.");
console.log("Frontend: http://localhost:5173");
console.log("Backend:  http://localhost:4000");
console.log("Register the first local administrator in the browser.");
