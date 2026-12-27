/**
 * Text formatters for dates, coordinates and plate numbers. Pure functions, no imports.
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

/** 1 -> "I", 14 -> "XIV". Plates are numbered the way an atlas numbers them. */
export function roman(n: number): string {
  const numerals: [number, string][] = [[100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; // prettier-ignore
  let out = '';
  for (const [value, numeral] of numerals) {
    while (n >= value) {
      out += numeral;
      n -= value;
    }
  }
  return out;
}
