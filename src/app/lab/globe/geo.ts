/**
 * Sphere maths for the live globe. Pure functions, no DOM.
 * Run `node src/app/lab/globe/geo.check.mjs` after editing.
 */

export type Vec = [number, number, number];
export type LatLng = [number, number];

const RAD = Math.PI / 180;

/** [lat, lng] in degrees -> unit vector (x toward 0E on the equator, z toward the north pole). */
export function toVec([lat, lng]: LatLng): Vec {
  const c = Math.cos(lat * RAD);
  return [c * Math.cos(lng * RAD), c * Math.sin(lng * RAD), Math.sin(lat * RAD)];
}

export function toLatLng([x, y, z]: Vec): LatLng {
  return [Math.asin(Math.max(-1, Math.min(1, z))) / RAD, Math.atan2(y, x) / RAD];
}

/**
 * Rotation that puts `center` at the middle of the view, as three row vectors:
 * east (screen x), north (screen y, up) and out (toward the viewer).
 */
export function viewRotation([lat, lng]: LatLng): [Vec, Vec, Vec] {
  const sp = Math.sin(lat * RAD);
  const cp = Math.cos(lat * RAD);
  const sl = Math.sin(lng * RAD);
  const cl = Math.cos(lng * RAD);
  return [
    [-sl, cl, 0],
    [-sp * cl, -sp * sl, cp],
    [cp * cl, cp * sl, sp],
  ];
}

export const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Angle between two unit vectors, in degrees. */
export const angle = (a: Vec, b: Vec) => Math.acos(Math.max(-1, Math.min(1, dot(a, b)))) / RAD;

/** Point a fraction `t` of the way along the great circle from a to b. */
export function slerp(a: Vec, b: Vec, t: number): Vec {
  const omega = angle(a, b) * RAD;
  if (omega < 1e-6) return b;
  const ka = Math.sin((1 - t) * omega) / Math.sin(omega);
  const kb = Math.sin(t * omega) / Math.sin(omega);
  return [ka * a[0] + kb * b[0], ka * a[1] + kb * b[1], ka * a[2] + kb * b[2]];
}

// Equal Earth projection (Savric, Patterson, Jenny 2018): an equal-area world map with
// closed-form equations. Output spans about +-2.7066 by +-1.3173.
const A1 = 1.340264;
const A2 = -0.081106;
const A3 = 0.000893;
const A4 = 0.003796;
const M = Math.sqrt(3) / 2;
export const FLAT_HALF_WIDTH = 2.7066;
export const FLAT_HALF_HEIGHT = 1.3173;

/** [lat, lng] -> [x, y] on the flat map (y up), centred on Greenwich. */
export function equalEarth([lat, lng]: LatLng): [number, number] {
  const theta = Math.asin(M * Math.sin(lat * RAD));
  const t2 = theta * theta;
  const t6 = t2 * t2 * t2;
  return [
    (lng * RAD * Math.cos(theta)) / (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2))),
    theta * (A1 + A2 * t2 + t6 * (A3 + A4 * t2)),
  ];
}

/**
 * Where the sun is overhead at this instant, as [lat, lng].
 * ponytail: ignores the equation of time (up to ~4 degrees of longitude) and uses a
 * cosine for declination (within ~1 degree). Plenty for shading a globe; use a solar
 * ephemeris if the terminator ever has to be exact.
 */
export function subsolarPoint(date: Date): LatLng {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const dayOfYear = (date.getTime() - start) / 86_400_000;
  const declination = -23.44 * Math.cos((2 * Math.PI * (dayOfYear + 10)) / 365);
  const hours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  return [declination, ((180 - hours * 15 + 540) % 360) - 180];
}
