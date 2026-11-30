import { fetchOneEntry } from "@builder.io/sdk-react";
import { BUILDER_API_KEY } from "@/lib/builder-config";
import { builderFetch } from "@/lib/builder-fetch";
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
  return fetchOneEntry({
    apiKey: BUILDER_API_KEY,
    model: "homepage",
    userAttributes: {
      urlPath: "/",
      locale,
      region,
      market,
    },
    locale,
    enrich: true,
    fetch: builderFetch,
  }).catch((error) => {
    console.error("Failed to fetch homepage content from Builder:", error);
    return null;
  });
}
