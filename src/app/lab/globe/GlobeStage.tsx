'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { angle, toVec, type LatLng } from './geo';
import { LiveGlobe, type GlobePlace, type GlobeView } from './LiveGlobe';

export interface StagePlace extends GlobePlace {
  /** "Feb 2026" */
  date: string;
  country: string;
}

export interface StageCountry {
  slug: string;
  code: string;
  coordinates: LatLng;
}

const HOME: LatLng = [14, 104];
// ponytail: the 1:110m coastlines turn blocky past about 3x. Ship Natural Earth 1:50m
// (about 4x the file) if city pages should close in further.
const CLOSEST = 3.2;

/**
 * Lives in the layout, so it survives navigation: the page changes around it and the globe
 * flies to wherever the new page is about. The view is derived from the URL alone.
 */
export function GlobeStage({
  places,
  countries,
}: {
  places: StagePlace[];
  countries: StageCountry[];
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [flat, setFlat] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [reached, setReached] = useState(0);

  const view = useMemo<GlobeView>(() => {
    const [countrySlug, citySlug] = pathname.split('/').filter(Boolean).slice(2);
    const country = countries.find((c) => c.slug === countrySlug);
    if (!country) return { center: HOME, zoom: 1, labels: [], idle: true };
    const cities = places.filter((place) => place.id.startsWith(`${country.slug}/`));
    const city = cities.find((place) => place.id === `${country.slug}/${citySlug}`);
    if (city)
      return { center: city.coordinates, zoom: CLOSEST, focus: city.id, labels: [], idle: false };
    // Frame the country by how far its cities spread from its centre.
    const spread = Math.max(
      ...cities.map((place) => angle(toVec(country.coordinates), toVec(place.coordinates)))
    );
    return {
      center: country.coordinates,
      zoom: Math.max(1.6, Math.min(2.6, 34 / (spread + 6))),
      labels: cities.map((place) => place.id),
      idle: false,
    };
  }, [pathname, places, countries]);

  const visited = useMemo(() => countries.map((c) => c.code), [countries]);
  const stop = places[Math.min(reached, places.length - 1)];

  return (
    <div className="globe-stage">
      <LiveGlobe
        places={places}
        visited={visited}
        view={view}
        flat={flat}
        playing={playing}
        onStep={setReached}
        onDone={() => setPlaying(false)}
        onPick={(place) => router.push(`/lab/globe/${place.id}`)}
        label="Interactive globe of every place visited, with routes in order of travel. The same places are listed as links in the page."
      />
      <div className="globe-controls atlas-mono">
        <div role="group" aria-label="Projection">
          <button type="button" aria-pressed={!flat} onClick={() => setFlat(false)}>
            Globe
          </button>
          <button type="button" aria-pressed={flat} onClick={() => setFlat(true)}>
            Map
          </button>
        </div>
        <button type="button" aria-pressed={playing} onClick={() => setPlaying(!playing)}>
          {playing ? '■ Stop' : '▶ Replay the journey'}
        </button>
      </div>
      <p className="globe-ticker atlas-mono" aria-live="polite">
        {playing ? (
          <>
            <b>
              {String(reached + 1).padStart(2, '0')} / {places.length}
            </b>{' '}
            {stop.name}, {stop.country} · {stop.date}
          </>
        ) : (
          <>Shaded where it is night right now · drag to turn · tap a place</>
        )}
      </p>
    </div>
  );
}
