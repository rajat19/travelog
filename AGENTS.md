# AGENTS.md — Guidelines for AI Coding Assistants

> This file describes the architecture, conventions, and workflows of the
> **Travelog** repository so that AI assistants (Claude, Copilot, Gemini, etc.)
> can contribute changes accurately and consistently.

---

## 1. Project Overview

Travelog is a **personal travel blog** built as a statically-exported Next.js
site and deployed to **GitHub Pages**. The site features:

- An interactive **3D globe** (react-globe.gl) on the homepage with markers for
  every visited city
- Per-**country** pages listing cities
- Per-**city** pages with MDX narrative content and photo galleries
- A custom **"Golden Hour"** color theme (light/dark) powered by DaisyUI v5
- Fuzzy **search** across all destinations (fuse.js)
- **Framer Motion** page transitions and micro-animations

---

## 2. Tech Stack

| Layer          | Technology                                         |
| -------------- | -------------------------------------------------- |
| Framework      | **Next.js 16** (App Router, `output: 'export'`)    |
| Language       | **TypeScript** (strict)                             |
| Styling        | **Tailwind CSS v4** + **DaisyUI v5**                |
| Content        | **MDX** via `next-mdx-remote/rsc` (server-side)    |
| Globe          | `react-globe.gl` (dynamic import, client-only)     |
| Animations     | `framer-motion`                                    |
| Search         | `fuse.js`                                          |
| Icons          | `lucide-react`                                     |
| Fonts          | Google Fonts — **Inter** (body), **Playfair Display** (headings) |
| Deployment     | GitHub Actions → GitHub Pages (static `out/` dir)  |

---

## 3. Directory Structure

```
travelog/
├── .github/workflows/deploy.yml   # CI: build → deploy to GitHub Pages
├── skills/                        # AI skill files (see §6)
│   ├── add_country.md             # Step-by-step guide: adding a new country
│   └── add_city.md                # Step-by-step guide: adding a new city
├── scripts/
│   ├── content.mjs                # Reads + validates src/content, writes travel.generated.json
│   └── content.check.mjs          # `npm run check:content`: proves validation rejects bad files
├── public/
│   ├── images/                    # Static images: /images/<country>/<city>/
│   └── ne_110m_admin_0_countries.geojson  # Globe country polygons
├── src/
│   ├── app/                       # Next.js App Router pages
│   │   ├── layout.tsx             # Root layout (fonts, ThemeProvider, Header/Footer)
│   │   ├── page.tsx               # Home page (Hero, Globe, Stats, Cards)
│   │   ├── globals.css            # Tailwind imports, DaisyUI themes, MDX prose styles
│   │   ├── country/[slug]/page.tsx
│   │   └── city/[country]/[slug]/page.tsx
│   ├── components/                # React components (see §4)
│   ├── content/                   # Single source of truth: data (frontmatter) + narrative
│   │   ├── countries/
│   │   │   └── <country-slug>/
│   │   │       ├── index.mdx              # Country data + intro
│   │   │       └── cities/<city-slug>.mdx  # City data + narrative
│   │   └── trips/<yyyy-mm>-<slug>.mdx     # Ordered legs of one trip
│   ├── data/
│   │   ├── travel.ts              # Types + helpers over the generated JSON (no data here)
│   │   └── travel.generated.json  # Gitignored, written by scripts/content.mjs
│   └── lib/
│       ├── assets.ts              # withBasePath() for GitHub Pages prefix
│       └── content.tsx            # MDX loading via next-mdx-remote/rsc
├── mdx-components.tsx             # Required MDX component overrides (Next.js)
├── next.config.ts                 # Static export, MDX, basePath config
├── tsconfig.json
├── .prettierrc
└── eslint.config.mjs
```

---

## 4. Key Components

| Component            | Type           | Purpose                                           |
| -------------------- | -------------- | ------------------------------------------------- |
| `ThemeProvider`       | Client         | React context for light/dark theme; persists to localStorage |
| `ThemeToggle`         | Client         | Sun/Moon toggle button; uses `mounted` guard to avoid hydration mismatch |
| `Header`             | Client         | Sticky nav with mobile hamburger, search toggle, theme toggle |
| `Footer`             | Server(ish)    | Static footer content                             |
| `GlobeVisualization` | Client         | 3D globe with country polygons + city markers; dynamic import for SSR safety |
| `HeroSection`        | Client         | Animated hero with travel taglines                |
| `TravelStats`        | Client         | Animated counters (countries, cities, photos)     |
| `CountryCard`        | Client         | Card with cover image + description for country grid |
| `CityCard`           | Client         | Card with cover image + description for city grid |
| `CityContent`        | **Server**     | Async component that loads + renders city MDX      |
| `CountryContent`     | **Server**     | Async component that loads + renders country MDX   |
| `PhotoGrid`          | Client         | Masonry-style gallery with lightbox                |
| `SearchBar`          | Client         | Fuse.js fuzzy search across all cities             |
| `BrandMark`          | Server         | SVG logo / branding element                        |

### Hydration Safety

Client components that depend on browser state (theme, window size) **must**
use a `mounted` guard built on `useSyncExternalStore`:

```tsx
const subscribe = () => () => {}; // module scope

const mounted = useSyncExternalStore(
  subscribe,
  () => true, // client
  () => false // server render + hydration
);
if (!mounted) return <PlaceholderSkeleton />;
```

This prevents the server-rendered HTML from differing from the first client
render (Next.js hydration mismatch errors). `ThemeToggle` is the canonical
example.

Do **not** write `useEffect(() => setMounted(true), [])`: ESLint rejects it
(`react-hooks/set-state-in-effect`). The same goes for copying browser state
into React state from an effect — read it with `useSyncExternalStore` and a
server snapshot instead (`ThemeProvider` does this for the theme saved in
`localStorage`), or derive it during render (`SearchBar` results).

---

## 5. Content Architecture

### 5.1 Single Source of Truth — `src/content`

All country, city and trip data lives in **MDX frontmatter** under
`src/content`. Slugs come from file and folder names; a country's cities are the
files in its `cities/` folder. **Adding a city is one MDX file plus its images.**

`scripts/content.mjs` reads the folder, validates it and writes the gitignored
`src/data/travel.generated.json`. It runs automatically before `npm run dev` and
`npm run build`; after editing frontmatter while the dev
server is running, run `npm run content` to refresh it.

`src/data/travel.ts` holds **no data**. It types that JSON and exports what
components import (server and client alike):

```ts
export interface Country {
  slug: string;          // Folder name, e.g. "thailand"
  name: string;          // Frontmatter `title`
  nativeName?: string;
  code: string;          // ISO 3166-1 alpha-2 (used by globe)
  coordinates: [number, number]; // [lat, lng]
  coverImage: string;    // Path under public/ or https URL
  description: string;
  cities: City[];        // Latest visit first
}

export interface City {
  slug: string;          // File name, e.g. "bangkok"
  name: string;          // Frontmatter `title`
  nativeName?: string;
  country: string;       // Display name of parent country (derived)
  countrySlug: string;   // Parent folder name (derived)
  coordinates: [number, number];
  coverImage: string;
  description: string;
  visitDate: string;     // "YYYY-MM", start of the latest visit (derived)
  visits: Visit[];       // { from, to }, oldest first
  gallery: string[];
}
```

Exports: `countries` (latest visit first), `trips`, `getAllCities()`,
`getCountryBySlug()`, `getCityBySlug()`, `getVisitedCountryCodes()`,
`getTravelStats()`.

**Validation.** The build stops, naming the file and the reason, on: a missing
required key, a local image path that does not exist under `public/`, a
malformed date or a visit that ends before it starts, bad coordinates, an
unknown city in a trip, a trip leg whose dates match none of that city's
`visits`, and the retired keys `lastVisited` / `visitDate` / `travelMonth`.
`npm run check:content` proves these checks fire.

### 5.2 MDX Content — `src/content/countries/`

Narrative travel writing lives in `.mdx` files:

```
src/content/countries/
├── thailand/
│   ├── index.mdx                  # Country overview
│   └── cities/
│       ├── bangkok.mdx
│       ├── chiang-rai.mdx
│       ├── chiang-mai.mdx
│       ├── phuket.mdx
│       └── pattaya.mdx
├── vietnam/
│   ├── index.mdx
│   └── cities/
│       ├── da-nang.mdx
│       └── ho-chi-minh.mdx
└── ...
```

**City frontmatter** carries the data keys first, then the display keys used by
the `TripInfoBar` and `RatingBadge` UI components:

```mdx
---
title: Bangkok
description: A city of contrasts where gilded temples stand beside neon-lit skyscrapers.
nativeName: "กรุงเทพมหานคร"        # optional
coordinates: [13.7563, 100.5018]  # [lat, lng]
coverImage: "/images/thailand/bangkok/cover.png"
gallery:
  - "/images/thailand/bangkok/wat-arun.png"
visits:                           # one entry per visit, quoted "YYYY-MM" or "YYYY-MM-DD"
  - { from: "2026-02", to: "2026-02" }
idealDuration: "3-5 days"
rating: 4.8
vibe: "Chaotic & Electric"
budgetLevel: "budget-friendly"
tags:
  - temples
  - street-food
---

## The City of Angels

Bangkok, or Krung Thep Maha Nakhon, ...

<Tip title="Transit Secret">
Use the BTS Skytrain instead of taxis!
</Tip>
```

**Country frontmatter** (`index.mdx`) carries `title`, `description`,
`nativeName` (optional), `code`, `coordinates`, `coverImage`, then the display
keys (`region`, `capital`, `bestMonths`, `visaInfo`, `tripsCount`, `totalDays`,
`rating`, `vibe`, `tags`).

The "Last Visited" tile and every date on cards come from `visits`. A repeat
visit is a second `visits` entry.

MDX is loaded at build time via `next-mdx-remote/rsc` (in `src/lib/content.tsx`),
**not** via `@next/mdx` page routes. The compile pipeline uses:

1. `remark-gfm` (tables, strikethrough, etc.)
2. `rehype-slug` (heading IDs)
3. `rehype-autolink-headings` (clickable heading anchors)

**Custom MDX Components** are injected so they can be securely used directly inside Markdown:
- `<Tip title="...">`
- `<Highlight title="...">`
- `<Itinerary>`
- `<FoodGuide>`
- `<GettingThere>`
- `<Accommodation title="...">`
- `<Budget>`

MDX content is rendered inside the `.mdx-content` CSS class, which provides
typography styling (see `globals.css`).

### 5.3 Trips — `src/content/trips/`

One file per trip, named `<yyyy-mm>-<slug>.mdx`. Frontmatter only for now (the
body is free for a route story later):

```mdx
---
title: Japan, October 2025
home: india/bangalore       # home base, "<country>/<city>" of an existing city file
legs:                       # in travel order
  - { city: japan/tokyo, arrive: "2025-10-03", depart: "2025-10-08", transport: flight }
  - { city: japan/kyoto, arrive: "2025-10-08", depart: "2025-10-12", transport: train }
---
```

- `transport` is how that city was reached: `flight`, `train`, `bus`, `car`,
  `motorbike`, `ferry` or `walk`.
- Each leg's dates must fall inside one of that city's `visits`, so the two
  cannot drift apart.
- `confirmed: false` marks a draft: it may omit `home` and `transport`, and UI
  should skip or badge it. **Never invent trip dates, order or transport**; ask
  the owner, or leave the trip as a draft.

Exported from `travel.ts` as `trips: Trip[]` (oldest first).

### 5.4 Images

Images can be:

1. **Local** — placed in `public/images/<country>/<city>/` and referenced as
   `/images/thailand/bangkok/cover.png`
2. **Remote** — full `https` URLs (e.g. Wikimedia Commons). Remote hosts must be
   allowlisted in `next.config.ts` → `images.remotePatterns`.

Local paths in frontmatter are checked at build time; a missing file fails the build.

All image paths in code must go through `withBasePath()` (from `src/lib/assets.ts`)
to prepend the GitHub Pages base path at build time.

**After adding, replacing or removing anything under `public/images/`, run
`npm run photos` and commit the result.** It writes AVIF/WebP variants to
`public/photos/` and `src/data/photos.json` (dimensions, blur placeholder, EXIF
date/GPS/camera). Render local photos with `<Photo>` (`src/components/Photo.tsx`),
which reads that manifest; a path missing from it falls back to a plain `<img>`.
`npm run photos -- --shrink` also resizes originals over 3840px in place.
`npm run build` fails if the manifest points at a variant that is not on disk.

---

## 6. How to Add a New Country / City

Detailed, step-by-step AI skill files live in the `skills/` directory at the
project root. **Read the relevant skill file before making changes:**

| Task               | Skill File                  |
| ------------------ | --------------------------- |
| Add a new country  | `skills/add_country.md`     |
| Add a new city     | `skills/add_city.md`        |

Each skill covers: MDX content creation (data frontmatter, display frontmatter
and custom component templates), image generation / placement,
coordinate handling (including low-res GeoJSON nudging), and a verification
checklist.

### Quick Summary

1. **Content** — Create the MDX file under `src/content/countries/<slug>/`; its
   frontmatter is the data
2. **Images** — Place cover + gallery images in `public/images/<slug>/`
3. **Verify** — `npm run dev` + `npm run build`

Never edit `src/data/travel.ts` or `travel.generated.json` to add data.

---

## 7. Theming

### DaisyUI v5 Themes (Tailwind v4 Plugin Syntax)

Two custom themes are defined in `globals.css` using the `@plugin "daisyui/theme"` directive:

- **`golden-hour-light`** — warm cream/amber palette (default)
- **`golden-hour-dark`** — rich charcoal with amber accents

The active theme is stored in `localStorage` as `travelog-theme` and applied
via `data-theme` attribute on `<html>`.

### Adding a New Theme

1. Add a new `@plugin "daisyui/theme" { name: "my-new-theme"; ... }` block in
   `globals.css`, following the existing pattern.
2. Update the `Theme` type union in `ThemeProvider.tsx`.
3. Update `ThemeToggle.tsx` if switching logic needs to cycle through more than
   two themes.

### Styling Conventions

- Use **DaisyUI semantic classes** (`btn`, `card`, `badge`, etc.) for UI
  components.
- Use DaisyUI **color tokens** (`text-base-content`, `bg-base-200`,
  `text-primary`, etc.) — never hardcode hex colors in component markup.
- Use Tailwind utilities for spacing, layout, and responsive breakpoints.
- The `font-heading` and `font-body` CSS custom properties map to Playfair
  Display and Inter respectively.

---

## 8. Static Export & GitHub Pages

The site is configured for **fully static output**:

```ts
// next.config.ts
output: 'export',
trailingSlash: true,
basePath: isGitHubPages ? '/travelog' : '',
```

### Critical Rules

1. **No server-side features**: No API routes, no `getServerSideProps`, no
   middleware, no ISR. Everything must resolve at build time.
2. **`generateStaticParams`** is **required** on every dynamic route
   (`[slug]`, `[country]/[slug]`). If you add a new dynamic segment, you must
   export this function.
3. **Images must be `unoptimized: true`** — Next.js image optimization
   requires a running server, which GitHub Pages doesn't provide.
4. **`withBasePath()`** — All asset URLs (images, GeoJSON, icons) must use
   this helper so they resolve correctly under the `/travelog/` prefix on
   GitHub Pages.
5. **Build output** goes to `out/` — this is what the deploy workflow uploads.

### Deployment

Pushing to `main` triggers `.github/workflows/deploy.yml`:
`checkout → npm ci → npm run build → upload out/ → deploy to Pages`.

---

## 9. Code Style & Formatting

| Rule              | Setting                      |
| ----------------- | ---------------------------- |
| Semicolons        | Yes                          |
| Quotes            | Single                       |
| Trailing commas   | ES5                          |
| Print width       | 100                          |
| Tab width         | 2 (but existing code uses 4 in some files — match surrounding code) |
| Arrow parens      | Always                       |
| Line endings      | LF                           |

Run `npx prettier --write .` to format. ESLint is configured with
`eslint-config-next` (core-web-vitals + TypeScript).

---

## 10. Common Pitfalls & Known Issues

### Hydration Mismatches

Client components that read `localStorage`, `window`, or render different
content on server vs. client **will** cause React hydration errors. Always use
the `useSyncExternalStore`-based `mounted` guard (see §4), not a `setState`
inside `useEffect`. The `ThemeToggle` component is the main example.

### Globe SSR

`react-globe.gl` depends on `three.js` and WebGL, which don't exist on the
server. The Globe component uses a dynamic import inside `useEffect`:

```tsx
useEffect(() => {
  import('react-globe.gl').then((mod) => setGlobeComponent(() => mod.default));
}, []);
```

Never try to import `react-globe.gl` at the top level of a module.

### MDX Loading

MDX is loaded via `next-mdx-remote/rsc` (`src/lib/content.tsx`), **not** via
`@next/mdx` page-based routing. The `@next/mdx` package is still in
`package.json` and `next.config.ts` for potential future use, but actual content
compilation flows through `compileMDX()` from `next-mdx-remote`.

If you encounter Turbopack serialization errors with `@next/mdx`, they are
related to the remark/rehype plugin options not being serializable. The
`next-mdx-remote/rsc` path avoids this issue entirely.

### Image Paths

- Local images in `public/` are `.png` (Thailand, Vietnam, Japan, USA original
  cities) or `.jpg` (newer countries like Singapore, Malaysia, Indonesia).
- Always check the actual file extension in `public/images/` — mismatches cause
  404s.
- Remote images (Wikimedia URLs) must have their hostname in
  `next.config.ts` → `images.remotePatterns`.

### Date Formatting

Dates in frontmatter (`visits`, trip legs) are quoted `"YYYY-MM"` or
`"YYYY-MM-DD"`. An unquoted `2025-10-03` is parsed by YAML as a timestamp and
rejected by the build.

`city.visitDate` is derived as `"YYYY-MM"` (start of the latest visit). When
displaying, append `-01` to create a valid date:
`new Date(city.visitDate + '-01')`. This avoids timezone ambiguity.

---

## 11. Quick Reference Commands

```bash
npm run dev          # Regenerate content data, then start dev server (Turbopack)
npm run build        # Validate + regenerate content data, then static export to out/
npm run content      # Regenerate src/data/travel.generated.json from src/content
npm run check:content # Prove the content validation rejects bad files
npm run start        # Serve built output locally
npm run lint         # ESLint check
npm run photos       # Regenerate image variants + src/data/photos.json
npx prettier --write . # Format all files
```

---

## 12. Contributing Checklist

When making changes, verify:

- [ ] `npm run dev` starts without errors
- [ ] `npm run build` completes (static export, all routes generated)
- [ ] No hydration warnings in browser console
- [ ] Theme toggle works in both light and dark modes
- [ ] New routes have `generateStaticParams` if they use dynamic segments
- [ ] Image paths exist and use correct extensions (the build checks local paths)
- [ ] Country/city/trip data changed only in `src/content` frontmatter
- [ ] `withBasePath()` is used for all asset references
- [ ] MDX files include extended frontmatter (`title`, `description`, `coordinates`, `coverImage`, `gallery`, `visits`, `idealDuration`, etc.)
- [ ] Code follows existing patterns (component naming, file structure)
