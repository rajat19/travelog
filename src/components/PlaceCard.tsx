import type { CSSProperties } from 'react';
import { Photo } from '@/components/Photo';
import type { City } from '@/data/travel';
import { cityHref, nativeLang, photoNotes } from '@/lib/atlas';
import { formatCoords, formatVisit } from '@/lib/format';
import { TransitionLink } from './TransitionLink';

/** Shared-element name: a place's card photo and the photo on its own page morph into each other. */
export const photoTransition = (city: City) =>
  ({
    viewTransitionName: `far-plate-${city.countrySlug}-${city.slug}`,
    viewTransitionClass: 'far-plate',
  }) as CSSProperties;

/**
 * A place as a framed print that opens its page. `compact` is the small print of the home
 * page's grid: the date in the frame, the name and country under it. The full card on a
 * country sheet also carries the photo's title and the coordinates.
 */
export function PlaceCard({
  city,
  sizes,
  compact,
}: {
  city: City;
  sizes: string;
  compact?: boolean;
}) {
  const [lat, lng] = formatCoords(city.coordinates, 2);
  const title = photoNotes[city.coverImage]?.title ?? city.name;

  return (
    <figure className="far-plate-card" data-compact={compact || undefined}>
      <TransitionLink
        href={cityHref(city)}
        className="atlas-plate"
        aria-label={`Open ${city.name}`}
      >
        <span className="far-plate__img" style={photoTransition(city)}>
          <Photo src={city.coverImage} alt={`${title}, ${city.name}`} sizes={sizes} />
        </span>
        <span className="atlas-plate__caption atlas-mono">
          {!compact && <span>{title}</span>}
          <span>{formatVisit(city.visitDate)}</span>
        </span>
      </TransitionLink>
      <figcaption>
        <h3 className="atlas-display">{city.name}</h3>
        {city.nativeName && city.nativeName !== city.name && (
          <p className="far-native" lang={nativeLang(city.countrySlug)}>
            {city.nativeName}
          </p>
        )}
        <p className="atlas-mono">{compact ? city.country : `${city.country} · ${lat} ${lng}`}</p>
      </figcaption>
    </figure>
  );
}
