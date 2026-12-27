import Link from 'next/link';
import { Fraunces, IBM_Plex_Mono, Newsreader } from 'next/font/google';
import { getTravelStats } from '@/data/travel';
import { TransitionLink } from '../_shared/TransitionLink';
import './atlas.css';

const display = Fraunces({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  axes: ['opsz', 'SOFT', 'WONK'],
  variable: '--font-atlas-display',
  display: 'swap',
});
const body = Newsreader({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  variable: '--font-atlas-body',
  display: 'swap',
});
const mono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-atlas-mono',
  display: 'swap',
});

export default function AtlasLayout({ children }: { children: React.ReactNode }) {
  const stats = getTravelStats();
  return (
    <div
      data-dir="atlas"
      className={`${display.variable} ${body.variable} ${mono.variable} min-h-screen bg-base-100 text-base-content`}
    >
      <header className="atlas-masthead mx-auto flex max-w-[92rem] items-baseline justify-between gap-6 px-5 pt-6 pb-4 md:px-10">
        <TransitionLink href="/lab/atlas" className="atlas-display text-2xl md:text-3xl">
          Travelog
        </TransitionLink>
        <p className="atlas-mono hidden text-base-content/60 md:block">
          A field atlas · Vol. I · {stats.countries} countries · {stats.cities} cities
        </p>
        <nav className="atlas-mono flex gap-5">
          <Link href="/lab/atlas#plates">Plates</Link>
          <Link href="/lab/atlas#gazetteer">Gazetteer</Link>
        </nav>
      </header>
      {children}
      <footer className="atlas-mono mx-auto flex max-w-[92rem] flex-wrap justify-between gap-3 border-t border-base-content/30 px-5 py-8 text-base-content/60 md:px-10">
        <span>Set in Fraunces, Newsreader &amp; IBM Plex Mono</span>
        <span>Orthographic projection · Natural Earth 1:110m</span>
        <span>Drawn at build time, no tiles</span>
      </footer>
    </div>
  );
}
