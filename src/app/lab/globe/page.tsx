import Link from 'next/link';
import { countries, getTravelStats } from '@/data/travel';
import { formatCoords } from '../_shared/content';

const homes = [
  [
    'Home',
    'The hero. It drifts until you touch it, then it is yours to turn. Every dot is a link.',
  ],
  ['Country page', 'It flies to the country, frames its cities and names them.'],
  ['City page', 'It closes in on one place and drops a survey mark on it.'],
  [
    'Index and search',
    'Map mode: the same drawing unrolled flat, so the whole world is in view at once.',
  ],
  ['About, or the footer', 'Replay: sixteen years of travel, hop by hop, in order.'],
];

export default function GlobeHome() {
  const stats = getTravelStats();
  return (
    <>
      <p className="atlas-mono text-primary">Globe study · issue #14</p>
      <h1 className="atlas-display globe-title mt-5">
        One globe, <em>every</em> page.
      </h1>
      <p className="atlas-lead mt-7 text-base-content/85">
        Not a widget on the homepage: a single drawing of the world that stays on screen while the
        pages change around it, and turns to face whatever you are reading about. Open a country
        below and watch it travel.
      </p>

      <h2 className="atlas-mono mt-12 border-b border-base-content/40 pb-2 text-base-content/70">
        Where it would live
      </h2>
      <dl className="globe-uses">
        {homes.map(([where, what]) => (
          <div key={where}>
            <dt className="atlas-display">{where}</dt>
            <dd>{what}</dd>
          </div>
        ))}
      </dl>

      <h2 className="atlas-mono mt-12 border-b border-base-content/40 pb-2 text-base-content/70">
        {stats.countries} countries · {stats.cities} cities · pick one
      </h2>
      <ol className="globe-index">
        {countries.map((country, i) => (
          <li key={country.slug}>
            <Link href={`/lab/globe/${country.slug}`}>
              <span className="atlas-mono text-primary">{String(i + 1).padStart(2, '0')}</span>
              <span className="atlas-display">{country.name}</span>
              <span className="atlas-mono text-base-content/60">
                {formatCoords(country.coordinates, 1).join(' ')}
              </span>
            </Link>
          </li>
        ))}
      </ol>

      <p className="atlas-mono mt-12 text-base-content/60">
        Canvas 2D, no WebGL and no three.js · colours from the theme tokens · night side from the
        real sun
      </p>
    </>
  );
}
