import Link from 'next/link';

const directions = [
  {
    href: '/lab/atlas',
    name: 'Field Atlas',
    pitch: 'Cartographic and editorial. Paper, contour lines, an ink globe with amber routes.',
  },
  {
    href: '/lab/golden-hour',
    name: 'Golden Hour, literally',
    pitch: 'The palette follows the real sun; each city is tinted by its own cover photo.',
  },
  {
    href: '/lab/passport',
    name: 'Passport and Paper',
    pitch: 'Stamps, boarding passes, postcards that flip, ticket stubs for dates.',
  },
  {
    href: '/lab/globe',
    name: 'One globe, every page',
    pitch:
      'A live ink globe that follows you from page to page, unrolls into a map and replays the journey.',
  },
];

export default function LabIndex() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <p className="text-sm font-semibold uppercase tracking-widest text-primary">Issue #14</p>
      <h1 className="mt-2 text-4xl font-bold">Three visual directions, one globe</h1>
      <p className="mt-3 text-base-content/70">
        Working prototypes, each with a homepage and a Bangkok city page on real content. Use the
        bar above to switch direction and to flip light and dark.
      </p>
      <ul className="mt-10 divide-y divide-base-300 border-y border-base-300">
        {directions.map((d, i) => (
          <li key={d.href}>
            <Link href={d.href} className="group flex items-baseline gap-6 py-6">
              <span className="font-mono text-sm text-base-content/50">0{i + 1}</span>
              <span className="flex-1">
                <span className="block text-2xl font-semibold group-hover:text-primary">
                  {d.name}
                </span>
                <span className="mt-1 block text-base-content/70">{d.pitch}</span>
              </span>
              <span className="flex gap-4 text-sm text-base-content/60">
                <span>Home</span>
                <span aria-hidden="true">→</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
