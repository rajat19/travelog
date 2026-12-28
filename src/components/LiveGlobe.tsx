'use client';

import { useEffect, useRef } from 'react';
import { withBasePath } from '@/lib/assets';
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
  type LatLng,
  type Vec,
} from '@/lib/geo';

export interface GlobePlace {
  /** "thailand/bangkok": "<country>/<city>". */
  id: string;
  name: string;
  coordinates: LatLng;
}

export interface GlobeView {
  center: LatLng;
  /** 1 = whole hemisphere. */
  zoom: number;
  /** Place to mark with the survey crosshair. */
  focus?: string;
  /** Places to label by name. */
  labels: string[];
  /** Drift slowly until touched (the home view). */
  idle: boolean;
}

interface LiveGlobeProps {
  /** Every place, once each. */
  places: GlobePlace[];
  /**
   * The order of travel, as place ids: consecutive stops are joined by a route. A place
   * visited on several trips appears several times.
   */
  route: string[];
  /** ISO 3166-1 alpha-2 codes of visited countries. */
  visited: string[];
  view: GlobeView;
  /** Unroll the globe into a flat Equal Earth map. */
  flat: boolean;
  /** Replay the journey hop by hop. */
  playing: boolean;
  /** Hold the replay where it is; it carries on from the same point when this clears. */
  paused: boolean;
  /** Journey progress: called with the index (into `route`) of the stop just reached. */
  onStep: (index: number) => void;
  onDone: () => void;
  onPick: (place: GlobePlace) => void;
  label: string;
}

/** A polyline with every vertex stored twice: on the sphere (xyz) and on the flat map (xy). */
interface Poly {
  v: Float32Array;
  f: Float32Array;
  visited?: boolean;
}

function poly(points: LatLng[], visited?: boolean): Poly {
  const v = new Float32Array(points.length * 3);
  const f = new Float32Array(points.length * 2);
  points.forEach((point, i) => {
    v.set(toVec(point), i * 3);
    f.set(equalEarth(point), i * 2);
  });
  return { v, f, visited };
}

type Ring = [number, number][];
interface Feature {
  properties: { ISO_A2?: string };
  geometry: { type: 'Polygon' | 'MultiPolygon'; coordinates: Ring[] | Ring[][] };
}

// One fetch per session, shared by every mount.
let world: Promise<{ features: Feature[] }> | null = null;
const loadWorld = (): Promise<{ features: Feature[] }> =>
  (world ??= fetch(withBasePath('/ne_110m_admin_0_countries.geojson')).then((r) => r.json()));

// Graticule every 15 degrees and the outline of the flat map: static, built once.
const range = (from: number, to: number, step: number) =>
  Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
const GRATICULE: Poly[] = [
  ...range(-180, 165, 15).map((lng) => poly(range(-84, 84, 3).map((lat) => [lat, lng] as LatLng))),
  ...range(-75, 75, 15).map((lat) => poly(range(-180, 180, 3).map((lng) => [lat, lng] as LatLng))),
];
const MAP_EDGE = poly([
  ...range(-90, 90, 3).map((lat) => [lat, 180] as LatLng),
  ...range(-90, 90, 3)
    .reverse()
    .map((lat) => [lat, -180] as LatLng),
]);

const ROUTE_STEPS = 24;
const ease = (t: number) => 1 - (1 - t) ** 3;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * One ink globe for every page. Canvas 2D, about 10k vertices a frame, no WebGL and no
 * three.js. It reads its colours from the DaisyUI tokens in scope, so it takes on whichever
 * direction and theme it sits in. Give it a new `view` and it flies there; `flat` unrolls it
 * into a world map; `playing` replays the journey; the night side is shaded for right now.
 */
export function LiveGlobe({
  places,
  route,
  visited,
  view,
  flat,
  playing,
  paused,
  onStep,
  onDone,
  onPick,
  label,
}: LiveGlobeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Everything the render loop reads. Written from effects and event handlers only.
  const state = useRef({
    props: { places, route, view, flat, playing, paused, onStep, onDone, onPick },
    land: [] as Poly[],
    routes: [] as Poly[],
    vecs: [] as Vec[],
    // The route: the place id of each stop, and the same stops as vectors.
    order: [] as string[],
    stops: [] as Vec[],
    center: toVec(view.center),
    zoom: view.zoom,
    morph: flat ? 1 : 0,
    fly: null as null | { from: Vec; to: Vec; z0: number; z1: number; start: number; ms: number },
    hop: 0,
    hopT: 0,
    touched: false,
    dirty: true,
  });

  // Latest props for the loop.
  useEffect(() => {
    const s = state.current;
    s.props = { places, route, view, flat, playing, paused, onStep, onDone, onPick };
    s.dirty = true;
  });

  // Routes: great circles between consecutive stops of the route.
  useEffect(() => {
    const s = state.current;
    s.vecs = places.map((place) => toVec(place.coordinates));
    const byId = new Map(places.map((place, i) => [place.id, s.vecs[i]]));
    s.order = route.filter((id) => byId.has(id));
    s.stops = s.order.map((id) => byId.get(id)!);
    s.routes = s.stops
      .slice(1)
      .map((to, i) =>
        poly(
          Array.from({ length: ROUTE_STEPS + 1 }, (_, k) =>
            toLatLng(slerp(s.stops[i], to, k / ROUTE_STEPS))
          )
        )
      );
    s.dirty = true;
  }, [places, route]);

  // Land.
  useEffect(() => {
    let live = true;
    const codes = new Set(visited);
    loadWorld()
      .then(({ features }) => {
        if (!live) return;
        state.current.land = features.flatMap((feature) => {
          const polygons = (
            feature.geometry.type === 'Polygon'
              ? [feature.geometry.coordinates]
              : feature.geometry.coordinates
          ) as Ring[][];
          const mine = codes.has(feature.properties.ISO_A2 ?? '');
          return polygons.flatMap((rings) =>
            rings.map((ring) =>
              poly(
                ring.map(([lng, lat]) => [lat, lng] as LatLng),
                mine
              )
            )
          );
        });
        state.current.dirty = true;
      })
      .catch(() => {
        // Offline or blocked: the graticule, routes and places still draw. Forget the failed
        // request so the next mount tries again.
        world = null;
      });
    return () => {
      live = false;
    };
  }, [visited]);

  // A new view (another page, or the journey ending): fly there.
  const [lat, lng] = view.center;
  useEffect(() => {
    const s = state.current;
    if (playing) return;
    const to = toVec([lat, lng]);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    s.fly = {
      from: s.center,
      to,
      z0: s.zoom,
      z1: view.zoom,
      start: performance.now(),
      ms: reduced ? 0 : Math.min(2200, 900 + angle(s.center, to) * 9),
    };
    s.touched = false;
  }, [lat, lng, view.zoom, playing]);

  // Journey replay starts from the first place.
  useEffect(() => {
    if (!playing) return;
    const s = state.current;
    s.hop = 0;
    s.hopT = 0;
    s.fly = null;
    s.props.onStep(0);
  }, [playing]);

  // Canvas, input and the render loop: set up once.
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const s = state.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let frame = 0;
    let last = performance.now();
    let lastShade = 0;

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      s.dirty = true;
    };
    const resizer = new ResizeObserver(resize);
    resizer.observe(canvas);
    resize();

    // Repaint when the theme flips (colours come from CSS).
    const themeWatch = new MutationObserver(() => (s.dirty = true));
    themeWatch.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    /** Screen position of a vertex: sphere and flat-map positions blended by `morph`. */
    const projector = () => {
      const [east, north, out] = viewRotation(toLatLng(s.center));
      const cx = width / 2;
      const cy = height / 2;
      const scale = (Math.min(width, height) / 2) * 0.86 * s.zoom;
      const flatScale =
        Math.min(width / (2 * FLAT_HALF_WIDTH), height / (2 * FLAT_HALF_HEIGHT)) * 0.94;
      const m = s.morph;
      const at = (line: Poly, i: number, lift = 0): [number, number, number] => {
        const X = line.v[i * 3];
        const Y = line.v[i * 3 + 1];
        const Z = line.v[i * 3 + 2];
        let x = east[0] * X + east[1] * Y + east[2] * Z;
        let y = north[0] * X + north[1] * Y + north[2] * Z;
        const z = out[0] * X + out[1] * Y + out[2] * Z;
        if (z < 0) {
          // Behind the globe: hold the point on the limb so shapes hug the horizon.
          const k = Math.hypot(x, y) || 1;
          x /= k;
          y /= k;
        }
        // Lifted arcs settle back onto the surface as they near the horizon.
        const k = scale * (1 + lift * (1 - m) * Math.min(1, Math.max(0, z) * 3));
        return [
          lerp(cx + x * k, cx + line.f[i * 2] * flatScale, m),
          lerp(cy - y * k, cy - line.f[i * 2 + 1] * flatScale, m),
          z,
        ];
      };
      return { at, cx, cy, scale, flatScale, m, east, north, out };
    };
    type Projector = ReturnType<typeof projector>;

    /** Add a polyline to the current path. `upTo` draws only its first fraction. */
    const trace = (p: Projector, line: Poly, closed: boolean, lift = 0, upTo = 1) => {
      const count = line.v.length / 3;
      const globe = p.m < 0.001;
      if (closed && globe) {
        let seen = false;
        for (let i = 0; i < count && !seen; i++) {
          seen =
            p.out[0] * line.v[i * 3] + p.out[1] * line.v[i * 3 + 1] + p.out[2] * line.v[i * 3 + 2] >
            0;
        }
        if (!seen) return;
      }
      let pen = false;
      const end = Math.min(count, Math.ceil(upTo * (count - 1)) + 1);
      for (let i = 0; i < end; i++) {
        const arc = lift ? lift * Math.sin((Math.PI * i) / (count - 1)) : 0;
        const [x, y, z] = p.at(line, i, arc);
        // Open lines stop where they pass behind the globe, or wrap round the flat map.
        const hidden = !closed && globe && z <= 0;
        const wraps =
          !closed &&
          p.m > 0.5 &&
          i > 0 &&
          Math.abs(line.f[i * 2] - line.f[i * 2 - 2]) > FLAT_HALF_WIDTH;
        if (hidden) pen = false;
        else if (pen && !wraps) ctx.lineTo(x, y);
        else {
          ctx.moveTo(x, y);
          pen = true;
        }
      }
      if (closed) ctx.closePath();
    };

    const draw = () => {
      const p = projector();
      const css = getComputedStyle(canvas);
      const token = (name: string) => css.getPropertyValue(`--color-${name}`).trim();
      const paper = token('base-100');
      const ink = token('base-content');
      const amber = token('primary');
      const sea = token('secondary');
      const mark = token('accent');
      const { places: all, view: v, playing: replay } = s.props;
      ctx.clearRect(0, 0, width, height);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      const sphere = () => {
        ctx.beginPath();
        ctx.arc(p.cx, p.cy, p.scale, 0, Math.PI * 2);
      };
      const sheet = () => {
        ctx.beginPath();
        const count = MAP_EDGE.f.length / 2;
        for (let i = 0; i < count; i++) {
          ctx.lineTo(
            p.cx + MAP_EDGE.f[i * 2] * p.flatScale,
            p.cy - MAP_EDGE.f[i * 2 + 1] * p.flatScale
          );
        }
        ctx.closePath();
      };
      /** Paint the sea / outline for both shapes, cross-faded by the morph. */
      const both = (paint: () => void) => {
        ctx.globalAlpha = 1 - p.m;
        sphere();
        paint();
        ctx.globalAlpha = p.m;
        sheet();
        paint();
        ctx.globalAlpha = 1;
      };

      // Sea: paper with a wash of sea ink.
      both(() => {
        ctx.fillStyle = paper;
        ctx.fill();
        const alpha = ctx.globalAlpha;
        ctx.globalAlpha = alpha * 0.1;
        ctx.fillStyle = sea;
        ctx.fill();
        ctx.globalAlpha = alpha;
      });

      // Graticule.
      ctx.beginPath();
      GRATICULE.forEach((line) => trace(p, line, false));
      ctx.strokeStyle = sea;
      ctx.lineWidth = 0.5;
      ctx.globalAlpha = 0.4;
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Land, then visited land with an amber wash and a heavier outline.
      for (const mine of [false, true]) {
        ctx.beginPath();
        s.land.forEach((ring) => ring.visited === mine && trace(p, ring, true));
        ctx.fillStyle = paper;
        ctx.fill();
        if (mine) {
          ctx.globalAlpha = 0.26;
          ctx.fillStyle = amber;
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        ctx.strokeStyle = ink;
        ctx.lineWidth = mine ? 1.3 : 0.7;
        ctx.stroke();
      }

      // Night, for this very minute: the half of the globe facing away from the sun.
      if (p.m < 1) {
        const sun = toVec(subsolarPoint(new Date()));
        const sx = dot(p.east, sun);
        const sy = dot(p.north, sun);
        const sz = dot(p.out, sun);
        const flatness = Math.hypot(sx, sy);
        ctx.beginPath();
        if (flatness < 1e-4) {
          if (sz < 0) ctx.arc(p.cx, p.cy, p.scale, 0, Math.PI * 2);
        } else {
          // u lies on the limb, w completes the terminator circle (always tilted away).
          const u = [sy / flatness, -sx / flatness];
          const w = [-sz * u[1], sz * u[0]];
          for (let i = 0; i <= 48; i++) {
            const theta = Math.PI + (Math.PI * i) / 48;
            const x = u[0] * Math.cos(theta) + w[0] * Math.sin(theta);
            const y = u[1] * Math.cos(theta) + w[1] * Math.sin(theta);
            ctx.lineTo(p.cx + x * p.scale, p.cy - y * p.scale);
          }
          const a = Math.atan2(u[1], u[0]);
          ctx.arc(p.cx, p.cy, p.scale, -a, -a + Math.PI, false);
        }
        ctx.closePath();
        ctx.globalAlpha = 1 - p.m;
        ctx.fillStyle = css.getPropertyValue('--globe-shade').trim() || 'rgb(0 0 0 / 0.15)';
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Outline.
      both(() => {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      });

      // Routes. During the replay only the hops travelled so far are inked; on a country or
      // city page the hops that touch it stay bold and the rest of the web steps back.
      const near = new Set(v.focus ? [v.focus] : v.labels);
      s.routes.forEach((route, i) => {
        const done = replay ? (i < s.hop ? 1 : i === s.hop ? ease(Math.min(1, s.hopT)) : 0) : 1;
        if (done === 0) return;
        const span = angle(s.stops[i], s.stops[i + 1]);
        const local = replay || !near.size || near.has(s.order[i]) || near.has(s.order[i + 1]);
        ctx.beginPath();
        trace(p, route, false, Math.min(0.16, span / 400) / s.zoom, done);
        ctx.strokeStyle = amber;
        ctx.lineWidth = local ? 1.7 : 1;
        ctx.globalAlpha = local ? 1 : 0.28;
        ctx.stroke();
      });
      ctx.globalAlpha = 1;

      // Places.
      const point = (index: number) => {
        const one: Poly = {
          v: new Float32Array(s.vecs[index]),
          f: new Float32Array(equalEarth(all[index].coordinates)),
        };
        return p.at(one, 0);
      };
      const radius = Math.min(5, 2.4 + s.zoom * 0.5);
      ctx.font = `500 11px ${css.fontFamily}`;
      ctx.textBaseline = 'middle';
      const boxes: number[][] = [];
      all.forEach((place, i) => {
        const [x, y, z] = point(i);
        if (z <= 0 && p.m < 0.5) return;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fillStyle = amber;
        ctx.fill();
        ctx.strokeStyle = paper;
        ctx.lineWidth = 1;
        ctx.stroke();
        if (!replay && (v.labels.includes(place.id) || place.id === v.focus)) {
          // Clustered cities: try the label to the right of the dot, then to the left, and
          // drop it only if both would sit on a label already drawn.
          const text = place.name.toUpperCase();
          const wide = ctx.measureText(text).width;
          const focused = place.id === v.focus;
          const spots = focused
            ? [[x + 30, y - 30]] // up and to the right, clear of the crosshair
            : [
                [x + radius + 7, y],
                [x - radius - 7 - wide, y],
              ];
          const free = spots.find(([tx, ty]) =>
            boxes.every(
              (b) =>
                tx - 2 > b[0] + b[2] ||
                b[0] > tx + wide + 4 ||
                ty - 8 > b[1] + b[3] ||
                b[1] > ty + 8
            )
          );
          const spot = free ?? (focused ? spots[0] : null);
          if (!spot) return;
          boxes.push([spot[0] - 2, spot[1] - 8, wide + 6, 16]);
          ctx.lineWidth = 4;
          ctx.strokeStyle = paper;
          ctx.strokeText(text, spot[0], spot[1]);
          ctx.fillStyle = focused ? mark : ink;
          ctx.fillText(text, spot[0], spot[1]);
        }
      });

      // Survey mark on the focused place, or the traveller's dot during the replay.
      const focus = replay ? -1 : all.findIndex((place) => place.id === v.focus);
      if (focus >= 0) {
        const [x, y, z] = point(focus);
        if (z > 0 || p.m >= 0.5) {
          ctx.strokeStyle = mark;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(x, y, 13, 0, Math.PI * 2);
          for (const [dx, dy] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ]) {
            ctx.moveTo(x + dx * 18, y + dy * 18);
            ctx.lineTo(x + dx * 38, y + dy * 38);
          }
          ctx.stroke();
          ctx.setLineDash([3, 5]);
          ctx.beginPath();
          ctx.arc(x, y, 26, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      if (replay && s.routes[s.hop]) {
        // The camera rides with the traveller, so the traveller is wherever the view is centred.
        const here: Poly = {
          v: new Float32Array(s.center),
          f: new Float32Array(equalEarth(toLatLng(s.center))),
        };
        const [x, y] = p.at(here, 0);
        ctx.beginPath();
        ctx.arc(x, y, 6, 0, Math.PI * 2);
        ctx.fillStyle = mark;
        ctx.fill();
        ctx.strokeStyle = paper;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    };

    const tick = (now: number) => {
      // Capped so a backgrounded tab does not leap, but loose enough to keep up when throttled.
      const dt = Math.min(400, now - last);
      last = now;
      const { flat: wantFlat, playing: replay, paused: held, view: v } = s.props;
      let moving = false;

      // Globe <-> map.
      const target = wantFlat ? 1 : 0;
      if (s.morph !== target) {
        const step = reduced ? 1 : dt / 1100;
        s.morph = target > s.morph ? Math.min(1, s.morph + step) : Math.max(0, s.morph - step);
        moving = true;
      }

      if (replay && held) {
        // Paused: the traveller and the camera stay exactly where they are.
      } else if (replay && s.hop < s.routes.length) {
        // Ride along the current hop; the camera keeps the traveller centred.
        const from = s.stops[s.hop];
        const to = s.stops[s.hop + 1];
        const ms = reduced ? 900 : Math.min(1800, 450 + angle(from, to) * 14);
        s.hopT += dt / ms;
        const t = Math.min(1, s.hopT);
        s.center = reduced ? (t < 1 ? from : to) : slerp(from, to, ease(t));
        s.zoom = lerp(s.zoom, 2.1, reduced ? 1 : 0.05);
        if (s.hopT >= 1) {
          s.hop += 1;
          s.hopT = 0;
          s.props.onStep(s.hop);
          if (s.hop >= s.routes.length) s.props.onDone();
        } else if (reduced) {
          s.hopT = Math.min(s.hopT, 0.999);
        }
        moving = true;
      } else if (s.fly) {
        // Fly to the new view, pulling back a little on long trips.
        const { from, to, z0, z1, start, ms } = s.fly;
        const t = ms ? Math.min(1, (now - start) / ms) : 1;
        const e = ease(t);
        const dip = Math.min(z0, z1) * 0.45 * Math.min(1, angle(from, to) / 40);
        s.center = slerp(from, to, e);
        s.zoom = Math.max(0.85, lerp(z0, z1, e) - dip * Math.sin(Math.PI * e));
        if (t >= 1) s.fly = null;
        moving = true;
      } else if (v.idle && !s.touched && !reduced && s.morph === 0) {
        const [idleLat, idleLng] = toLatLng(s.center);
        s.center = toVec([idleLat, idleLng + dt * 0.004]);
        moving = true;
      }

      // The terminator creeps: repaint once a minute even when nothing else moves.
      if (now - lastShade > 60_000) {
        lastShade = now;
        s.dirty = true;
      }
      if (moving || s.dirty) {
        s.dirty = false;
        draw();
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    // Drag to turn the globe; a tap on a place opens it.
    let drag: { x: number; y: number; moved: number } | null = null;
    const down = (event: PointerEvent) => {
      drag = { x: event.clientX, y: event.clientY, moved: 0 };
      canvas.setPointerCapture(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      if (!drag || s.props.playing || s.morph > 0) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      drag = {
        x: event.clientX,
        y: event.clientY,
        moved: drag.moved + Math.abs(dx) + Math.abs(dy),
      };
      const perPixel = 180 / (Math.PI * (Math.min(width, height) / 2) * 0.86 * s.zoom);
      const [dragLat, dragLng] = toLatLng(s.center);
      s.center = toVec([
        Math.max(-85, Math.min(85, dragLat + dy * perPixel)),
        dragLng - dx * perPixel,
      ]);
      s.fly = null;
      s.touched = true;
      s.dirty = true;
    };
    const up = (event: PointerEvent) => {
      const tap = drag && drag.moved < 6;
      drag = null;
      if (!tap || s.props.playing) return;
      const box = canvas.getBoundingClientRect();
      const p = projector();
      let nearest = -1;
      let reach = 16; // px
      for (let index = 0; index < s.props.places.length; index++) {
        const one: Poly = {
          v: new Float32Array(s.vecs[index]),
          f: new Float32Array(equalEarth(s.props.places[index].coordinates)),
        };
        const [x, y, z] = p.at(one, 0);
        if (z <= 0 && p.m < 0.5) continue;
        const distance = Math.hypot(x - (event.clientX - box.left), y - (event.clientY - box.top));
        if (distance < reach) {
          reach = distance;
          nearest = index;
        }
      }
      if (nearest >= 0) s.props.onPick(s.props.places[nearest]);
    };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    // The browser took the gesture over as a scroll.
    const cancel = () => (drag = null);
    canvas.addEventListener('pointercancel', cancel);

    return () => {
      cancelAnimationFrame(frame);
      resizer.disconnect();
      themeWatch.disconnect();
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', cancel);
    };
  }, []);

  return (
    <canvas ref={canvasRef} className="globe-canvas atlas-mono" role="img" aria-label={label} />
  );
}
