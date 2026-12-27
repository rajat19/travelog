# Skill: Add a New City to Travelog

## When to Use

Use this skill when the user asks to add a new **city** to the travel blog.
The city may belong to an existing country or to a brand-new country. If the
country does not yet exist, **run the `add_country` skill first** before
proceeding here.

A city is **one MDX file plus its images**. Country, city and trip data all live
in `src/content`; `src/data/travel.ts` only re-exports what
`scripts/content.mjs` generates from it, so never add data there.

---

## Inputs Required

Ask the user for any of the following they haven't already provided. **Never
invent a visit date**: if the user has not given one, ask.

| Field               | Required? | Example                      |
| ------------------- | --------- | ---------------------------- |
| City name           | **Yes**   | "Chiang Mai"                 |
| Parent country name | **Yes**   | "Thailand"                   |
| Visit dates         | **Yes**   | "2025-01", or "2025-01-12" to "2025-01-16"; one entry per visit |
| Short description   | Optional  | (Generate if not provided)   |

You should **research and determine** the following yourself:

- **Coordinates** `[lat, lng]` — accurate GPS coordinates for the city center
- **Slug** — lowercase, hyphenated (`chiang-mai`)
- **ISO country code** — for cross-referencing with parent country
- **Cover image description** — what a representative cover photo should depict
- **Gallery image descriptions** — 3 iconic landmarks/scenes for gallery photos

---

## Step 1 — Determine Slugs and Coordinates

### Slug Rules

- Lowercase, hyphenated: `"Ho Chi Minh City"` → `ho-chi-minh`
- The slug **is** the MDX filename: `src/content/countries/<country-slug>/cities/<city-slug>.mdx`
- The country slug is the folder name; nothing else needs to repeat either slug

### Coordinate Rules

- Use `[latitude, longitude]` format (decimal degrees)
- Use actual city center coordinates from a reliable source
- **Critical**: The project uses a low-resolution GeoJSON map (`ne_110m_admin_0_countries.geojson`). If the city is on a coastline or at a country's edge, the marker may render outside the country polygon. In that case, **nudge the coordinates slightly inward** (toward the country interior) and leave a comment explaining the adjustment:
  ```yaml
  coordinates: [19.076, 73.8777] # Nudged east for the low-res GeoJSON map
  ```

---

## Step 2 — Generate Images

Generate the following images using the `generate_image` tool:

### Cover Image (Required)

- **Prompt pattern**: `"A stunning, high-quality travel photograph of [LANDMARK OR ICONIC SCENE] in [CITY NAME], [COUNTRY NAME]. Golden hour lighting, vibrant colors, professional travel photography style, wide angle, editorial quality."`
- **Dimensions**: Landscape orientation (the site uses `object-cover` for display)
- Save to: `public/images/<country-slug>/<city-slug>/cover.jpg`

### Gallery Images (Minimum 2, ideally 3)

Generate 2–3 images depicting the city's most iconic landmarks or scenes.

- **Prompt pattern**: `"A beautiful travel photograph of [SPECIFIC LANDMARK/SCENE] in [CITY NAME], [COUNTRY NAME]. Vivid colors, natural lighting, professional travel photography, editorial quality."`
- **Naming**: Use descriptive, hyphenated filenames:
  - `public/images/<country-slug>/<city-slug>/temple-of-dawn.jpg`
  - `public/images/<country-slug>/<city-slug>/night-market.jpg`
  - `public/images/<country-slug>/<city-slug>/river-view.jpg`

### Image Path Rules

- Local images go in `public/images/<country-slug>/<city-slug>/`
- Use `.jpg` extension for new images (existing older cities may use `.png`)
- Paths in frontmatter are relative to `public/`: `/images/thailand/bangkok/cover.jpg`
- The `withBasePath()` helper in components handles GitHub Pages prefix automatically — **do NOT add basePath manually** to paths in frontmatter
- A local path that does not exist under `public/` **fails the build**

---

## Step 3 — Create City MDX Content

Create the file: `src/content/countries/<country-slug>/cities/<city-slug>.mdx`

### Required Frontmatter

```yaml
---
title: <City Name>
description: <One to two compelling sentences in a travel-editorial voice>
nativeName: "<Name in the local script>" # optional, omit if same as title
coordinates: [<lat>, <lng>]
coverImage: "/images/<country-slug>/<city-slug>/cover.jpg"
gallery:
  - "/images/<country-slug>/<city-slug>/<landmark-1>.jpg"
  - "/images/<country-slug>/<city-slug>/<landmark-2>.jpg"
  - "/images/<country-slug>/<city-slug>/<landmark-3>.jpg"
visits:
  - { from: "<YYYY-MM>", to: "<YYYY-MM>" }
idealDuration: "<N days>"
bestTimeToVisit: "<Month range>"
weather: "<Brief weather description, e.g., Hot & humid, 30°C>"
language: "<Primary language(s)>"
currency: "<Currency Name (CODE)>"
timezone: "<UTC offset>"
rating: <4.0-5.0>
vibe: "<2-4 word vibe description>"
budgetLevel: "<budget-friendly | moderate | splurge>"
dailyBudget: "$<low>–<high>"
tags:
  - <tag-1>
  - <tag-2>
  - <tag-3>
---
```

### Data Rules

- `title` is the display name; `description` is used in search and as the lead on the city page
- `visits` has one `{ from, to }` per visit. Dates are **quoted** `"YYYY-MM"` or
  `"YYYY-MM-DD"`; use the same value for both when only the month is known. A
  repeat visit is a second entry, not an edit of the first
- The dates shown on the site (plate captions, gazetteer, the visit tickets and
  time scale on the city page) come from `visits`; plates and the gazetteer show
  the start of the latest visit. Do **not** add `lastVisited`, `visitDate` or
  `travelMonth`; the build rejects them
- `gallery` lists 2–3 image paths (local or remote Wikimedia URLs)
- If using remote Wikimedia URLs, ensure `upload.wikimedia.org` is already in `next.config.ts` → `images.remotePatterns` (it is by default)
- If the visit belongs to a trip in `src/content/trips/`, add a leg there too
  (see AGENTS.md §5.3); the leg dates must fall inside one of the city's visits

### Required Content Sections

Write rich, first-person travel narrative using these sections and custom MDX components:

```mdx
## First Impressions

> A memorable opening quote about arriving in the city.

A 2–3 paragraph narrative about the city's character and what makes it special.

<Highlight>
- **Experience 1**: Brief description
- **Experience 2**: Brief description
- **Experience 3**: Brief description
</Highlight>

<Tip title="Getting Around">
Practical transit advice for the city.
</Tip>

## [Thematic Section — e.g., "Temples & History", "The Old Quarter", etc.]

2–3 paragraphs about a major aspect of the city.

<Tip title="[Relevant Tip]">
A helpful insider tip.
</Tip>

## The Food Scene

A paragraph about the city's food culture.

<FoodGuide>
| Dish | Where to Try | Price |
|------|--------------|-------|
| **Dish 1** | Venue (Area) | ~$X |
| **Dish 2** | Venue (Area) | ~$X |
| **Dish 3** | Venue (Area) | ~$X |
| **Dish 4** | Venue (Area) | ~$X |
</FoodGuide>

## Day-by-Day

<Itinerary>
- **Day 1: [Theme]** — Attraction → Attraction → Attraction → evening activity.
- **Day 2: [Theme]** — Attraction → Attraction → Attraction.
- **Day 3: [Theme]** — Attraction → Attraction → evening activity.
</Itinerary>

## Logistics

<GettingThere>
How to arrive: airport name (IATA code), best transit from the airport to the city center, cost estimate.
</GettingThere>

<Accommodation title="Where I Stayed">
Neighborhood recommendations with brief explanations of why each is good.
</Accommodation>

<Budget>
| Category | Est. Daily Spend |
|----------|-----------------|
| **Accommodation** (type) | $X–Y |
| **Food** (type) | $X–Y |
| **Transport** (type) | $X–Y |
| **Attractions** | $X–Y |
</Budget>
```

### Content Guidelines

- Write in **first-person travel editorial** voice — personal, vivid, opinionated
- Use **specific place names** and practical details (prices, transit lines, neighborhoods)
- Include **local language terms** where relevant (with translations)
- Keep paragraphs to 2–4 sentences for readability
- Use the custom MDX components (`<Tip>`, `<Highlight>`, `<FoodGuide>`, `<Itinerary>`, `<GettingThere>`, `<Accommodation>`, `<Budget>`) — these are pre-registered and rendered with styled UI
- **Do NOT import or use** any React components directly in MDX — only the pre-registered custom components above
- Tags should be lowercase, hyphenated: `street-food`, `beach-town`, `nightlife`

---

## Step 4 — Verify

After all files are created:

1. **Run `npm run dev`** (it regenerates the data on start; if the dev server
   was already running, run `npm run content` so it picks up the new file) and check:
   - The city appears on the home page globe as a place at the correct coordinates,
     in the gazetteer, and as a ticket in the Journey strip
   - The country sheet (`/country/<country-slug>/`) shows the city under Places:
     as a plate when its cover is a local photo (in `src/data/photos.json`), as a
     row in the ruled list when the cover is a remote URL
   - The city page (`/city/<country-slug>/<city-slug>/`) loads with:
     - The cover as a plate in the title block
     - The facts ledger filled from the display frontmatter
     - The locator globe and one ticket per visit in the left rail
     - Full MDX content: tips as handwritten margin notes, other callouts as ruled blocks
     - The gallery as postcards
   - No hydration errors in the browser console

2. **Run `npm run build`** to confirm static export succeeds. It validates the
   content first and stops with the file name and reason on a missing image, a
   malformed date or an unknown city in a trip

---

## Checklist

- [ ] City coordinates are accurate (nudged if coastal/edge)
- [ ] Cover image generated and saved to `public/images/<country-slug>/<city-slug>/cover.jpg`
- [ ] 2–3 gallery images generated and saved with descriptive filenames
- [ ] MDX file created at `src/content/countries/<country-slug>/cities/<city-slug>.mdx`
- [ ] No other file touched (no edits to `src/data/travel.ts`)
- [ ] `visits` holds real dates supplied by the user, quoted, `YYYY-MM` or `YYYY-MM-DD`
- [ ] Frontmatter includes all fields: title, description, coordinates, coverImage, gallery, visits, idealDuration, bestTimeToVisit, weather, language, currency, timezone, rating, vibe, budgetLevel, dailyBudget, tags
- [ ] MDX content uses custom components: Highlight, Tip, FoodGuide, Itinerary, GettingThere, Accommodation, Budget
- [ ] Content is rich, detailed, and written in first-person travel-editorial voice
- [ ] `npm run dev` shows the city correctly
- [ ] `npm run build` completes without errors
