"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { ACTIVE_BRAND } from "@/lib/brands";
import { getHtmlLangDir, resolveGroupDefaultLocale } from "@/lib/locale";
import { splitMarketPath } from "@/lib/markets";

/**
 * Root layout can't read `searchParams` or route params itself (only page.js
 * segments can), so `<html lang>`/`dir` are set from the client instead:
 * read the market prefix (`/de-at/...` → `de-AT`) or the legacy `?locale=`
 * override post-hydration and mirror it onto `document.documentElement`.
 * `?locale=` wins, matching the server-side resolution order. This is the
 * one place `dir="rtl"` for ar-AE actually gets applied — every page route
 * resolves its own Builder content locale independently (see
 * `src/lib/locale.ts` and `src/lib/markets.ts`), but only this component
 * flips the document's writing direction.
 */
export function LocaleHtmlSync() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const rawLocale = searchParams.get("locale") ?? undefined;
  const locale = resolveGroupDefaultLocale(rawLocale);
  const { market } = splitMarketPath(pathname, ACTIVE_BRAND.markets);

  useEffect(() => {
    if (!rawLocale && market) {
      document.documentElement.lang = market.htmlLang;
      document.documentElement.dir = "ltr";
      return;
    }
    const { lang, dir } = getHtmlLangDir(locale);
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [locale, market, rawLocale]);

  return null;
}
