'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useLayoutEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { angle, toVec, type LatLng } from '@/lib/geo';
import { LiveGlobe, type GlobePlace, type GlobeView } from './LiveGlobe';

export interface DockPlace extends GlobePlace {
  country: string;
  /** Where a tap on this place goes. */
  href: string;
}

/** One stop on the route: a place id and when it was reached there, e.g. "Feb 2026". */
export interface DockStop {
  id: string;
  date: string;
}

export interface DockCountry {
  slug: string;
  code: string;
  coordinates: LatLng;
}

const HOME: LatLng = [14, 104];
const subscribeToNothing = () => () => {};

/**
 * Where the globe lives. There is one canvas for the whole site, mounted in the root layout
 * so it survives navigation and keeps its camera. Each page says where it wants it by
 * rendering an empty `<div data-globe-slot>`:
 *   /                       - inside the hero's map frame, the whole globe
 *   /country/<slug>         - top of the left rail, a lens framing the country and its places
 *   /city/<country>/<slug>  - top of the left rail, a locator lens on the city
 * After every navigation the one persistent element is moved into the new page's slot, so
 * the globe flies to the new place instead of being rebuilt.
 */
export function GlobeDock({
  places,
  stops,
  countries,
}: {
  /** Every place, once each. */
  places: DockPlace[];
  /** The order of travel: trip legs in order, then visits outside a trip, oldest first. */
  stops: DockStop[];
  countries: DockCountry[];
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [flat, setFlat] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [reached, setReached] = useState(0);

  const { kind, view } = useMemo<{ kind: 'home' | 'country' | 'city'; view: GlobeView }>(() => {
    const [section, countrySlug, citySlug] = pathname.split('/').filter(Boolean);
    const country =
      section === 'country' || section === 'city'
        ? countries.find((c) => c.slug === countrySlug)
        : undefined;
    if (!country) return { kind: 'home', view: { center: HOME, zoom: 1, labels: [], idle: true } };
    const cities = places.filter((place) => place.id.startsWith(`${country.slug}/`));
    const city =
      section === 'city' && cities.find((place) => place.id === `${country.slug}/${citySlug}`);
    if (city) {
      return {
        kind: 'city',
        view: { center: city.coordinates, zoom: 3.2, focus: city.id, labels: [], idle: false },
      };
    }
    const spread = Math.max(
      ...cities.map((place) => angle(toVec(country.coordinates), toVec(place.coordinates)))
    );
    return {
      kind: 'country',
      view: {
        center: country.coordinates,
        zoom: Math.max(1.7, Math.min(2.6, 34 / (spread + 6))),
        labels: cities.map((place) => place.id),
        idle: false,
      },
    };
  }, [pathname, places, countries]);

  // False on the server and while hydrating, true after: the portal has no server HTML to
  // match, so it must not render until hydration is over.
  const hydrated = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false
  );

  // The persistent element. It exists only in the browser; React portals the globe into it
  // and never has to remount the canvas, wherever in the page the element currently sits.
  const [host] = useState(() => {
    if (typeof document === 'undefined') return null;
    const element = document.createElement('div');
    element.style.display = 'contents';
    return element;
  });
  useLayoutEffect(() => {
    if (host) document.querySelector('[data-globe-slot]')?.appendChild(host);
  }, [host, hydrated, pathname]);

  const visited = useMemo(() => countries.map((c) => c.code), [countries]);
  const route = useMemo(() => stops.map((stop) => stop.id), [stops]);
  if (!host || !hydrated) return null;
  const placeAt = (index: number) => places.find((place) => place.id === stops[index]?.id);
  const at = Math.min(reached, stops.length - 1);
  const stop = placeAt(at);
  const next = placeAt(at + 1);
  const endReplay = () => {
    setPlaying(false);
    setPaused(false);
  };
  const home = kind === 'home';

  return createPortal(
    <div className="far-dock" data-kind={kind} style={{ viewTransitionName: 'far-globe' }}>
      <div className="far-dock__globe">
        <LiveGlobe
          places={places}
          route={route}
          visited={visited}
          view={view}
          flat={flat && home}
          playing={playing && home}
          paused={paused}
          onStep={setReached}
          onDone={endReplay}
          onPick={(place) => router.push((place as DockPlace).href)}
          label="Globe of every place visited, with routes in order of travel. The same places are listed as links in the gazetteer."
        />
      </div>
      {home && (
        <div className="far-dock-controls atlas-mono">
          <div role="group" aria-label="Projection">
            <button type="button" aria-pressed={!flat} onClick={() => setFlat(false)}>
              Globe
            </button>
            <button type="button" aria-pressed={flat} onClick={() => setFlat(true)}>
              Map
            </button>
          </div>
          {playing ? (
            <div role="group" aria-label="Journey replay">
              <button type="button" aria-pressed={paused} onClick={() => setPaused(!paused)}>
                {paused ? '▶ Resume' : '❚❚ Pause'}
              </button>
              <button type="button" onClick={endReplay}>
                ■ Stop
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setPlaying(true)}>
              ▶ Replay the journey
            </button>
          )}
          <p aria-live="polite">
            {playing ? (
              <>
                <b>
                  {String(at + 1).padStart(2, '0')} / {stops.length}
                </b>{' '}
                {stop?.name}, {stop?.country} · {stops[at]?.date}
                {next && ` · next: ${next.name}`}
                {paused && ' · paused'}
              </>
            ) : (
              <>Fig. 1 — drag to turn, tap a place to open it. Shaded where it is night now.</>
            )}
          </p>
        </div>
      )}
    </div>,
    host
  );
}
