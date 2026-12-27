import Image from 'next/image';
import { withBasePath } from '@/lib/assets';
import {
  bangkok,
  bangkokPhotos,
  citiesByVisit,
  firstVisits,
  formatCoords,
  formatVisit,
  loadBangkok,
  thailand,
} from '../../_shared/content';
import { TransitionLink } from '../../_shared/TransitionLink';
import { BoardingPass, airportCode } from '../BoardingPass';
import { Postcard } from '../Postcard';
import { Stamp } from '../Stamp';

export const metadata = { title: 'Bangkok — Passport and Paper (lab)' };

export default async function PassportBangkok() {
  const { content, frontmatter: fm } = await loadBangkok();
  const visits = citiesByVisit();
  const from = visits[visits.findIndex((c) => c.slug === bangkok.slug) - 1];
  const flight = `TL ${bangkok.visitDate.slice(5)}${bangkok.visitDate.slice(2, 4)}`;
  const fields = (
    [
      ['Date', formatVisit(bangkok.visitDate)],
      ['Stay', fm.idealDuration],
      ['Season', fm.bestTimeToVisit],
      ['Class', fm.budgetLevel],
      ['Fare / day', fm.dailyBudget],
      ['Tongue', fm.language],
      ['Tender', fm.currency],
      ['Clock', fm.timezone],
    ] as [string, string | undefined][]
  ).filter((field): field is [string, string] => Boolean(field[1]));

  return (
    <article>
      {/* ===== Trip file cover ===== */}
      <header className="pp-city-hero">
        <div>
          <TransitionLink href="/lab/passport" className="pp-back pp-type">
            <span aria-hidden="true">←</span> Back to the drawer
          </TransitionLink>
          <p className="pp-type mt-8 text-base-content/70">
            Trip file · {thailand.name} · {formatCoords(bangkok.coordinates, 2).join(' ')}
          </p>
          <h1 className="pp-title pp-title--city mt-3">{bangkok.name}</h1>
          <p className="mt-3 text-2xl text-base-content/60 md:text-3xl" lang="th">
            {bangkok.nativeName}
          </p>
          <p className="pp-lead mt-6">{fm.description ?? bangkok.description}</p>
          {fm.tags && (
            <ul className="pp-tags mt-6">
              {fm.tags.map((tag) => (
                <li key={tag}>{tag}</li>
              ))}
            </ul>
          )}
        </div>
        <div className="pp-polaroid pp-paper" style={{ viewTransitionName: 'lab-hero' }}>
          <span className="pp-tape" aria-hidden="true" />
          <Image
            src={withBasePath(bangkok.coverImage)}
            alt="Wat Arun at sunset across the Chao Phraya River"
            width={640}
            height={640}
            priority
          />
          <p className="pp-hand">Wat Arun, golden hour</p>
          <Stamp
            shape="round"
            name="THAILAND"
            date={formatVisit(firstVisits().thailand).toUpperCase()}
            code="TH"
            note="ARRIVED"
            className="pp-polaroid__stamp text-secondary"
          />
        </div>
      </header>

      {/* ===== The frontmatter, printed as the boarding pass ===== */}
      <section className="pp-section" aria-label="Trip facts">
        <BoardingPass
          className="pp-pass--feature"
          from={from}
          to={bangkok}
          flight={flight}
          fields={fields}
          stub={[
            ...(fm.lastVisited ? ['Last seen', fm.lastVisited] : []),
            ...(fm.rating ? [`Rated ${fm.rating} / 5`] : []),
            ...(fm.vibe ? [fm.vibe] : []),
          ]}
        />
      </section>

      {/* ===== The journal page ===== */}
      <div className="pp-section pt-0!">
        <div className="pp-sheet pp-paper">
          <div className="pp-prose">{content}</div>
        </div>
      </div>

      {/* ===== Postcards ===== */}
      <section className="pp-section" aria-label="Postcards from Bangkok">
        <div className="pp-section__head">
          <h2 className="pp-h2">Postcards, never sent</h2>
          <p className="pp-type">Turn one over</p>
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
    </article>
  );
}
