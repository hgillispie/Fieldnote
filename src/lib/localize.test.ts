import { describe, expect, it } from "vitest";
import { localeFallbackChain, resolveLocalizedContent } from "./localize";

const loc = (values: Record<string, string>) => ({
  "@type": "@builder.io/core:LocalizedValue",
  ...values,
});

describe("locale fallback", () => {
  it("builds explicit chains ending at Default", () => {
    expect(localeFallbackChain("fr-CA")).toEqual(["fr-CA", "fr-FR", "Default"]);
    expect(localeFallbackChain("en-EU")).toEqual(["en-EU", "en-GB", "Default"]);
    expect(localeFallbackChain("de-DE")).toEqual(["de-DE", "Default"]);
    expect(localeFallbackChain(undefined)).toEqual(["Default"]);
    expect(localeFallbackChain("Default")).toEqual(["Default"]);
  });

  it("keeps pre-markets behavior when a locale has no values yet", () => {
    const content = {
      data: {
        title: loc({ Default: "Gear", "fr-FR": "Matériel" }),
        blocks: [{ component: { options: { heading: loc({ Default: "Hello" }), image: "a.jpg" } } }],
      },
    };
    // /fr-ca used to render fr-FR copy; /en-gb used to render Default copy.
    expect(resolveLocalizedContent(content, "fr-CA").data.title).toBe("Matériel");
    expect(resolveLocalizedContent(content, "en-GB").data.blocks[0].component.options).toEqual({
      heading: "Hello",
      image: "a.jpg",
    });
  });

  it("prefers the most specific translation, and skips empty strings", () => {
    const value = { v: loc({ Default: "Colorful", "en-GB": "Colourful", "en-EU": "" }) };
    expect(resolveLocalizedContent(value, "en-EU").v).toBe("Colourful");
    expect(resolveLocalizedContent({ v: loc({ Default: "a", "en-EU": "b" }) }, "en-EU").v).toBe("b");
  });

  it("is a no-op on resolved content and does not mutate input", () => {
    const input = { a: loc({ Default: "x" }), b: [1, "two", null] };
    const once = resolveLocalizedContent(input, "de-DE");
    expect(resolveLocalizedContent(once, "de-DE")).toEqual(once);
    expect(input.a).toHaveProperty("@type");
  });
});
