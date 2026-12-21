/**
 * Dates in Ghana time, whatever time zone the server runs in (NF-11). Ghana is
 * on UTC all year, so a day there starts at midnight UTC.
 */
const DAY_MS = 24 * 60 * 60 * 1000;

/** Midnight at the start of the day in Ghana, `daysAgo` days back. */
export function ghanaDayStart(now: Date, daysAgo = 0): Date {
  const start = new Date(now);
  start.setUTCHours(0, 0, 0, 0);
  return new Date(start.getTime() - daysAgo * DAY_MS);
}

const dateTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: "Africa/Accra",
});

/** "21 Dec, 2:05 pm" */
export function formatDateTime(date: Date): string {
  return dateTime.format(date);
}
