import { describe, expect, it } from "vitest";
import {
  LOCALIZED_VALUE_TYPE,
  applyUnits,
  collectUnits,
  parseXliff,
  pseudoTranslate,
  toXliff,
} from "./xliff";

const loc = (values: Record<string, string>) => ({ "@type": LOCALIZED_VALUE_TYPE, ...values });

const entryData = () => ({
  title: loc({ Default: "Holiday gifting", "de-DE": "Geschenke" }),
  campaignCode: "HOL-26",
  blocks: [
    {
      "@type": "@builder.io/sdk:Element",
      id: "builder-root",
      children: [
        {
          "@type": "@builder.io/sdk:Element",
          id: "builder-hero",
          component: {
            name: "Hero",
            options: {
              heading: loc({ Default: "Gear they'll actually use" }),
              subheading: loc({ Default: 'Free monogramming on packs & "carry-ons"' }),
              heroImage: "https://example.com/a.jpg",
            },
          },
        },
        {
          "@type": "@builder.io/sdk:Element",
          id: "builder-grid",
          component: { name: "ProductGrid", options: { heading: "Not localized" } },
        },
      ],
    },
  ],
});

describe("tms xliff round-trip", () => {
  it("collects localized strings addressed by block id", () => {
    const units = collectUnits(entryData(), "de-DE");
    expect(units).toEqual([
      { id: "data.title", source: "Holiday gifting", target: "Geschenke" },
      { id: "#builder-hero/component.options.heading", source: "Gear they'll actually use" },
      {
        id: "#builder-hero/component.options.subheading",
        source: 'Free monogramming on packs & "carry-ons"',
      },
    ]);
  });

  it("survives XLIFF serialization, including XML-special characters", () => {
    const units = collectUnits(entryData(), "fr-FR");
    const xml = toXliff({
      original: "landing-page/abc123",
      sourceLocale: "Default",
      targetLocale: "fr-FR",
      units: pseudoTranslate(units, "fr-FR"),
    });
    expect(xml).toContain('source-language="en-US" target-language="fr-FR"');
    expect(xml).toContain("&amp; &quot;carry-ons&quot;");

    const parsed = parseXliff(xml);
    expect(parsed.original).toBe("landing-page/abc123");
    expect(parsed.targetLocale).toBe("fr-FR");
    expect(parsed.units[2].target).toBe('[fr-FR] Free monogramming on packs & "carry-ons"');
  });

  it("writes targets back to the right LocalizedValue, even after blocks move", () => {
    const original = entryData();
    const reordered = entryData();
    reordered.blocks[0].children.reverse();

    const { data, applied, unchanged, missing } = applyUnits(reordered, "fr-FR", [
      { id: "#builder-hero/component.options.heading", target: "Des cadeaux utiles" },
      { id: "data.title", target: "Cadeaux" },
      { id: "#builder-deleted/component.options.heading", target: "orphan" },
    ]);

    expect(applied).toBe(2);
    expect(unchanged).toBe(0);
    expect(missing).toEqual(["#builder-deleted/component.options.heading"]);
    const hero = data.blocks[0].children.find((block) => block.id === "builder-hero")!;
    expect(hero.component.options).toMatchObject({
      heading: { Default: "Gear they'll actually use", "fr-FR": "Des cadeaux utiles" },
    });
    expect(data.title).toMatchObject({ "de-DE": "Geschenke", "fr-FR": "Cadeaux" });
    // Input is not mutated.
    expect(original.title).not.toHaveProperty("fr-FR");
    expect(reordered.title).not.toHaveProperty("fr-FR");
  });

  it("is idempotent", () => {
    const first = applyUnits(entryData(), "de-DE", [{ id: "data.title", target: "Geschenke" }]);
    expect(first.applied).toBe(0);
    expect(first.unchanged).toBe(1);
  });

  it("rejects files that aren't XLIFF", () => {
    expect(() => parseXliff("<html></html>")).toThrow(/XLIFF/);
  });
});
