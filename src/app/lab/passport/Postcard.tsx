'use client';

import Image from 'next/image';
import { useState } from 'react';

interface PostcardProps {
  /** Already base-path prefixed. */
  src: string;
  title: string;
  /** Handwritten message on the back. */
  note: string;
  place: string;
  date: string;
  className?: string;
}

/**
 * A postcard that flips to a handwritten note. One real <button> (keyboard and screen-reader
 * friendly); the 3D turn is pure CSS and becomes a cross-fade under prefers-reduced-motion.
 */
export function Postcard({ src, title, note, place, date, className }: PostcardProps) {
  const [flipped, setFlipped] = useState(false);

  return (
    <button
      type="button"
      className={`pp-postcard ${className ?? ''}`}
      aria-pressed={flipped}
      aria-label={
        flipped
          ? `Postcard from ${title}, message side. Turn back to the photo`
          : `Postcard from ${title}. Turn over to read the note`
      }
      onClick={() => setFlipped(!flipped)}
    >
      <span className="pp-postcard__inner">
        <span className="pp-postcard__face pp-paper">
          <Image src={src} alt="" width={640} height={640} />
          <span className="pp-postcard__caption pp-type">
            <span>{title}</span>
            <span>turn over ↻</span>
          </span>
        </span>
        <span className="pp-postcard__face pp-postcard__back pp-paper" aria-hidden={!flipped}>
          <span className="pp-postcard__note">
            {note}
            <span className="pp-postcard__sign">— R.</span>
          </span>
          <span className="pp-postcard__address">
            <span className="pp-postcard__postage text-secondary">
              <span>{place}</span>
              <span>{date}</span>
            </span>
            <span className="pp-type">To whoever is reading this,</span>
            <span className="pp-type">wherever you are</span>
            <span className="pp-type">&nbsp;</span>
          </span>
        </span>
      </span>
    </button>
  );
}
