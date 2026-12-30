'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import Fuse from 'fuse.js';
import { countries, getAllCities } from '@/data/travel';

interface SearchItem {
  name: string;
  description: string;
  href: string;
  /** "Country", or "City · Thailand". */
  kind: string;
}

const searchItems: SearchItem[] = [
  ...countries.map((c) => ({
    name: c.name,
    description: c.description,
    href: `/country/${c.slug}`,
    kind: 'Country',
  })),
  ...getAllCities().map((c) => ({
    name: c.name,
    description: c.description,
    href: `/city/${c.countrySlug}/${c.slug}`,
    kind: `City · ${c.country}`,
  })),
];

const fuse = new Fuse(searchItems, { keys: ['name', 'description', 'kind'], threshold: 0.3 });

/** Fuzzy search over every country and city, set as a gazetteer lookup under the masthead. */
export function SearchBar({ onClose }: { onClose: () => void }) {
  const [query, setQueryState] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const results = useMemo(
    () => (query.trim() === '' ? [] : fuse.search(query, { limit: 8 }).map((r) => r.item)),
    [query]
  );

  // Every query change resets the keyboard selection.
  const setQuery = (value: string) => {
    setQueryState(value);
    setSelectedIndex(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => Math.min(prev + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => Math.max(prev - 1, -1));
    } else if (e.key === 'Enter' && results.length > 0) {
      router.push(results[Math.max(selectedIndex, 0)].href);
      onClose();
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        type="search"
        className="far-search__input"
        placeholder="Look up a country or a city"
        aria-label="Search countries and cities"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={handleKeyDown}
      />
      {results.length > 0 && (
        <ul className="atlas-entry far-search__results">
          {results.map((item, i) => (
            <li key={item.href} data-active={i === selectedIndex || undefined}>
              <Link href={item.href} onClick={onClose}>
                {item.name}
              </Link>
              <span className="atlas-mono">{item.kind}</span>
            </li>
          ))}
        </ul>
      )}
      {query.trim() !== '' && results.length === 0 && (
        <p className="atlas-mono far-search__none" role="status">
          No place in the atlas matches &ldquo;{query}&rdquo;
        </p>
      )}
    </>
  );
}
