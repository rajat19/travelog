import Link from 'next/link';
import { notFound } from 'next/navigation';
import { countries, getCountryBySlug } from '@/data/travel';
import { formatCoords, formatVisit } from '../../_shared/content';

export function generateStaticParams() {
  return countries.map((country) => ({ country: country.slug }));
}

export default async function GlobeCountry({ params }: { params: Promise<{ country: string }> }) {
  const { country: slug } = await params;
  const country = getCountryBySlug(slug);
  if (!country) notFound();
  const index = countries.indexOf(country);
  const next = countries[(index + 1) % countries.length];

  return (
    <>
      <Link href="/lab/globe" className="atlas-link atlas-mono">
        <span aria-hidden="true">←</span> The whole globe
      </Link>
      <p className="atlas-mono mt-10 text-primary">
        Country page · {String(index + 1).padStart(2, '0')} of {countries.length}
      </p>
      <h1 className="atlas-display globe-title mt-4">{country.name}</h1>
      {country.nativeName && country.nativeName !== country.name && (
        <p className="mt-4 text-3xl text-base-content/60">{country.nativeName}</p>
      )}
      <p className="atlas-coords mt-6">
        {formatCoords(country.coordinates, 2).map((part) => (
          <span key={part}>{part}</span>
        ))}
      </p>
      <p className="atlas-lead mt-6 text-base-content/85">{country.description}</p>

      <h2 className="atlas-mono mt-12 border-b border-base-content/40 pb-2 text-base-content/70">
        {country.cities.length} {country.cities.length === 1 ? 'place' : 'places'} · open one to
        close in
      </h2>
      <ol className="globe-index">
        {country.cities.map((city) => (
          <li key={city.slug}>
            <Link href={`/lab/globe/${country.slug}/${city.slug}`}>
              <span className="atlas-mono text-primary">{formatVisit(city.visitDate)}</span>
              <span className="atlas-display">{city.name}</span>
              <span className="atlas-mono text-base-content/60">
                {formatCoords(city.coordinates, 2).join(' ')}
              </span>
            </Link>
          </li>
        ))}
      </ol>

      <Link href={`/lab/globe/${next.slug}`} className="atlas-link atlas-mono mt-12">
        Next country: {next.name} <span aria-hidden="true">→</span>
      </Link>
    </>
  );
}
