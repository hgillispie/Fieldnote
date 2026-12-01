import { describe, expect, it } from "vitest";
import { zonedTimeToUtc } from "./schedule";

describe("zonedTimeToUtc", () => {
  it("puts Pan-Euro midnight six hours ahead of US Eastern midnight", () => {
    const paris = zonedTimeToUtc("2026-12-03", "00:00", "Europe/Paris");
    const newYork = zonedTimeToUtc("2026-12-03", "00:00", "America/New_York");
    expect(new Date(paris).toISOString()).toBe("2026-12-02T23:00:00.000Z");
    expect(new Date(newYork).toISOString()).toBe("2026-12-03T05:00:00.000Z");
    expect((newYork - paris) / 3_600_000).toBe(6);
  });

  it("handles daylight saving time", () => {
    expect(new Date(zonedTimeToUtc("2026-07-01", "09:30", "Europe/London")).toISOString()).toBe(
      "2026-07-01T08:30:00.000Z",
    );
  });
});
