import 'server-only';

import { cache } from 'react';
import fs from 'node:fs/promises';
import path from 'node:path';
import { compileMDX } from 'next-mdx-remote/rsc';
import rehypeSlug from 'rehype-slug';
import remarkGfm from 'remark-gfm';
import { countries, getAllCities, getCityBySlug, getCountryBySlug, type City } from '@/data/travel';
import type { TravelContentFrontmatter } from '@/lib/content';
import { blocks } from './blocks';

/** The one city every direction prototypes with: its photos are real, not placeholders. */
export const bangkok = getCityBySlug('thailand', 'bangkok')!;
export const thailand = getCountryBySlug('thailand')!;

/**
 * cover.png and wat-arun.png are the same file, so the distinct set is three photos.
 * `note` is a sentence lifted verbatim from bangkok.mdx (the postcard backs use it); in a
 * real build it would be a per-photo caption field in the content model (#12).
 */
export const bangkokPhotos = [
  {
    src: bangkok.coverImage,
    title: 'Wat Arun',
    note: 'Its porcelain-encrusted spire catches the light at golden hour in a way that no photograph can truly capture.',
  },
  {
    src: '/images/thailand/bangkok/street-food.png',
    title: 'Yaowarat Road',
    note: 'Wok flames shoot skyward, vendors plate up pad thai in seconds, and the aroma of sizzling garlic and chili fills the air.',
  },
  {
    src: '/images/thailand/bangkok/grand-palace.png',
    title: 'The Grand Palace',
    note: 'The Grand Palace complex houses the revered Emerald Buddha, a figure carved from a single block of jade and draped in seasonal gold garments.',
  },
];

/** Same source file the real city page reads, compiled with the lab's restylable blocks. */
export const loadBangkok = cache(async () => {
  const file = path.join(process.cwd(), 'src/content/countries/thailand/cities/bangkok.mdx');
  const source = await fs.readFile(file, 'utf8');
  const { content, frontmatter } = await compileMDX<TravelContentFrontmatter>({
    source,
    components: blocks,
    options: {
      parseFrontmatter: true,
      mdxOptions: { remarkPlugins: [remarkGfm], rehypePlugins: [rehypeSlug] },
    },
  });
  return { content, frontmatter };
});

/** Every city in the order it was visited (ties keep data order). */
export function citiesByVisit(): City[] {
  return [...getAllCities()].sort((a, b) => a.visitDate.localeCompare(b.visitDate));
}

/** Earliest visit per country slug, e.g. { thailand: '2023-03' }. */
export function firstVisits(): Record<string, string> {
  return Object.fromEntries(
    countries.map((c) => [
      c.slug,
      c.cities.map((city) => city.visitDate).sort((a, b) => a.localeCompare(b))[0],
    ])
  );
}

/** "2026-02" -> "Feb 2026" (the -01 suffix avoids timezone drift, see AGENTS.md). */
export function formatVisit(visitDate: string, month: 'short' | 'long' = 'short') {
  return new Date(`${visitDate}-01`).toLocaleDateString('en-US', { month, year: 'numeric' });
}

/** [13.7563, 100.5018] -> ["13.7563° N", "100.5018° E"] */
export function formatCoords([lat, lng]: [number, number], digits = 4): [string, string] {
  return [
    `${Math.abs(lat).toFixed(digits)}° ${lat >= 0 ? 'N' : 'S'}`,
    `${Math.abs(lng).toFixed(digits)}° ${lng >= 0 ? 'E' : 'W'}`,
  ];
}
