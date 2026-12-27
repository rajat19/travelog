import Link from 'next/link';
import { Contours } from '@/components/Contours';
import { Ticket, TicketFacts, TimeScale } from '@/components/Journey';
import { Plate } from '@/components/Plate';
import { Stamp, type StampShape } from '@/components/Stamp';
import { TransitionLink } from '@/components/TransitionLink';
import { countries, getAllCities, getTravelStats } from '@/data/travel';
import {
  airportCode,
  cityHref,
  cityId,
  countryHref,
  entryLabel,
  entryPin,
  firstArrival,
  homePlates,
  journey,
  nativeLang,
  plateNumber,
  plates,
} from '@/lib/atlas';
import { formatCoords, formatStay, formatVisit } from '@/lib/format';

const SHAPES: StampShape[] = ['round', 'rect', 'hex', 'oval'];
const INKS = ['text-accent', 'text-secondary', 'text-base-content'];
const TILTS = [-8, 5, -3, 9, -11, 4, 7, -5, 3, -9, 8];

export default function Home() {
  const stats = getTravelStats();
  // A country file with no city yet has no arrival to stamp.
  const stamped = countries.filter((country) => country.cities.length > 0);
  const elsewhere = getAllCities().filter((city) => !homePlates.includes(city));
  const firstYear = journey[0].stops[0].from.slice(0, 4);
  const lastYear = journey[journey.length - 1].stops[0].from.slice(0, 4);
  const tripCount = journey.filter((entry) => entry.trip).length;
  const half = Math.ceil(stamped.length / 2);

  return (
    <>
      {/* ===== Hero: text on the left, the live globe on the right, both inside the map frame ===== */}
      <section className="atlas-hero far-hero relative">
        <Contours seed={14} className="atlas-contours" />
        <div className="far-wrap">
          <div className="atlas-neatline far-hero__frame">
            <div className="atlas-neatline__degrees atlas-mono" aria-hidden="true">
              {['60° E', '75° E', '90° E', '105° E', '120° E', '135° E', '150° E'].map((d, i) => (
                <span key={d} className={i % 2 ? 'hidden sm:inline' : ''}>
                  {d}
                </span>
              ))}
            </div>
            <div className="far-hero__grid">
              <div className="far-hero__text">
                <p className="atlas-mono text-base-content/70">
                  Vol. I — {stats.countries} countries · {stats.cities} cities · {firstYear}–
                  {lastYear}
                </p>
                <h1 className="atlas-display far-hero-title mt-6">
                  An atlas of everywhere I&rsquo;ve <em>stood.</em>
                </h1>
                <p className="atlas-lead mt-8 text-base-content/85">
                  Every place in these pages was reached on foot at the end: off the plane, out of
                  the station, down the last street. This is the record, drawn in ink and corrected
                  against the photographs.
                </p>
                <a href="#plates" className="atlas-link atlas-mono mt-8 self-start">
                  Turn to the plates <span aria-hidden="true">↓</span>
                </a>
              </div>
              {/* The layout's one globe is moved in here (see GlobeDock): inside the frame. */}
              <div data-globe-slot className="far-globe-slot far-globe-slot--hero" />
            </div>
          </div>
        </div>
      </section>

      {/* ===== Plates: a few cities, staggered like prints laid on a table ===== */}
      <section id="plates" className="far-wrap far-section">
        <header className="far-section__head">
          <h2 className="atlas-display">Plates</h2>
          <p className="atlas-mono">
            {homePlates.length} of {plates.length} plates · the rest are on their country sheets
          </p>
        </header>
        <div className="far-plates">
          {homePlates.map((city, i) => (
            <Plate
              key={cityId(city)}
              city={city}
              priority={i === 0}
              sizes={i === 0 ? '(min-width: 64rem) 40vw, 90vw' : '(min-width: 64rem) 28vw, 90vw'}
            />
          ))}
        </div>
        <p className="far-waiting">
          <span className="atlas-mono">Elsewhere in the atlas</span>
          {elsewhere.map((city) => (
            <Link key={cityId(city)} href={cityHref(city)}>
              {city.name}
            </Link>
          ))}
        </p>
      </section>

      {/* ===== Entries: one stamp per country, on an open passport spread ===== */}
      <section id="entries" className="far-wrap far-section">
        <header className="far-section__head">
          <h2 className="atlas-display">Entries</h2>
          <p className="atlas-mono">
            One stamp per country, dated at first arrival · each opens its sheet
          </p>
        </header>
        <div className="far-spread">
          {[stamped.slice(0, half), stamped.slice(half)].map((page, p) => (
            <div key={p} className="far-spread__page">
              <p className="far-spread__no atlas-mono">Entries · {12 + p}</p>
              <ul className="far-entries">
                {page.map((country) => {
                  const i = stamped.indexOf(country);
                  return (
                    <li key={country.slug} style={{ rotate: `${TILTS[i % TILTS.length]}deg` }}>
                      <Link href={countryHref(country)} className={INKS[i % INKS.length]}>
                        <Stamp
                          shape={SHAPES[i % SHAPES.length]}
                          name={country.name.toUpperCase()}
                          date={formatVisit(firstArrival(country)!).toUpperCase()}
                          code={country.code}
                          note={`ENTRY · ${country.cities.length} ${country.cities.length === 1 ? 'PLACE' : 'PLACES'}`}
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* ===== Journey: every trip and visit on one time scale, then as tickets ===== */}
      <section id="journey" className="far-wrap far-section">
        <header className="far-section__head">
          <h2 className="atlas-display">Journey</h2>
          <p className="atlas-mono">
            {tripCount} trips, {journey.length - tripCount} visits outside a trip · scale: one
            division to the year · larger pins, more places
          </p>
        </header>
        <TimeScale pins={journey.map(entryPin)} />
        <ol className="far-tickets far-tickets--strip no-scrollbar">
          {[...journey].reverse().map((entry) => {
            const { from } = entry.stops[0];
            const names = [...new Set(entry.stops.map((stop) => stop.city.country))];
            return (
              <Ticket
                key={entry.trip?.slug ?? `${cityId(entry.stops[0].city)} ${from}`}
                label={`${entryLabel(entry)} · ${names.join(', ')}`}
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

      {/* ===== Gazetteer ===== */}
      <section id="gazetteer" className="far-wrap far-section">
        <header className="far-section__head">
          <h2 className="atlas-display">Gazetteer</h2>
          <p className="atlas-mono">Index of places · latitude, longitude, date of visit</p>
        </header>
        <div className="atlas-gazetteer">
          {countries.map((country, i) => (
            <article key={country.slug} className="atlas-entry">
              <p className="atlas-mono text-primary">
                {String(i + 1).padStart(2, '0')} · {formatCoords(country.coordinates, 2).join(' ')}
              </p>
              <h3 className="atlas-display mt-1">
                <Link href={countryHref(country)} className="far-entry-link">
                  {country.name}
                </Link>{' '}
                {country.nativeName && country.nativeName !== country.name && (
                  <span className="far-native far-native--inline" lang={nativeLang(country.slug)}>
                    {country.nativeName}
                  </span>
                )}
              </h3>
              <ul className="mt-3">
                {country.cities.map((city) => (
                  <li key={city.slug}>
                    <TransitionLink href={cityHref(city)}>
                      {city.name}
                      {plateNumber(city) && `, Pl. ${plateNumber(city)}`}
                    </TransitionLink>
                    <span className="atlas-mono">
                      {formatCoords(city.coordinates, 2).join(' ')} · {formatVisit(city.visitDate)}
                    </span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
