// Reads src/content (countries, cities, trips), validates it and writes
// src/data/travel.generated.json, which src/data/travel.ts re-exports.
// Runs before `npm run dev` / `npm run build`; run `npm run content` by hand
// after editing frontmatter while the dev server is up.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';

const DATE = /^\d{4}-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?$/;
const TRANSPORT = ['flight', 'train', 'bus', 'car', 'motorbike', 'ferry', 'walk'];
const LEGACY_KEYS = ['visitDate', 'lastVisited', 'travelMonth'];

/** a <= b, compared at the precision both dates have ("2025-10" vs "2025-10-03" → equal). */
const notAfter = (a, b) => {
  const n = Math.min(a.length, b.length);
  return a.slice(0, n) <= b.slice(0, n);
};

const list = (dir, keep) =>
  fs.existsSync(dir)
    ? fs
        .readdirSync(dir, { withFileTypes: true })
        .filter((e) => !e.name.startsWith('.') && keep(e))
        .map((e) => e.name)
        .sort()
    : [];

/** Returns { countries, trips }; throws one Error listing every problem found. */
export function loadContent({ contentDir = 'src/content', publicDir = 'public' } = {}) {
  const errors = [];
  const fail = (file, message) => errors.push(`${path.relative(process.cwd(), file)}: ${message}`);

  const read = (file) => {
    try {
      const { data } = matter(fs.readFileSync(file, 'utf8'));
      for (const key of LEGACY_KEYS) {
        if (key in data) fail(file, `"${key}" is no longer used, list the dates under "visits"`);
      }
      return data;
    } catch (error) {
      fail(file, `cannot read frontmatter (${error.code ?? error.reason ?? error.message})`);
      return null;
    }
  };

  const text = (file, fm, key, required = true) => {
    const value = fm[key];
    if (value === undefined && !required) return undefined;
    if (typeof value !== 'string' || !value.trim())
      fail(file, `"${key}" must be a non-empty string`);
    return value;
  };

  const date = (file, label, value) => {
    const ok =
      typeof value === 'string' &&
      DATE.test(value) &&
      // Rejects impossible days such as 2025-02-30
      (value.length === 7 || new Date(`${value}T00:00:00Z`).toISOString().startsWith(value));
    if (!ok) {
      const shown = value instanceof Date ? 'an unquoted date' : JSON.stringify(value);
      fail(file, `${label} is ${shown}, expected a quoted "YYYY-MM" or "YYYY-MM-DD"`);
    }
    return ok;
  };

  const coordinates = (file, value) => {
    const ok =
      Array.isArray(value) &&
      value.length === 2 &&
      value.every(Number.isFinite) &&
      Math.abs(value[0]) <= 90 &&
      Math.abs(value[1]) <= 180;
    if (!ok) fail(file, `"coordinates" must be [lat, lng], got ${JSON.stringify(value)}`);
    return value;
  };

  const image = (file, label, value) => {
    if (typeof value !== 'string' || !/^(\/|https:\/\/)/.test(value)) {
      fail(file, `${label} must be a path under public/ starting with "/" or an https URL`);
    } else if (value.startsWith('/') && !fs.existsSync(path.join(publicDir, value))) {
      fail(file, `${label} "${value}" does not exist under ${publicDir}/`);
    }
    return value;
  };

  const loadCity = (file, country) => {
    const fm = read(file);
    if (!fm) return null;

    const visits = [];
    if (!Array.isArray(fm.visits) || fm.visits.length === 0) {
      fail(file, '"visits" must list at least one { from, to }');
    } else {
      fm.visits.forEach((visit, i) => {
        const label = `visits[${i}]`;
        const from = date(file, `${label}.from`, visit?.from);
        const to = date(file, `${label}.to`, visit?.to);
        if (!from || !to) return;
        if (!notAfter(visit.from, visit.to)) fail(file, `${label} ends before it starts`);
        visits.push({ from: visit.from, to: visit.to });
      });
      visits.sort((a, b) => a.from.localeCompare(b.from));
    }

    const gallery = Array.isArray(fm.gallery) ? fm.gallery : [];
    if (!Array.isArray(fm.gallery)) fail(file, '"gallery" must be a list (use [] for none)');
    gallery.forEach((src, i) => image(file, `gallery[${i}]`, src));

    return {
      slug: path.basename(file, '.mdx'),
      name: text(file, fm, 'title'),
      nativeName: text(file, fm, 'nativeName', false),
      country: country.name,
      countrySlug: country.slug,
      coordinates: coordinates(file, fm.coordinates),
      coverImage: image(file, '"coverImage"', fm.coverImage),
      description: text(file, fm, 'description'),
      // Start month of the latest visit; kept so components that predate `visits` still work.
      visitDate: visits.at(-1)?.from.slice(0, 7) ?? '',
      visits,
      gallery,
    };
  };

  const latestFirst = (dateOf) => (a, b) =>
    dateOf(b).localeCompare(dateOf(a)) || a.name.localeCompare(b.name);

  const countriesDir = path.join(contentDir, 'countries');
  const countries = [];
  const cityByRef = new Map(); // "<country>/<city>" → city

  for (const slug of list(countriesDir, (e) => e.isDirectory())) {
    const file = path.join(countriesDir, slug, 'index.mdx');
    const fm = fs.existsSync(file) ? read(file) : (fail(file, 'missing country index.mdx'), null);
    if (!fm) continue;

    const country = {
      slug,
      name: text(file, fm, 'title'),
      nativeName: text(file, fm, 'nativeName', false),
      code: text(file, fm, 'code'),
      coordinates: coordinates(file, fm.coordinates),
      coverImage: image(file, '"coverImage"', fm.coverImage),
      description: text(file, fm, 'description'),
      cities: [],
    };
    if (typeof country.code === 'string' && !/^[A-Z]{2}$/.test(country.code)) {
      fail(file, `"code" must be an ISO 3166-1 alpha-2 code such as "TH", got "${country.code}"`);
    }

    const citiesDir = path.join(countriesDir, slug, 'cities');
    for (const name of list(citiesDir, (e) => e.isFile() && e.name.endsWith('.mdx'))) {
      const city = loadCity(path.join(citiesDir, name), country);
      if (!city) continue;
      country.cities.push(city);
      cityByRef.set(`${slug}/${city.slug}`, city);
    }
    country.cities.sort(latestFirst((city) => city.visitDate));
    countries.push(country);
  }
  countries.sort(latestFirst((country) => country.cities[0]?.visitDate ?? ''));

  const tripsDir = path.join(contentDir, 'trips');
  const trips = [];
  const cityRef = (file, label, ref) => {
    if (!cityByRef.has(ref)) {
      fail(
        file,
        `${label} is unknown city "${ref}", expected "<country>/<city>" of an existing city file`
      );
    }
    return ref;
  };

  for (const name of list(tripsDir, (e) => e.isFile() && e.name.endsWith('.mdx'))) {
    const file = path.join(tripsDir, name);
    const fm = read(file);
    if (!fm) continue;

    // Drafts (`confirmed: false`) may leave out what is not known yet.
    const confirmed = fm.confirmed !== false;
    if (fm.home !== undefined) cityRef(file, '"home"', fm.home);
    else if (confirmed) fail(file, '"home" is required unless the trip has "confirmed: false"');

    const legs = [];
    if (!Array.isArray(fm.legs) || fm.legs.length === 0) {
      fail(file, '"legs" must list at least one { city, arrive, depart, transport }');
    } else {
      fm.legs.forEach((leg, i) => {
        const label = `legs[${i}]`;
        cityRef(file, `${label}.city`, leg?.city);
        if (leg?.transport === undefined) {
          if (confirmed)
            fail(file, `${label}.transport is required unless the trip has "confirmed: false"`);
        } else if (!TRANSPORT.includes(leg.transport)) {
          fail(
            file,
            `${label}.transport "${leg.transport}" must be one of: ${TRANSPORT.join(', ')}`
          );
        }
        if (leg?.aircraft !== undefined) {
          if (typeof leg.aircraft !== 'string' || !leg.aircraft.trim()) {
            fail(file, `${label}.aircraft must be a non-empty string, e.g. "Airbus A320neo"`);
          } else if (leg.transport !== 'flight') {
            fail(file, `${label}.aircraft is only for a leg with "transport: flight"`);
          }
        }
        const arrive = date(file, `${label}.arrive`, leg?.arrive);
        const depart = date(file, `${label}.depart`, leg?.depart);
        if (!arrive || !depart) return;
        if (!notAfter(leg.arrive, leg.depart)) fail(file, `${label} departs before it arrives`);
        if (legs.length && !notAfter(legs.at(-1).arrive, leg.arrive)) {
          fail(file, `${label} arrives before the previous leg, legs must be in travel order`);
        }
        // Keeps trip dates and city visits from drifting apart.
        const visits = cityByRef.get(leg.city)?.visits;
        if (
          visits &&
          !visits.some((v) => notAfter(leg.arrive, v.to) && notAfter(v.from, leg.depart))
        ) {
          fail(
            file,
            `${label} (${leg.arrive} to ${leg.depart}) matches no entry in "visits" of ${leg.city}`
          );
        }
        legs.push({
          city: leg.city,
          arrive: leg.arrive,
          depart: leg.depart,
          transport: leg.transport,
          aircraft: leg.aircraft,
        });
      });
    }

    trips.push({
      slug: path.basename(name, '.mdx'),
      title: text(file, fm, 'title'),
      confirmed,
      home: fm.home,
      legs,
    });
  }

  if (errors.length) {
    throw new Error(`Content validation failed:\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  }
  return { countries, trips };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const data = loadContent();
    fs.writeFileSync('src/data/travel.generated.json', `${JSON.stringify(data, null, 2)}\n`);
    const cities = data.countries.reduce((n, country) => n + country.cities.length, 0);
    console.log(
      `content: ${data.countries.length} countries, ${cities} cities, ${data.trips.length} trips`
    );
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
