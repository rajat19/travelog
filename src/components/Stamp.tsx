import { useId } from 'react';

/**
 * A rubber entry stamp: mono capitals in one of three inks (set with text-accent /
 * text-secondary / text-base-content on the parent), worn by the shared #far-ink filter in
 * the root layout.
 */
export type StampShape = 'round' | 'rect' | 'oval' | 'hex';

interface StampProps {
  shape: StampShape;
  name: string;
  /** e.g. "MAR 2023" */
  date: string;
  code: string;
  /** e.g. "ENTRY · 5 PLACES" */
  note: string;
  /** The country's flag emoji, printed beside the name inside the frame. */
  flag?: string;
  className?: string;
}

const frames: Record<StampShape, React.ReactNode> = {
  round: (
    <>
      <circle cx="100" cy="100" r="92" strokeWidth="4" />
      <circle cx="100" cy="100" r="83" strokeWidth="1.2" />
      <circle cx="100" cy="100" r="52" strokeWidth="1.2" />
    </>
  ),
  rect: (
    <>
      <rect x="8" y="34" width="184" height="132" rx="6" strokeWidth="4" />
      <rect x="16" y="42" width="168" height="116" rx="2" strokeWidth="1.2" />
    </>
  ),
  oval: (
    <>
      <ellipse cx="100" cy="100" rx="94" ry="64" strokeWidth="4" />
      <ellipse cx="100" cy="100" rx="86" ry="56" strokeWidth="1.2" />
    </>
  ),
  hex: (
    <>
      <path d="M100,8 L180,54 V146 L100,192 L20,146 V54 Z" strokeWidth="4" />
      <path d="M100,19 L171,60 V140 L100,181 L29,140 V60 Z" strokeWidth="1.2" />
    </>
  ),
};

/** Width kept for the flag and the gap after it, in viewBox units. */
const FLAG = 23;

export function Stamp({ shape, name, date, code, note, flag, className }: StampProps) {
  const id = useId();
  // Long lines are squeezed to fit the frame, never stretched.
  const fit = (text: string, max: number, perChar: number) =>
    text.length * perChar > max
      ? { textLength: max, lengthAdjust: 'spacingAndGlyphs' as const }
      : {};
  const inner = shape === 'hex' ? 124 : 148;
  // The flag sits left of the name and the pair is centred; the name gives up the flag's width.
  const nameMax = inner - (flag ? FLAG : 0);
  const nameWidth = Math.min(name.length * 12.5, nameMax);
  const nameLeft = 100 - (nameWidth + (flag ? FLAG : 0)) / 2 + (flag ? FLAG : 0);

  return (
    <svg
      viewBox="0 0 200 200"
      className={`far-stamp ${className ?? ''}`}
      role="img"
      aria-label={`${name}, ${date}, ${note.toLowerCase()}`}
    >
      <g filter="url(#far-ink)" fill="none" stroke="currentColor">
        {frames[shape]}
        <g fill="currentColor" stroke="none" textAnchor="middle">
          {shape === 'round' ? (
            <>
              <path id={`${id}-top`} d="M100,100 m-66,0 a66,66 0 1,1 132,0" fill="none" />
              <path id={`${id}-low`} d="M100,100 m-71,0 a71,71 0 0,0 142,0" fill="none" />
              <text className="far-stamp__name">
                <textPath href={`#${id}-top`} startOffset="50%">
                  {flag && <tspan className="far-stamp__flag">{flag} </tspan>}
                  {name}
                </textPath>
              </text>
              <text className="far-stamp__note">
                <textPath href={`#${id}-low`} startOffset="50%">
                  {note}
                </textPath>
              </text>
              <text x="100" y="96" className="far-stamp__date">
                {date}
              </text>
              <text x="100" y="122" className="far-stamp__code">
                {code}
              </text>
            </>
          ) : (
            <>
              {flag && (
                <text x={nameLeft - FLAG} y="74" textAnchor="start" className="far-stamp__flag">
                  {flag}
                </text>
              )}
              <text
                x={nameLeft + nameWidth / 2}
                y="74"
                className="far-stamp__name"
                {...fit(name, nameMax, 12.5)}
              >
                {name}
              </text>
              <text x="100" y="109" className="far-stamp__date far-stamp__date--lg">
                {date}
              </text>
              <text x="100" y="136" className="far-stamp__note" {...fit(note, inner, 8.4)}>
                {note}
              </text>
            </>
          )}
        </g>
      </g>
    </svg>
  );
}
