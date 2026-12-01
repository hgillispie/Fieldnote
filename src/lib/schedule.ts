/**
 * Wall-clock → UTC for campaign schedules. Builder stores `startDate` /
 * `endDate` as UTC epoch milliseconds; merchandisers think in "midnight in
 * Paris". No date library — `Intl` already knows every zone's DST rules.
 */

function zoneOffsetMs(utcMs: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(utcMs));
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  const asUtc = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour"),
    get("minute"),
    get("second"),
  );
  return asUtc - utcMs;
}

/** `zonedTimeToUtc("2026-12-03", "00:00", "Europe/Paris")` → 2026-12-02T23:00:00Z */
export function zonedTimeToUtc(date: string, time: string, timeZone: string): number {
  const [year, month, day] = date.split("-").map(Number);
  const [hour = 0, minute = 0, second = 0] = time.split(":").map(Number);
  const wallClockAsUtc = Date.UTC(year, month - 1, day, hour, minute, second);
  const first = wallClockAsUtc - zoneOffsetMs(wallClockAsUtc, timeZone);
  // Second pass settles the DST-transition edge case.
  return wallClockAsUtc - zoneOffsetMs(first, timeZone);
}
