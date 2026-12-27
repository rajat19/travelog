import Image from 'next/image';
import type { CSSProperties } from 'react';
import { countries, getTravelStats } from '@/data/travel';
import { withBasePath } from '@/lib/assets';
import { bangkok } from '../_shared/content';
import { TransitionLink } from '../_shared/TransitionLink';
import { extractPalette } from './palette';
import { CityNow, CitySkies, SunLine, SunReadout, type SkyPlace } from './SunProvider';

/** A fixed star field as one box-shadow list (deterministic, so server and client agree). */
function starField(count: number) {
  let seed = 14;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  return Array.from({ length: count }, () => {
    const size = random() < 0.15 ? 1 : 0;
    return `${(random() * 100).toFixed(2)}vw ${(random() * 62).toFixed(2)}vh 0 ${size}px white`;
  }).join(',');
}

export default async function GoldenHourHome() {
  const stats = getTravelStats();
  const palette = await extractPalette(bangkok.coverImage);
  // One place per country, west to east: read left to right, the tiles are the day passing.
  const places: SkyPlace[] = countries
    .map((country) => country.cities[0])
    .map((city) => ({ name: city.name, country: city.country, lng: city.coordinates[1] }))
    .sort((a, b) => a.lng - b.lng);

  const tint = {
    '--photo-1': palette.hues[0],
    '--photo-2': palette.hues[1],
    '--photo-3': palette.hues[2],
  } as CSSProperties;

  return (
    <>
      {/* ===== Hero: the visitor's own sky ===== */}
      <section className="gh-hero">
        <div className="gh-sky" aria-hidden="true">
          <div className="gh-stars" style={{ boxShadow: starField(140) }} />
          <div className="gh-orb" />
          <svg className="gh-hills" viewBox="0 0 1440 360" preserveAspectRatio="none">
            <path d="M0,150 C180,90 300,60 470,120 C640,180 760,40 960,70 C1140,96 1280,170 1440,110 V360 H0Z" />
            <path d="M0,230 C160,170 330,250 520,200 C720,148 860,240 1040,210 C1220,180 1330,130 1440,180 V360 H0Z" />
            <path d="M0,300 C220,250 420,330 640,290 C860,250 1040,320 1220,290 C1320,274 1390,260 1440,270 V360 H0Z" />
          </svg>
        </div>
        <div>
          <SunReadout />
          <h1 className="gh-title mt-6">
            Chasing
            <br />
            the light.
          </h1>
          <p className="gh-lead mt-6">
            <strong>
              <SunLine />
            </strong>{' '}
            {stats.countries} countries and {stats.cities} cities, and this page is lit by the sun
            over your own head right now.
          </p>
        </div>
      </section>

      {/* ===== Featured: tinted by its own cover photo ===== */}
      <section id="featured" className="gh-section">
        <TransitionLink
          href="/lab/golden-hour/bangkok"
          className="gh-feature gh-tinted text-base-content"
          style={tint}
        >
          <div className="gh-feature__photo" style={{ viewTransitionName: 'lab-hero' }}>
            <Image
              src={withBasePath(bangkok.coverImage)}
              alt="Wat Arun at sunset across the Chao Phraya River"
              width={640}
              height={640}
              priority
            />
          </div>
          <div className="gh-feature__copy">
            <p className="gh-eyebrow">
              {bangkok.country} · <CityNow name={bangkok.name} lng={bangkok.coordinates[1]} />
            </p>
            <h2 className="gh-title">{bangkok.name}</h2>
            <p className="gh-lead">{bangkok.description}</p>
            <ul className="gh-swatches" aria-label="Colours sampled from the cover photo">
              {[...palette.hues, palette.shadow, palette.light].map((colour, i) => (
                <li key={i} style={{ background: colour }}>
                  <span>{colour}</span>
                </li>
              ))}
            </ul>
            <span className="gh-cta">
              Step into the photo <span aria-hidden="true">→</span>
            </span>
          </div>
        </TransitionLink>
      </section>

      {/* ===== Same sun, eleven skies ===== */}
      <section id="elsewhere" className="gh-section">
        <p className="gh-eyebrow">Right now, elsewhere</p>
        <h2 className="gh-h2 mt-3">
          Same sun,
          <br />
          {places.length} skies.
        </h2>
        <p className="gh-lead mt-5 mb-10 text-base-content/80">
          Each place below wears the sky it has at this moment, worked out from its longitude. Drag
          the time at the bottom of the screen and watch the day travel west.
        </p>
        <CitySkies places={places} />
      </section>
    </>
  );
}
