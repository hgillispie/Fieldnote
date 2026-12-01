import { describe, expect, it } from "vitest";
import { BRANDS, contentLocalesForBrand } from "./brands";
import {
  ALL_MARKETS,
  REGIONS,
  fetchLocale,
  marketHref,
  marketUserAttributes,
  marketsByRegion,
  resolveMarketSegment,
  splitMarketPath,
} from "./markets";

const fieldnote = BRANDS.fieldnote.markets;

describe("markets", () => {
  it("collapses many country URLs into a few content locales", () => {
    expect(fieldnote.length).toBeGreaterThan(20);
    expect(contentLocalesForBrand(BRANDS.fieldnote)).toEqual([
      "Default",
      "fr-CA",
      "en-GB",
      "en-EU",
      "de-DE",
      "fr-FR",
      "en-INTL",
    ]);
  });

  it("gives each brand a different locale footprint", () => {
    expect(contentLocalesForBrand(BRANDS.kestrel)).toEqual(["Default", "en-GB", "en-EU"]);
    expect(contentLocalesForBrand(BRANDS.harborline)).toEqual([
      "Default",
      "en-GB",
      "en-EU",
      "de-DE",
      "fr-FR",
    ]);
  });

  it("only references markets that exist", () => {
    const known = new Set(ALL_MARKETS.map((market) => market.code));
    for (const brand of Object.values(BRANDS)) {
      for (const code of brand.markets) expect(known.has(code)).toBe(true);
    }
  });

  it("resolves a market prefix only when the brand sells there", () => {
    expect(resolveMarketSegment("en-ae", fieldnote)?.region).toBe("global-e");
    expect(resolveMarketSegment("EN-AE", fieldnote)?.code).toBe("en-ae");
    expect(resolveMarketSegment("en-ae", BRANDS.kestrel.markets)).toBeUndefined();
    expect(resolveMarketSegment("holiday-gifting", fieldnote)).toBeUndefined();
  });

  it("maps Pan-Euro English and local languages to their shared locales", () => {
    const dk = resolveMarketSegment("en-dk", fieldnote);
    const at = resolveMarketSegment("de-at", fieldnote);
    expect(fetchLocale(dk)).toBe("en-EU");
    expect(fetchLocale(at)).toBe("de-DE");
    expect(marketUserAttributes(dk)).toEqual({ region: "pan-euro", market: "pan-euro" });
    expect(marketUserAttributes(at)).toEqual({ region: "pan-euro", market: "pan-euro" });
    expect(marketUserAttributes(resolveMarketSegment("en-gb", fieldnote))).toEqual({
      region: "uk",
      market: "uk",
    });
    expect(marketUserAttributes(resolveMarketSegment("en-ae", fieldnote)).market).toBe("global-e");
  });

  it("treats the unprefixed URL as the US base entry", () => {
    expect(fetchLocale(undefined)).toBeUndefined();
    expect(fetchLocale(resolveMarketSegment("en-ca", fieldnote))).toBeUndefined();
    expect(marketUserAttributes(undefined)).toEqual({ region: "us", market: "us" });
  });

  it("splits and rebuilds market paths", () => {
    const { market, rest } = splitMarketPath("/fr-be/holiday-gifting", fieldnote);
    expect(market?.contentLocale).toBe("fr-FR");
    expect(rest).toBe("/holiday-gifting");
    expect(splitMarketPath("/en-dk", fieldnote).rest).toBe("/");
    expect(splitMarketPath("/shop/packs", fieldnote)).toEqual({
      market: undefined,
      rest: "/shop/packs",
    });
    expect(marketHref("/shop/packs", market)).toBe("/fr-be/shop/packs");
    expect(marketHref("/", market)).toBe("/fr-be");
    expect(marketHref("/shop", resolveMarketSegment("en-us", fieldnote))).toBe("/shop");
    expect(marketHref("https://example.com", market)).toBe("https://example.com");
  });

  it("groups markets by region in a stable order", () => {
    const regions = marketsByRegion(fieldnote).map(({ region }) => region.id);
    expect(regions).toEqual(Object.keys(REGIONS));
  });
});
