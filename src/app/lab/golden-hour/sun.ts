/**
 * The sun model behind "Golden Hour, literally": hour of day (0-24) in, a full palette out.
 * Pure functions, no DOM. Run `node src/app/lab/golden-hour/sun.check.mjs` after editing.
 *
 * ponytail: phases are keyed to the clock (sunrise ~06:00, sunset ~18:50), not to the
 * visitor's real sunrise. Swap the keyframe hours for SunCalc-style times from latitude
 * (timezone -> rough latitude, or geolocation) when this graduates.
 */

export type Phase = 'night' | 'dawn' | 'day' | 'golden' | 'blue';

/** OKLCH triple: lightness 0-1, chroma, hue in degrees. */
type LCH = readonly [number, number, number];

type Token =
  | 'b1'
  | 'b2'
  | 'b3'
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'sky1'
  | 'sky2'
  | 'sky3'
  | 'orb';
type Swatch = Record<Token, LCH>;

const night: Swatch = {
  b1: [0.17, 0.035, 265],
  b2: [0.21, 0.04, 265],
  b3: [0.28, 0.045, 265],
  primary: [0.82, 0.13, 80], // lamplight
  secondary: [0.72, 0.1, 250],
  accent: [0.76, 0.14, 40],
  sky1: [0.11, 0.03, 270],
  sky2: [0.16, 0.05, 268],
  sky3: [0.24, 0.07, 262],
  orb: [0.94, 0.02, 95], // moon
};

const firstLight: Swatch = {
  b1: [0.25, 0.06, 285],
  b2: [0.29, 0.07, 285],
  b3: [0.36, 0.08, 285],
  primary: [0.8, 0.13, 30],
  secondary: [0.74, 0.1, 300],
  accent: [0.8, 0.13, 60],
  sky1: [0.17, 0.05, 275],
  sky2: [0.33, 0.1, 300],
  sky3: [0.62, 0.14, 25],
  orb: [0.9, 0.1, 60],
};

const dawn: Swatch = {
  b1: [0.94, 0.03, 25], // rose paper
  b2: [0.91, 0.045, 20],
  b3: [0.85, 0.06, 15],
  primary: [0.58, 0.19, 12],
  secondary: [0.52, 0.13, 295],
  accent: [0.7, 0.16, 55],
  sky1: [0.7, 0.09, 275],
  sky2: [0.84, 0.09, 350],
  sky3: [0.91, 0.1, 70],
  orb: [0.92, 0.13, 75],
};

const day: Swatch = {
  b1: [0.985, 0.008, 230],
  b2: [0.96, 0.018, 230],
  b3: [0.91, 0.03, 230],
  primary: [0.55, 0.17, 252],
  secondary: [0.58, 0.11, 190],
  accent: [0.72, 0.17, 65],
  sky1: [0.62, 0.14, 248],
  sky2: [0.78, 0.1, 238],
  sky3: [0.93, 0.04, 222],
  orb: [0.98, 0.07, 100],
};

const golden: Swatch = {
  b1: [0.95, 0.05, 85],
  b2: [0.92, 0.07, 80],
  b3: [0.86, 0.09, 75],
  primary: [0.6, 0.18, 48],
  secondary: [0.48, 0.11, 20],
  accent: [0.74, 0.17, 70],
  sky1: [0.7, 0.09, 250],
  sky2: [0.87, 0.11, 82],
  sky3: [0.8, 0.16, 60],
  orb: [0.9, 0.17, 78],
};

const sunset: Swatch = {
  b1: [0.87, 0.075, 45],
  b2: [0.83, 0.095, 40],
  b3: [0.76, 0.115, 35],
  primary: [0.48, 0.19, 18],
  secondary: [0.4, 0.13, 320],
  accent: [0.58, 0.2, 40],
  sky1: [0.48, 0.12, 290],
  sky2: [0.7, 0.17, 20],
  sky3: [0.8, 0.17, 55],
  orb: [0.76, 0.2, 40],
};

const blue: Swatch = {
  b1: [0.29, 0.075, 262],
  b2: [0.33, 0.085, 262],
  b3: [0.4, 0.09, 262],
  primary: [0.84, 0.13, 80],
  secondary: [0.76, 0.1, 230],
  accent: [0.78, 0.13, 45],
  sky1: [0.21, 0.07, 268],
  sky2: [0.36, 0.11, 262],
  sky3: [0.55, 0.12, 300], // afterglow
  orb: [0.94, 0.02, 95],
};

/** Keyframes across the day. `stars` is star-field opacity. */
const KEYS: { at: number; stars: number; c: Swatch }[] = [
  { at: 0, stars: 1, c: night },
  { at: 4.6, stars: 1, c: night },
  { at: 5.6, stars: 0.35, c: firstLight },
  { at: 6.6, stars: 0, c: dawn },
  { at: 9, stars: 0, c: day },
  { at: 15.5, stars: 0, c: day },
  { at: 17.6, stars: 0, c: golden },
  { at: 18.6, stars: 0, c: sunset },
  { at: 19.4, stars: 0.3, c: blue },
  { at: 21, stars: 1, c: night },
  { at: 24, stars: 1, c: night },
];

const SUNRISE = 6;
const SUNSET = 18.9;

export const PHASES: Record<Phase, { label: string; line: string; preview: number }> = {
  dawn: { label: 'Dawn', line: 'First light. The page wakes up when you do.', preview: 6.75 },
  day: { label: 'Daylight', line: 'Broad daylight. Everything in plain view.', preview: 12 },
  golden: {
    label: 'Golden hour',
    line: 'Golden hour. This is the light I travel for.',
    preview: 17.7,
  },
  blue: { label: 'Blue hour', line: 'Blue hour. Lamps on, sky still glowing.', preview: 19.5 },
  night: { label: 'Night', line: 'Night. The cities keep their own light.', preview: 23 },
};

export function phaseAt(hour: number): Phase {
  if (hour < 5 || hour >= 20.75) return 'night';
  if (hour < 7.5) return 'dawn';
  if (hour < 16.5) return 'day';
  if (hour < 19) return 'golden';
  return 'blue';
}

const wrap = (hour: number) => ((hour % 24) + 24) % 24;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Blend two colours. Neighbouring hues travel round the wheel (sunset orange to dusk blue
 * goes through pink, as it should). Near-opposite hues go straight through neutral instead:
 * otherwise day blue to golden amber would detour through a green sky.
 */
function mix(a: LCH, b: LCH, t: number): LCH {
  const dh = ((b[2] - a[2] + 540) % 360) - 180; // shortest way round the hue wheel
  if (Math.abs(dh) <= 120) {
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), (a[2] + dh * t + 360) % 360];
  }
  const rad = Math.PI / 180;
  const x = lerp(a[1] * Math.cos(a[2] * rad), b[1] * Math.cos(b[2] * rad), t);
  const y = lerp(a[1] * Math.sin(a[2] * rad), b[1] * Math.sin(b[2] * rad), t);
  return [lerp(a[0], b[0], t), Math.hypot(x, y), (Math.atan2(y, x) / rad + 360) % 360];
}

/**
 * Page backgrounds must not linger in mid-grey, where neither ink nor paper text reads.
 * Lightness between 0.42 and 0.8 is squeezed so the dusk/dawn flip takes a quarter of the time.
 */
function clearOfMidtones([l, c, h]: LCH): LCH {
  const t = (l - 0.42) / 0.38;
  if (t <= 0 || t >= 1) return [l, c, h];
  return [0.42 + 0.38 * Math.min(1, Math.max(0, (t - 0.5) * 4 + 0.5)), c, h];
}

const css = ([l, c, h]: LCH) => `oklch(${l.toFixed(3)} ${c.toFixed(3)} ${h.toFixed(1)})`;

const INK: LCH = [0.22, 0.035, 265];
const PAPER: LCH = [0.96, 0.015, 90];
/** Readable text for a surface: ink on light, paper on dark. 0.59 is where both read equally. */
const on = (surface: LCH): LCH => (surface[0] > 0.59 ? INK : PAPER);

export interface Sky {
  phase: Phase;
  /** True when the page background is dark (light text). */
  dark: boolean;
  /** CSS custom properties: DaisyUI colour tokens plus sky/orb extras. */
  vars: Record<string, string>;
}

export function skyAt(rawHour: number): Sky {
  const hour = wrap(rawHour);
  const i = Math.max(
    1,
    KEYS.findIndex((k) => k.at > hour)
  );
  const from = KEYS[i - 1];
  const to = KEYS[i];
  const t = (hour - from.at) / (to.at - from.at);
  const c = (token: Token) => mix(from.c[token], to.c[token], t);

  const b1 = clearOfMidtones(c('b1'));
  const b2 = clearOfMidtones(c('b2'));
  const b3 = clearOfMidtones(c('b3'));
  const dark = b1[0] <= 0.59;
  const primary = c('primary');
  const secondary = c('secondary');
  const accent = c('accent');

  // The orb is the sun by day and the moon by night; each crosses the sky left to right.
  const sunT = (hour - SUNRISE) / (SUNSET - SUNRISE);
  const moon = sunT < 0 || sunT > 1;
  const orbT = moon ? wrap(hour - SUNSET) / (24 - SUNSET + SUNRISE) : sunT;

  return {
    phase: phaseAt(hour),
    dark,
    vars: {
      '--color-base-100': css(b1),
      '--color-base-200': css(b2),
      '--color-base-300': css(b3),
      '--color-base-content': css(on(b1)),
      '--color-primary': css(primary),
      '--color-primary-content': css(on(primary)),
      '--color-secondary': css(secondary),
      '--color-secondary-content': css(on(secondary)),
      '--color-accent': css(accent),
      '--color-accent-content': css(on(accent)),
      // Untinted copies, so a city page can mix its photo colours into the sun's base.
      '--sun-b1': css(b1),
      '--sun-b2': css(b2),
      '--sun-b3': css(b3),
      '--sky-1': css(c('sky1')),
      '--sky-2': css(c('sky2')),
      '--sky-3': css(c('sky3')),
      '--orb': css(c('orb')),
      '--orb-x': orbT.toFixed(4),
      '--orb-y': (Math.sin(Math.PI * orbT) * (moon ? 0.8 : 1)).toFixed(4),
      '--moon': moon ? '1' : '0',
      '--stars': lerp(from.stars, to.stars, t).toFixed(3),
      // Lightness a photo-derived accent should take to stay readable on this base.
      '--tint-l': dark ? '0.82' : '0.5',
      '--tint-content': css(dark ? INK : PAPER),
    },
  };
}

/** Local solar time at a longitude, given the visitor's clock hour and UTC offset in hours. */
export function cityHour(visitorHour: number, visitorUtcOffset: number, lng: number): number {
  return wrap(visitorHour - visitorUtcOffset + lng / 15);
}

/** 18.7 -> "18:42" */
export function formatHour(hour: number): string {
  const minutes = Math.floor(wrap(hour) * 60 + 1e-6);
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}
