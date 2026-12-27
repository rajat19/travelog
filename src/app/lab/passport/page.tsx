import Image from 'next/image';
import { BrandMark } from '@/components/BrandMark';
import { countries, getTravelStats } from '@/data/travel';
import { withBasePath } from '@/lib/assets';
import {
  bangkok,
  bangkokPhotos,
  citiesByVisit,
  firstVisits,
  formatCoords,
  formatVisit,
} from '../_shared/content';
import { TransitionLink } from '../_shared/TransitionLink';
import { BoardingPass, airportCode } from './BoardingPass';
import { Postcard } from './Postcard';
import { Stamp, type StampShape } from './Stamp';

const SHAPES: StampShape[] = ['round', 'rect', 'hex', 'oval'];
const INKS = ['text-primary', 'text-secondary', 'text-accent'];
const TILTS = [-9, 6, -4, 11, -13, 4, 8, -6, 3, -11, 9];

const flightNo = (visitDate: string) => `TL ${visitDate.slice(5)}${visitDate.slice(2, 4)}`;

export default function PassportHome() {
  const stats = getTravelStats();
  const visits = citiesByVisit();
  const first = firstVisits();
  const previous = (slug: string) => visits[visits.findIndex((c) => c.slug === slug) - 1];
  const recent = [...visits]
    .reverse()
    .filter((c) => c.slug !== 'bangkok')
    .slice(0, 4);
  const mrz = (text: string) =>
    text
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '<')
      .padEnd(40, '<')
      .slice(0, 40);

  // Ticket stubs: one per month on the road, newest first.
  const months = [...new Set(visits.map((c) => c.visitDate))]
    .sort((a, b) => a.localeCompare(b))
    .reverse();

  const pages = [countries.slice(0, 6), countries.slice(6)];

  return (
    <>
      {/* ===== Hero: headline + identity page ===== */}
      <section className="pp-hero">
        <div>
          <p className="pp-type text-base-content/70">
            Document No. 000014 · Type P · Issued {formatVisit(visits[0].visitDate)}
          </p>
          <h1 className="pp-title mt-5">
            <span className="text-secondary">{stats.countries}</span> countries.
            <br />
            <span className="text-secondary">{stats.cities}</span> cities.
            <br />
            One passport.
          </h1>
          <p className="pp-lead mt-7">
            Every trip leaves paper behind: a stamp, a boarding pass, a postcard never sent. This is
            the drawer I keep it all in.
          </p>
        </div>

        <div className="pp-id pp-paper" aria-label="Passport identity page">
          <div className="pp-id__head pp-type">
            <span>Travelog</span>
            <span>Passport</span>
          </div>
          <div className="pp-id__body">
            <div className="pp-id__photo">
              <BrandMark className="h-full w-full" />
            </div>
            <dl>
              <div>
                <dt>Surname</dt>
                <dd>Travelog</dd>
              </div>
              <div>
                <dt>Given name</dt>
                <dd>Rajat</dd>
              </div>
              <div>
                <dt>Countries</dt>
                <dd>{stats.countries}</dd>
              </div>
              <div>
                <dt>Cities</dt>
                <dd>{stats.cities}</dd>
              </div>
              <div>
                <dt>First entry</dt>
                <dd>{formatVisit(visits[0].visitDate)}</dd>
              </div>
              <div>
                <dt>Latest entry</dt>
                <dd>{formatVisit(visits[visits.length - 1].visitDate)}</dd>
              </div>
            </dl>
          </div>
          <p className="pp-mrz" aria-hidden="true">
            {mrz('P<TRV<TRAVELOG<<RAJAT')}
            <br />
            {mrz(`000014<<${stats.countries}COUNTRIES<${stats.cities}CITIES`)}
          </p>
          <Stamp
            shape="round"
            name="THAILAND"
            date={formatVisit(first.thailand).toUpperCase()}
            code="TH"
            note="ARRIVED"
            className="pp-id__stamp text-secondary"
          />
        </div>
      </section>

      {/* ===== Visa pages: one stamp per country ===== */}
      <section id="visas" className="pp-section">
        <div className="pp-section__head">
          <h2 className="pp-h2">Visa pages</h2>
          <p className="pp-type">Entries · one stamp per country, dated at first arrival</p>
        </div>
        <div className="pp-spread pp-paper">
          {pages.map((page, p) => (
            <div key={p} className="pp-page">
              <p className="pp-page__no pp-type">Visas · {12 + p}</p>
              <ul>
                {page.map((country) => {
                  const i = countries.indexOf(country);
                  return (
                    <li key={country.slug} style={{ rotate: `${TILTS[i % TILTS.length]}deg` }}>
                      <Stamp
                        shape={SHAPES[i % SHAPES.length]}
                        name={country.name.toUpperCase()}
                        date={formatVisit(first[country.slug]).toUpperCase()}
                        code={country.code}
                        note={`ENTRY · ${country.cities.length} ${country.cities.length === 1 ? 'CITY' : 'CITIES'}`}
                        className={INKS[i % INKS.length]}
                      />
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* ===== Boarding passes: trips as cards ===== */}
      <section id="passes" className="pp-section">
        <div className="pp-section__head">
          <h2 className="pp-h2">Boarding passes</h2>
          <p className="pp-type">Each trip departs from wherever the last one ended</p>
        </div>
        <TransitionLink
          href="/lab/passport/bangkok"
          className="pp-pass-link"
          aria-label="Open the Bangkok trip"
        >
          <BoardingPass
            className="pp-pass--feature"
            from={previous('bangkok')}
            to={bangkok}
            flight={flightNo(bangkok.visitDate)}
            fields={[
              ['Date', formatVisit(bangkok.visitDate)],
              ['Lat', formatCoords(bangkok.coordinates, 2)[0]],
              ['Long', formatCoords(bangkok.coordinates, 2)[1]],
              ['Photos', String(bangkokPhotos.length).padStart(2, '0')],
              ['Gate', 'Open →'],
            ]}
            stub={[formatVisit(bangkok.visitDate), bangkok.name]}
            photo={
              <span className="pp-pass__photo" style={{ viewTransitionName: 'lab-hero' }}>
                <Image
                  src={withBasePath(bangkok.coverImage)}
                  alt="Wat Arun at sunset across the Chao Phraya River"
                  width={640}
                  height={640}
                  priority
                />
              </span>
            }
          />
        </TransitionLink>
        <div className="pp-passes">
          {recent.map((city) => (
            <BoardingPass
              key={city.slug}
              from={previous(city.slug)}
              to={city}
              flight={flightNo(city.visitDate)}
              fields={[
                ['Date', formatVisit(city.visitDate)],
                ['Lat', formatCoords(city.coordinates, 2)[0]],
                ['Long', formatCoords(city.coordinates, 2)[1]],
              ]}
              stub={[formatVisit(city.visitDate)]}
            />
          ))}
        </div>
      </section>

      {/* ===== Postcards ===== */}
      <section id="postcards" className="pp-section">
        <div className="pp-section__head">
          <h2 className="pp-h2">Postcards, never sent</h2>
          <p className="pp-type">From Bangkok · turn one over</p>
        </div>
        <div className="pp-postcards">
          {bangkokPhotos.map((photo) => (
            <Postcard
              key={photo.src}
              src={withBasePath(photo.src)}
              title={photo.title}
              note={photo.note}
              place={airportCode(bangkok)}
              date={formatVisit(bangkok.visitDate)}
            />
          ))}
        </div>
      </section>

      {/* ===== Ticket stubs: dates ===== */}
      <section className="pp-section" aria-label="Months on the road">
        <div className="pp-section__head">
          <h2 className="pp-h2">Ticket stubs</h2>
          <p className="pp-type">{months.length} months on the road</p>
        </div>
        <ol className="pp-stubs no-scrollbar">
          {months.map((month, i) => {
            const stops = visits.filter((c) => c.visitDate === month);
            const [mon, year] = formatVisit(month).split(' ');
            return (
              <li key={month} className={`pp-stub pp-paper ${INKS[i % INKS.length]}`}>
                <span className="pp-stub__admit">Admit one</span>
                <span className="pp-stub__month">{mon}</span>
                <span className="pp-stub__year">{year}</span>
                <span className="pp-stub__stops">{stops.map((c) => c.name).join(' · ')}</span>
                <span className="pp-stub__no">
                  No. {String(months.length - i).padStart(4, '0')}
                </span>
              </li>
            );
          })}
        </ol>
      </section>
    </>
  );
}
