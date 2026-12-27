'use client';

import { useState } from 'react';
import { Photo } from '@/components/Photo';

interface PostcardProps {
  /** Path as in the content frontmatter; resolved through the photo manifest. */
  src: string;
  title: string;
  /** Handwritten message on the back. Without one the card is a plain print that does not turn. */
  note?: string;
  /** Printed on the postage stamp, e.g. "HAN". */
  place: string;
  date: string;
}

const SIZES = '(min-width: 64rem) 30vw, 90vw';

/**
 * A postcard tipped into the atlas: it turns over to a handwritten note. One real <button>,
 * so it works from the keyboard; the turn is CSS and becomes a cross-fade under reduced motion.
 */
export function Postcard({ src, title, note, place, date }: PostcardProps) {
  const [flipped, setFlipped] = useState(false);

  if (!note) {
    return (
      <figure className="far-postcard far-postcard--plain">
        <span className="far-postcard__inner">
          <span className="far-postcard__face">
            <span className="far-postcard__photo">
              <Photo src={src} alt={`Photograph of ${title}`} sizes={SIZES} />
            </span>
            <figcaption className="far-postcard__caption atlas-mono">
              <span>{title}</span>
              <span>{date}</span>
            </figcaption>
          </span>
        </span>
      </figure>
    );
  }

  return (
    <button
      type="button"
      className="far-postcard"
      aria-pressed={flipped}
      aria-label={
        flipped
          ? `Postcard of ${title}, message side. Turn back to the photo`
          : `Postcard of ${title}. Turn over to read the note`
      }
      onClick={() => setFlipped(!flipped)}
    >
      <span className="far-postcard__inner">
        <span className="far-postcard__face">
          <span className="far-postcard__photo">
            <Photo src={src} alt="" sizes={SIZES} />
          </span>
          <span className="far-postcard__caption atlas-mono">
            <span>{title}</span>
            <span>turn over ↻</span>
          </span>
        </span>
        <span className="far-postcard__face far-postcard__back" aria-hidden={!flipped}>
          <span className="far-postcard__note">
            {note}
            <span className="far-postcard__sign">— R.</span>
          </span>
          <span className="far-postcard__address">
            <span className="far-postcard__postage">
              <span>{place}</span>
              <span>{date}</span>
            </span>
            <span className="atlas-mono">{title}</span>
            <span className="atlas-mono">&nbsp;</span>
            <span className="atlas-mono">&nbsp;</span>
          </span>
        </span>
      </span>
    </button>
  );
}
