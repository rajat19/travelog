import Link from 'next/link';
import { Bricolage_Grotesque } from 'next/font/google';
import { TransitionLink } from '../_shared/TransitionLink';
import { SunProvider } from './SunProvider';
import './golden.css';

const display = Bricolage_Grotesque({
  subsets: ['latin'],
  axes: ['opsz', 'wdth'],
  variable: '--font-gh-display',
  display: 'swap',
});

export default function GoldenHourLayout({ children }: { children: React.ReactNode }) {
  return (
    <SunProvider
      className={`${display.variable} relative min-h-screen bg-base-100 text-base-content`}
    >
      <header className="gh-masthead">
        <TransitionLink href="/lab/golden-hour" className="gh-wordmark">
          Travelog
        </TransitionLink>
        <nav>
          <Link href="/lab/golden-hour#elsewhere">Elsewhere</Link>
          <Link href="/lab/golden-hour#featured">Bangkok</Link>
        </nav>
      </header>
      {children}
      <footer className="gh-footer">
        <span>Lit by your sun. No two visits look the same.</span>
        <span>Palette: 11 keyframes across 24 hours, interpolated in OKLCH</span>
      </footer>
    </SunProvider>
  );
}
