import Link from 'next/link';
import { Big_Shoulders, Caveat, Courier_Prime, Special_Elite } from 'next/font/google';
import { TransitionLink } from '../_shared/TransitionLink';
import './passport.css';

const display = Big_Shoulders({
  subsets: ['latin'],
  variable: '--font-pp-display',
  display: 'swap',
  adjustFontFallback: false, // next/font has no fallback metrics for this family
});
const typewriter = Special_Elite({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-pp-type',
  display: 'swap',
});
const hand = Caveat({ subsets: ['latin'], variable: '--font-pp-hand', display: 'swap' });
const mono = Courier_Prime({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-pp-mono',
  display: 'swap',
});

export default function PassportLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      data-dir="passport"
      className={`${display.variable} ${typewriter.variable} ${hand.variable} ${mono.variable} min-h-screen bg-base-100 text-base-content`}
    >
      {/* One worn-ink filter shared by every rubber stamp on the page. */}
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <filter id="pp-ink" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.04"
            numOctaves="2"
            seed="3"
            result="warp"
          />
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="3" result="wobbly" />
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.9"
            numOctaves="2"
            seed="8"
            result="grain"
          />
          <feColorMatrix
            in="grain"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.6 2.05"
            result="wear"
          />
          <feComposite in="wobbly" in2="wear" operator="in" />
        </filter>
      </svg>
      <header className="pp-masthead">
        <TransitionLink href="/lab/passport" className="pp-wordmark">
          Travelog
        </TransitionLink>
        <span className="pp-type hidden sm:inline">Passport · Passeport · Pasaporte</span>
        <nav className="pp-type">
          <Link href="/lab/passport#visas">Visas</Link>
          <Link href="/lab/passport#passes">Trips</Link>
          <Link href="/lab/passport#postcards">Postcards</Link>
        </nav>
      </header>
      {children}
      <footer className="pp-footer pp-type">
        <span>This passport contains 32 pages. Keep it somewhere dry.</span>
        <span>Set in Big Shoulders, Special Elite, Courier Prime &amp; Caveat</span>
      </footer>
    </div>
  );
}
