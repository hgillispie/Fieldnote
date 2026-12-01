import { BUILDER_API_KEY } from "@/lib/builder-config";
import { builderFetch } from "@/lib/builder-fetch";
import { fetchLocalizedEntry } from "@/lib/builder-page";
import type { RegionId } from "@/lib/markets";

/**
 * The one homepage fetch, shared by `/` (the home market) and `/:market`
 * (every other market's homepage, resolved in `[...slug]/page.tsx`), so a
 * Pan-Euro homepage and a US homepage go through identical fetch + fail-soft
 * logic and only differ in the attributes they pass.
 */
export async function fetchHomepage({
  locale,
  region,
  market,
}: {
  locale: string | undefined;
  region: RegionId;
  market: string;
}) {
  // Locale fallback (fr-CA → fr-FR → Default, en-EU → en-GB → Default) is
  // applied by fetchLocalizedEntry; see src/lib/localize.ts.
  return fetchLocalizedEntry(
    {
      apiKey: BUILDER_API_KEY,
      model: "homepage",
      userAttributes: { urlPath: "/", locale, region, market },
      enrich: true,
      fetch: builderFetch,
    },
    locale,
  ).catch((error) => {
    console.error("Failed to fetch homepage content from Builder:", error);
    return null;
  });
}
