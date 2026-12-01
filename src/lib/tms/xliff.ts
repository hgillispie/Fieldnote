/**
 * ENTERPRISE PATTERN: TMS ROUND-TRIP FOR INLINE-LOCALIZED CONTENT
 *
 * The shape of a scheduled translation-management integration (the job a
 * monolith usually runs as a nightly cron against its CMS): find every
 * localized string in an entry, hand the TMS one XLIFF file per target
 * locale, take the translated files back, write each target into the same
 * `LocalizedValue` it came from. Pure functions only — I/O lives in
 * `scripts/tms/*.ts` so this stays unit-testable.
 *
 * Where the strings live in a Builder entry:
 *   - top-level data fields with `localized: true` on the model
 *     (`data.title`), and
 *   - component inputs inside `data.blocks`, which the Visual Editor stores as
 *     `{ "@type": "@builder.io/core:LocalizedValue", Default, "fr-FR", ... }`
 *     once an editor clicks the globe icon on that input.
 *
 * Block strings are addressed by the block's own `id`, not its array index
 * (`#builder-hero/component.options.heading`), so an editor reordering a page
 * while the translation is out doesn't land German copy in the wrong block.
 *
 * Why XLIFF 1.2: it's the interchange format every enterprise TMS imports and
 * exports, so the TMS side of this is configuration, not code. Swap
 * `toXliff`/`parseXliff` for a vendor's JSON API if one is preferred; the
 * collect/apply halves don't change.
 */

export const LOCALIZED_VALUE_TYPE = "@builder.io/core:LocalizedValue";
const ELEMENT_TYPE = "@builder.io/sdk:Element";

export type LocalizedValue = {
  "@type": typeof LOCALIZED_VALUE_TYPE;
  Default?: unknown;
  [locale: string]: unknown;
};

export interface TranslationUnit {
  /** `data.title` or `#<block id>/component.options.heading` */
  id: string;
  source: string;
  /** Existing translation for the target locale, if any. */
  target?: string;
}

type Json = unknown;

function isRecord(value: Json): value is Record<string, Json> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

export function isLocalizedValue(value: Json): value is LocalizedValue {
  return isRecord(value) && value["@type"] === LOCALIZED_VALUE_TYPE;
}

function isElement(value: Json): value is Record<string, Json> & { id: string } {
  return isRecord(value) && value["@type"] === ELEMENT_TYPE && typeof value.id === "string";
}

/**
 * Walk an entry's `data` and call `visit` for every LocalizedValue, with a
 * stable id. Entering a block resets the path to that block's id, so
 * `data.blocks[0].children[2].component.options.heading` is addressed as
 * `#builder-hero/component.options.heading`.
 */
function walkLocalized(
  node: Json,
  path: string,
  visit: (value: LocalizedValue, id: string) => void,
) {
  if (isLocalizedValue(node)) {
    visit(node, path);
    return;
  }
  const base = isElement(node) ? `#${node.id}` : path;
  // `#id` + key → `#id/key`; everything after that is dotted.
  const join = (key: string | number) =>
    base.startsWith("#") && !base.includes("/") ? `${base}/${key}` : `${base}.${key}`;
  if (Array.isArray(node)) {
    node.forEach((child, index) => walkLocalized(child, join(index), visit));
    return;
  }
  if (!isRecord(node)) return;
  for (const [key, child] of Object.entries(node)) {
    walkLocalized(child, join(key), visit);
  }
}

/** Every translatable string in an entry, with any existing target-locale text. */
export function collectUnits(data: Json, targetLocale: string): TranslationUnit[] {
  const units: TranslationUnit[] = [];
  walkLocalized(data, "data", (value, id) => {
    if (typeof value.Default !== "string" || !value.Default.trim()) return;
    const existing = value[targetLocale];
    units.push({
      id,
      source: value.Default,
      ...(typeof existing === "string" && existing ? { target: existing } : {}),
    });
  });
  return units;
}

/**
 * Write translated targets back into the same LocalizedValues. Returns a new
 * object plus counts; ids that no longer exist (the block was deleted while
 * the file was at the TMS) are reported, not silently dropped.
 */
export function applyUnits<T>(
  data: T,
  targetLocale: string,
  units: Pick<TranslationUnit, "id" | "target">[],
): { data: T; applied: number; unchanged: number; missing: string[] } {
  const copy = structuredClone(data);
  const byId = new Map(
    units.filter((unit) => typeof unit.target === "string" && unit.target).map((unit) => [unit.id, unit.target!]),
  );
  let applied = 0;
  let unchanged = 0;
  const seen = new Set<string>();

  walkLocalized(copy, "data", (value, id) => {
    const target = byId.get(id);
    if (target === undefined) return;
    seen.add(id);
    if (value[targetLocale] === target) {
      unchanged += 1;
      return;
    }
    value[targetLocale] = target;
    applied += 1;
  });

  const missing = [...byId.keys()].filter((id) => !seen.has(id));
  return { data: copy, applied, unchanged, missing };
}

// ------------------------------------------------------------------ XLIFF

const XML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&apos;",
};

export function escapeXml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => XML_ESCAPES[char]);
}

export function unescapeXml(text: string): string {
  return text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&amp;/g, "&");
}

export interface XliffFile {
  /** `<model>/<entry id>` — what the import step writes back to. */
  original: string;
  sourceLocale: string;
  targetLocale: string;
  units: TranslationUnit[];
}

/** XLIFF's `source-language` wants a BCP 47 tag, not Builder's `Default`. */
export function xliffLanguage(locale: string, defaultLanguage = "en-US"): string {
  return locale === "Default" ? defaultLanguage : locale;
}

export function toXliff(file: XliffFile): string {
  const units = file.units
    .map((unit) => {
      const state = unit.target ? "translated" : "needs-translation";
      return [
        `      <trans-unit id="${escapeXml(unit.id)}">`,
        `        <source>${escapeXml(unit.source)}</source>`,
        `        <target state="${state}">${escapeXml(unit.target ?? "")}</target>`,
        `      </trans-unit>`,
      ].join("\n");
    })
    .join("\n");

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<xliff version="1.2" xmlns="urn:oasis:names:tc:xliff:document:1.2">`,
    `  <file original="${escapeXml(file.original)}" source-language="${escapeXml(
      xliffLanguage(file.sourceLocale),
    )}" target-language="${escapeXml(file.targetLocale)}" datatype="plaintext">`,
    `    <body>`,
    units,
    `    </body>`,
    `  </file>`,
    `</xliff>`,
    "",
  ].join("\n");
}

function attr(tag: string, name: string): string | undefined {
  const match = tag.match(new RegExp(`\\s${name}="([^"]*)"`));
  return match ? unescapeXml(match[1]) : undefined;
}

function innerText(xml: string, tag: string): string | undefined {
  const match = xml.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>|<${tag}(?:\\s[^>]*)?/>`));
  if (!match) return undefined;
  return match[1] === undefined ? "" : unescapeXml(match[1]);
}

/**
 * Minimal XLIFF 1.2 reader for files this module wrote (and a TMS returned).
 * Not a general XML parser: no CDATA, no inline `<g>`/`<x>` markup — the
 * strings here are plain text. A TMS configured for plaintext keeps it so.
 */
export function parseXliff(xml: string): XliffFile {
  const fileTag = xml.match(/<file\s[^>]*>/)?.[0];
  if (!fileTag) throw new Error("Not an XLIFF 1.2 file: no <file> element");
  const original = attr(fileTag, "original");
  const targetLocale = attr(fileTag, "target-language");
  if (!original || !targetLocale) {
    throw new Error("XLIFF <file> needs both original and target-language attributes");
  }

  const units: TranslationUnit[] = [];
  for (const match of xml.matchAll(/<trans-unit\s[^>]*>[\s\S]*?<\/trans-unit>/g)) {
    const block = match[0];
    const id = attr(block.match(/<trans-unit\s[^>]*>/)![0], "id");
    const source = innerText(block, "source");
    if (!id || source === undefined) continue;
    const target = innerText(block, "target");
    units.push({ id, source, ...(target ? { target } : {}) });
  }

  return {
    original,
    sourceLocale: attr(fileTag, "source-language") ?? "Default",
    targetLocale,
    units,
  };
}

/**
 * Demo stand-in for a TMS: wraps the source in the target locale's tag so a
 * round-trip is visibly real in the editor without a vendor account
 * (`[de-DE] Gear they'll actually use`). Never ship this to a live space.
 */
export function pseudoTranslate(units: TranslationUnit[], targetLocale: string): TranslationUnit[] {
  return units.map((unit) => ({ ...unit, target: unit.target ?? `[${targetLocale}] ${unit.source}` }));
}
