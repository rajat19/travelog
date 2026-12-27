// Self-check for format.ts. Run: node src/lib/format.check.mjs  (Node 23.6+ strips the types)
import assert from 'node:assert/strict';
import { formatArrival, formatCoords, formatStay, formatVisit, roman } from './format.ts';

// A month, with or without a day, prints as the month. Never drifts a day across timezones.
assert.equal(formatVisit('2026-02'), 'Feb 2026');
assert.equal(formatVisit('2026-02-01'), 'Feb 2026');
assert.equal(formatVisit('2023-10', 'long'), 'October 2023');

assert.deepEqual(formatCoords([13.7563, 100.5018]), ['13.7563° N', '100.5018° E']);
assert.deepEqual(formatCoords([-33.87, -70.5], 2), ['33.87° S', '70.50° W']);

// Exact dates print as a range with nights; a bare month prints nothing extra.
assert.equal(formatStay('2025-10-08', '2025-10-12'), '08 – 12 Oct · 4 nights');
assert.equal(formatStay('2025-10-30', '2025-11-02'), '30 Oct – 02 Nov · 3 nights');
assert.equal(formatStay('2025-10-08', '2025-10-09'), '08 – 09 Oct · 1 night');
assert.equal(formatStay('2025-10-08', '2025-10-08'), '08 Oct');
assert.equal(formatStay('2025-10', '2025-10'), null);
assert.equal(formatStay('2025-10-08', '2025-10'), null);

assert.equal(formatArrival('train', 'Tokyo'), 'By train, from Tokyo');
assert.equal(formatArrival('flight'), 'By air');
assert.equal(formatArrival(undefined, 'Tokyo'), null);

assert.deepEqual([1, 4, 9, 14, 32, 40, 99].map(roman), ['I', 'IV', 'IX', 'XIV', 'XXXII', 'XL', 'XCIX']); // prettier-ignore

console.log('format.ts ok');
