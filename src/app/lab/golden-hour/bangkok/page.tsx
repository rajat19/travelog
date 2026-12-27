import Image from 'next/image';
import { withBasePath } from '@/lib/assets';
import { bangkok, bangkokPhotos, formatVisit, loadBangkok, thailand } from '../../_shared/content';
import { TransitionLink } from '../../_shared/TransitionLink';
import { extractPalette } from '../palette';
import { TintPicker, TintProvider, type Shot } from '../PhotoTint';
import { CityNow } from '../SunProvider';

export const metadata = { title: 'Bangkok — Golden Hour (lab)' };

export default async function GoldenHourBangkok() {
  const { content, frontmatter: fm } = await loadBangkok();
  const shots: Shot[] = await Promise.all(
    bangkokPhotos.map(async (photo) => ({
      src: withBasePath(photo.src),
      title: photo.title,
      palette: await extractPalette(photo.src),
    }))
  );
  const facts = [
    ['Stay', fm.idealDuration],
    ['Go', fm.bestTimeToVisit],
    ['Air', fm.weather],
    ['Spend', fm.dailyBudget],
    ['Speak', fm.language],
    ['Mood', fm.vibe],
  ].filter(([, value]) => value);

  return (
    <TintProvider shots={shots}>
      <article>
        <header className="gh-city-hero">
          <div className="gh-ambient" aria-hidden="true" />
          <div className="gh-city-hero__grid">
            <div>
              <TransitionLink href="/lab/golden-hour" className="gh-back">
                <span aria-hidden="true">←</span> All skies
              </TransitionLink>
              <p className="gh-eyebrow">
                {thailand.name} · {formatVisit(bangkok.visitDate, 'long')}
              </p>
              <h1 className="gh-title mt-3">{bangkok.name}</h1>
              <p className="mt-4 text-2xl font-semibold text-base-content/60 md:text-3xl" lang="th">
                {bangkok.nativeName}
              </p>
              <p className="gh-lead mt-6">{fm.description ?? bangkok.description}</p>
              <p className="gh-readout mt-6">
                <span className="gh-readout__dot" aria-hidden="true" />
                <CityNow name={bangkok.name} lng={bangkok.coordinates[1]} />
              </p>
            </div>
            <div className="gh-arch" style={{ viewTransitionName: 'lab-hero' }}>
              <Image
                src={withBasePath(bangkok.coverImage)}
                alt="Wat Arun at sunset across the Chao Phraya River"
                width={640}
                height={640}
                priority
              />
            </div>
          </div>
        </header>

        <section className="gh-section" aria-label="Photographs and the colours taken from them">
          <div className="grid items-end gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <p className="gh-eyebrow">Sampled at build time</p>
              <h2 className="gh-h2 mt-3">This page takes its colour from the photo.</h2>
              <p className="gh-lead mt-5 text-base-content/80">
                The hue comes from the picture, the brightness from your sun. Pick another photo and
                the whole page follows it.
              </p>
            </div>
            <div className="lg:col-span-7 lg:col-start-6">
              <TintPicker />
            </div>
          </div>
          <dl className="gh-facts mt-14">
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="gh-section pt-0!">
          <div className="gh-prose mx-auto">{content}</div>
        </div>
      </article>
    </TintProvider>
  );
}
