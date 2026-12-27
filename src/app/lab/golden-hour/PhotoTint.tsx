'use client';

import Image from 'next/image';
import { createContext, useContext, useState, type CSSProperties, type ReactNode } from 'react';
import type { Palette } from './palette';

export interface Shot {
  /** Already base-path prefixed. */
  src: string;
  title: string;
  palette: Palette;
}

const TintContext = createContext<{
  shots: Shot[];
  index: number;
  pick: (index: number) => void;
} | null>(null);

/**
 * Tints everything inside with colours extracted (at build time) from one photo.
 * golden.css turns --photo-* into DaisyUI tokens, adapting their lightness to the sun.
 */
export function TintProvider({ shots, children }: { shots: Shot[]; children: ReactNode }) {
  const [index, pick] = useState(0);
  const { palette, src } = shots[index];
  const style = {
    '--photo-1': palette.hues[0],
    '--photo-2': palette.hues[1],
    '--photo-3': palette.hues[2],
    '--photo-shadow': palette.shadow,
    '--photo-light': palette.light,
    '--photo-url': `url("${src}")`,
  } as CSSProperties;

  return (
    <TintContext.Provider value={{ shots, index, pick }}>
      <div className="gh-tinted bg-base-100 text-base-content" style={style}>
        {children}
      </div>
    </TintContext.Provider>
  );
}

/** Pick a photo; the page takes its light. Doubles as the gallery. */
export function TintPicker() {
  const ctx = useContext(TintContext);
  if (!ctx) throw new Error('TintPicker must be used within TintProvider');
  const { shots, index, pick } = ctx;
  const { palette } = shots[index];
  const swatches = [...palette.hues, palette.shadow, palette.light];

  return (
    <div>
      <div className="gh-windows">
        {shots.map((shot, i) => (
          <button
            key={shot.src}
            type="button"
            className="gh-window"
            aria-pressed={i === index}
            aria-label={`Tint the page from the photo of ${shot.title}`}
            onClick={() => pick(i)}
          >
            <Image src={shot.src} alt="" width={640} height={640} />
            <span>{shot.title}</span>
          </button>
        ))}
      </div>
      <ul
        className="gh-swatches"
        aria-label={`Colours sampled from the photo of ${shots[index].title}`}
      >
        {swatches.map((colour, i) => (
          <li key={i} style={{ background: colour }}>
            <span>{colour}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
