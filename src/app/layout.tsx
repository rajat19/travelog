import type { Metadata } from 'next';
import { Caveat, Fraunces, IBM_Plex_Mono, Noto_Serif_Thai, Source_Serif_4 } from 'next/font/google';
import './globals.css';
import { GlobeDock, type DockCountry, type DockPlace } from '@/components/GlobeDock';
import { Masthead } from '@/components/Masthead';
import { ThemeProvider } from '@/components/ThemeProvider';
import { TransitionSettler } from '@/components/TransitionLink';
import { countries, getTravelStats } from '@/data/travel';
import { withBasePath } from '@/lib/assets';
import { cityHref, cityId, citiesByVisit } from '@/lib/atlas';
import { formatVisit } from '@/lib/format';

// Display: Fraunces, drawn straight (SOFT 0, WONK 0 in atlas.css).
const display = Fraunces({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  axes: ['opsz', 'SOFT', 'WONK'],
  variable: '--font-atlas-display',
  display: 'swap',
});
// Text. The Vietnamese subset matters: without it "Phố Cổ" drops to a system font mid-word.
const body = Source_Serif_4({
  subsets: ['latin', 'vietnamese'],
  style: ['normal', 'italic'],
  variable: '--font-atlas-body',
  display: 'swap',
});
// Labels, coordinates, captions.
const mono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-atlas-mono',
  display: 'swap',
});
// Thai place names, and the handwriting of margin notes and postcard backs.
const thai = Noto_Serif_Thai({ subsets: ['thai'], variable: '--font-far-thai', display: 'swap' });
const hand = Caveat({ subsets: ['latin'], variable: '--font-far-hand', display: 'swap' });

export const metadata: Metadata = {
  title: 'Travelog — A Field Atlas',
  description:
    'A personal field atlas: every country and city visited, drawn in ink and corrected against the photographs.',
  keywords: ['travel', 'blog', 'photography', 'atlas'],
  authors: [{ name: 'Rajat' }],
  icons: {
    icon: [{ url: withBasePath('/travelog-icon.svg'), type: 'image/svg+xml' }],
    shortcut: [{ url: withBasePath('/travelog-icon.svg'), type: 'image/svg+xml' }],
    apple: [{ url: withBasePath('/apple-icon.svg'), type: 'image/svg+xml' }],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const stats = getTravelStats();
  const places: DockPlace[] = citiesByVisit.map((city) => ({
    id: cityId(city),
    name: city.name,
    coordinates: city.coordinates,
    country: city.country,
    date: formatVisit(city.visitDate),
    href: cityHref(city),
  }));
  const dockCountries: DockCountry[] = countries.map(({ slug, code, coordinates }) => ({
    slug,
    code,
    coordinates,
  }));

  return (
    <html lang="en" data-theme="golden-hour-light" suppressHydrationWarning>
      <body
        className={`${display.variable} ${body.variable} ${mono.variable} ${thai.variable} ${hand.variable} antialiased`}
      >
        <ThemeProvider>
          <div className="far-root min-h-screen bg-base-100 text-base-content">
            {/* Worn, uneven ink for every rubber stamp. */}
            <svg width="0" height="0" className="absolute" aria-hidden="true">
              <filter id="far-ink" x="-5%" y="-5%" width="110%" height="110%">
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

            <Masthead
              note={`A field atlas · ${stats.countries} countries · ${stats.cities} cities`}
            />
            {/* The one globe: it moves into whichever [data-globe-slot] the page renders. */}
            <GlobeDock places={places} countries={dockCountries} />
            <TransitionSettler />
            <main>{children}</main>

            <footer className="atlas-mono far-footer">
              <span>Travelog · a field atlas of everywhere I&rsquo;ve stood</span>
              <span>Coastlines: Natural Earth 1:110m</span>
            </footer>
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
