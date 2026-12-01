import { ACTIVE_BRAND, type BrandId } from "@/lib/brands";

/**
 * Single source of truth for the Builder Public API key. Gen 2's
 * `@builder.io/sdk-react` takes `apiKey` per call rather than a global
 * `builder.init()` — centralizing it here is what stands in for that.
 * The old build called `builder.init()` in 13 separate places.
 *
 * MULTI-BRAND: each brand is its own Builder space with its own key (see
 * `src/lib/brands.ts`). A deployment serves one brand, so production sets
 * `NEXT_PUBLIC_BRAND` + `NEXT_PUBLIC_BUILDER_API_KEY` per deploy. For local
 * dev, a brand-specific `NEXT_PUBLIC_BUILDER_API_KEY_<BRAND>` wins when set,
 * so `npm run dev:kestrel` / `dev:harborline` work off the same `.env.local`
 * as `npm run dev` (one at a time per checkout — Next 16 refuses a second
 * `next dev` in the same directory). Each var is referenced literally — Next.js only inlines
 * `NEXT_PUBLIC_*` values it can see statically.
 */
const BRAND_SPECIFIC_KEYS: Record<BrandId, string | undefined> = {
  fieldnote: process.env.NEXT_PUBLIC_BUILDER_API_KEY_FIELDNOTE,
  kestrel: process.env.NEXT_PUBLIC_BUILDER_API_KEY_KESTREL,
  harborline: process.env.NEXT_PUBLIC_BUILDER_API_KEY_HARBORLINE,
};

export const BUILDER_API_KEY =
  BRAND_SPECIFIC_KEYS[ACTIVE_BRAND.id] || process.env.NEXT_PUBLIC_BUILDER_API_KEY || "";

if (
  process.env.NODE_ENV === "development" &&
  typeof window === "undefined" &&
  ACTIVE_BRAND.id !== "fieldnote" &&
  !BRAND_SPECIFIC_KEYS[ACTIVE_BRAND.id]
) {
  console.warn(
    `Brand "${ACTIVE_BRAND.id}" is using the generic NEXT_PUBLIC_BUILDER_API_KEY. If that's ` +
      `the Fieldnote space's key, this brand will render Fieldnote's content — set ` +
      `NEXT_PUBLIC_BUILDER_API_KEY_${ACTIVE_BRAND.id.toUpperCase()} in .env.local.`,
  );
}

if (!BUILDER_API_KEY && typeof window === "undefined") {
  console.warn(
    `No Builder API key for brand "${ACTIVE_BRAND.id}" — set NEXT_PUBLIC_BUILDER_API_KEY ` +
      `(or NEXT_PUBLIC_BUILDER_API_KEY_${ACTIVE_BRAND.id.toUpperCase()}). Builder content will not load.`,
  );
}
