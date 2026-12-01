# 08 — Multi-brand, markets and localization

First built for the Fossil Group demo (Dec 2026). The pattern is general, though: any
multi-brand retailer coming off a monolith (SFCC/SFRA, AEM, SAP Commerce) where every
brand runs several regional "sites".

## The prospect shape this mirrors

What Fossil described on the discovery call, plus their public URL structure
(`fossil.com/en-dk/…`, `/en-ae/…`, `/en-ca/…`):

| Layer | Their world today | Pain |
|---|---|---|
| Brands | 3 brands, each updated separately by its own team | Content decisions differ per brand and per region (for example, a different Cyber Monday per region) |
| Region "sites" | US, Canada, UK, **Pan-Euro** (EU minus GB, one time zone), **Global-E** (small English-speaking markets worldwide) | No brand has only one region or locale. Some have 6–7 |
| Country URLs | Dozens: `en-dk`, `en-se`, `en-ae`, `en-sa`, … | Many of them share the same English copy |
| Scheduling | Content assets in slots, scheduled **per slot × per site** | One global campaign takes about 12 scheduling jobs |
| Last-minute changes | Wait for the next replication, or request an out-of-cycle push plus a cache clear | Happens all the time |
| Translation | TMS (WeSN/Datawords) integrated with SFCC and the PIM (Akeneo) through cron jobs | Has to keep working after the move |

Before this change, Fieldnote was one brand with 8 languages chosen for a different
prospect (Arabic RTL, Japanese, Mexican Spanish), `?locale=` switching, and no concept
of a region or a second brand. None of that matched the table above.

## The model

Three layers, separated on purpose (`src/lib/markets.ts`):

```
country URL (market)  /en-dk  /en-se  /de-at  /fr-be  /en-ae …   22 for the flagship
        ▼
region                us · ca · uk · pan-euro · global-e           what merchandisers schedule against
        ▼
content locale        Default · fr-CA · en-GB · en-EU · de-DE · fr-FR · en-INTL   what translators translate
```

A monolith usually fuses all three into one "site", and that is why scheduling and
translation work multiplies. Here:

- **Market** is the URL prefix. It drives currency, shipping and SEO, and it lives only in code.
- **Region** is sent as the existing `market` targeting attribute, with the site as its value: `us`, `ca`, `uk`, `pan-euro`, `global-e`. So a Pan-Euro campaign is one rule, `market is pan-euro`. The app derives it from the path on every fetch, so no cookie or header has to be read. (It also sends a `region` attribute with the same value, for spaces that define one.)
- **Content locale** is a Builder space locale, passed as `locale` on every fetch.

Three brands, three Builder spaces, one codebase (`src/lib/brands.ts`):

| Brand | Positioning | Markets | Regions | Content locales |
|---|---|---|---|---|
| **Fieldnote** (flagship) | Outdoor and travel gear | 22 | 5 | 7: Default, fr-CA, en-GB, en-EU, de-DE, fr-FR, en-INTL |
| **Kestrel** | Premium outerwear and instruments, engraving | 7 | 4 | 3: Default, en-GB, en-EU |
| **Harborline** | Scandinavian travel goods | 10 | 3 | 5: Default, en-GB, en-EU, de-DE, fr-FR |

Each brand gets its own deployment: `NEXT_PUBLIC_BRAND` plus that space's
`NEXT_PUBLIC_BUILDER_API_KEY`. Its own token theme (`[data-brand]` in `globals.css`)
sits over the same registered components.

## How each pain maps to Builder

| Their pain | In Builder | Where to show it |
|---|---|---|
| 12 scheduling jobs per campaign | One entry per *genuinely different* regional campaign. Translations live inline in that entry. Seeded: one Global entry for 4 regions and 7 locales, plus one Pan-Euro entry | `/holiday-gifting` in the Scheduler calendar: 2 entries, 6 hours apart |
| Region-specific go-live times | Each entry is scheduled in its region's wall clock (`src/lib/schedule.ts`) | Pan-Euro starts 00:00 Europe/Paris, Global starts 00:00 America/New_York |
| Many country URLs sharing copy | Market → content-locale mapping in code. `en-dk`, `en-se` and `en-ie` all read `en-EU` | `/demo-switcher` market map |
| Last-minute changes | Publish goes straight to the live site: no replication, no cache clear (ISR revalidates within 60 seconds) | Edit the Pan-Euro subheading, publish, refresh `/de-at/holiday-gifting` |
| TMS through cron | XLIFF 1.2 export and import of every inline-localized string (`scripts/tms/`). In production a publish webhook or scheduled job triggers it | Run `tms:export` and `tms:import` live |
| PIM-owned product copy | Product data stays in the PIM or commerce platform and is fetched at render time. Builder only translates marketing content | ProductGrid with source `shopify` |
| Brand teams working separately | Separate spaces mean separate roles, workflows and calendars. Shared components mean one fix ships to every brand | Open the Kestrel deployment |

## Setup: manual items (Builder UI)

Spaces, locales and targeting attributes are set up in the Builder UI (no verified
API or MCP path). Do these first.

1. **Create two spaces** in the same org as Fieldnote: `Kestrel` and `Harborline`. For each one, copy the Public API key and create a private key (`bpk-…`).
2. **Locales.** In each space, go to Settings → Localization and add these codes, spelled exactly as shown:
   - Fieldnote: add `en-EU` and `en-INTL`. `fr-CA`, `en-GB`, `de-DE` and `fr-FR` already exist; leave `ar-AE`, `ja-JP` and `es-MX` in place for other demos. Nothing is removed or renamed.
   - Kestrel: `en-GB`, `en-EU`
   - Harborline: `en-GB`, `en-EU`, `de-DE`, `fr-FR`
3. **Targeting.** In Settings → Targeting → Custom Targeting, the `market` attribute needs the values `us`, `ca`, `uk`, `pan-euro`, `global-e`. ✅ Done in Fieldnote (2026-12-01), added alongside the existing `de`, `fr`, `ae` and `jp`, which stay for older entries such as "UAE Market — Homepage".
4. **Models in the new spaces.**
   - `landing-page` (page model; fields `title` text, `campaignCode` text, `url` text, `blocks`) and `homepage` (section model, `blocks`). Copy the field definitions from Fieldnote.
   - Preview URLs: `http://localhost:3001` for Kestrel and `http://localhost:3002` for Harborline, or their deploy URLs.
   - Or have the CMS MCP create them, pointed at the new space.
5. **Deploys.** One Netlify site per brand, same repo, with env `NEXT_PUBLIC_BRAND=kestrel|harborline` and `NEXT_PUBLIC_BUILDER_API_KEY=<that space's key>`.
6. **Local env.** Add these to `.env.local` so `npm run dev:kestrel` and `npm run dev:harborline` read the right spaces (one dev server per checkout at a time):
   - `NEXT_PUBLIC_BUILDER_API_KEY_KESTREL=…`
   - `NEXT_PUBLIC_BUILDER_API_KEY_HARBORLINE=…`

## Seeding

```bash
# Flagship. Leave fr-CA empty so the TMS beat has real work to do:
BUILDER_PRIVATE_KEY=bpk-<fieldnote> npm run seed:holiday -- --apply --untranslated=fr-CA
# Sister brands:
NEXT_PUBLIC_BRAND=kestrel    BUILDER_PRIVATE_KEY=bpk-<kestrel>    npm run seed:holiday -- --apply
NEXT_PUBLIC_BRAND=harborline BUILDER_PRIVATE_KEY=bpk-<harborline> npm run seed:holiday -- --apply
```

Without `--apply`, the script is a dry run that writes the planned JSON to `.content-backups/`.
It is idempotent because it matches entries by name. The default window is 3 Dec to
24 Dec 2026, so the pages are live for a Thursday rehearsal. Change it with `--launch=` and `--end=`.

## Verify before the call (none of this could be checked from the sandbox)

- [ ] `/en-dk/holiday-gifting` shows the **Pan-Euro** hero in English. `/de-at/holiday-gifting` shows it in German.
- [ ] `/en-gb/holiday-gifting` shows the Global entry in UK English ("rucksack", "24 December"). `/en-au/holiday-gifting` shows the "duties included" en-INTL copy.
- [ ] In the Builder UI, the Global entry's Targeting shows **market is us, ca, uk, global-e** and the Pan-Euro entry shows **market is pan-euro**. Both were set through the CMS MCP on 2026-12-01.
- [ ] **Existing** inline-localized content (homepage etc.) on `/en-dk`, `/en-au`, `/fr-ca` and `/en-gb` still renders. Page and homepage fetches now resolve LocalizedValues in the app with a fallback chain (`src/lib/localize.ts`: fr-CA → fr-FR → Default, en-EU/en-INTL → en-GB → Default), so untranslated locales fall back instead of rendering blank, and `/fr-ca` and `/en-gb` look exactly as they did before markets until someone adds fr-CA or en-GB values.
- [ ] The Scheduler shows both Holiday Gifting entries with the 6-hour stagger.
- [ ] The Kestrel and Harborline deploys pick up their token themes. Kestrel uses a serif display face and square corners; Harborline uses pill buttons and teal.

## Demo beat (about 6 minutes)

1. **`/demo-switcher` market map.** "22 country URLs, 5 regions, 7 translated locales. Your Global-E and Pan-Euro sites are one targeting value each. Your `en-dk`/`en-se` pages share one English."
2. **Ship-to switcher** on `/holiday-gifting`: Denmark, then Germany, then the UK, then Australia. Same URL, different copy and offer, all server-rendered.
3. **The Global entry** in the editor: one entry, a locale dropdown with 7 locales, globe icons on the fields. "One entry, one schedule."
4. **Scheduler:** Pan-Euro is 6 hours ahead. "Two schedules for two genuinely different campaigns, not twelve."
5. **Last-minute change:** edit the Pan-Euro subheading, publish, refresh. No replication, no cache clear, no ticket.
6. **TMS round-trip:**
   - Run `npm run tms:export -- --url=/holiday-gifting --locales=fr-CA` and open the XLIFF.
   - Run `npm run tms:import -- --in=translations/outbox --apply` (after `--pseudo`, or a real translation), then refresh `/fr-ca/holiday-gifting`.
   - "This is your Datawords cron job, except it writes straight into the entry."
7. **Kestrel:** a different brand with its own space, team, calendar and 3 locales, on the same components. Fix `Hero` once and every brand gets it.

## Things not to say

- **No Datawords/WeSN connector exists.** Builder documents Crowdin, Phrase and Smartling end to end. Datawords goes through XLIFF or the Write API, which is what `scripts/tms/` demonstrates. Present it as a pattern, not a plugin.
- **`en-EU` and `en-INTL` are our conventions.** Builder locale codes are free-form; there's nothing special about these.
- **Code-owned routes aren't market-localized.** `/en-dk/shop/packs` and `/en-dk/products/*` are rewritten to the US route by `src/proxy.ts`, so they don't 404. PDP copy would come from the PIM. Don't navigate there to show localization.
- **No cross-space content sharing.** Separate spaces mean content isn't shared across brands; components and code are. If they want shared global content (legal, a group-wide banner), that's either a single space with a `brand` attribute or a sync job. Don't hand-wave it.
