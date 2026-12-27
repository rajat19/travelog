// Self-check for sun.ts. Run: node src/app/lab/golden-hour/sun.check.mjs  (Node 23.6+ strips the types)
import assert from 'node:assert/strict';
import { cityHour, formatHour, phaseAt, skyAt } from './sun.ts';

const lightness = (value) => Number(/oklch\(([\d.]+)/.exec(value)[1]);

assert.deepEqual([3, 6.75, 12, 17.7, 19.5, 23].map(phaseAt), [
  'night',
  'dawn',
  'day',
  'golden',
  'blue',
  'night',
]);

// Every three minutes: no NaN anywhere, and body text always contrasts with the page.
// The dusk and dawn flips may pass through weaker contrast, but only for a few minutes a day.
let weak = 0;
for (let hour = 0; hour < 24; hour += 0.05) {
  const { vars, dark } = skyAt(hour);
  for (const [name, value] of Object.entries(vars)) {
    assert.doesNotMatch(value, /NaN|undefined/, `${name} at ${hour}`);
  }
  const gap = Math.abs(
    lightness(vars['--color-base-100']) - lightness(vars['--color-base-content'])
  );
  assert.ok(gap > 0.36, `text contrast at ${hour.toFixed(2)}: ${gap.toFixed(2)}`);
  if (gap < 0.5) weak += 1;
  assert.equal(dark, lightness(vars['--color-base-content']) > 0.5, `dark flag at ${hour}`);
}
assert.ok(weak <= 6, `weak-contrast samples: ${weak} of 480 (3 minutes each)`);

// Noon is a light page with the sun up; midnight is dark with the moon and full stars.
assert.equal(skyAt(12).dark, false);
assert.equal(skyAt(12).vars['--moon'], '0');
assert.equal(skyAt(0).dark, true);
assert.equal(skyAt(0).vars['--moon'], '1');
assert.equal(skyAt(0).vars['--stars'], '1.000');
assert.equal(
  skyAt(24.5).vars['--color-base-100'],
  skyAt(0.5).vars['--color-base-100'],
  'wraps past midnight'
);

// Mid-afternoon, between day blue and golden amber, the sky must not turn green (hue 110-200).
for (let hour = 15.6; hour < 17.6; hour += 0.1) {
  for (const name of ['--sky-2', '--sky-3', '--color-base-100']) {
    const [, chroma, hue] = /oklch\(\S+ (\S+) (\S+)\)/.exec(skyAt(hour).vars[name]).map(Number);
    assert.ok(chroma < 0.03 || hue < 110 || hue > 200, `${name} is green at ${hour.toFixed(1)}`);
  }
}

// 12:00 in India (UTC+5:30) is 06:30 UTC; Bangkok (100.5 E) is 6.7 solar hours ahead of UTC.
assert.equal(formatHour(cityHour(12, 5.5, 100.5)), '13:12');
assert.equal(formatHour(cityHour(1, 5.5, -118.24)), '11:37', 'wraps to the previous day');
assert.equal(formatHour(18.7), '18:42');

console.log('sun.ts ok');
