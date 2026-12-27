import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Contours } from '@/components/Contours';
import { Ticket, TicketFacts, TimeScale } from '@/components/Journey';
import { Plate } from '@/components/Plate';
import { Stamp } from '@/components/Stamp';
import { TransitionLink } from '@/components/TransitionLink';
import { countries, getCountryBySlug } from '@/data/travel';
import {
  airportCode,
  cityHref,
  cityId,
  countryHref,
  entryLabel,
  entryPin,
  firstArrival,
  hasPlate,
  journeyThrough,
  nativeLang,
} from '@/lib/atlas';
import { getCountryContent } from '@/lib/content';
import { formatCoords, formatStay, formatVisit } from '@/lib/format';

interface CountryPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return countries.map((country) => ({ slug: country.slug }));
}

export async function generateMetadata({ params }: CountryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const country = getCountryBySlug(slug);
  if (!country) return { title: 'Country Not Found' };
  const content = await getCountryContent(slug);

  return {
    title: `${country.name} — Travelog`,
    description: content?.frontmatter.description ?? country.description,
  };
}

export default async function CountryPage({ params }: CountryPageProps) {
  const { slug } = await params;
  const country = getCountryBySlug(slug);
  if (!country) notFound();

  const { content, frontmatter: fm = {} } = (await getCountryContent(slug)) ?? {};
  const entries = journeyThrough(country);
  const arrival = firstArrival(country);
  const tripCount = entries.filter((entry) => entry.trip).length;
  const index = countries.indexOf(country);
  const next = countries[(index + 1) % countries.length];
  const plated = country.cities.filter(hasPlate);
  const others = country.cities.filter((city) => !hasPlate(city));
  const ledger = [
    ['Capital', fm.capital],
    ['Best months', fm.bestMonths],
    ['Entry', fm.visaInfo],
    ['Trips on record', tripCount ? String(tripCount) : undefined],
    ['Days in country', fm.totalDays ? String(fm.totalDays) : undefined],
    ['Character', fm.vibe],
  ].filter(([, value]) => value);

  return (
    <article>
      {/* ===== Title block ===== */}
      <header className="far-country-head relative">
        <Contours seed={index + 21} className="atlas-contours" />
        <div className="far-wrap">
          <Link href="/" className="atlas-link atlas-mono">
            <span aria-hidden="true">←</span> The atlas
          </Link>
          <div className="far-country-head__text">
            <p className="atlas-mono text-primary">
              Sheet {String(index + 1).padStart(2, '0')} of {countries.length}
              {fm.region && ` · ${fm.region}`}
            </p>
            <div className="far-country-title">
              <h1 className="atlas-display far-city-title">{country.name}</h1>
              {arrival && (
                <Stamp
                  shape="round"
                  name={country.name.toUpperCase()}
                  date={formatVisit(arrival).toUpperCase()}
                  code={country.code}
                  note="FIRST ENTRY"
                  className="far-country-stamp text-accent"
                />
              )}
            </div>
            {country.nativeName && country.nativeName !== country.name && (
              <p className="far-native" lang={nativeLang(country.slug)}>
                {country.nativeName}
              </p>
            )}
            <p className="atlas-coords mt-7">
              {formatCoords(country.coordinates, 2).map((part) => (
                <span key={part}>{part}</span>
              ))}
            </p>
            <p className="atlas-lead mt-6 text-base-content/85">
              {fm.description ?? country.description}
            </p>
          </div>
        </div>
      </header>

      <section className="far-wrap" aria-label="Country facts">
        <dl className="atlas-ledger">
          {ledger.map(([label, value]) => (
            <div key={label}>
              <dt className="atlas-mono">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="far-wrap far-body">
        {/* ===== Left rail: the globe lens, then every trip and visit to the country ===== */}
        <aside className="far-rail">
          <div data-globe-slot className="far-globe-slot" />
          <p className="atlas-mono far-rail__caption">
            Fig. 1 — {country.name}, {country.cities.length}{' '}
            {country.cities.length === 1 ? 'place' : 'places'}
          </p>
          {entries.length > 0 && (
            <section className="far-rail__section" aria-label="Trips">
              <header className="far-rail__head">
                <h2 className="atlas-display">Trips</h2>
                <p className="atlas-mono">
                  {entries.length} · {formatVisit(entries[0].stops[0].from)} –{' '}
                  {formatVisit(entries[entries.length - 1].stops[0].from)}
                </p>
              </header>
              <TimeScale ticks={4} pins={entries.map(entryPin)} />
              <ol className="far-tickets far-tickets--rail">
                {entries.map((entry) => {
                  const { from } = entry.stops[0];
                  return (
                    <Ticket
                      key={entry.trip?.slug ?? `${cityId(entry.stops[0].city)} ${from}`}
                      label={entryLabel(entry)}
                      from={from}
                      code={airportCode(entry.stops[0].city)}
                      draft={entry.trip?.confirmed === false}
                    >
                      <p className="far-ticket__stops">
                        {entry.stops.map((stop) => (
                          <Link key={cityId(stop.city)} href={cityHref(stop.city)}>
                            {stop.city.name}
                          </Link>
                        ))}
                      </p>
                      <TicketFacts
                        rows={[['Dates', formatStay(from, entry.stops[entry.stops.length - 1].to)]]}
                      />
                    </Ticket>
                  );
                })}
              </ol>
            </section>
          )}
        </aside>

        <div className="far-main">
          {/* ===== Places: plates for the cities with a photograph, a ledger for the rest ===== */}
          <section>
            <header className="far-section__head">
              <h2 className="atlas-display">Places</h2>
              <p className="atlas-mono">
                {country.cities.length} on this sheet · {plated.length} with a plate
              </p>
            </header>
            <div className="far-places">
              {plated.length > 0 && (
                <div className="far-places__plates">
                  {plated.map((city) => (
                    <Plate key={city.slug} city={city} sizes="(min-width: 64rem) 30vw, 90vw" />
                  ))}
                </div>
              )}
              {others.length > 0 && (
                <ul className="atlas-entry far-places__list">
                  {others.map((city) => (
                    <li key={city.slug}>
                      <TransitionLink href={cityHref(city)}>{city.name}</TransitionLink>
                      <span className="atlas-mono">
                        {formatCoords(city.coordinates, 2).join(' ')} ·{' '}
                        {formatVisit(city.visitDate)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* ===== The country essay ===== */}
          <div className="atlas-prose far-prose far-section">{content}</div>
        </div>
      </div>

      <nav className="far-wrap far-next" aria-label="Next sheet">
        <Link href={countryHref(next)}>
          <span className="atlas-mono">Next sheet</span>
          <span className="atlas-display">{next.name}</span>
          <span className="atlas-mono" aria-hidden="true">
            →
          </span>
        </Link>
      </nav>
    </article>
  );
}
