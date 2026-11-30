/**
 * ENTERPRISE PATTERN: MULTI-BRAND — one codebase, one Builder space per brand
 *
 * "Fieldnote Group" runs three brands. Each brand gets:
 *   - its own Builder **space** (own content, own locales, own roles and
 *     workflows, own scheduler calendar, own Public API key) — brand teams
 *     publish independently and can't overwrite each other's homepage;
 *   - its own **deployment** of this same repo, selected by
 *     `NEXT_PUBLIC_BRAND` + that space's `NEXT_PUBLIC_BUILDER_API_KEY`;
 *   - its own **token theme** (`[data-brand]` overrides in `globals.css`) over
 *     the *same* registered component library, so a fix to `Hero` ships to
 *     all three brands at once and the editor's token picker stays on-brand.
 *
 * Shared across brands: components, the registry, routing, the commerce
 * client, the market/region table (`src/lib/markets.ts`). Not shared:
 * content, and which markets a brand sells into.
 *
 * The flagship sells into 7 content locales across 5 regions; the smaller
 * brands into 3 and 5 — the realistic shape of a portfolio where not every
 * brand is translated everywhere.
 */

import { contentLocalesFor } from "@/lib/markets";

export type BrandId = "fieldnote" | "kestrel" | "harborline";

export interface Brand {
  id: BrandId;
  name: string;
  /** Legal entity line in the footer. */
  legalName: string;
  tagline: string;
  description: string;
  footerBlurb: string;
  /** Market codes (`src/lib/markets.ts`) this brand sells into. */
  markets: readonly string[];
}

export const BRANDS: Record<BrandId, Brand> = {
  fieldnote: {
    id: "fieldnote",
    name: "Fieldnote",
    legalName: "Fieldnote Outfitters, Inc.",
    tagline: "Gear for the long way round",
    description:
      "Outdoor and travel gear built for the long haul. Shop jackets, packs, footwear and more.",
    footerBlurb:
      "Technical outerwear and travel gear, field-tested by our own guides before it ships to you.",
    markets: [
      "en-us",
      "en-ca",
      "fr-ca",
      "en-gb",
      "en-ie",
      "en-nl",
      "en-dk",
      "en-se",
      "en-no",
      "en-fi",
      "de-de",
      "de-at",
      "de-ch",
      "fr-fr",
      "fr-be",
      "fr-lu",
      "en-au",
      "en-nz",
      "en-sg",
      "en-ae",
      "en-sa",
      "en-za",
    ],
  },
  kestrel: {
    id: "kestrel",
    name: "Kestrel",
    legalName: "Kestrel Instruments Ltd.",
    tagline: "Made to be handed down",
    description:
      "Premium technical outerwear and field instruments, finished by hand.",
    footerBlurb:
      "Outerwear and instruments built in small runs, repaired for life, and made to be handed down.",
    markets: ["en-us", "en-ca", "en-gb", "en-ie", "en-nl", "en-dk", "en-se"],
  },
  harborline: {
    id: "harborline",
    name: "Harborline",
    legalName: "Harborline Goods AB",
    tagline: "Pack light. Travel well.",
    description: "Minimal travel goods designed in Scandinavia.",
    footerBlurb:
      "Carry-on bags, packing systems and layers for people who would rather travel with less.",
    markets: [
      "en-us",
      "en-gb",
      "en-dk",
      "en-se",
      "en-no",
      "en-fi",
      "de-de",
      "de-at",
      "fr-fr",
      "fr-be",
    ],
  },
};

export function isBrandId(value: string | undefined): value is BrandId {
  return !!value && value in BRANDS;
}

/**
 * The brand this deployment serves. Read once at build time
 * (`NEXT_PUBLIC_` vars are inlined into the client bundle), so server and
 * client always agree. Unknown or unset → the flagship, which is what every
 * existing Fieldnote deployment already is.
 */
export const ACTIVE_BRAND: Brand = (() => {
  const requested = process.env.NEXT_PUBLIC_BRAND?.toLowerCase();
  return isBrandId(requested) ? BRANDS[requested] : BRANDS.fieldnote;
})();

export function contentLocalesForBrand(brand: Brand = ACTIVE_BRAND): string[] {
  return contentLocalesFor(brand.markets);
}
