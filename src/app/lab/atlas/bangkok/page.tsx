import Image from 'next/image';
import { withBasePath } from '@/lib/assets';
import {
  bangkok,
  bangkokPhotos,
  formatCoords,
  formatVisit,
  loadBangkok,
  thailand,
} from '../../_shared/content';
import { TransitionLink } from '../../_shared/TransitionLink';
import { Contours } from '../Contours';
import { InkGlobe } from '../InkGlobe';

export const metadata = { title: 'Bangkok — Field Atlas (lab)' };

export default async function AtlasBangkok() {
  const { content, frontmatter: fm } = await loadBangkok();
  const [lat, lng] = formatCoords(bangkok.coordinates);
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
      {/* ===== Title block ===== */}
      <header className="relative mx-auto max-w-[92rem] px-5 pt-10 pb-12 md:px-10">
        <Contours seed={37} className="atlas-contours" />
        <TransitionLink href="/lab/atlas" className="atlas-link atlas-mono">
          <span aria-hidden="true">←</span> The atlas
        </TransitionLink>
        <div className="mt-10 grid items-end gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="atlas-mono text-primary">
              Plate I · {thailand.name} · surveyed {formatVisit(bangkok.visitDate, 'long')}
            </p>
            <h1 className="atlas-display atlas-city-title mt-5">{bangkok.name}</h1>
            <p className="mt-8 text-3xl text-base-content/60 md:mt-10 md:text-4xl" lang="th">
              {bangkok.nativeName}
            </p>
            <p className="atlas-coords mt-8">
              <span>{lat}</span>
              <span>{lng}</span>
            </p>
            <p className="atlas-lead mt-6 text-base-content/85">
              {fm.description ?? bangkok.description}
            </p>
            {fm.tags && (
              <p className="atlas-mono mt-6 text-base-content/60">{fm.tags.join(' · ')}</p>
            )}
          </div>
          <figure className="atlas-plate lg:col-span-5">
            <Image
              src={withBasePath(bangkok.coverImage)}
              alt="Wat Arun at sunset across the Chao Phraya River"
              width={640}
              height={640}
              priority
              className="aspect-[4/5]"
              style={{ viewTransitionName: 'lab-hero' }}
            />
            <figcaption className="atlas-mono">
              <span>Plate I — Wat Arun from the Chao Phraya</span>
              <span>
                {lat.replace('° ', '°')} {lng.replace('° ', '°')}
              </span>
            </figcaption>
          </figure>
        </div>
      </header>

      {/* ===== Ledger: the frontmatter, set as a map legend ===== */}
      <section className="mx-auto max-w-[92rem] px-5 md:px-10" aria-label="Trip facts">
        <dl className="atlas-ledger">
          {ledger.map(([label, value]) => (
            <div key={label}>
              <dt className="atlas-mono">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ===== Body + locator ===== */}
      <div className="mx-auto grid max-w-[92rem] gap-12 px-5 py-14 md:px-10 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <div className="lg:sticky lg:top-8">
            <InkGlobe
              id="locator"
              center={bangkok.coordinates}
              zoom={3.4}
              routes={false}
              mark={{ coordinates: bangkok.coordinates, label: 'BANGKOK' }}
              className="mx-auto w-full max-w-[20rem]"
              title="Locator map of mainland Southeast Asia with Bangkok marked"
            />
            <p className="atlas-mono mt-3 text-center text-base-content/60">
              Fig. 2 — Locator, {lat.split(' ')[0]} {lng.split(' ')[0]}
            </p>
          </div>
        </aside>
        <div className="atlas-prose lg:col-span-9 lg:col-start-4 xl:col-span-6 xl:col-start-4">
          {content}
        </div>
      </div>

      {/* ===== Further plates ===== */}
      <section className="mx-auto max-w-[92rem] px-5 pb-20 md:px-10" aria-label="Photographs">
        <div className="mb-8 flex items-end justify-between border-b-2 border-base-content pb-4">
          <h2 className="atlas-display text-5xl md:text-6xl">Further plates</h2>
          <p className="atlas-mono text-base-content/60">II – III</p>
        </div>
        <div className="grid gap-8 md:grid-cols-2 lg:px-24">
          {bangkokPhotos.slice(1).map((photo, i) => (
            <figure key={photo.src} className={`atlas-plate ${i === 1 ? 'md:mt-16' : ''}`}>
              <Image
                src={withBasePath(photo.src)}
                alt={photo.title}
                width={640}
                height={640}
                className="aspect-square"
              />
              <figcaption className="atlas-mono">
                <span>
                  Plate {['II', 'III'][i]} — {photo.title}
                </span>
                <span>{bangkok.name}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </article>
  );
}
