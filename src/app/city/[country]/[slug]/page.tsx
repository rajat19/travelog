import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Contours } from '@/components/Contours';
import { Ticket, TicketFacts, TimeScale } from '@/components/Journey';
import { Photo } from '@/components/Photo';
import { plateTransition } from '@/components/Plate';
import { Postcard } from '@/components/Postcard';
import { TransitionLink } from '@/components/TransitionLink';
import { countries, getCityBySlug, getCountryBySlug } from '@/data/travel';
import {
  airportCode,
  cityHref,
  citiesByVisit,
  countryHref,
  legOf,
  nativeLang,
  photoNotes,
  plateNumber,
  reachedFrom,
} from '@/lib/atlas';
import { getCityContent } from '@/lib/content';
import { formatArrival, formatCoords, formatStay, formatVisit } from '@/lib/format';

interface CityPageProps {
  params: Promise<{ country: string; slug: string }>;
}

export function generateStaticParams() {
  return countries.flatMap((country) =>
    country.cities.map((city) => ({ country: country.slug, slug: city.slug }))
  );
}

export async function generateMetadata({ params }: CityPageProps): Promise<Metadata> {
  const { country: countrySlug, slug } = await params;
  const city = getCityBySlug(countrySlug, slug);
  if (!city) return { title: 'City Not Found' };
  const content = await getCityContent(countrySlug, slug);

  return {
    title: `${city.name}, ${city.country} — Travelog`,
    description: content?.frontmatter.description ?? city.description,
  };
}

export default async function CityPage({ params }: CityPageProps) {
  const { country: countrySlug, slug } = await params;
  const country = getCountryBySlug(countrySlug);
  const city = getCityBySlug(countrySlug, slug);
  if (!country || !city) notFound();

  const { content, frontmatter: fm = {} } = (await getCityContent(countrySlug, slug)) ?? {};
  const [lat, lng] = formatCoords(city.coordinates);
  const cover = photoNotes[city.coverImage];
  const plate = plateNumber(city);
  const at = citiesByVisit.indexOf(city);
  const stops = [
    ['Previous stop', citiesByVisit[at - 1]],
    ['Next stop', citiesByVisit[at + 1]],
  ] as const;
  const ledger = [
    ['Ideal stay', fm.idealDuration],
    ['Best season', fm.bestTimeToVisit],
    ['Weather', fm.weather],
    ['Language', fm.language],
    ['Currency', fm.currency],
    ['Time', fm.timezone],
    ['Per day', fm.dailyBudget],
    ['Character', fm.vibe],
  ].filter(([, value]) => value);

  return (
    <article>
      {/* ===== Title block: the plate on the right ===== */}
      <header className="far-city-head relative">
        <Contours seed={at + 37} className="atlas-contours" />
        <div className="far-wrap">
          <Link href={countryHref(country)} className="atlas-link atlas-mono">
            <span aria-hidden="true">←</span> {country.name}
          </Link>
          <div className="far-city-head__grid">
            <div>
              <p className="atlas-mono text-primary">
                {plate && `Plate ${plate} · `}
                {country.name} · stop {String(at + 1).padStart(2, '0')} of {citiesByVisit.length}
              </p>
              <h1 className="atlas-display far-city-title mt-5">{city.name}</h1>
              {city.nativeName && city.nativeName !== city.name && (
                <p className="far-native" lang={nativeLang(country.slug)}>
                  {city.nativeName}
                </p>
              )}
              <p className="atlas-coords mt-7">
                <span>{lat}</span>
                <span>{lng}</span>
              </p>
              <p className="atlas-lead mt-6 text-base-content/85">
                {fm.description ?? city.description}
              </p>
              {fm.tags && (
                <p className="atlas-mono mt-6 text-base-content/70">{fm.tags.join(' · ')}</p>
              )}
            </div>
            <figure className="atlas-plate far-city-plate">
              <span className="far-plate__img" style={plateTransition(city)}>
                <Photo
                  src={city.coverImage}
                  alt={`${cover?.title ?? city.name}, ${city.name}`}
                  sizes="(min-width: 64rem) 40vw, 90vw"
                  priority
                />
              </span>
              <figcaption className="atlas-mono">
                <span>
                  {plate && `Plate ${plate} — `}
                  {cover?.title ?? city.name}
                </span>
                <span>
                  {lat.replace('° ', '°')} {lng.replace('° ', '°')}
                </span>
              </figcaption>
            </figure>
          </div>
        </div>
      </header>

      <section className="far-wrap" aria-label="Trip facts">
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
        {/* ===== Left rail: the locator, and under it every visit ===== */}
        <aside className="far-rail">
          <div data-globe-slot className="far-globe-slot" />
          <p className="atlas-mono far-rail__caption">
            Fig. 2 — Locator, {lat.split(' ')[0]} {lng.split(' ')[0]}
          </p>
          <section className="far-rail__section" aria-label="Visits">
            <header className="far-rail__head">
              <h2 className="atlas-display">Visits</h2>
              <p className="atlas-mono">
                {city.visits.length} on record{fm.rating && ` · rated ${fm.rating} / 5`}
              </p>
            </header>
            <TimeScale
              ticks={4}
              pins={city.visits.map((visit) => ({ month: visit.from.slice(0, 7), weight: 2 }))}
            />
            <ol className="far-tickets far-tickets--rail">
              {city.visits.map((visit, i) => {
                // The trip this visit belongs to, when the content records one.
                const leg = legOf(city, visit);
                const companions = leg?.trip.legs
                  .filter((_, index) => index !== leg.index)
                  .map((other) => getCityBySlug(...(other.city.split('/') as [string, string])))
                  .map((other) => other?.name);
                return (
                  <Ticket
                    key={visit.from}
                    label={`Visit ${String(i + 1).padStart(2, '0')}`}
                    from={visit.from}
                    code={airportCode(city)}
                  >
                    <TicketFacts
                      rows={[
                        ['Dates', formatStay(visit.from, visit.to)],
                        [
                          'Arrived',
                          leg &&
                            formatArrival(
                              leg.trip.legs[leg.index].transport,
                              reachedFrom(leg.trip, leg.index)
                            ),
                        ],
                        [
                          'Same trip',
                          !companions ? (
                            'Not filed under a trip'
                          ) : (
                            <>
                              {companions.length ? companions.join(' · ') : 'Only this stop'}
                              {!leg?.trip.confirmed && (
                                <span className="far-ticket__badge atlas-mono">Unconfirmed</span>
                              )}
                            </>
                          ),
                        ],
                      ]}
                    />
                  </Ticket>
                );
              })}
            </ol>
          </section>
        </aside>

        {/* ===== The story: tips are pencilled in beside it ===== */}
        <div className="far-main">
          <div className="atlas-prose far-prose">{content}</div>
        </div>
      </div>

      {/* ===== Postcards: the gallery, with notes on the back where there is one ===== */}
      {city.gallery.length > 0 && (
        <section className="far-wrap far-section" aria-label="Postcards">
          <header className="far-section__head">
            <h2 className="atlas-display">Postcards</h2>
            <p className="atlas-mono">
              Tipped in between the pages
              {city.gallery.some((src) => photoNotes[src]) && ' · turn one over'}
            </p>
          </header>
          <div className="far-postcards">
            {city.gallery.map((src) => (
              <Postcard
                key={src}
                src={src}
                title={photoNotes[src]?.title ?? city.name}
                note={photoNotes[src]?.note}
                place={airportCode(city)}
                date={formatVisit(city.visitDate)}
              />
            ))}
          </div>
        </section>
      )}

      <nav className="far-wrap far-along" aria-label="Along the route">
        {stops.map(
          ([label, stop]) =>
            stop && (
              <TransitionLink key={label} href={cityHref(stop)}>
                <span className="atlas-mono">{label}</span>
                <span className="atlas-display">{stop.name}</span>
                <span className="atlas-mono">
                  {stop.country} · {formatVisit(stop.visitDate)}
                </span>
              </TransitionLink>
            )
        )}
      </nav>
    </article>
  );
}
