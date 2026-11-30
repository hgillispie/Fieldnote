import Link from "next/link";
import { ACTIVE_BRAND, BRANDS, contentLocalesForBrand } from "@/lib/brands";
import { marketHref, marketsByRegion, regionsFor } from "@/lib/markets";

/**
 * The "how many URLs collapse into how many locales" picture, for the brand
 * this deployment serves — the slide you'd otherwise draw on a whiteboard.
 * Every market links to its homepage so the presenter can jump straight to
 * one. See `src/lib/markets.ts` for the model behind it.
 */
export function MarketMap() {
  const groups = marketsByRegion(ACTIVE_BRAND.markets);
  const locales = contentLocalesForBrand();
  const marketCount = ACTIVE_BRAND.markets.length;

  return (
    <section className="mt-12">
      <p className="text-xs font-medium uppercase tracking-wide text-slate">
        Brand and markets
      </p>
      <h2 className="mt-1 font-display text-2xl">{ACTIVE_BRAND.name}</h2>
      <p className="mt-2 text-sm text-slate">
        {marketCount} country URLs → {regionsFor(ACTIVE_BRAND.markets).length} regions →{" "}
        {locales.length} content locales ({locales.join(", ")}). Each brand is its own
        Builder space; this deployment is reading the {ACTIVE_BRAND.name} space.
      </p>

      <div className="mt-6 overflow-x-auto rounded-lg border border-sand">
        <table className="w-full text-left text-sm">
          <thead className="bg-surface-alt text-xs uppercase tracking-wide text-slate">
            <tr>
              <th className="px-4 py-3 font-medium">Region</th>
              <th className="px-4 py-3 font-medium">Market URLs</th>
              <th className="px-4 py-3 font-medium">Content locale</th>
            </tr>
          </thead>
          <tbody>
            {groups.flatMap(({ region, markets }) => {
              const byLocale = new Map<string, typeof markets>();
              for (const market of markets) {
                byLocale.set(market.contentLocale, [
                  ...(byLocale.get(market.contentLocale) ?? []),
                  market,
                ]);
              }
              return [...byLocale.entries()].map(([locale, localeMarkets], index) => (
                <tr key={`${region.id}-${locale}`} className="border-t border-sand align-top">
                  <td className="px-4 py-3">
                    {index === 0 && (
                      <>
                        <span className="font-medium text-ink">{region.label}</span>
                        <span className="block text-xs text-slate">
                          launches on {region.timeZone}
                        </span>
                      </>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {localeMarkets.map((market) => (
                        <Link
                          key={market.code}
                          href={marketHref("/", market)}
                          className="rounded-sm bg-surface-alt px-1.5 py-0.5 font-mono text-xs text-ink hover:text-accent"
                        >
                          /{market.code}
                        </Link>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-ink">{locale}</td>
                </tr>
              ));
            })}
          </tbody>
        </table>
      </div>

      <p className="mt-4 text-xs text-slate">
        Other brands in the group (separate deployments, separate spaces):{" "}
        {Object.values(BRANDS)
          .filter((brand) => brand.id !== ACTIVE_BRAND.id)
          .map((brand) => `${brand.name} (${contentLocalesForBrand(brand).length} locales)`)
          .join(", ")}
        .
      </p>
    </section>
  );
}
