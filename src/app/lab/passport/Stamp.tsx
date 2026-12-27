import { useId } from 'react';

/**
 * A rubber entry stamp. Four silhouettes, drawn in `currentColor` so the ink comes from a
 * DaisyUI token on the parent (text-primary / text-secondary / text-accent), then run
 * through the shared #pp-ink filter (see layout.tsx) for worn, uneven ink.
 */
export type StampShape = 'round' | 'rect' | 'oval' | 'hex';

interface StampProps {
  shape: StampShape;
  /** Top line, e.g. the country name. */
  name: string;
  /** Big centre line, e.g. "FEB 2026". */
  date: string;
  /** Two-letter code. */
  code: string;
  /** Bottom line, e.g. "ENTRY · 5 CITIES". */
  note: string;
  className?: string;
}

const frames: Record<StampShape, React.ReactNode> = {
  round: (
    <>
      <circle cx="100" cy="100" r="92" strokeWidth="5" />
      <circle cx="100" cy="100" r="82" strokeWidth="1.5" />
      <circle cx="100" cy="100" r="52" strokeWidth="1.5" />
    </>
  ),
  rect: (
    <>
      <rect x="8" y="32" width="184" height="136" rx="14" strokeWidth="5" />
      <rect x="17" y="41" width="166" height="118" rx="8" strokeWidth="1.5" />
    </>
  ),
  oval: (
    <>
      <ellipse cx="100" cy="100" rx="94" ry="66" strokeWidth="5" />
      <ellipse cx="100" cy="100" rx="85" ry="57" strokeWidth="1.5" />
    </>
  ),
  hex: (
    <>
      <path d="M100,8 L180,54 V146 L100,192 L20,146 V54 Z" strokeWidth="5" />
      <path d="M100,20 L170,60 V140 L100,180 L30,140 V60 Z" strokeWidth="1.5" />
    </>
  ),
};

export function Stamp({ shape, name, date, code, note, className }: StampProps) {
  const label = `${name}, ${date}, ${note.toLowerCase()}`;
  const id = useId();
  // Long lines would overflow the frame: squeeze them to fit (never stretch short ones).
  const fit = (text: string, max: number, perChar: number) =>
    text.length * perChar > max
      ? { textLength: max, lengthAdjust: 'spacingAndGlyphs' as const }
      : {};

  return (
    <svg
      viewBox="0 0 200 200"
      className={`pp-stamp ${className ?? ''}`}
      role="img"
      aria-label={label}
    >
      <g filter="url(#pp-ink)" fill="none" stroke="currentColor">
        {frames[shape]}
        <g fill="currentColor" stroke="none" textAnchor="middle">
          {shape === 'round' ? (
            <>
              <path id={`${id}-top`} d="M100,100 m-66,0 a66,66 0 1,1 132,0" fill="none" />
              <path id={`${id}-low`} d="M100,100 m-70,0 a70,70 0 0,0 140,0" fill="none" />
              <text className="pp-stamp__name">
                <textPath href={`#${id}-top`} startOffset="50%">
                  {name}
                </textPath>
              </text>
              <text className="pp-stamp__note">
                <textPath href={`#${id}-low`} startOffset="50%">
                  {note}
                </textPath>
              </text>
              <text x="100" y="96" className="pp-stamp__date">
                {date}
              </text>
              <text x="100" y="124" className="pp-stamp__code">
                {code}
              </text>
            </>
          ) : (
            <>
              <text
                x="100"
                y={shape === 'hex' ? 74 : 72}
                className="pp-stamp__name"
                {...fit(name, shape === 'hex' ? 112 : 150, 11.5)}
              >
                {name}
              </text>
              <text x="100" y="110" className="pp-stamp__date pp-stamp__date--lg">
                {date}
              </text>
              <text
                x="100"
                y={shape === 'hex' ? 136 : 138}
                className="pp-stamp__note"
                {...fit(note, shape === 'hex' ? 112 : 150, 8.5)}
              >
                {note}
              </text>
              {shape !== 'oval' && (
                <text
                  x="100"
                  y={shape === 'hex' ? 160 : 154}
                  className="pp-stamp__code pp-stamp__code--sm"
                >
                  ✈ {code}
                </text>
              )}
            </>
          )}
        </g>
      </g>
    </svg>
  );
}
