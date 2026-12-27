import { Fraunces, IBM_Plex_Mono, Newsreader } from 'next/font/google';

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

/** Class names that expose the Atlas font variables (shared with the globe study). */
export const atlasFonts = `${display.variable} ${body.variable} ${mono.variable}`;
