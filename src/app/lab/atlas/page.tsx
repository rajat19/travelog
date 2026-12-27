import Image from 'next/image';
import { countries, getTravelStats } from '@/data/travel';
import { withBasePath } from '@/lib/assets';
import { bangkok, citiesByVisit, formatCoords, formatVisit } from '../_shared/content';
import { TransitionLink } from '../_shared/TransitionLink';
import { Contours } from './Contours';
import { InkGlobe } from './InkGlobe';

const GLOBE_CENTER: [number, number] = [14, 104];

export default function AtlasHome() {
  const stats = getTravelStats();
  const visits = citiesByVisit();
  const firstYear = visits[0].visitDate.slice(0, 4);
  const lastYear = visits[visits.length - 1].visitDate.slice(0, 4);
  const [lat, lng] = formatCoords(bangkok.coordinates);
  const overHorizon = countries
    .filter((c) => c.code === 'US')
    .flatMap((c) => c.cities.map((city) => city.name));

  return (
    <>
      {/* ===== Hero ===== */}
      <section className="atlas-hero relative">
        <Contours seed={14} className="atlas-contours" />
        <div className="mx-auto max-w-[92rem] px-5 pt-12 pb-16 md:px-10 md:pt-14">
          <div className="atlas-neatline px-5 py-10 md:px-10 md:py-12 lg:px-14">
            <div className="atlas-neatline__degrees atlas-mono" aria-hidden="true">
              {['60° E', '75° E', '90° E', '105° E', '120° E', '135° E', '150° E'].map((d, i) => (
                <span key={d} className={i % 2 ? 'hidden sm:inline' : ''}>
                  {d}
                </span>
              ))}
            </div>
            <div className="atlas-hero__text relative z-10 flex flex-col justify-center">
              <p className="atlas-mono text-base-content/70">
                Vol. I — {stats.countries} countries · {stats.cities} cities · {firstYear}–
                {lastYear}
              </p>
              <h1 className="atlas-display atlas-hero-title mt-6">
                An atlas of everywhere I&rsquo;ve <em>stood.</em>
              </h1>
              <p className="atlas-lead mt-8 text-base-content/85">
                Every place in these pages was reached on foot at the end: off the plane, out of the
                station, down the last street. This is the record, drawn in ink and corrected
                against the photographs.
              </p>
              <a href="#gazetteer" className="atlas-link atlas-mono mt-8 self-start">
                Turn to the gazetteer <span aria-hidden="true">↓</span>
              </a>
            </div>
            <figure className="atlas-hero__globe">
              <InkGlobe
                id="fig1"
                center={GLOBE_CENTER}
                showKeys
                className="w-full"
                title="Ink globe centred on Southeast Asia with every visited country hatched and routes drawn in amber"
              />
            </figure>
            <div className="relative z-10 mt-10 grid gap-6 border-t border-base-content/30 pt-5 lg:grid-cols-12">
              <p className="atlas-mono text-base-content/60 lg:col-span-4">
                Fig. 1 — Orthographic, centred {formatCoords(GLOBE_CENTER, 0).join(' ')}.
                <br />
                Routes in order of travel. {overHorizon.join(' & ')}: over the horizon.
              </p>
              <ol className="atlas-key atlas-mono lg:col-span-5">
                {countries.map((country, i) => (
                  <li key={country.slug}>
                    <b>{String(i + 1).padStart(2, '0')}</b>
                    <span>{country.name}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* ===== Featured plate: the card that grows into the city page ===== */}
      <section
        id="plates"
        className="mx-auto grid max-w-[92rem] items-center gap-10 px-5 py-16 md:px-10 lg:grid-cols-12"
      >
        <figure className="lg:col-span-5 lg:col-start-2">
          <TransitionLink
            href="/lab/atlas/bangkok"
            className="atlas-plate"
            aria-label="Open Plate I, Bangkok"
          >
            <Image
              src={withBasePath(bangkok.coverImage)}
              alt="Wat Arun at sunset across the Chao Phraya River"
              width={640}
              height={640}
              priority
              className="aspect-[4/5]"
              style={{ viewTransitionName: 'lab-hero' }}
            />
            <span className="atlas-plate__caption atlas-mono">
              <span>Plate I — Wat Arun</span>
              <span>{formatVisit(bangkok.visitDate)}</span>
            </span>
          </TransitionLink>
        </figure>
        <div className="lg:col-span-5">
          <p className="atlas-mono text-primary">Plate I · {bangkok.country}</p>
          <h2 className="atlas-display mt-4 text-7xl md:text-8xl">{bangkok.name}</h2>
          <p className="mt-3 text-2xl text-base-content/60" lang="th">
            {bangkok.nativeName}
          </p>
          <p className="atlas-coords mt-6">
            <span>{lat}</span>
            <span>{lng}</span>
          </p>
          <p className="atlas-lead mt-6 text-base-content/85">{bangkok.description}</p>
          <TransitionLink href="/lab/atlas/bangkok" className="atlas-link atlas-mono mt-8">
            Open the plate <span aria-hidden="true">→</span>
          </TransitionLink>
        </div>
      </section>

      {/* ===== Gazetteer ===== */}
      <section id="gazetteer" className="mx-auto max-w-[92rem] px-5 py-16 md:px-10">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4 border-b-2 border-base-content pb-4">
          <h2 className="atlas-display text-5xl md:text-7xl">Gazetteer</h2>
          <p className="atlas-mono text-base-content/60">
            Index of places · {stats.cities} entries · latitude, longitude, date of visit
          </p>
        </div>
        <div className="atlas-gazetteer">
          {countries.map((country, i) => (
            <article key={country.slug} className="atlas-entry">
              <p className="atlas-mono text-primary">
                {String(i + 1).padStart(2, '0')} · {formatCoords(country.coordinates, 2).join(' ')}
              </p>
              <h3 className="atlas-display mt-1">
                {country.name}{' '}
                {country.nativeName && (
                  <span className="text-xl tracking-normal text-base-content/50">
                    {country.nativeName}
                  </span>
                )}
              </h3>
              <ul className="mt-3">
                {country.cities.map((city) => (
                  <li key={city.slug}>
                    {city.slug === 'bangkok' ? (
                      <TransitionLink href="/lab/atlas/bangkok">{city.name}, Pl. I</TransitionLink>
                    ) : (
                      <span>{city.name}</span>
                    )}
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
