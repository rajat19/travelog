'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ThemeToggle } from '@/components/ThemeToggle';

const directions = [
  { href: '/lab/atlas', label: 'Field Atlas' },
  { href: '/lab/golden-hour', label: 'Golden Hour' },
  { href: '/lab/passport', label: 'Passport' },
  { href: '/lab/globe', label: 'Globe' },
];

/** Prototype chrome, not part of any direction: switch direction, toggle light/dark. */
export function LabBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Prototype switcher"
      className="relative z-50 flex h-10 items-center gap-1 bg-neutral px-3 text-xs text-neutral-content"
    >
      <Link href="/lab" className="mr-2 shrink-0 font-semibold uppercase tracking-widest">
        Lab <span className="opacity-60">#14</span>
      </Link>
      <div className="no-scrollbar flex flex-1 items-center gap-1 overflow-x-auto">
        {directions.map((d) => {
          const active = pathname.startsWith(d.href);
          return (
            <Link
              key={d.href}
              href={d.href}
              aria-current={active ? 'page' : undefined}
              className={`shrink-0 rounded-full px-3 py-1 whitespace-nowrap transition-colors ${
                active ? 'bg-primary text-primary-content' : 'opacity-70 hover:opacity-100'
              }`}
            >
              {d.label}
            </Link>
          );
        })}
      </div>
      <ThemeToggle />
    </nav>
  );
}
