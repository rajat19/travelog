// Self-check for geo.ts. Run: node src/app/lab/globe/geo.check.mjs  (Node 23.6+ strips the types)
import assert from 'node:assert/strict';
import {
  FLAT_HALF_HEIGHT,
  FLAT_HALF_WIDTH,
  angle,
  dot,
  equalEarth,
  slerp,
  subsolarPoint,
  toLatLng,
  toVec,
  viewRotation,
} from './geo.ts';

const near = (actual, expected, tolerance, message) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${message}: ${actual} vs ${expected}`);

const bangkok = [13.7563, 100.5018];
const tokyo = [35.6762, 139.6503];

// Round trip, and the view centre lands in the middle of the screen facing the viewer.
const [lat, lng] = toLatLng(toVec(bangkok));
near(lat, bangkok[0], 1e-9, 'lat round trip');
near(lng, bangkok[1], 1e-9, 'lng round trip');
const [east, north, out] = viewRotation(bangkok);
near(dot(east, toVec(bangkok)), 0, 1e-9, 'centre x');
near(dot(north, toVec(bangkok)), 0, 1e-9, 'centre y');
near(dot(out, toVec(bangkok)), 1, 1e-9, 'centre faces viewer');
// A point further north appears higher on screen; one further east appears to the right.
assert.ok(dot(north, toVec([30, 100.5018])) > 0);
assert.ok(dot(east, toVec([13.7563, 120])) > 0);

// Bangkok to Tokyo is about 4,600 km: 41.4 degrees of arc. The midpoint is equidistant.
near(angle(toVec(bangkok), toVec(tokyo)), 41.4, 0.3, 'great-circle distance');
const mid = slerp(toVec(bangkok), toVec(tokyo), 0.5);
near(angle(mid, toVec(bangkok)), angle(mid, toVec(tokyo)), 1e-9, 'midpoint');
near(Math.hypot(...mid), 1, 1e-9, 'slerp stays on the sphere');

// Equal Earth: origin at the centre, symmetric, and inside its published bounds.
assert.deepEqual(equalEarth([0, 0]), [0, 0]);
near(equalEarth([0, 180])[0], FLAT_HALF_WIDTH, 1e-3, 'map half width');
near(equalEarth([90, 0])[1], FLAT_HALF_HEIGHT, 1e-3, 'map half height');
near(equalEarth([-40, -70])[0], -equalEarth([40, 70])[0], 1e-12, 'mirror x');

// The sun: overhead on the equator at Greenwich at noon on the March equinox,
// on the Tropic of Cancer at the June solstice, and it moves 15 degrees west per hour.
const equinox = subsolarPoint(new Date('2026-03-20T12:00:00Z'));
near(equinox[0], 0, 1.5, 'equinox declination');
near(equinox[1], 0, 0.01, 'noon longitude');
near(subsolarPoint(new Date('2026-06-21T12:00:00Z'))[0], 23.44, 0.5, 'solstice declination');
near(subsolarPoint(new Date('2026-03-20T18:00:00Z'))[1], -90, 0.01, 'six hours later');
near(subsolarPoint(new Date('2026-03-20T00:00:00Z'))[1], -180, 0.01, 'midnight wraps');

console.log('geo.ts ok');
