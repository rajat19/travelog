import type { CSSProperties } from 'react';
import { Photo } from '@/components/Photo';
import type { City } from '@/data/travel';
import { cityHref, nativeLang, photoNotes, plateNumber } from '@/lib/atlas';
import { formatCoords, formatVisit } from '@/lib/format';
import { TransitionLink } from './TransitionLink';

/** Shared-element name: the plate card and that city's hero plate morph into each other. */
export const plateTransition = (city: City) =>
  ({
    viewTransitionName: `far-plate-${city.slug}`,
    viewTransitionClass: 'far-plate',
  }) as CSSProperties;

/** A photograph tipped into the atlas, with its caption, that opens the city's page. */
export function Plate({
  city,
  sizes,
  priority,
}: {
  city: City;
  sizes: string;
  priority?: boolean;
}) {
  const [lat, lng] = formatCoords(city.coordinates, 2);
  const caption = photoNotes[city.coverImage]?.title ?? city.name;

  return (
    <figure className="far-plate-card">
      <TransitionLink
        href={cityHref(city)}
        className="atlas-plate"
        aria-label={`Open Plate ${plateNumber(city)}, ${city.name}`}
      >
        <span className="far-plate__img" style={plateTransition(city)}>
          <Photo
            src={city.coverImage}
            alt={`${caption}, ${city.name}`}
            sizes={sizes}
            priority={priority}
          />
        </span>
        <span className="atlas-plate__caption atlas-mono">
          <span>
            Plate {plateNumber(city)} — {caption}
          </span>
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
        <p className="atlas-mono">
          {city.country} · {lat} {lng}
        </p>
      </figcaption>
    </figure>
  );
}
