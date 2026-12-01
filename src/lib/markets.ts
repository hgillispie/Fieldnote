/**
 * ENTERPRISE PATTERN: MARKETS → REGIONS → CONTENT LOCALES
 *
 * The multi-region retailer shape (one brand, dozens of country URLs, a
 * handful of content buckets) — modeled after how large accessories and
 * fashion groups actually run their storefronts:
 *
 *   COUNTRY URL (market)     `/en-dk/...`, `/de-at/...`, `/en-ae/...`
 *        │                   What the shopper sees in the address bar.
 *        │                   Drives currency, shipping, legal, SEO hreflang.
 *        ▼
 *   REGION                   `pan-euro`, `global-e`, `uk`, `us`, `ca`
 *        │                   The bucket a merchandising team plans
 *        │                   campaigns and schedules against. Many markets,
 *        │                   one go-live time, one set of offers.
 *        ▼
 *   CONTENT LOCALE           `en-EU`, `de-DE`, `fr-FR`, ...
 *                            What gets *translated*. A Builder space locale.
 *                            `en-dk`, `en-se`, `en-ie` all read `en-EU`;
 *                            `de-de` and `de-at` both read `de-DE`.
 *
 * The point for a demo: ~20 country URLs collapse into 7 translated locales
 * and 5 schedulable regions. Translators only see 7 locales; merchandisers
 * only schedule against 5 regions; the URL layer stays as granular as SEO
 * and checkout need it to be. On a monolithic platform those three layers
 * are usually fused into one "site", which is why one global campaign turns
 * into a dozen separately-scheduled jobs.
 *
 * Builder wiring:
 *   - `contentLocale` → `locale` on every fetch, resolved with a fallback
 *     chain in `src/lib/localize.ts`.
 *   - `market` → the targeting attribute entries actually use. Its value is
 *     the *site* a market belongs to, the way a monolith names them: `us`,
 *     `ca`, `uk`, `pan-euro`, `global-e`. So a Pan-Euro campaign is one rule,
 *     `market is pan-euro`, with its own schedule — not a list of 12
 *     countries. (These are the values configured on the Fieldnote space's
 *     `market` attribute, alongside older country values like `de`/`ae`.)
 *   - `region` → the same bucket, also sent, for spaces that define a
 *     separate `region` attribute. Harmless where they don't.
 *   - Both are derived from the URL path, so region personalization needs
 *     no cookie or header read — each market URL is its own cacheable page
 *     (the CDN-friendly version of "option 3" in `src/app/page.tsx`'s
 *     caching notes). See `[...slug]/page.tsx`.
 *
 * Content-locale codes are free-form in Builder (Settings → Localization).
 * `en-EU` (Pan-Euro English) and `en-INTL` (rest-of-world English) are this
 * demo's convention; add them to each space exactly as spelled here.
 */

export type RegionId = "us" | "ca" | "uk" | "pan-euro" | "global-e";

export interface Region {
  id: RegionId;
  label: string;
  /** The wall clock a region's campaigns launch on. Used by the seed script. */
  timeZone: string;
  description: string;
}

export const REGIONS: Record<RegionId, Region> = {
  us: {
    id: "us",
    label: "United States",
    timeZone: "America/New_York",
    description: "US storefront, USD.",
  },
  ca: {
    id: "ca",
    label: "Canada",
    timeZone: "America/Toronto",
    description: "Bilingual storefront, CAD. English shares US copy.",
  },
  uk: {
    id: "uk",
    label: "United Kingdom",
    timeZone: "Europe/London",
    description: "UK storefront, GBP, its own English.",
  },
  "pan-euro": {
    id: "pan-euro",
    label: "Pan-Euro",
    timeZone: "Europe/Paris",
    description:
      "EU countries excluding Great Britain, one time zone, one campaign calendar. English plus local languages.",
  },
  "global-e": {
    id: "global-e",
    label: "Global-E",
    timeZone: "UTC",
    description:
      "Smaller English-speaking markets worldwide, served by a cross-border checkout.",
  },
};

/** Builder's own sentinel for the un-localized base value. */
export const DEFAULT_LOCALE = "Default";

export interface Market {
  /** Lowercase URL prefix, `language-country`. */
  code: string;
  /** Lowercase ISO country code (the URL's country half). */
  country: string;
  countryName: string;
  region: RegionId;
  /** Builder space locale this market reads. `Default` = base entry. */
  contentLocale: string;
  /** BCP 47 tag for `<html lang>` and hreflang. */
  htmlLang: string;
  currency: string;
}

const m = (
  code: string,
  countryName: string,
  region: RegionId,
  contentLocale: string,
  currency: string,
): Market => {
  const [language, country] = code.split("-");
  return {
    code,
    country,
    countryName,
    region,
    contentLocale,
    htmlLang: `${language}-${country.toUpperCase()}`,
    currency,
  };
};

/**
 * Every market any brand in the group can sell into. Brands opt into a
 * subset in `src/lib/brands.ts` — no brand sells everywhere.
 */
export const ALL_MARKETS: Market[] = [
  // North America
  m("en-us", "United States", "us", DEFAULT_LOCALE, "USD"),
  m("en-ca", "Canada", "ca", DEFAULT_LOCALE, "CAD"),
  m("fr-ca", "Canada", "ca", "fr-CA", "CAD"),
  // UK
  m("en-gb", "United Kingdom", "uk", "en-GB", "GBP"),
  // Pan-Euro — English for markets without a dedicated translation
  m("en-ie", "Ireland", "pan-euro", "en-EU", "EUR"),
  m("en-nl", "Netherlands", "pan-euro", "en-EU", "EUR"),
  m("en-dk", "Denmark", "pan-euro", "en-EU", "DKK"),
  m("en-se", "Sweden", "pan-euro", "en-EU", "SEK"),
  m("en-no", "Norway", "pan-euro", "en-EU", "NOK"),
  m("en-fi", "Finland", "pan-euro", "en-EU", "EUR"),
  // Pan-Euro — translated
  m("de-de", "Germany", "pan-euro", "de-DE", "EUR"),
  m("de-at", "Austria", "pan-euro", "de-DE", "EUR"),
  m("de-ch", "Switzerland", "pan-euro", "de-DE", "CHF"),
  m("fr-fr", "France", "pan-euro", "fr-FR", "EUR"),
  m("fr-be", "Belgium", "pan-euro", "fr-FR", "EUR"),
  m("fr-lu", "Luxembourg", "pan-euro", "fr-FR", "EUR"),
  // Global-E — rest-of-world English
  m("en-au", "Australia", "global-e", "en-INTL", "AUD"),
  m("en-nz", "New Zealand", "global-e", "en-INTL", "NZD"),
  m("en-sg", "Singapore", "global-e", "en-INTL", "SGD"),
  m("en-ae", "United Arab Emirates", "global-e", "en-INTL", "AED"),
  m("en-sa", "Saudi Arabia", "global-e", "en-INTL", "SAR"),
  m("en-za", "South Africa", "global-e", "en-INTL", "ZAR"),
];

const MARKETS_BY_CODE = new Map(ALL_MARKETS.map((market) => [market.code, market]));

/** The unprefixed URL (`/`, `/holiday-gifting`) is the US storefront. */
export const HOME_MARKET_CODE = "en-us";

export function getMarket(code: string | undefined): Market | undefined {
  if (!code) return undefined;
  return MARKETS_BY_CODE.get(code.toLowerCase());
}

/**
 * Resolve a URL's first path segment to a market — but only one the active
 * brand actually sells into. `/en-ae/...` on a brand without Global-E is a
 * plain page path (and 404s), not a silent fallback to someone else's copy.
 */
export function resolveMarketSegment(
  segment: string | undefined,
  enabledCodes: readonly string[],
): Market | undefined {
  const market = getMarket(segment);
  if (!market || !enabledCodes.includes(market.code)) return undefined;
  return market;
}

/** `Default` → `undefined`, which is what `fetchOneEntry` wants for the base entry. */
export function fetchLocale(market: Market | undefined): string | undefined {
  if (!market || market.contentLocale === DEFAULT_LOCALE) return undefined;
  return market.contentLocale;
}

/**
 * The `market` targeting value for a region: the site it belongs to. These
 * must match the enum on Space Settings → Targeting → Custom Targeting →
 * `market` (the UK is `uk` there, not ISO `gb`).
 */
export const MARKET_TARGETING_VALUE: Record<RegionId, string> = {
  us: "us",
  ca: "ca",
  uk: "uk",
  "pan-euro": "pan-euro",
  "global-e": "global-e",
};

/** Targeting attributes a market contributes to every Builder fetch. */
export function marketUserAttributes(
  market: Market | undefined,
): { region: RegionId; market: string } {
  const resolved = market ?? MARKETS_BY_CODE.get(HOME_MARKET_CODE)!;
  return { region: resolved.region, market: MARKET_TARGETING_VALUE[resolved.region] };
}

export function marketsFor(enabledCodes: readonly string[]): Market[] {
  return ALL_MARKETS.filter((market) => enabledCodes.includes(market.code));
}

/** Unique content locales, `Default` first — what a space needs configured. */
export function contentLocalesFor(enabledCodes: readonly string[]): string[] {
  const locales = new Set(marketsFor(enabledCodes).map((market) => market.contentLocale));
  return [DEFAULT_LOCALE, ...[...locales].filter((locale) => locale !== DEFAULT_LOCALE)];
}

export function regionsFor(enabledCodes: readonly string[]): Region[] {
  const ids = new Set(marketsFor(enabledCodes).map((market) => market.region));
  return (Object.keys(REGIONS) as RegionId[])
    .filter((id) => ids.has(id))
    .map((id) => REGIONS[id]);
}

export function marketsByRegion(
  enabledCodes: readonly string[],
): { region: Region; markets: Market[] }[] {
  const markets = marketsFor(enabledCodes);
  return regionsFor(enabledCodes).map((region) => ({
    region,
    markets: markets.filter((market) => market.region === region.id),
  }));
}

/**
 * Split a pathname into its market prefix and the rest:
 * `/en-dk/holiday-gifting` → `{ market: en-dk, rest: "/holiday-gifting" }`.
 */
export function splitMarketPath(
  pathname: string,
  enabledCodes: readonly string[],
): { market: Market | undefined; rest: string } {
  const [, first = "", ...remaining] = pathname.split("/");
  const market = resolveMarketSegment(first, enabledCodes);
  if (!market) return { market: undefined, rest: pathname || "/" };
  return { market, rest: `/${remaining.join("/")}` };
}

/** Prefix an app-internal href for a market. The home market stays unprefixed. */
export function marketHref(href: string, market: Market | undefined): string {
  if (!market || market.code === HOME_MARKET_CODE || !href.startsWith("/")) {
    return href;
  }
  return href === "/" ? `/${market.code}` : `/${market.code}${href}`;
}
