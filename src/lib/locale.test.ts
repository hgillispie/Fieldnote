import { describe, expect, it } from "vitest";
import { contentLocale, resolveEditorLocale, resolveRequestedLocale } from "./locale";

describe("resolveEditorLocale", () => {
  it("uses the Visual Editor's locale exactly, without group mapping", () => {
    expect(resolveEditorLocale({ "builder.options.locale": "en-GB" })).toBe("en-GB");
    expect(resolveEditorLocale({ "builder.options.locale": "en-INTL" })).toBe("en-INTL");
    expect(resolveEditorLocale({ "builder.options.locale": ["de-DE"] })).toBe("de-DE");
    // Live traffic keeps its mapping: /en-gb is served Default.
    expect(resolveRequestedLocale("en-GB")).toBeUndefined();
  });

  it("treats Default, junk and a missing param as no override", () => {
    expect(resolveEditorLocale({ "builder.options.locale": "Default" })).toBeUndefined();
    expect(resolveEditorLocale({ "builder.options.locale": "<script>" })).toBeUndefined();
    expect(resolveEditorLocale({ locale: "fr-FR" })).toBeUndefined();
  });
});

describe("contentLocale", () => {
  it("passes Default explicitly so the Visual Editor sees a locale", () => {
    expect(contentLocale(undefined)).toBe("Default");
    expect(contentLocale("")).toBe("Default");
  });
  it("keeps a real locale unchanged", () => {
    expect(contentLocale("de-DE")).toBe("de-DE");
  });
});
