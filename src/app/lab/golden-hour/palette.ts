import 'server-only';

import path from 'node:path';

export interface Palette {
  /** The three most vivid, mutually distinct hues in the photo, strongest first. */
  hues: [string, string, string];
  /** Average of the darkest and of the brightest pixels. */
  shadow: string;
  light: string;
}

const FALLBACK: Palette = {
  hues: ['#f59e0b', '#0d9488', '#f97316'],
  shadow: '#1c1917',
  light: '#fef3c7',
};

const hex = (rgb: number[]) =>
  `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

/**
 * Build-time colour extraction: downsample the photo, bucket vivid pixels by hue, and keep
 * the heaviest buckets that sit at least 60 degrees apart.
 * ponytail: a naive hue histogram, not k-means, so it can pick a sky over a subject, and
 * it re-runs on every build. Move it into the photo pipeline (scripts/photos.mjs, which
 * already runs sharp over every image) and store the palette in the manifest when this
 * graduates; swap in a real quantiser if covers start reading wrong.
 */
export async function extractPalette(publicPath: string): Promise<Palette> {
  try {
    const sharp = (await import('sharp')).default;
    const { data } = await sharp(path.join(process.cwd(), 'public', publicPath))
      .resize(64, 64, { fit: 'cover' })
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    const BINS = 18; // 20 degrees each
    const bins = Array.from({ length: BINS }, () => ({ weight: 0, rgb: [0, 0, 0] }));
    const pixels: { luma: number; rgb: number[] }[] = [];

    for (let i = 0; i < data.length; i += 3) {
      const rgb = [data[i], data[i + 1], data[i + 2]];
      const [r, g, b] = rgb;
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const chroma = (max - min) / 255;
      const luma = (max + min) / 510;
      pixels.push({ luma, rgb });
      if (chroma < 0.18 || luma < 0.15 || luma > 0.9) continue;
      let hue =
        max === r
          ? ((g - b) / (max - min)) % 6
          : max === g
            ? (b - r) / (max - min) + 2
            : (r - g) / (max - min) + 4;
      hue = (hue * 60 + 360) % 360;
      const bin = bins[Math.floor(hue / (360 / BINS)) % BINS];
      const weight = chroma * chroma;
      bin.weight += weight;
      rgb.forEach((v, c) => (bin.rgb[c] += v * weight));
    }

    const ranked = bins
      .map((bin, index) => ({ ...bin, index }))
      .filter((bin) => bin.weight > 0)
      .sort((a, b) => b.weight - a.weight);
    if (!ranked.length) return FALLBACK;

    const picked: typeof ranked = [];
    for (const bin of ranked) {
      const apart = picked.every(
        (p) => Math.min(Math.abs(p.index - bin.index), BINS - Math.abs(p.index - bin.index)) >= 3
      );
      if (apart) picked.push(bin);
      if (picked.length === 3) break;
    }
    // Fewer than three well-separated hues (a two-tone photo): take the next heaviest bins.
    for (const bin of ranked) {
      if (picked.length === 3) break;
      if (!picked.includes(bin)) picked.push(bin);
    }
    while (picked.length < 3) picked.push(picked[0]);

    pixels.sort((a, b) => a.luma - b.luma);
    const slice = Math.ceil(pixels.length * 0.12);
    const average = (list: typeof pixels) =>
      [0, 1, 2].map((c) => list.reduce((sum, p) => sum + p.rgb[c], 0) / list.length);

    return {
      hues: picked.map((bin) => hex(bin.rgb.map((v) => v / bin.weight))) as Palette['hues'],
      shadow: hex(average(pixels.slice(0, slice))),
      light: hex(average(pixels.slice(-slice))),
    };
  } catch {
    return FALLBACK;
  }
}
