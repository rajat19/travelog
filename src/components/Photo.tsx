import manifest from '@/data/photos.json';
import { withBasePath } from '@/lib/assets';

/** One entry of src/data/photos.json, written by `npm run photos`. */
export interface PhotoMeta {
  /** Content hash. Variants live at /photos/<id>-<width>.{avif,webp}. */
  id: string;
  width: number;
  height: number;
  widths: number[];
  /** Base64 WebP, 16px wide. */
  blur: string;
  takenAt?: string;
  gps?: { lat: number; lng: number };
  camera?: string;
}

// ponytail: the whole manifest ships in the client bundle (9 KB gzipped at 127 photos).
// Past ~1k photos, look entries up in server pages and pass them down as props instead.
export const photos = manifest as Record<string, PhotoMeta>;

interface PhotoProps {
  /** Path as written in travel.ts, e.g. /images/thailand/bangkok/cover.png, or a remote URL. */
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  fit?: 'cover' | 'contain';
  /** Above the fold: load eagerly with high priority. */
  priority?: boolean;
}

/**
 * Fills the nearest positioned ancestor, like next/image with `fill`.
 * A src that is not in the manifest (remote URLs) renders as a plain <img>.
 */
export function Photo({
  src,
  alt,
  sizes,
  className = '',
  fit = 'cover',
  priority = false,
}: PhotoProps) {
  const photo = photos[src];
  const srcSet = (ext: string) =>
    photo.widths
      .map((w) => `${withBasePath(`/photos/${photo.id}-${w}.${ext}`)} ${w}w`)
      .join(', ');

  return (
    <picture>
      {photo && (
        <>
          <source type="image/avif" srcSet={srcSet('avif')} sizes={sizes} />
          <source type="image/webp" srcSet={srcSet('webp')} sizes={sizes} />
        </>
      )}
      {/* A plain <img>, not next/image: a static export cannot resize, so <picture> serves pre-built variants. */}
      <img
        src={withBasePath(src)}
        alt={alt}
        width={photo?.width}
        height={photo?.height}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        decoding="async"
        className={`absolute inset-0 h-full w-full ${fit === 'cover' ? 'object-cover' : 'object-contain'} ${className}`}
        // The blur only lines up with a cropped-to-fill image, so letterboxed photos go without.
        style={
          photo && fit === 'cover'
            ? { background: `url(data:image/webp;base64,${photo.blur}) center / cover no-repeat` }
            : undefined
        }
      />
    </picture>
  );
}
