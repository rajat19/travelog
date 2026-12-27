import { photos } from '@/components/Photo';
import {
  getAllCities,
  getCityBySlug,
  trips,
  type City,
  type Country,
  type Trip,
  type TripLeg,
  type Visit,
} from '@/data/travel';
import { roman } from './format';

export const cityId = (city: City) => `${city.countrySlug}/${city.slug}`;
export const cityHref = (city: City) => `/city/${cityId(city)}`;
export const countryHref = (country: { slug: string }) => `/country/${country.slug}`;

/** Thai names get a Thai typeface (see `:lang(th)` in atlas.css). */
export const nativeLang = (countrySlug: string) => (countrySlug === 'thailand' ? 'th' : undefined);

const allCities = getAllCities();

/** Every city in the order it was visited (ties keep data order). */
export const citiesByVisit = [...allCities].sort((a, b) => a.visitDate.localeCompare(b.visitDate));

/** First arrival in a country: the earliest visit to any of its cities, as "YYYY-MM". */
export const firstArrival = (country: Country): string | undefined =>
  country.cities
    .map((city) => city.visits[0].from.slice(0, 7))
    .sort((a, b) => a.localeCompare(b))[0];

// ===== Plates =====

/** The plates laid out on the home page, in plate order. */
const HOME_PLATES: [country: string, city: string][] = [
  ['thailand', 'bangkok'],
  ['vietnam', 'hanoi'],
  ['singapore', 'singapore'],
];

export const homePlates = HOME_PLATES.map(([country, city]) => getCityBySlug(country, city)!);

/**
 * Every city with a plate: the home plates first, then the rest in gazetteer order. A city has
 * a plate when its cover is one of the site's own photos (in the photo manifest); a remote
 * placeholder cover does not count.
 */
export const plates = [
  ...homePlates,
  ...allCities.filter((city) => city.coverImage in photos && !homePlates.includes(city)),
];

export const hasPlate = (city: City) => plates.includes(city);

/** "I", "II", ... or null for a city without a plate. */
export const plateNumber = (city: City) =>
  hasPlate(city) ? roman(plates.indexOf(city) + 1) : null;

// ===== The journey: recorded trips, plus the visits not filed under one =====

export interface Stop {
  city: City;
  /** "YYYY-MM" or "YYYY-MM-DD". */
  from: string;
  to: string;
  transport?: TripLeg['transport'];
}

export interface JourneyEntry {
  /** The trip as recorded in src/content/trips, or undefined for a visit outside any trip. */
  trip?: Trip;
  stops: Stop[];
}

const month = (date: string) => date.slice(0, 7);
const legCity = (leg: TripLeg) => getCityBySlug(...(leg.city.split('/') as [string, string]))!;

/** a <= b at the precision both dates have: the rule scripts/content.mjs validates legs with. */
const notAfter = (a: string, b: string) => {
  const n = Math.min(a.length, b.length);
  return a.slice(0, n) <= b.slice(0, n);
};

/** The trip leg that records this visit to this city, if the content has one. */
export function legOf(city: City, visit: Visit): { trip: Trip; index: number } | undefined {
  for (const trip of trips) {
    const index = trip.legs.findIndex(
      (leg) =>
        leg.city === cityId(city) &&
        notAfter(leg.arrive, visit.to) &&
        notAfter(visit.from, leg.depart)
    );
    if (index >= 0) return { trip, index };
  }
}

/**
 * Oldest first. Nothing here is inferred: a trip is a file in src/content/trips, and a visit
 * that no trip mentions stays a single stop on its own.
 */
export const journey: JourneyEntry[] = [
  ...trips.map((trip) => ({
    trip,
    stops: trip.legs.map((leg) => ({
      city: legCity(leg),
      from: leg.arrive,
      to: leg.depart,
      transport: leg.transport,
    })),
  })),
  ...allCities.flatMap((city) =>
    city.visits
      .filter((visit) => !legOf(city, visit))
      .map((visit) => ({ stops: [{ city, from: visit.from, to: visit.to }] }))
  ),
].sort((a, b) => a.stops[0].from.localeCompare(b.stops[0].from));

export const journeyThrough = (country: Country) =>
  journey.filter((entry) => entry.stops.some((stop) => stop.city.countrySlug === country.slug));

/** "Trip 03" for a recorded trip, "Visit" for a stop outside any trip. */
export const entryLabel = (entry: JourneyEntry) =>
  entry.trip ? `Trip ${String(trips.indexOf(entry.trip) + 1).padStart(2, '0')}` : 'Visit';

/** The time-scale pin for an entry: hollow when the trip is still a draft. */
export const entryPin = (entry: JourneyEntry) => ({
  month: month(entry.stops[0].from),
  weight: entry.stops.length,
  draft: entry.trip?.confirmed === false,
});

/** Where a leg was reached from: the previous leg's city, or the trip's home base. */
export function reachedFrom(trip: Trip, index: number): string | undefined {
  const from = index > 0 ? trip.legs[index - 1].city : trip.home;
  return from && getCityBySlug(...(from.split('/') as [string, string]))?.name;
}

// ===== Airport codes =====

/** Real IATA codes where the city has an airport; anything else gets its first three letters. */
// prettier-ignore
const IATA: Record<string, string> = {
  bangkok: 'BKK', 'chiang-rai': 'CEI', 'chiang-mai': 'CNX', phuket: 'HKT', pattaya: 'UTP',
  singapore: 'SIN', 'kuala-lumpur': 'KUL', langkawi: 'LGK', bali: 'DPS', taipei: 'TPE',
  sydney: 'SYD', melbourne: 'MEL', 'da-nang': 'DAD', 'ho-chi-minh': 'SGN', hanoi: 'HAN',
  haiphong: 'HPH', tokyo: 'HND', osaka: 'KIX', austin: 'AUS', 'los-angeles': 'LAX',
  delhi: 'DEL', cochi: 'COK', shimla: 'SLV', manali: 'KUU', jaipur: 'JAI', lucknow: 'LKO',
  kanpur: 'KNU', chandigarh: 'IXC', mumbai: 'BOM', hyderabad: 'HYD', pondicherry: 'PNY',
  bangalore: 'BLR', almaty: 'ALA',
};

export const airportCode = (city: City) =>
  IATA[city.slug] ??
  city.name
    .replace(/[^A-Za-z]/g, '')
    .slice(0, 3)
    .toUpperCase();

// ===== Photo captions =====

/**
 * Caption and handwritten note per photo. Every note is a sentence lifted verbatim from that
 * city's MDX. A photo without an entry is captioned with its city and its postcard does not
 * turn over. ponytail: hard-coded for three cities; make these per-photo fields in the content
 * model when more cities get notes.
 */
export const photoNotes: Record<string, { title: string; note: string }> = {
  '/images/thailand/bangkok/cover.png': {
    title: 'Wat Arun',
    note: 'Its porcelain-encrusted spire catches the light at golden hour in a way that no photograph can truly capture.',
  },
  '/images/thailand/bangkok/wat-arun.png': {
    title: 'Wat Arun',
    note: 'Its porcelain-encrusted spire catches the light at golden hour in a way that no photograph can truly capture.',
  },
  '/images/thailand/bangkok/street-food.png': {
    title: 'Yaowarat Road',
    note: 'Wok flames shoot skyward, vendors plate up pad thai in seconds, and the aroma of sizzling garlic and chili fills the air.',
  },
  '/images/thailand/bangkok/grand-palace.png': {
    title: 'The Grand Palace',
    note: 'The Grand Palace complex houses the revered Emerald Buddha, a figure carved from a single block of jade and draped in seasonal gold garments.',
  },
  '/images/vietnam/hanoi/cover.jpg': {
    title: 'Hoan Kiem Lake',
    note: 'Early mornings, hundreds of locals gather along its banks for tai chi, badminton, jogging, and dancing.',
  },
  '/images/vietnam/hanoi/temple-of-literature.jpg': {
    title: 'Temple of Literature',
    note: 'Walking through its five walled courtyards, past rows of stone stelae balanced on carved turtles, you feel the weight of a scholarly tradition nearly a thousand years old.',
  },
  '/images/vietnam/hanoi/old-quarter.jpg': {
    title: 'The Old Quarter',
    note: 'The best strategy is no strategy at all. Put your phone away and simply wander.',
  },
  '/images/vietnam/hanoi/ho-chi-minh-mausoleum.jpg': {
    title: 'Ho Chi Minh Mausoleum',
    note: "For Tay Ho (West Lake) or the mausoleum area, rent a bicycle or take a Grab bike — it's dirt cheap (~15k VND) and a wild ride through the traffic.",
  },
  '/images/singapore/singapore/cover.jpg': {
    title: 'Marina Bay Sands',
    note: 'From the colonial facades of the Civic District to the narrow lanes of Kampong Glam and the vertical forests of Marina Bay, Singapore is a city constantly looking forward.',
  },
  '/images/singapore/singapore/gardens-by-the-bay.jpg': {
    title: 'Gardens by the Bay',
    note: 'Outside, the Supertree Grove looks like something out of Avatar, especially at 7:45 PM and 8:45 PM when they light up for the Garden Rhapsody show.',
  },
  '/images/singapore/singapore/singapore-flyer.jpg': {
    title: 'Singapore Flyer',
    note: 'It is rare to find a city that feels both fiercely modern and deeply rooted in its culinary traditions.',
  },
  '/images/singapore/singapore/clarke-quay.jpg': {
    title: 'Clarke Quay',
    note: 'It’s a sleek tropical metropolis where skyline views, iconic gardens, legendary food courts, and meticulous design shape everyday travel.',
  },
};
