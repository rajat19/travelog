// Generated from src/content by scripts/content.mjs. Edit the MDX frontmatter, not this data.
import data from './travel.generated.json';

/** Dates are "YYYY-MM" or "YYYY-MM-DD". */
export interface Visit {
    from: string;
    to: string;
}

export interface City {
    slug: string;
    name: string;
    nativeName?: string;
    country: string;
    countrySlug: string;
    coordinates: [number, number]; // [lat, lng]
    coverImage: string;
    description: string;
    /** "YYYY-MM" start of the latest visit, derived from `visits`. */
    visitDate: string;
    /** Oldest first. */
    visits: Visit[];
    gallery: string[];
}

export interface Country {
    slug: string;
    name: string;
    nativeName?: string;
    code: string; // ISO 3166-1 alpha-2
    coordinates: [number, number]; // [lat, lng]
    coverImage: string;
    description: string;
    cities: City[];
}

export interface TripLeg {
    /** "<country>/<city>", resolve with getCityBySlug(...leg.city.split('/')). */
    city: string;
    arrive: string;
    depart: string;
    /** How this city was reached. Always set on confirmed trips. */
    transport?: 'flight' | 'train' | 'bus' | 'car' | 'motorbike' | 'ferry' | 'walk';
    /** Aircraft type, e.g. "Airbus A320neo". Only on flight legs, and only when recorded. */
    aircraft?: string;
}

export interface Trip {
    slug: string;
    title: string;
    /** false = draft whose dates, order or transport the owner has not verified. */
    confirmed: boolean;
    /** Home base as "<country>/<city>". Always set on confirmed trips. */
    home?: string;
    legs: TripLeg[];
}

/** Latest visit first. */
export const countries = data.countries as unknown as Country[];

/** Oldest first. */
export const trips = data.trips as unknown as Trip[];

/** Get all cities across all countries */
export function getAllCities(): City[] {
    return countries.flatMap((country) => country.cities);
}

/** Find a country by slug */
export function getCountryBySlug(slug: string): Country | undefined {
    return countries.find((c) => c.slug === slug);
}

/** Find a city by country slug and city slug */
export function getCityBySlug(countrySlug: string, citySlug: string): City | undefined {
    const country = getCountryBySlug(countrySlug);
    return country?.cities.find((c) => c.slug === citySlug);
}

/** Get all country codes (for globe highlighting) */
export function getVisitedCountryCodes(): string[] {
    return countries.map((c) => c.code);
}

/** Travel stats */
export function getTravelStats() {
    const allCities = getAllCities();
    return {
        countries: countries.length,
        cities: allCities.length,
        photos: allCities.reduce((acc, city) => acc + city.gallery.length, 0),
    };
}
