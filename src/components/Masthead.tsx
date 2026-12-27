'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { SearchBar } from './SearchBar';
import { ThemeToggle } from './ThemeToggle';
import { TransitionLink } from './TransitionLink';

// Each links to the home page section whose id is the name in kebab case.
const sections = ['Places', 'Passport stamps', 'Journey', 'Gazetteer'];

/** The site header: wordmark, the atlas's sections, then search and the day/night switch. */
export function Masthead({ note }: { note: string }) {
  const pathname = usePathname();
  // Remember which page search was opened on, so it closes by itself after a navigation.
  const [searchingOn, setSearchingOn] = useState<string | null>(null);
  const searching = searchingOn === pathname;

  return (
    <header className="atlas-masthead far-masthead">
      <TransitionLink href="/" className="atlas-display far-wordmark">
        Travelog
      </TransitionLink>
      <p className="atlas-mono far-masthead__note">{note}</p>
      <nav className="atlas-mono" aria-label="Sections of the atlas">
        {sections.map((section) => (
          <Link key={section} href={`/#${section.toLowerCase().replace(' ', '-')}`}>
            {section}
          </Link>
        ))}
      </nav>
      <div className="far-tools atlas-mono" role="group" aria-label="Search and theme">
        <button
          type="button"
          aria-expanded={searching}
          aria-controls="site-search"
          onClick={() => setSearchingOn(searching ? null : pathname)}
        >
          Search
        </button>
        <ThemeToggle />
      </div>
      {searching && (
        <div id="site-search" className="far-search">
          <SearchBar onClose={() => setSearchingOn(null)} />
        </div>
      )}
    </header>
  );
}
