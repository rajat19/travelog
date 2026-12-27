import Link from 'next/link';
import { notFound } from 'next/navigation';
import { countries, getCityBySlug, getCountryBySlug } from '@/data/travel';
import { citiesByVisit, formatCoords, formatVisit } from '../../../_shared/content';

export function generateStaticParams() {
  return countries.flatMap((country) =>
    country.cities.map((city) => ({ country: country.slug, city: city.slug }))
  );
}

export default async function GlobeCity({
  params,
}: {
  params: Promise<{ country: string; city: string }>;
}) {
  const { country: countrySlug, city: citySlug } = await params;
  const country = getCountryBySlug(countrySlug);
  const city = getCityBySlug(countrySlug, citySlug);
  if (!country || !city) notFound();

  // Previous and next stop in the order of travel: step through and the globe follows.
  const journey = citiesByVisit();
  const at = journey.indexOf(city);
  const stops = [
    ['Previous stop', journey[at - 1]],
    ['Next stop', journey[at + 1]],
  ] as const;

  return (
    <>
      <Link href={`/lab/globe/${country.slug}`} className="atlas-link atlas-mono">
        <span aria-hidden="true">←</span> {country.name}
      </Link>
      <p className="atlas-mono mt-10 text-primary">
        City page · stop {String(at + 1).padStart(2, '0')} of {journey.length} ·{' '}
        {formatVisit(city.visitDate, 'long')}
      </p>
      <h1 className="atlas-display globe-title mt-4">{city.name}</h1>
      {city.nativeName && city.nativeName !== city.name && (
        <p className="mt-4 text-3xl text-base-content/60">{city.nativeName}</p>
      )}
      <p className="atlas-coords mt-6">
        {formatCoords(city.coordinates).map((part) => (
          <span key={part}>{part}</span>
        ))}
      </p>
      <p className="atlas-lead mt-6 text-base-content/85">{city.description}</p>

      <h2 className="atlas-mono mt-12 border-b border-base-content/40 pb-2 text-base-content/70">
        Along the route
      </h2>
      <ol className="globe-index">
        {stops.map(
          ([label, stop]) =>
            stop && (
              <li key={label}>
                <Link href={`/lab/globe/${stop.countrySlug}/${stop.slug}`}>
                  <span className="atlas-mono text-primary">{label}</span>
                  <span className="atlas-display">{stop.name}</span>
                  <span className="atlas-mono text-base-content/60">
                    {stop.country} · {formatVisit(stop.visitDate)}
                  </span>
                </Link>
              </li>
            )
        )}
      </ol>
    </>
  );
}
