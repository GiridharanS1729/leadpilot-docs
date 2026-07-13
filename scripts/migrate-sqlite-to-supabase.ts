import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const source = resolve(process.argv[2] ?? "prisma/leadpilot.db");
if (!existsSync(source)) throw new Error(`SQLite source not found: ${source}`);
if (!process.env.DATABASE_URL?.startsWith("postgresql://")) throw new Error("DATABASE_URL must point to Supabase PostgreSQL.");

const quote = (value: string): string => `"${value.replaceAll('"', '""')}"`;
const sqlite = <T>(sql: string): T[] => { const output = execFileSync("sqlite3", ["-readonly", source, "-json", sql], { encoding: "utf8", maxBuffer: 100 * 1024 * 1024 }).trim(); return output ? JSON.parse(output) as T[] : []; };
const sourceTables = sqlite<{ name: string }>("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name != '_prisma_migrations' ORDER BY name").map(({ name }) => name);
const targetColumns = await prisma.$queryRawUnsafe<Array<{ table_name: string; column_name: string; data_type: string; ordinal_position: number }>>("SELECT table_name, column_name, data_type, ordinal_position FROM information_schema.columns WHERE table_schema = 'public' ORDER BY table_name, ordinal_position");
const columnsByTable = new Map<string, Array<{ name: string; type: string }>>();
for (const column of targetColumns) { const columns = columnsByTable.get(column.table_name) ?? []; columns.push({ name: column.column_name, type: column.data_type }); columnsByTable.set(column.table_name, columns); }
const tables = sourceTables.filter((table) => columnsByTable.has(table));
const rowsByTable = new Map<string, Array<Record<string, unknown>>>();
for (const table of tables) rowsByTable.set(table, sqlite<Record<string, unknown>>(`SELECT * FROM ${quote(table)}`));
const foreignKeys = await prisma.$queryRawUnsafe<Array<{ child_table: string; parent_table: string }>>("SELECT child.relname AS child_table, parent.relname AS parent_table FROM pg_constraint constraint_record JOIN pg_class child ON constraint_record.conrelid = child.oid JOIN pg_namespace namespace_record ON child.relnamespace = namespace_record.oid JOIN pg_class parent ON constraint_record.confrelid = parent.oid WHERE constraint_record.contype = 'f' AND namespace_record.nspname = 'public'");
const dependencies = new Map(tables.map((table) => [table, new Set(foreignKeys.filter((key) => key.child_table === table && tables.includes(key.parent_table)).map((key) => key.parent_table))]));
const ordered: string[] = []; const remaining = new Set(tables);
while (remaining.size) { const ready = [...remaining].filter((table) => [...(dependencies.get(table) ?? [])].every((parent) => !remaining.has(parent))); if (!ready.length) throw new Error(`Could not resolve table dependency order: ${[...remaining].join(", ")}`); for (const table of ready) { ordered.push(table); remaining.delete(table); } }
const convert = (value: unknown, type: string): unknown => { if (value === null || value === undefined) return null; if (type === "boolean") return Boolean(value); if (type.startsWith("timestamp") || type === "date") return new Date(typeof value === "number" ? value : String(value)); return value; };

await prisma.$transaction(async (tx) => {
  await tx.$executeRawUnsafe(`TRUNCATE ${tables.map(quote).join(", ")} CASCADE`);
  for (const table of ordered) {
    const rows = rowsByTable.get(table) ?? []; if (!rows.length) continue;
    const target = columnsByTable.get(table) ?? []; const names = target.map(({ name }) => name).filter((name) => Object.hasOwn(rows[0]!, name)); const types = new Map(target.map(({ name, type }) => [name, type])); const values: unknown[] = [];
    const groups = rows.map((row) => `(${names.map((name) => { values.push(convert(row[name], types.get(name) ?? "text")); return `$${values.length}`; }).join(", ")})`);
    await tx.$executeRawUnsafe(`INSERT INTO ${quote(table)} (${names.map(quote).join(", ")}) VALUES ${groups.join(", ")}`, ...values);
  }
}, { maxWait: 30_000, timeout: 300_000 });

const mismatches: string[] = [];
for (const table of tables) { const sourceCount = rowsByTable.get(table)?.length ?? 0; const result = await prisma.$queryRawUnsafe<Array<{ count: bigint }>>(`SELECT COUNT(*) AS count FROM ${quote(table)}`); const targetCount = Number(result[0]?.count ?? 0); if (sourceCount !== targetCount) mismatches.push(`${table}: SQLite ${sourceCount}, Supabase ${targetCount}`); }
if (mismatches.length) throw new Error(`Migration verification failed:\n${mismatches.join("\n")}`);
console.log(JSON.stringify({ migratedTables: tables.length, migratedRecords: [...rowsByTable.values()].reduce((total, rows) => total + rows.length, 0), verified: true }));
await prisma.$disconnect();
