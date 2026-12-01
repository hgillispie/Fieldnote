/**
 * Seeds the multi-region "Holiday Gifting" campaign into the ACTIVE brand's
 * space — the content half of the markets/regions demo (src/lib/markets.ts).
 *
 *   npm run seed:holiday                                  # dry run: prints the plan, writes .content-backups/
 *   BUILDER_PRIVATE_KEY=bpk-... npm run seed:holiday -- --apply
 *   NEXT_PUBLIC_BRAND=kestrel BUILDER_PRIVATE_KEY=bpk-... npm run seed:holiday -- --apply
 *   ... -- --launch=2026-12-03 --end=2026-12-24 --draft
 *   ... -- --untranslated=fr-CA     # leave a locale empty, to fill live via the TMS round-trip
 *
 * What it creates (two `landing-page` entries at /holiday-gifting):
 *
 *   1. "Holiday Gifting 2026 — Global"
 *      Every non-Pan-Euro region. ONE entry, ONE schedule, every one of the
 *      brand's content locales filled in inline (field-level localization):
 *      7 locales for Fieldnote, 3 for Kestrel, 5 for Harborline.
 *      Starts 00:00 America/New_York on --launch.
 *
 *   2. "Holiday Gifting 2026 — Pan-Euro"
 *      Same URL, targeted `market is pan-euro`, different offer and imagery,
 *      its own schedule: 00:00 Europe/Paris — six hours earlier.
 *
 * That's the talk track: a monolith schedules the same campaign once per
 * site × slot (a dozen jobs); here it's one entry per *genuinely different*
 * regional campaign, and the scheduler calendar shows the stagger.
 *
 * Idempotent: finds entries by name and PATCHes them; creates them otherwise.
 * Needs, in the target space: the `landing-page` model, the brand's content
 * locales (Settings → Localization), and `us`/`ca`/`uk`/`pan-euro`/`global-e`
 * values on the `market` custom targeting attribute. See
 * docs/08-multi-brand-localization.md.
 */
import { ACTIVE_BRAND, contentLocalesForBrand, type BrandId } from "../../src/lib/brands";
import { BUILDER_API_KEY } from "../../src/lib/builder-config";
import { MARKET_TARGETING_VALUE, REGIONS, regionsFor, type RegionId } from "../../src/lib/markets";
import { zonedTimeToUtc } from "../../src/lib/schedule";
import { LOCALIZED_VALUE_TYPE } from "../../src/lib/tms/xliff";
import {
  arg,
  backupDir,
  createEntry,
  findEntries,
  flag,
  patchEntry,
  privateKeyFor,
  saveJson,
  type BuilderEntry,
} from "../lib/builder-api";

const APPLY = flag("apply");
const DRAFT = flag("draft");
const LAUNCH = arg("launch") ?? "2026-12-03";
const END = arg("end") ?? "2026-12-24";
const MODEL = "landing-page";
const URL_PATH = "/holiday-gifting";
const PRIVATE_KEY = privateKeyFor(APPLY);
// Locales to deliberately leave untranslated, so `npm run tms:export` has
// real work to show on a call (see scripts/tms/export.ts).
const UNTRANSLATED = new Set(arg("untranslated")?.split(",").filter(Boolean) ?? []);

// ------------------------------------------------------------------ copy

interface HeroCopy {
  eyebrow: string;
  heading: string;
  subheading: string;
  cta: string;
}
interface PageCopy extends HeroCopy {
  grid: string;
  featuresHeading: string;
  features: { icon: string; title: string; description: string }[];
}

type LocaleCopy<T> = Record<string, T>;

const GLOBAL_COPY: Record<BrandId, LocaleCopy<PageCopy>> = {
  fieldnote: {
    Default: {
      eyebrow: "Holiday gifting",
      heading: "Gear they'll actually use",
      subheading:
        "Free monogramming on every pack and duffel through December 24. Wrapped, tagged and shipped in time.",
      cta: "Shop gifts",
      grid: "Gifts that go the distance",
      featuresHeading: "Every gift includes",
      features: [
        { icon: "tag", title: "Free monogramming", description: "Up to three initials on any pack or duffel, stitched by hand." },
        { icon: "truck", title: "Gift receipts", description: "Prices hidden, returns extended to January 31." },
        { icon: "shield", title: "Repairs for life", description: "The gift that keeps working, fixed free for as long as they own it." },
      ],
    },
    "en-GB": {
      eyebrow: "Christmas gifting",
      heading: "Gear they'll actually use",
      subheading:
        "Free monogramming on every rucksack and holdall until 24 December. Wrapped, tagged and delivered in time.",
      cta: "Shop gifts",
      grid: "Gifts that go the distance",
      featuresHeading: "Every gift includes",
      features: [
        { icon: "tag", title: "Free monogramming", description: "Up to three initials on any rucksack or holdall, stitched by hand." },
        { icon: "truck", title: "Gift receipts", description: "Prices hidden, returns extended to 31 January." },
        { icon: "shield", title: "Repairs for life", description: "The gift that keeps working, mended free for as long as they own it." },
      ],
    },
    "en-EU": {
      eyebrow: "Holiday gifting",
      heading: "Gear they'll actually use",
      subheading:
        "Free monogramming on every rucksack and holdall until 24 December, delivered across Europe in time.",
      cta: "Shop gifts",
      grid: "Gifts that go the distance",
      featuresHeading: "Every gift includes",
      features: [
        { icon: "tag", title: "Free monogramming", description: "Up to three initials on any rucksack or holdall, stitched by hand." },
        { icon: "truck", title: "Gift receipts", description: "Prices hidden, returns extended to 31 January." },
        { icon: "shield", title: "Repairs for life", description: "The gift that keeps working, mended free for as long as they own it." },
      ],
    },
    "en-INTL": {
      eyebrow: "Holiday gifting",
      heading: "Gear they'll actually use",
      subheading:
        "Free monogramming on every pack and duffel until 24 December. Duties and taxes are included at checkout, so there are no surprises on delivery.",
      cta: "Shop gifts",
      grid: "Gifts that go the distance",
      featuresHeading: "Every gift includes",
      features: [
        { icon: "tag", title: "Free monogramming", description: "Up to three initials on any pack or duffel, stitched by hand." },
        { icon: "truck", title: "Duties included", description: "The price at checkout is the price they pay. Nothing due at the door." },
        { icon: "shield", title: "Repairs for life", description: "The gift that keeps working, fixed free for as long as they own it." },
      ],
    },
    "fr-CA": {
      eyebrow: "Idées cadeaux",
      heading: "Des cadeaux qui servent vraiment",
      subheading:
        "Monogramme offert sur tous les sacs à dos et sacs de voyage jusqu'au 24 décembre. Emballé, étiqueté et livré à temps.",
      cta: "Magasiner les cadeaux",
      grid: "Des cadeaux qui vont loin",
      featuresHeading: "Chaque cadeau comprend",
      features: [
        { icon: "tag", title: "Monogramme offert", description: "Jusqu'à trois initiales sur tout sac à dos ou sac de voyage, brodées à la main." },
        { icon: "truck", title: "Reçus cadeaux", description: "Prix masqués, retours prolongés jusqu'au 31 janvier." },
        { icon: "shield", title: "Réparations à vie", description: "Le cadeau qui continue de servir, réparé gratuitement aussi longtemps qu'on le garde." },
      ],
    },
    "fr-FR": {
      eyebrow: "Idées cadeaux",
      heading: "Des cadeaux qui servent vraiment",
      subheading:
        "Monogramme offert sur tous les sacs à dos et sacs de voyage jusqu'au 24 décembre. Emballé, étiqueté et livré à temps.",
      cta: "Découvrir les cadeaux",
      grid: "Des cadeaux qui vont loin",
      featuresHeading: "Chaque cadeau comprend",
      features: [
        { icon: "tag", title: "Monogramme offert", description: "Jusqu'à trois initiales sur tout sac à dos ou sac de voyage, brodées à la main." },
        { icon: "truck", title: "Tickets cadeaux", description: "Prix masqués, retours prolongés jusqu'au 31 janvier." },
        { icon: "shield", title: "Réparations à vie", description: "Le cadeau qui continue de servir, réparé gratuitement aussi longtemps qu'on le garde." },
      ],
    },
    "de-DE": {
      eyebrow: "Geschenkideen",
      heading: "Geschenke, die wirklich genutzt werden",
      subheading:
        "Kostenloses Monogramm auf allen Rucksäcken und Reisetaschen bis 24. Dezember. Verpackt, beschriftet und rechtzeitig geliefert.",
      cta: "Geschenke entdecken",
      grid: "Geschenke für lange Wege",
      featuresHeading: "Jedes Geschenk enthält",
      features: [
        { icon: "tag", title: "Kostenloses Monogramm", description: "Bis zu drei Initialen auf jedem Rucksack oder jeder Reisetasche, von Hand gestickt." },
        { icon: "truck", title: "Geschenkbelege", description: "Ohne Preisangabe, Rückgabe bis 31. Januar verlängert." },
        { icon: "shield", title: "Reparaturen ein Leben lang", description: "Das Geschenk, das weiter funktioniert: kostenlos repariert, solange es genutzt wird." },
      ],
    },
  },
  kestrel: {
    Default: {
      eyebrow: "The gifting edit",
      heading: "Made to be handed down",
      subheading: "Complimentary engraving on every instrument and hand-finished gift wrap through December 24.",
      cta: "Explore the edit",
      grid: "Gifts worth keeping",
      featuresHeading: "With every gift",
      features: [
        { icon: "tag", title: "Complimentary engraving", description: "Initials or a short line on any instrument case, engraved in our workshop." },
        { icon: "compass", title: "Hand-finished wrapping", description: "Waxed-canvas wrap and a handwritten card, on request." },
        { icon: "shield", title: "Lifetime care", description: "Repairs and refinishing for as long as it stays in the family." },
      ],
    },
    "en-GB": {
      eyebrow: "The gifting edit",
      heading: "Made to be handed down",
      subheading: "Complimentary engraving on every instrument and hand-finished gift wrap until 24 December.",
      cta: "Explore the edit",
      grid: "Gifts worth keeping",
      featuresHeading: "With every gift",
      features: [
        { icon: "tag", title: "Complimentary engraving", description: "Initials or a short line on any instrument case, engraved in our workshop." },
        { icon: "compass", title: "Hand-finished wrapping", description: "Waxed-canvas wrap and a handwritten card, on request." },
        { icon: "shield", title: "Lifetime care", description: "Repairs and refinishing for as long as it stays in the family." },
      ],
    },
    "en-EU": {
      eyebrow: "The gifting edit",
      heading: "Made to be handed down",
      subheading: "Complimentary engraving and hand-finished gift wrap until 24 December. Delivered across Europe, duties included.",
      cta: "Explore the edit",
      grid: "Gifts worth keeping",
      featuresHeading: "With every gift",
      features: [
        { icon: "tag", title: "Complimentary engraving", description: "Initials or a short line on any instrument case, engraved in our workshop." },
        { icon: "compass", title: "Hand-finished wrapping", description: "Waxed-canvas wrap and a handwritten card, on request." },
        { icon: "shield", title: "Lifetime care", description: "Repairs and refinishing for as long as it stays in the family." },
      ],
    },
  },
  harborline: {
    Default: {
      eyebrow: "Holiday gifting",
      heading: "Pack light. Gift well.",
      subheading: "A personalized leather luggage tag, free with every carry-on through December 24.",
      cta: "Shop gifts",
      grid: "Carry-on favorites",
      featuresHeading: "Included with every bag",
      features: [
        { icon: "tag", title: "Free luggage tag", description: "Leather, embossed with their initials." },
        { icon: "truck", title: "Gift receipts", description: "Prices hidden, returns until January 31." },
        { icon: "shield", title: "Ten-year warranty", description: "On every bag, wheels and zippers included." },
      ],
    },
    "en-GB": {
      eyebrow: "Christmas gifting",
      heading: "Pack light. Gift well.",
      subheading: "A personalised leather luggage tag, free with every carry-on until 24 December.",
      cta: "Shop gifts",
      grid: "Carry-on favourites",
      featuresHeading: "Included with every bag",
      features: [
        { icon: "tag", title: "Free luggage tag", description: "Leather, embossed with their initials." },
        { icon: "truck", title: "Gift receipts", description: "Prices hidden, returns until 31 January." },
        { icon: "shield", title: "Ten-year warranty", description: "On every bag, wheels and zips included." },
      ],
    },
    "en-EU": {
      eyebrow: "Holiday gifting",
      heading: "Pack light. Gift well.",
      subheading: "A personalised leather luggage tag, free with every carry-on until 24 December.",
      cta: "Shop gifts",
      grid: "Carry-on favourites",
      featuresHeading: "Included with every bag",
      features: [
        { icon: "tag", title: "Free luggage tag", description: "Leather, embossed with their initials." },
        { icon: "truck", title: "Gift receipts", description: "Prices hidden, returns until 31 January." },
        { icon: "shield", title: "Ten-year warranty", description: "On every bag, wheels and zips included." },
      ],
    },
    "de-DE": {
      eyebrow: "Geschenkideen",
      heading: "Leicht packen. Gut schenken.",
      subheading: "Ein personalisierter Kofferanhänger aus Leder, gratis zu jedem Handgepäck bis 24. Dezember.",
      cta: "Geschenke entdecken",
      grid: "Handgepäck-Favoriten",
      featuresHeading: "Zu jeder Tasche dazu",
      features: [
        { icon: "tag", title: "Gratis Kofferanhänger", description: "Aus Leder, mit ihren Initialen geprägt." },
        { icon: "truck", title: "Geschenkbelege", description: "Ohne Preisangabe, Rückgabe bis 31. Januar." },
        { icon: "shield", title: "Zehn Jahre Garantie", description: "Auf jede Tasche, inklusive Rollen und Reißverschlüsse." },
      ],
    },
    "fr-FR": {
      eyebrow: "Idées cadeaux",
      heading: "Voyager léger. Offrir juste.",
      subheading: "Une étiquette de bagage en cuir personnalisée, offerte avec chaque bagage cabine jusqu'au 24 décembre.",
      cta: "Découvrir les cadeaux",
      grid: "Nos bagages cabine préférés",
      featuresHeading: "Inclus avec chaque sac",
      features: [
        { icon: "tag", title: "Étiquette offerte", description: "En cuir, embossée à leurs initiales." },
        { icon: "truck", title: "Tickets cadeaux", description: "Prix masqués, retours jusqu'au 31 janvier." },
        { icon: "shield", title: "Garantie dix ans", description: "Sur chaque sac, roues et fermetures éclair comprises." },
      ],
    },
  },
};

// Pan-Euro runs a different offer on the same URL. Only the hero changes;
// the rest of the page reuses the global copy for that locale.
const PAN_EURO_HERO: Record<BrandId, LocaleCopy<HeroCopy>> = {
  fieldnote: {
    "en-EU": {
      eyebrow: "Pan-Euro early access",
      heading: "Holiday gifting starts here first",
      subheading:
        "Our European stores open the gift shop six hours ahead of North America. Free monogramming, plus free express delivery on orders over €100.",
      cta: "Shop early",
    },
    "de-DE": {
      eyebrow: "Früher Zugang Europa",
      heading: "Die Geschenksaison beginnt hier zuerst",
      subheading:
        "Unsere europäischen Shops öffnen sechs Stunden vor Nordamerika. Kostenloses Monogramm und kostenloser Expressversand ab 100 €.",
      cta: "Jetzt früher shoppen",
    },
    "fr-FR": {
      eyebrow: "Accès anticipé Europe",
      heading: "Les fêtes commencent ici en premier",
      subheading:
        "Nos boutiques européennes ouvrent six heures avant l'Amérique du Nord. Monogramme offert et livraison express gratuite dès 100 € d'achat.",
      cta: "Découvrir en avant-première",
    },
  },
  kestrel: {
    "en-EU": {
      eyebrow: "European early access",
      heading: "First look, first engraving slots",
      subheading:
        "Engraving slots are limited this season. European clients book first, six hours before North America.",
      cta: "Reserve engraving",
    },
  },
  harborline: {
    "en-EU": {
      eyebrow: "Early access Europe",
      heading: "Our home market goes first",
      subheading:
        "Designed in Stockholm, launched in Europe six hours before North America. Free express shipping on orders over €150.",
      cta: "Shop early",
    },
    "de-DE": {
      eyebrow: "Früher Zugang Europa",
      heading: "Unser Heimatmarkt zuerst",
      subheading:
        "Entworfen in Stockholm, in Europa sechs Stunden vor Nordamerika gestartet. Kostenloser Expressversand ab 150 €.",
      cta: "Jetzt früher shoppen",
    },
    "fr-FR": {
      eyebrow: "Accès anticipé Europe",
      heading: "Notre marché d'origine en premier",
      subheading:
        "Conçu à Stockholm, lancé en Europe six heures avant l'Amérique du Nord. Livraison express offerte dès 150 € d'achat.",
      cta: "Découvrir en avant-première",
    },
  },
};

const unsplash = (id: string) => `https://images.unsplash.com/photo-${id}?w=1600&q=80&auto=format&fit=crop`;

const IMAGERY: Record<BrandId, { global: [string, string]; panEuro: [string, string] }> = {
  fieldnote: {
    global: [unsplash("1508873696983-2dfd5898f08b"), "A tent pitched beside a still mountain lake at dawn"],
    panEuro: [unsplash("1473773508845-188df298d2d1"), "Aerial view of a dark conifer forest dusted with snow"],
  },
  kestrel: {
    global: [unsplash("1530124566582-a618bc2615dc"), "A workshop bench with hand tools laid out for repair"],
    panEuro: [unsplash("1581092160562-40aa08e78837"), "Pattern pieces and shears on a cutting table"],
  },
  harborline: {
    global: [unsplash("1612630741022-b29ec17d013d"), "A courier carrying a wrapped parcel down a city street"],
    panEuro: [unsplash("1441986300917-64674bd600d8"), "A bright, minimal shop interior with bags on shelves"],
  },
};

// --------------------------------------------------------------- builders

type Localized = { "@type": typeof LOCALIZED_VALUE_TYPE; Default: string; [locale: string]: string };

/** One LocalizedValue across locales. `Default` is whatever the plan says it is. */
function localized<T>(
  byLocale: LocaleCopy<T>,
  locales: string[],
  pick: (copy: T) => string,
  defaultLocale = "Default",
): Localized {
  const value: Localized = { "@type": LOCALIZED_VALUE_TYPE, Default: pick(byLocale[defaultLocale]) };
  for (const locale of locales) {
    if (locale !== "Default" && byLocale[locale]) value[locale] = pick(byLocale[locale]);
  }
  return value;
}

const element = (id: string, name: string, options: Record<string, unknown>, localizedInputs: string[]) => ({
  "@type": "@builder.io/sdk:Element",
  id: `builder-${id}`,
  // The Visual Editor's record of which inputs have the globe toggled on.
  meta: { localizedTextInputs: localizedInputs },
  component: { name, options },
});

function blocks(
  key: string,
  hero: LocaleCopy<HeroCopy>,
  page: LocaleCopy<PageCopy>,
  locales: string[],
  image: [string, string],
  defaultLocale: string,
) {
  const heroField = (field: keyof HeroCopy) => localized(hero, locales, (copy) => copy[field], defaultLocale);
  const pageField = (pick: (copy: PageCopy) => string) => localized(page, locales, pick, defaultLocale);
  const featureCount = page[defaultLocale].features.length;

  return [
    {
      "@type": "@builder.io/sdk:Element",
      id: `builder-${key}-root`,
      tagName: "div",
      children: [
        element(
          `${key}-hero`,
          "Hero",
          {
            variant: "image",
            eyebrow: heroField("eyebrow"),
            heading: heroField("heading"),
            subheading: heroField("subheading"),
            ctaLabel: heroField("cta"),
            ctaHref: "#gifts",
            heroImage: image[0],
            heroImageAlt: image[1],
          },
          ["eyebrow", "heading", "subheading", "ctaLabel"],
        ),
        element(
          `${key}-features`,
          "FeatureCards",
          {
            heading: pageField((copy) => copy.featuresHeading),
            columns: "3",
            cards: Array.from({ length: featureCount }, (_, index) => ({
              icon: page[defaultLocale].features[index].icon,
              title: pageField((copy) => copy.features[index].title),
              description: pageField((copy) => copy.features[index].description),
            })),
          },
          ["heading"],
        ),
        {
          ...element(
            `${key}-grid`,
            "ProductGrid",
            {
              source: "shopify",
              apiUrl: "/api/shopify-products",
              columns: "3",
              heading: pageField((copy) => copy.grid),
            },
            ["heading"],
          ),
          properties: { id: "gifts" },
        },
      ],
    },
  ];
}

const query = (property: string, value: string | string[]) => ({
  "@type": "@builder.io/core:Query",
  property,
  operator: "is",
  value,
});

// ------------------------------------------------------------------ plan

const brand = ACTIVE_BRAND;
const locales = contentLocalesForBrand(brand).filter((locale) => !UNTRANSLATED.has(locale));
const brandRegions = regionsFor(brand.markets).map((region) => region.id);
const sellsPanEuro = brandRegions.includes("pan-euro");
const nonPanEuro = brandRegions.filter((id): id is RegionId => id !== "pan-euro");

// Pan-Euro locales only: the variant never renders for US/UK/Global-E.
const panEuroLocales = locales.filter((locale) => PAN_EURO_HERO[brand.id][locale]);
const panEuroPage: LocaleCopy<PageCopy> = Object.fromEntries(
  panEuroLocales.map((locale) => [locale, GLOBAL_COPY[brand.id][locale]]),
);
const panEuroHero: LocaleCopy<HeroCopy> = PAN_EURO_HERO[brand.id];

const endOf = (timeZone: string) => zonedTimeToUtc(END, "23:59:59", timeZone);

const planned: { label: string; body: Partial<BuilderEntry> }[] = [
  {
    label: "Global",
    body: {
      name: `Holiday Gifting 2026 — Global`,
      published: DRAFT ? "draft" : "published",
      startDate: zonedTimeToUtc(LAUNCH, "00:00", REGIONS.us.timeZone),
      endDate: endOf(REGIONS.us.timeZone),
      query: [query("urlPath", URL_PATH), query("market", nonPanEuro.map((id) => MARKET_TARGETING_VALUE[id]))],
      data: {
        title: `${brand.name} Holiday Gifting`,
        url: URL_PATH,
        campaignCode: "HOLIDAY-26-GLOBAL",
        blocks: blocks(
          "holiday-global",
          GLOBAL_COPY[brand.id],
          GLOBAL_COPY[brand.id],
          locales,
          IMAGERY[brand.id].global,
          "Default",
        ),
      },
    },
  },
];

if (sellsPanEuro) {
  planned.push({
    label: "Pan-Euro",
    body: {
      name: `Holiday Gifting 2026 — Pan-Euro`,
      published: DRAFT ? "draft" : "published",
      startDate: zonedTimeToUtc(LAUNCH, "00:00", REGIONS["pan-euro"].timeZone),
      endDate: endOf(REGIONS["pan-euro"].timeZone),
      query: [query("urlPath", URL_PATH), query("market", [MARKET_TARGETING_VALUE["pan-euro"]])],
      data: {
        title: `${brand.name} Holiday Gifting — Europe`,
        url: URL_PATH,
        campaignCode: "HOLIDAY-26-PANEURO",
        // Pan-Euro English is this entry's base value; de-DE/fr-FR layer on top.
        blocks: blocks(
          "holiday-paneuro",
          panEuroHero,
          panEuroPage,
          panEuroLocales,
          IMAGERY[brand.id].panEuro,
          "en-EU",
        ),
      },
    },
  });
}

// ---------------------------------------------------------------- runner

const dir = backupDir(`seed-holiday-${brand.id}`);
console.log(`${APPLY ? "APPLYING" : "DRY RUN"} · brand=${brand.id} · space key …${BUILDER_API_KEY.slice(-6)} · ${dir}`);
console.log(
  `Locales: ${locales.join(", ")}${UNTRANSLATED.size ? ` (left for the TMS: ${[...UNTRANSLATED].join(", ")})` : ""}   Regions: ${brandRegions.join(", ")}\n`,
);

for (const { label, body } of planned) {
  const start = new Date(body.startDate!).toISOString();
  const end = new Date(body.endDate!).toISOString();
  saveJson(dir, `${label.toLowerCase().replace(/\W+/g, "-")}.planned.json`, body);
  console.log(`• ${body.name}\n    ${start} → ${end}\n    targeting: ${JSON.stringify(body.query)}`);
  if (!APPLY) continue;

  const [existing] = await findEntries(BUILDER_API_KEY, MODEL, { name: body.name! }, 1);
  if (existing) {
    saveJson(dir, `${label.toLowerCase()}.original.json`, existing);
    await patchEntry(PRIVATE_KEY, MODEL, existing.id, body);
    console.log(`    updated ${MODEL}/${existing.id}`);
  } else {
    const created = await createEntry(PRIVATE_KEY, MODEL, body);
    console.log(`    created ${MODEL}/${created.id}`);
  }
}

if (!APPLY) console.log("\nDry run only. Re-run with --apply and BUILDER_PRIVATE_KEY to write.");
