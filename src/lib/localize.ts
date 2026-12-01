/**
 * LOCALE FALLBACK FOR INLINE-LOCALIZED CONTENT
 *
 * Builder stores a translated input as
 *   { "@type": "@builder.io/core:LocalizedValue", Default: "…", "fr-FR": "…" }
 * and the Gen 2 SDK's own resolver picks `value[locale]` with no fallback, so a
 * locale nobody has translated yet renders blank fields. That's fine for a
 * brand-new site and wrong for a real rollout, where `en-EU` should read
 * `en-GB` until the TMS delivers it, and `fr-CA` should read `fr-FR`.
 *
 * So page and homepage fetches ask Builder for the raw entry (no `locale`
 * option; `locale` still goes in `userAttributes` for whole-entry targeting)
 * and resolve every LocalizedValue here, walking an explicit chain:
 *
 *   fr-CA → fr-FR → Default      en-EU / en-INTL → en-GB → Default
 *
 * This also preserves the pre-markets behavior exactly: `/fr-ca` used to be
 * served fr-FR copy and `/en-gb` Default copy, and that's still what renders
 * until someone adds fr-CA or en-GB values — then those win.
 */
import { DEFAULT_LOCALE } from "@/lib/markets";

const LOCALIZED_VALUE_TYPE = "@builder.io/core:LocalizedValue";

/** Next locale to try when a value is missing. Anything unlisted goes to Default. */
const FALLBACK_PARENT: Record<string, string> = {
  "fr-CA": "fr-FR",
  "en-EU": "en-GB",
  "en-INTL": "en-GB",
  "ar-SA": "ar-AE",
};

export function localeFallbackChain(locale: string | undefined): string[] {
  const chain: string[] = [];
  let current = locale;
  while (current && current !== DEFAULT_LOCALE && !chain.includes(current)) {
    chain.push(current);
    current = FALLBACK_PARENT[current];
  }
  chain.push(DEFAULT_LOCALE);
  return chain;
}

function isLocalizedValue(value: unknown): value is Record<string, unknown> {
  return (
    !!value &&
    typeof value === "object" &&
    (value as Record<string, unknown>)["@type"] === LOCALIZED_VALUE_TYPE
  );
}

const isPresent = (value: unknown) => value !== undefined && value !== null && value !== "";

/**
 * Deep-resolve every LocalizedValue in `content` against the fallback chain
 * for `locale`. Returns a new object; plain values pass through untouched, so
 * running it on already-resolved content is a no-op.
 */
export function resolveLocalizedContent<T>(content: T, locale: string | undefined): T {
  const chain = localeFallbackChain(locale);

  const visit = (node: unknown): unknown => {
    if (isLocalizedValue(node)) {
      const hit = chain.find((candidate) => isPresent(node[candidate]));
      return hit ? visit(node[hit]) : undefined;
    }
    if (Array.isArray(node)) return node.map(visit);
    if (node && typeof node === "object") {
      return Object.fromEntries(
        Object.entries(node as Record<string, unknown>).map(([key, value]) => [key, visit(value)]),
      );
    }
    return node;
  };

  return visit(content) as T;
}
