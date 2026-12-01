/**
 * TMS import — the inbound half. Reads translated XLIFF files and writes each
 * target back into the LocalizedValue it was exported from.
 *
 *   npm run tms:import -- --in=translations/inbox            # dry run: counts + planned JSON in .content-backups/
 *   BUILDER_PRIVATE_KEY=bpk-... npm run tms:import -- --in=translations/inbox --apply
 *
 * Safe by construction:
 *   - re-fetches each entry fresh before writing, so edits made while the
 *     files were out for translation are kept (only target-locale values of
 *     the exported strings change);
 *   - strings whose block was deleted in the meantime are reported, never
 *     written somewhere else;
 *   - idempotent — re-importing the same files changes nothing;
 *   - backs up the original entry before every write.
 *
 * Writes only `data`, so the entry's publish state, schedule and targeting
 * are untouched: a scheduled campaign stays scheduled, and translations land
 * in it ahead of go-live with no replication job or cache clear.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { ACTIVE_BRAND } from "../../src/lib/brands";
import { BUILDER_API_KEY } from "../../src/lib/builder-config";
import { applyUnits, parseXliff, type XliffFile } from "../../src/lib/tms/xliff";
import { arg, backupDir, flag, getEntry, patchEntry, privateKeyFor, saveJson } from "../lib/builder-api";

const APPLY = flag("apply");
const PRIVATE_KEY = privateKeyFor(APPLY);
const input = arg("in") ?? path.join("translations", "inbox");

const files = statSync(input).isDirectory()
  ? readdirSync(input)
      .filter((file) => file.endsWith(".xlf") || file.endsWith(".xliff"))
      .map((file) => path.join(input, file))
  : [input];

const byEntry = new Map<string, XliffFile[]>();
for (const file of files) {
  const parsed = parseXliff(readFileSync(file, "utf8"));
  byEntry.set(parsed.original, [...(byEntry.get(parsed.original) ?? []), parsed]);
}

const dir = backupDir(`tms-import-${ACTIVE_BRAND.id}`);
console.log(`${APPLY ? "APPLYING" : "DRY RUN"} · brand=${ACTIVE_BRAND.id} · ${files.length} files · ${dir}\n`);

let failures = 0;
for (const [original, xliffs] of byEntry) {
  const [model, id] = original.split("/");
  try {
    const entry = await getEntry(BUILDER_API_KEY, model, id);
    let data = entry.data;
    let total = 0;
    for (const xliff of xliffs) {
      const result = applyUnits(data, xliff.targetLocale, xliff.units);
      data = result.data;
      total += result.applied;
      const missing = result.missing.length ? `, ${result.missing.length} orphaned (block deleted?)` : "";
      console.log(
        `  ${entry.name} · ${xliff.targetLocale}: ${result.applied} written, ${result.unchanged} already current${missing}`,
      );
    }
    saveJson(dir, `${model}.${id}.original.json`, entry);
    saveJson(dir, `${model}.${id}.planned.json`, { data });
    if (APPLY && total > 0) {
      await patchEntry(PRIVATE_KEY, model, id, { data });
      console.log(`    → patched ${original}`);
    }
  } catch (error) {
    failures += 1;
    console.error(`  ✗ ${original}: ${(error as Error).message}`);
  }
}

if (!APPLY) console.log("\nDry run only. Re-run with --apply and BUILDER_PRIVATE_KEY to write.");
process.exit(failures ? 1 : 0);
