/**
 * Thin Content API (read) + Write API helpers for scripts. Same conventions
 * as `scripts/content/coherence-pass.mjs`: reads use the public key with
 * drafts included, writes need `BUILDER_PRIVATE_KEY` (a `bpk-` key for the
 * *same* space as the public key — one per brand), and every write is
 * preceded by a backup in `.content-backups/` (gitignored).
 *
 * Run with network access to builder.io / cdn.builder.io (a laptop, not the
 * cloud sandbox).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

export interface BuilderEntry {
  id: string;
  name: string;
  modelId?: string;
  published?: string;
  startDate?: number;
  endDate?: number;
  query?: unknown[];
  data: Record<string, unknown>;
  [key: string]: unknown;
}

/** The private key, required only when actually writing. */
export function privateKeyFor(apply: boolean): string {
  const privateKey = process.env.BUILDER_PRIVATE_KEY ?? "";
  if (apply && !privateKey) {
    console.error("--apply needs BUILDER_PRIVATE_KEY (a bpk- private key for this brand's space).");
    process.exit(1);
  }
  return privateKey;
}

export async function findEntries(
  apiKey: string,
  model: string,
  query: Record<string, string>,
  limit = 20,
): Promise<BuilderEntry[]> {
  const params = new URLSearchParams({
    apiKey,
    includeUnpublished: "true",
    cachebust: "true",
    noTargeting: "true",
    limit: String(limit),
  });
  for (const [key, value] of Object.entries(query)) params.set(`query.${key}`, value);
  const res = await fetch(`https://cdn.builder.io/api/v3/content/${model}?${params}`);
  if (!res.ok) throw new Error(`read ${model}: ${res.status} ${await res.text()}`);
  return ((await res.json()).results ?? []) as BuilderEntry[];
}

export async function getEntry(apiKey: string, model: string, id: string): Promise<BuilderEntry> {
  const [entry] = await findEntries(apiKey, model, { id }, 1);
  if (!entry) throw new Error(`${model}/${id} not found (drafts included)`);
  return entry;
}

async function write(
  privateKey: string,
  method: "POST" | "PATCH",
  url: string,
  body: unknown,
): Promise<BuilderEntry> {
  const res = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${privateKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${method} ${url}: ${res.status} ${await res.text()}`);
  return (await res.json()) as BuilderEntry;
}

export function createEntry(privateKey: string, model: string, body: Partial<BuilderEntry>) {
  return write(privateKey, "POST", `https://builder.io/api/v1/write/${model}`, body);
}

export function patchEntry(privateKey: string, model: string, id: string, body: Partial<BuilderEntry>) {
  return write(privateKey, "PATCH", `https://builder.io/api/v1/write/${model}/${id}`, body);
}

export function backupDir(label: string): string {
  const dir = path.join(".content-backups", `${label}-${new Date().toISOString().replace(/[:.]/g, "-")}`);
  mkdirSync(dir, { recursive: true });
  return dir;
}

export function saveJson(dir: string, name: string, value: unknown) {
  writeFileSync(path.join(dir, name), JSON.stringify(value, null, 2) + "\n");
}

export function arg(name: string): string | undefined {
  const prefix = `--${name}=`;
  return process.argv.find((value) => value.startsWith(prefix))?.slice(prefix.length);
}

export function flag(name: string): boolean {
  return process.argv.includes(`--${name}`);
}
