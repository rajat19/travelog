import { countries } from '@/data/travel';
import { atlasFonts } from '../atlas/fonts';
import { citiesByVisit, formatVisit } from '../_shared/content';
import { GlobeStage, type StageCountry, type StagePlace } from './GlobeStage';
import '../atlas/atlas.css';
import './globe.css';

export const metadata = { title: 'One globe, every page (lab)' };

/**
 * The globe sits in the layout, not in the pages: Next keeps a layout mounted across
 * navigations, so one canvas serves the home, country and city pages and animates between
 * them. Styled with the Field Atlas palette; the globe itself only reads colour tokens.
 */
export default function GlobeLayout({ children }: { children: React.ReactNode }) {
  const places: StagePlace[] = citiesByVisit().map((city) => ({
    id: `${city.countrySlug}/${city.slug}`,
    name: city.name,
    coordinates: city.coordinates,
    country: city.country,
    date: formatVisit(city.visitDate),
  }));
  const stageCountries: StageCountry[] = countries.map(({ slug, code, coordinates }) => ({
    slug,
    code,
    coordinates,
  }));

  return (
    <div data-dir="atlas" className={`${atlasFonts} globe-shell bg-base-100 text-base-content`}>
      <GlobeStage places={places} countries={stageCountries} />
      <main className="globe-copy">{children}</main>
    </div>
  );
}
