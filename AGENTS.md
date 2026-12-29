# AGENTS.md — Guidelines for AI Coding Assistants

> This file describes the architecture, conventions, and workflows of the
> **Travelog** repository so that AI assistants (Claude, Copilot, Gemini, etc.)
> can contribute changes accurately and consistently.

---

## 1. Project Overview

Travelog is a **personal travel blog** built as a statically-exported Next.js
site and deployed to **GitHub Pages**. Its look is the **Field Atlas**: survey
paper, contour lines, an ink globe, coordinates as ornament. The site features:

- One live **ink globe** (Canvas 2D, no WebGL) that persists across pages: whole
  on the home page, a lens on country and city pages
- A **home page** laid out as an atlas: every place as a small print, entry stamps with flags on a passport
  spread, the journey on a time scale with boarding-pass tickets, a gazetteer
- Per-**country** sheets: entry stamp, facts ledger, trips rail, places, essay
- Per-**city** pages: cover photo, facts ledger, visits rail, the story with
  handwritten margin notes, flip postcards
- Light ("survey paper") and dark ("night chart") themes powered by DaisyUI v5
- Fuzzy **search** across all destinations (fuse.js)

---

## 2. Tech Stack

| Layer          | Technology                                         |
| -------------- | -------------------------------------------------- |
| Framework      | **Next.js 16** (App Router, `output: 'export'`)    |
| Language       | **TypeScript** (strict)                             |
| Styling        | **Tailwind CSS v4** + **DaisyUI v5**                |
| Content        | **MDX** via `next-mdx-remote/rsc` (server-side)    |
| Globe          | `LiveGlobe` (own Canvas 2D renderer, Natural Earth 1:110m) |
| Animations     | CSS + the View Transitions API (`TransitionLink`)  |
| Search         | `fuse.js`                                          |
| Icons          | `lucide-react` (transport icons on tickets only)   |
| Fonts          | Google Fonts — **Cormorant Garamond** (display), **EB Garamond** (text), **IBM Plex Mono** (labels), **Noto Serif Thai** (Thai names), **Caveat** (handwriting) |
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
│   │   ├── layout.tsx             # Root layout (fonts, ThemeProvider, Masthead, GlobeDock, footer)
│   │   ├── page.tsx               # Home (hero globe, places, passport stamps, journey, gazetteer)
│   │   ├── globals.css            # Tailwind imports, the two DaisyUI themes, base rules
│   │   ├── atlas.css              # The Field Atlas look: .atlas-* and .far-* classes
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
│       ├── atlas.ts               # Links, the journey (trips + loose visits), airport codes, photo notes
│       ├── content.tsx            # MDX loading via next-mdx-remote/rsc
│       ├── format.ts              # Date / coordinate / stay formatters (+ format.check.mjs)
│       └── geo.ts                 # Sphere maths for the globe (+ geo.check.mjs)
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
| `ThemeProvider`      | Client         | React context for light/dark theme; persists to localStorage |
| `ThemeToggle`        | Client         | "Night" / "Day" button in the masthead             |
| `Masthead`           | Client         | Wordmark, section links, search toggle, theme toggle |
| `SearchBar`          | Client         | Fuse.js fuzzy search across countries and cities, opens under the masthead |
| `GlobeDock`          | Client         | Mounted once in the root layout; moves the one globe into the page's `[data-globe-slot]` and picks the view from the route |
| `LiveGlobe`          | Client         | The Canvas 2D ink globe: flies between views, unrolls to a flat map, replays the journey, shades the night side |
| `TransitionLink`     | Client         | `next/link` wrapped in `document.startViewTransition` (place card photo → city page photo morph) |
| `Contours`           | Server         | SVG contour lines behind page headers              |
| `PlaceCard`          | Server         | A city's cover photo in a print frame, linking to its page; `compact` on the home grid |
| `Stamp`              | Server         | SVG rubber entry stamp (round, rect, oval, hex)    |
| `TimeScale`, `Ticket`, `TicketFacts`, `TicketRoute`, `TicketStops` | Server | `Journey.tsx`: the ruled time scale and boarding-pass tickets for trips and visits, with the route line and transport icons |
| `Postcard`           | Client         | Gallery photo; turns over to a handwritten note when it has one |
| `Photo`              | Server/Client  | `<picture>` over the photo manifest (see §5.4)     |
| `blocks` (`mdx.tsx`) | Server         | The MDX callouts; they only emit `mdx-block` class names, styled in `atlas.css` |

### The globe slot

There is **one** globe. A page that wants it renders an empty
`<div data-globe-slot className="far-globe-slot" />`; `GlobeDock` moves the
persistent canvas into it after every navigation and derives the view from the
pathname (`/` whole globe, `/country/<slug>` a lens on the country,
`/city/<country>/<slug>` a locator on the city). Never mount a second `LiveGlobe`.

### Dates, trips and "Unconfirmed"

`src/lib/atlas.ts` builds `journey`: every trip in `src/content/trips`, plus each
city visit that no trip leg covers as its own single stop. Nothing is inferred.
A ticket shows **Unconfirmed** only for a trip with `confirmed: false`. Exact
dates (`YYYY-MM-DD`) print as "08 – 12 Oct · 4 nights"; a month-only date
prints the month and nothing more. A leg's `transport` is an icon: on a city's
visit ticket as a route line (origin code, icon, destination code) when the
trip also gives the origin (the previous leg, or `home` for the first), and
between the stops of a trip ticket, where a leg without one keeps a plain arrow.
A flight leg's `aircraft`, when recorded, prints on the visit ticket's stub.

The globe draws and replays the same journey (`routeStops` in `atlas.ts`): a
trip's legs in the order its file lists them, then visits outside any trip,
oldest first. A city visited on several trips is a stop several times. Entries
that share a month keep trips before loose visits, so only exact dates can order
them properly.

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
render (Next.js hydration mismatch errors). `GlobeDock` is the canonical
example: its portal has no server HTML to match, so it renders only after
hydration.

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

**City frontmatter** carries the data keys first, then the display keys shown in
the page's facts ledger (`idealDuration`, `bestTimeToVisit`, `weather`,
`language`, `currency`, `timezone`, `dailyBudget`, `vibe`), `rating` and `tags`:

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
keys (`region`, `capital`, `bestMonths`, `visaInfo`, `totalDays`, `vibe`). The
sheet's "Trips on record" counts the trip files that pass through the country;
`tripsCount`, `rating` and `tags` in country frontmatter are not displayed.

Every date on the site (place cards, tickets, stamps, gazetteer) comes from `visits`
and trip legs. A repeat visit is a second `visits` entry.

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

MDX content is rendered inside `.atlas-prose` (see `atlas.css`): `##` headings
are numbered sections, the paragraph after an opening blockquote gets a drop cap,
`<Tip>` becomes a handwritten margin note and the other callouts ruled ledger
blocks. Style `###` in `atlas.css` before using it; no content does yet.

### 5.3 Trips — `src/content/trips/`

One file per trip, named `<yyyy-mm>-<slug>.mdx`. Frontmatter only for now (the
body is free for a route story later):

```mdx
---
title: Japan, October 2025
home: india/bangalore       # home base, "<country>/<city>" of an existing city file
legs:                       # in travel order
  - { city: japan/tokyo, arrive: "2025-10-03", depart: "2025-10-08", transport: flight, aircraft: "Boeing 787-9" }
  - { city: japan/kyoto, arrive: "2025-10-08", depart: "2025-10-12", transport: train }
---
```

- `transport` is how that city was reached: `flight`, `train`, `bus`, `car`,
  `motorbike`, `ferry` or `walk`.
- `aircraft` is optional and only allowed on a `flight` leg: the type flown,
  e.g. `"Airbus A320neo"`. Leave it out when it is not known.
- Each leg's dates must fall inside one of that city's `visits`, so the two
  cannot drift apart.
- `confirmed: false` marks a draft: it may omit `home` and `transport`, and the
  site badges its ticket "Unconfirmed". **Never invent trip dates, order or transport**; ask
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

The Field Atlas palette is two themes defined in `globals.css` with the
`@plugin "daisyui/theme"` directive:

- **`golden-hour-light`** — survey paper and blue-black ink (default)
- **`golden-hour-dark`** — a night chart: deep blue, chalk, lamp-lit amber

The names predate the Field Atlas and are kept because the active theme is
stored in `localStorage` as `travelog-theme` (renaming would drop saved choices).
It is applied via the `data-theme` attribute on `<html>`: an inline script in
the root layout's `<head>` sets it before the first paint (so a saved dark theme
never flashes light), and `ThemeProvider.setTheme` sets it on a toggle. That
script repeats the storage key and theme names; change them in both places.

Non-palette variables (paper grain, shadows, card colour, the globe's night
shade) are set on `.far-root` in `atlas.css`, with a
`[data-theme='golden-hour-dark'] .far-root` override.

### Styling Conventions

- The look lives in `src/app/atlas.css` as plain classes: `.atlas-*` for type,
  map frame, ledger, gazetteer, prose and the photo frame (`.atlas-plate`); `.far-*` for page layout, the
  globe dock, stamps, tickets and postcards. Reuse them before adding new ones.
- Use DaisyUI **color tokens** (`text-base-content`, `bg-base-100`,
  `text-primary`, `var(--color-accent)`, etc.) — never hardcode colors in
  component markup. DaisyUI component classes (`btn`, `card`) are not used.
- Use Tailwind utilities for small spacing and responsive tweaks.
- `globals.css` sets `font-family` on bare `h1`–`h6` unlayered, which beats
  Tailwind utilities: heading type comes from classes (`.atlas-display`).
- Type: `.atlas-display` (Cormorant Garamond, weight 500), body text in EB
  Garamond, `.atlas-mono` (IBM Plex Mono, uppercase labels). Font variables:
  `--font-atlas-display`, `--font-atlas-body`, `--font-atlas-mono`,
  `--font-far-thai`, `--font-far-hand`.
- Cormorant has a small x-height, so display sizes are multiplied by
  `--far-scale` (1.12, set on `.far-root`): write a new display size as
  `calc(<size> * var(--far-scale))`.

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
inside `useEffect`. `GlobeDock` is the main example.

### The Globe

`LiveGlobe` draws on a 2D canvas and reads its colours from the DaisyUI tokens
in scope, so it repaints itself when `data-theme` changes. It fetches
`public/ne_110m_admin_0_countries.geojson` once per session. 1:110m coastlines
look blocky past about 3x zoom, so city views stop there. After editing
`src/lib/geo.ts` run `node src/lib/geo.check.mjs`; after editing
`src/lib/format.ts` run `node src/lib/format.check.mjs`.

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

`city.visitDate` is derived as `"YYYY-MM"` (start of the latest visit). Display
dates with `formatVisit()` / `formatStay()` from `src/lib/format.ts`, which
format in UTC so a month never slips a day across timezones.

---

## 11. Quick Reference Commands

```bash
npm run dev          # Regenerate content data, then start dev server (Turbopack)
npm run build        # Validate + regenerate content data, then static export to out/
npm run content      # Regenerate src/data/travel.generated.json from src/content
npm run check:content # Prove the content validation rejects bad files
npm run start        # Serve built output locally
npm run lint         # ESLint check
node src/lib/geo.check.mjs && node src/lib/format.check.mjs  # Self-checks for the pure helpers
npm run photos       # Regenerate image variants + src/data/photos.json
npx prettier --write . # Format all files
```

---

## 12. Contributing Checklist

When making changes, verify:

- [ ] `npm run dev` starts without errors
- [ ] `npm run build` completes (static export, all routes generated)
- [ ] No hydration warnings in browser console
- [ ] Theme toggle and search work, and the page reads well in both light and dark
- [ ] New routes have `generateStaticParams` if they use dynamic segments
- [ ] Image paths exist and use correct extensions (the build checks local paths)
- [ ] Country/city/trip data changed only in `src/content` frontmatter
- [ ] `withBasePath()` is used for all asset references
- [ ] MDX files include extended frontmatter (`title`, `description`, `coordinates`, `coverImage`, `gallery`, `visits`, `idealDuration`, etc.)
- [ ] Code follows existing patterns (component naming, file structure)
