/**
 * Text formatters for dates and coordinates. Pure functions, no imports.
 * Run `node src/lib/format.check.mjs` after editing.
 */

const UTC = { timeZone: 'UTC' } as const;

/** "2026-02" or "2026-02-14" -> "Feb 2026". */
export function formatVisit(date: string, month: 'short' | 'long' = 'short') {
  return new Date(`${date.slice(0, 7)}-01`).toLocaleDateString('en-US', {
    month,
    year: 'numeric',
    ...UTC,
  });
}

/** [13.7563, 100.5018] -> ["13.7563° N", "100.5018° E"] */
export function formatCoords([lat, lng]: [number, number], digits = 4): [string, string] {
  return [
    `${Math.abs(lat).toFixed(digits)}° ${lat >= 0 ? 'N' : 'S'}`,
    `${Math.abs(lng).toFixed(digits)}° ${lng >= 0 ? 'E' : 'W'}`,
  ];
}

/**
 * A stay with exact dates: "08 – 12 Oct · 4 nights". Null when either end is only a month
 * ("YYYY-MM"), because then there is nothing more to print than the month itself.
 */
export function formatStay(from: string, to: string): string | null {
  if (from.length !== 10 || to.length !== 10) return null;
  const start = new Date(from);
  const end = new Date(to);
  const day = (date: Date) => String(date.getUTCDate()).padStart(2, '0');
  const mon = (date: Date) => date.toLocaleDateString('en-US', { month: 'short', ...UTC });
  const nights = Math.round((end.getTime() - start.getTime()) / 86_400_000);
  if (nights <= 0) return `${day(start)} ${mon(start)}`;
  const range =
    from.slice(0, 7) === to.slice(0, 7)
      ? `${day(start)} – ${day(end)} ${mon(end)}`
      : `${day(start)} ${mon(start)} – ${day(end)} ${mon(end)}`;
  return `${range} · ${nights} ${nights === 1 ? 'night' : 'nights'}`;
}

const BY = {
  flight: 'By air',
  train: 'By train',
  bus: 'By bus',
  car: 'By car',
  motorbike: 'By motorbike',
  ferry: 'By ferry',
  walk: 'On foot',
};

/** "By train, from Tokyo". Null when the leg records no transport. */
export function formatArrival(transport?: keyof typeof BY, from?: string): string | null {
  if (!transport) return null;
  return from ? `${BY[transport]}, from ${from}` : BY[transport];
}

/** "TH" -> the Thai flag emoji: the two letters as regional-indicator symbols. No image, no dependency. */
export function flagEmoji(code: string): string {
  return String.fromCodePoint(...[...code.toUpperCase()].map((c) => 0x1f1a5 + c.charCodeAt(0)));
}
