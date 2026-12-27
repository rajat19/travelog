import 'server-only';

import fs from 'node:fs';
import path from 'node:path';
import { countries, getVisitedCountryCodes } from '@/data/travel';
import { citiesByVisit } from '../_shared/content';

/**
 * An ink-drawn orthographic globe, rendered to static SVG at build time: zero client JS.
 * Countries come from the same Natural Earth file the WebGL globe fetches; routes are
 * great-circle arcs between cities in the order they were visited.
 * ponytail: static plate, no drag-to-rotate. Reproject on a canvas in a client component
 * if the chosen direction wants it interactive.
 */

type Vec = [number, number, number];
type Ring = [number, number][];
interface Feature {
  properties: { ISO_A2?: string };
  geometry: { type: 'Polygon' | 'MultiPolygon'; coordinates: Ring[] | Ring[][] };
}

const RAD = Math.PI / 180;
const R = 300; // lens radius in SVG units
const PAD = 34; // room for the bezel

const world: { features: Feature[] } = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), 'public/ne_110m_admin_0_countries.geojson'), 'utf8')
);

/** Orthographic projection centred on (lat0, lng0): returns [x, y, depth] on the unit sphere. */
function projector(lat0: number, lng0: number) {
  const sin0 = Math.sin(lat0 * RAD);
  const cos0 = Math.cos(lat0 * RAD);
  return (lat: number, lng: number): Vec => {
    const phi = lat * RAD;
    const lam = (lng - lng0) * RAD;
    const cp = Math.cos(phi);
    const sp = Math.sin(phi);
    const cl = Math.cos(lam);
    return [cp * Math.sin(lam), cos0 * sp - sin0 * cp * cl, sin0 * sp + cos0 * cp * cl];
  };
}

const fmt = (n: number) => n.toFixed(1);
// Coastlines only need whole SVG units: at R=300 that is ~0.2 degrees, finer than the
// 1:110m source data, and it cuts the page weight by about a third.
const coarse = (n: number) => n.toFixed(0);

/** Closed ring. Points on the far side are clamped to the limb so shapes hug the horizon. */
function ringPath(pts: Vec[], scale: number): string {
  if (!pts.some((p) => p[2] > 0)) return '';
  const xs = pts.map((p) => p[0] * scale);
  const ys = pts.map((p) => -p[1] * scale);
  // Skip rings whose bounding box misses the lens entirely (only matters when zoomed in).
  if (Math.min(...xs) > R || Math.max(...xs) < -R || Math.min(...ys) > R || Math.max(...ys) < -R) {
    return '';
  }
  let d = '';
  let last = '';
  pts.forEach(([x, y, z]) => {
    if (z < 0) {
      const n = Math.hypot(x, y) || 1;
      x /= n;
      y /= n;
    }
    const s = `${coarse(x * scale)},${coarse(-y * scale)}`;
    if (s !== last) d += (d ? 'L' : 'M') + s;
    last = s;
  });
  return `${d}Z`;
}

/** Open line, broken wherever it dips behind the globe. `lift` raises it off the surface. */
function linePath(pts: Vec[], scale: number, lift = 0): string {
  let d = '';
  let pen = false;
  pts.forEach(([x, y, z], i) => {
    if (z <= 0) {
      pen = false;
      return;
    }
    const k = scale * (1 + lift * Math.sin((Math.PI * i) / (pts.length - 1)));
    d += `${pen ? 'L' : 'M'}${fmt(x * k)},${fmt(-y * k)}`;
    pen = true;
  });
  return d;
}

/** Points along the great circle from a to b ([lat, lng] each). */
function greatCircle(a: [number, number], b: [number, number], steps = 28): [number, number][] {
  const toVec = ([lat, lng]: [number, number]): Vec => [
    Math.cos(lat * RAD) * Math.cos(lng * RAD),
    Math.cos(lat * RAD) * Math.sin(lng * RAD),
    Math.sin(lat * RAD),
  ];
  const u = toVec(a);
  const v = toVec(b);
  const omega = Math.acos(Math.min(1, Math.max(-1, u[0] * v[0] + u[1] * v[1] + u[2] * v[2])));
  if (omega < 1e-6) return [a, b];
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const ka = Math.sin((1 - t) * omega) / Math.sin(omega);
    const kb = Math.sin(t * omega) / Math.sin(omega);
    const p = [0, 1, 2].map((j) => ka * u[j] + kb * v[j]);
    return [Math.asin(p[2]) / RAD, Math.atan2(p[1], p[0]) / RAD] as [number, number];
  });
}

interface InkGlobeProps {
  /** Unique per page: namespaces the SVG pattern and clip ids. */
  id: string;
  center: [number, number];
  /** 1 shows the whole hemisphere; 3 is a regional locator lens. */
  zoom?: number;
  /** Numbered country keys (the page prints the matching legend). */
  showKeys?: boolean;
  /** Draw the amber routes (off for the locator, where they would bury the mark). */
  routes?: boolean;
  /** Crosshair + label on one place. */
  mark?: { coordinates: [number, number]; label: string };
  className?: string;
  title: string;
}

export function InkGlobe({
  id,
  center,
  zoom = 1,
  showKeys = false,
  routes: showRoutes = true,
  mark,
  className,
  title,
}: InkGlobeProps) {
  const project = projector(center[0], center[1]);
  const scale = R * zoom;
  const visited = new Set(getVisitedCountryCodes());

  let land = '';
  let visitedLand = '';
  for (const feature of world.features) {
    const polygons = (
      feature.geometry.type === 'Polygon'
        ? [feature.geometry.coordinates]
        : feature.geometry.coordinates
    ) as Ring[][];
    const d = polygons
      .flatMap((rings) =>
        rings.map((ring) =>
          ringPath(
            ring.map(([lng, lat]) => project(lat, lng)),
            scale
          )
        )
      )
      .join('');
    if (visited.has(feature.properties.ISO_A2 ?? '')) visitedLand += d;
    else land += d;
  }

  // Graticule every 15 degrees, sampled every 3.
  const samples = Array.from({ length: 121 }, (_, i) => i * 3);
  let graticule = '';
  for (let lng = -180; lng < 180; lng += 15) {
    graticule += linePath(
      samples.slice(0, 57).map((s) => project(s - 84, lng)),
      scale
    );
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    graticule += linePath(
      samples.map((s) => project(lat, s - 180)),
      scale
    );
  }

  const stops = citiesByVisit();
  const routes = stops.slice(1).map((city, i) => {
    const from = stops[i].coordinates;
    const span = Math.hypot(city.coordinates[0] - from[0], city.coordinates[1] - from[1]);
    return linePath(
      greatCircle(from, city.coordinates).map(([lat, lng]) => project(lat, lng)),
      scale,
      Math.min(0.16, span / 400) / zoom
    );
  });

  const dots = stops
    .map((city) => project(city.coordinates[0], city.coordinates[1]))
    .filter((p) => p[2] > 0 && Math.hypot(p[0], p[1]) * scale < R);

  const keys = countries
    .map((country, i) => ({ n: i + 1, p: project(country.coordinates[0], country.coordinates[1]) }))
    .filter(({ p }) => p[2] > 0.05);

  const marked = mark && project(mark.coordinates[0], mark.coordinates[1]);
  const box = R + PAD;

  return (
    <svg
      viewBox={`${-box} ${-box} ${box * 2} ${box * 2}`}
      className={className}
      role="img"
      aria-label={title}
    >
      <defs>
        <clipPath id={`${id}-lens`}>
          <circle r={R} />
        </clipPath>
        <pattern
          id={`${id}-hatch`}
          width="5"
          height="5"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(38)"
        >
          <rect width="5" height="5" className="ink-hatch-paper" />
          <line x1="0" y1="0" x2="0" y2="5" className="ink-hatch" />
        </pattern>
      </defs>

      {/* Bezel: a tick every 2 degrees, a longer one every 10, bearings every 30 */}
      <g className="ink-bezel">
        {Array.from({ length: 180 }, (_, i) => {
          const deg = i * 2;
          const a = (deg - 90) * RAD;
          const len = deg % 10 === 0 ? 10 : 5;
          return (
            <line
              key={deg}
              x1={fmt(Math.cos(a) * (R + 4))}
              y1={fmt(Math.sin(a) * (R + 4))}
              x2={fmt(Math.cos(a) * (R + 4 + len))}
              y2={fmt(Math.sin(a) * (R + 4 + len))}
            />
          );
        })}
        {Array.from({ length: 12 }, (_, i) => {
          const deg = i * 30;
          const a = (deg - 90) * RAD;
          return (
            <text
              key={deg}
              x={fmt(Math.cos(a) * (R + 25))}
              y={fmt(Math.sin(a) * (R + 25))}
              transform={`rotate(${deg} ${fmt(Math.cos(a) * (R + 25))} ${fmt(Math.sin(a) * (R + 25))})`}
            >
              {String(deg).padStart(3, '0')}
            </text>
          );
        })}
      </g>

      <circle r={R} className="ink-sea" />
      <g clipPath={`url(#${id}-lens)`}>
        <path d={graticule} className="ink-graticule" />
        <path d={land} className="ink-land" />
        <path
          d={visitedLand}
          className="ink-land ink-land--visited"
          style={{ fill: `url(#${id}-hatch)` }}
        />
        {showRoutes &&
          routes.map((d, i) => (
            <path
              key={i}
              d={d}
              pathLength={1}
              className="ink-route"
              style={{ animationDelay: `${400 + i * 70}ms` }}
            />
          ))}
        {dots.map(([x, y], i) => (
          <circle
            key={i}
            cx={fmt(x * scale)}
            cy={fmt(-y * scale)}
            r={zoom > 1 ? 4 : 2.6}
            className="ink-stop"
          />
        ))}
        {showKeys &&
          keys.map(({ n, p }) => (
            <g
              key={n}
              transform={`translate(${fmt(p[0] * scale)} ${fmt(-p[1] * scale - 13)})`}
              className="ink-key"
            >
              <circle r="8.5" />
              <text dy="3.2">{n}</text>
            </g>
          ))}
        {marked && (
          <g
            transform={`translate(${fmt(marked[0] * scale)} ${fmt(-marked[1] * scale)})`}
            className="ink-mark"
          >
            <circle r="16" />
            <circle r="30" className="ink-mark__ring" />
            <path d="M-46,0H-20M20,0H46M0,-46V-20M0,20V46" />
            <text x="42" y="-26">
              {mark.label}
            </text>
          </g>
        )}
      </g>
      <circle r={R} className="ink-limb" />
    </svg>
  );
}
