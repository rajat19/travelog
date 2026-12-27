/**
 * Topographic contour lines: three families of concentric rings ("hills") warped by one
 * smooth noise field. A smooth warp cannot make rings cross, so they read as real contours.
 * Crisp vector strokes, ~40 elements, inherits `currentColor`.
 */
const hills = [
  { cx: 300, cy: 300, rings: 14, step: 36 },
  { cx: 1300, cy: 650, rings: 11, step: 35 },
  { cx: 1050, cy: 120, rings: 5, step: 32 },
];

export function Contours({ seed, className }: { seed: number; className?: string }) {
  const id = `contours-${seed}`;
  return (
    <svg
      className={className}
      aria-hidden="true"
      viewBox="0 0 1600 1000"
      preserveAspectRatio="xMidYMid slice"
    >
      <filter id={id} filterUnits="userSpaceOnUse" x="0" y="0" width="1600" height="1000">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.0028 0.0036"
          numOctaves="2"
          seed={seed}
        />
        <feDisplacementMap
          in="SourceGraphic"
          scale="260"
          xChannelSelector="R"
          yChannelSelector="G"
        />
      </filter>
      <g filter={`url(#${id})`} fill="none" stroke="currentColor" strokeWidth="1.2">
        {hills.flatMap((hill, h) =>
          Array.from({ length: hill.rings }, (_, i) => (
            <circle
              key={`${h}-${i}`}
              cx={hill.cx}
              cy={hill.cy}
              r={18 + i * hill.step}
              // Every fifth line is an index contour, drawn heavier, as on a survey sheet.
              strokeWidth={i % 5 === 4 ? 2.2 : undefined}
            />
          ))
        )}
      </g>
    </svg>
  );
}
