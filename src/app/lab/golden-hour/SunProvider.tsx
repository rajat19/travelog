'use client';

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { PHASES, cityHour, formatHour, skyAt, type Phase, type Sky } from './sun';

interface SunContextValue {
  hour: number;
  sky: Sky;
  live: boolean;
  /** Visitor's UTC offset in hours (0 until mounted). */
  utcOffset: number;
}

const SunContext = createContext<SunContextValue | null>(null);

export function useSun() {
  const ctx = useContext(SunContext);
  if (!ctx) throw new Error('useSun must be used within SunProvider');
  return ctx;
}

const subscribeToNothing = () => () => {};

const clockHour = () => {
  const now = new Date();
  return now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
};

/**
 * Owns the hour of day and paints the whole direction from it: every DaisyUI colour token
 * under this element is recomputed from the sun. Server render and first client render are
 * both noon (no hydration mismatch); on mount the page glides to the visitor's real time.
 */
export function SunProvider({ className, children }: { className: string; children: ReactNode }) {
  const [hour, setHour] = useState(12);
  const [live, setLive] = useState(true);
  // Client-only value: 0 on the server and during hydration, the real offset after.
  const utcOffset = useSyncExternalStore(
    subscribeToNothing,
    () => -new Date().getTimezoneOffset() / 60,
    () => 0
  );
  // Latest hour, readable from the live effect without making it re-run on every tick.
  const hourRef = useRef(hour);
  useEffect(() => {
    hourRef.current = hour;
  }, [hour]);

  // Live mode: ease from wherever the sun is to the real clock, then tick every minute.
  useEffect(() => {
    if (!live) return;
    const from = hourRef.current;
    const to = clockHour();
    const started = performance.now();
    // Reduced motion: no glide, land on the real time in the first frame.
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1600;
    const glide = (now: number) => {
      const k = duration ? Math.min(1, (now - started) / duration) : 1;
      setHour(from + (to - from) * (1 - (1 - k) ** 3));
      if (k < 1) frame = requestAnimationFrame(glide);
    };
    let frame = requestAnimationFrame(glide);
    const tick = setInterval(() => setHour(clockHour()), 60_000);
    return () => {
      cancelAnimationFrame(frame);
      clearInterval(tick);
    };
  }, [live]);

  // The site's light/dark toggle still means something here: light pins noon, dark pins night.
  // Watch the attribute ThemeProvider writes; its first change after mount may just be it
  // catching up with localStorage, which is not a click and must not pin anything.
  useEffect(() => {
    const html = document.documentElement;
    let current = html.dataset.theme;
    const saved = localStorage.getItem('travelog-theme');
    let catchUp = saved !== null && saved !== current ? saved : null;
    const observer = new MutationObserver(() => {
      const next = html.dataset.theme;
      if (next === current) return;
      current = next;
      const wasCatchUp = next === catchUp;
      catchUp = null;
      if (wasCatchUp) return;
      setLive(false);
      setHour(next === 'golden-hour-dark' ? PHASES.night.preview : PHASES.day.preview);
    });
    observer.observe(html, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);

  const sky = useMemo(() => skyAt(hour), [hour]);
  const value = useMemo(() => ({ hour, sky, live, utcOffset }), [hour, sky, live, utcOffset]);

  return (
    <SunContext.Provider value={value}>
      <div
        data-dir="golden"
        data-phase={sky.phase}
        className={className}
        style={sky.vars as CSSProperties}
      >
        {children}
        <Scrubber
          hour={hour}
          phase={sky.phase}
          live={live}
          onScrub={(next) => {
            setLive(false);
            setHour(next);
          }}
          onLive={() => setLive(true)}
        />
      </div>
    </SunContext.Provider>
  );
}

function Scrubber({
  hour,
  phase,
  live,
  onScrub,
  onLive,
}: {
  hour: number;
  phase: Phase;
  live: boolean;
  onScrub: (hour: number) => void;
  onLive: () => void;
}) {
  return (
    <div className="gh-scrubber" role="group" aria-label="Preview another time of day">
      <div className="gh-scrubber__row">
        <span className="gh-scrubber__time" suppressHydrationWarning>
          {formatHour(hour)}
        </span>
        <span className="gh-scrubber__phase">{PHASES[phase].label}</span>
        <button type="button" className="gh-scrubber__live" onClick={onLive} aria-pressed={live}>
          <span aria-hidden="true" />
          {live ? 'Live' : 'Back to now'}
        </button>
      </div>
      <input
        type="range"
        min={0}
        max={23.98}
        step={0.02}
        value={hour}
        onChange={(event) => onScrub(Number(event.target.value))}
        aria-label="Time of day"
        aria-valuetext={`${formatHour(hour)}, ${PHASES[phase].label}`}
      />
      <div className="gh-scrubber__row gh-scrubber__presets">
        {(Object.keys(PHASES) as Phase[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => onScrub(PHASES[key].preview)}
            aria-pressed={phase === key}
          >
            {PHASES[key].label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** "18:42 · Golden hour" plus the line for the current phase. */
export function SunReadout() {
  const { hour, sky, live } = useSun();
  return (
    <>
      <p className="gh-readout" suppressHydrationWarning>
        <span className="gh-readout__dot" aria-hidden="true" />
        {formatHour(hour)} · {PHASES[sky.phase].label} {live ? 'where you are' : '(preview)'}
      </p>
    </>
  );
}

export function SunLine() {
  const { sky } = useSun();
  return <>{PHASES[sky.phase].line}</>;
}

export interface SkyPlace {
  name: string;
  country: string;
  lng: number;
  href?: string;
}

/** The same sun, seen from each place: every tile wears its own current sky. */
export function CitySkies({ places }: { places: SkyPlace[] }) {
  const { hour, utcOffset } = useSun();
  return (
    <ul className="gh-skies">
      {places.map((place) => {
        const local = cityHour(hour, utcOffset, place.lng);
        const sky = skyAt(local);
        return (
          <li key={place.name} className="gh-sky-tile" style={sky.vars as CSSProperties}>
            <span className="gh-sky-tile__stars" aria-hidden="true" />
            <span className="gh-sky-tile__orb" aria-hidden="true" />
            <span className="gh-sky-tile__time" suppressHydrationWarning>
              {formatHour(local)}
            </span>
            <span className="gh-sky-tile__name">{place.name}</span>
            <span className="gh-sky-tile__phase">
              {place.country} · {PHASES[sky.phase].label}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** Inline sentence: "In Bangkok it is 20:14 by the sun: blue hour." */
export function CityNow({ name, lng }: { name: string; lng: number }) {
  const { hour, utcOffset } = useSun();
  const local = cityHour(hour, utcOffset, lng);
  return (
    <span suppressHydrationWarning>
      In {name} it is {formatHour(local)} by the sun:{' '}
      {PHASES[skyAt(local).phase].label.toLowerCase()}.
    </span>
  );
}
