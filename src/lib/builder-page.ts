import { fetchEntries } from "@builder.io/sdk-react";
import { builderFetch } from "@/lib/builder-fetch";
import { BUILDER_API_KEY } from "@/lib/builder-config";
import { resolveLocalizedContent } from "@/lib/localize";

// Priority order: a time-boxed landing-page overrides any other page model at
// the same URL while it is live.
export const PAGE_MODELS = [
  "card-models",
  "landing-page",
  "shop",
  "help-center",
  "legal",
  "home-page",
  "sandbox",
  "page",
] as const;

export type PageModel = (typeof PAGE_MODELS)[number];

/**
 * `fetchOneEntry`, minus its locale handling. `fetchOneEntry` copies
 * `userAttributes.locale` into the API's `locale` parameter, which makes the
 * API resolve inline-localized fields itself — with no way to say "fr-CA
 * falls back to fr-FR". `fetchEntries` with `limit: 1` doesn't, so the
 * locale stays a targeting attribute only and `resolveLocalizedContent`
 * applies the fallback chain (see `src/lib/localize.ts`). If the API resolves
 * them anyway, the resolver is a no-op and behavior matches `fetchOneEntry`.
 */
export async function fetchLocalizedEntry(
  options: Omit<Parameters<typeof fetchEntries>[0], "locale" | "limit">,
  locale: string | undefined,
) {
  const [entry] = await fetchEntries({ ...options, limit: 1 });
  return entry ? resolveLocalizedContent(entry, locale) : null;
}

export async function fetchPageEntry(
  userAttributes: Record<string, string | undefined>,
  locale?: string,
) {
  const results = await Promise.all(
    PAGE_MODELS.map((model) =>
      fetchLocalizedEntry(
        {
          fetch: builderFetch,
          apiKey: BUILDER_API_KEY,
          model,
          userAttributes,
          enrich: true,
        },
        locale,
      ).catch(() => null),
    ),
  );

  const index = results.findIndex((entry) => !!entry);

  if (index === -1) return null;

  return { content: results[index], model: PAGE_MODELS[index] };
}
