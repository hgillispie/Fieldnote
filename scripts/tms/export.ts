/**
 * TMS export — the outbound half of a translation round-trip.
 *
 * Finds every inline-localized string in one or more entries and writes one
 * XLIFF 1.2 file per target locale into an outbox folder a TMS picks up
 * (SFTP drop, connector watch folder, or the vendor's upload API).
 *
 *   npm run tms:export -- --model=landing-page --name="Holiday Gifting 2026 — Global"
 *   npm run tms:export -- --model=landing-page --url=/holiday-gifting
 *   npm run tms:export -- --id=<entry id> --locales=de-DE,fr-FR
 *   npm run tms:export -- --url=/holiday-gifting --pseudo   # demo: fake translations, no TMS needed
 *
 * Defaults: model `landing-page`, every content locale of the active brand
 * except Default, outbox `translations/outbox` (gitignored).
 *
 * In production this runs from a publish webhook or a scheduled job rather
 * than by hand — the same trigger points a monolith's translation cron uses,
 * minus the replication step afterwards: the import writes straight into
 * the entry, and the next publish is live.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { ACTIVE_BRAND, contentLocalesForBrand } from "../../src/lib/brands";
import { BUILDER_API_KEY } from "../../src/lib/builder-config";
import { collectUnits, pseudoTranslate, toXliff } from "../../src/lib/tms/xliff";
import { arg, findEntries, flag } from "../lib/builder-api";

const model = arg("model") ?? "landing-page";
const id = arg("id");
const name = arg("name");
const url = arg("url");
const pseudo = flag("pseudo");
const outDir = arg("out") ?? path.join("translations", "outbox");
const locales =
  arg("locales")?.split(",").filter(Boolean) ??
  contentLocalesForBrand().filter((locale) => locale !== "Default");

if (!id && !name && !url) {
  console.error("Pass --id=, --name= or --url= to choose which entries to export.");
  process.exit(1);
}

const query: Record<string, string> = id ? { id } : name ? { name } : { "data.url": url! };
const entries = await findEntries(BUILDER_API_KEY, model, query);
if (entries.length === 0) {
  console.error(`No ${model} entries match ${JSON.stringify(query)} (drafts included).`);
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });
console.log(`brand=${ACTIVE_BRAND.id} · ${entries.length} entr${entries.length === 1 ? "y" : "ies"} · ${locales.length} locales → ${outDir}\n`);

for (const entry of entries) {
  for (const locale of locales) {
    const collected = collectUnits(entry.data, locale);
    if (collected.length === 0) continue;
    const units = pseudo ? pseudoTranslate(collected, locale) : collected;
    const todo = collected.filter((unit) => !unit.target).length;
    const file = path.join(outDir, `${model}.${entry.id}.${locale}.xlf`);
    writeFileSync(
      file,
      toXliff({ original: `${model}/${entry.id}`, sourceLocale: "Default", targetLocale: locale, units }),
    );
    console.log(`  ${entry.name} · ${locale}: ${collected.length} strings, ${todo} untranslated → ${file}`);
  }
}

if (pseudo) {
  console.log("\n--pseudo filled every missing target with “[locale] source”. Import with:");
  console.log(`  npm run tms:import -- --in=${outDir}`);
}
