// Photo pipeline: public/images/** -> public/photos/<id>-<width>.{avif,webp} + src/data/photos.json
//
//   npm run photos              build missing variants, rewrite the manifest, delete orphaned variants
//   npm run photos -- --shrink  first resize originals over MAX_EDGE in place (lossy; EXIF is kept)
//   npm run photos -- --check   write nothing; exit 1 if the manifest points at a missing variant
//
// <id> is a hash of the original's bytes, so byte-identical files share one set of variants and a
// replaced photo gets new ones. Changing a quality setting does not invalidate anything: delete
// public/photos and re-run.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import exifReader from 'exif-reader';
import sharp from 'sharp';

const SRC = 'public/images';
const OUT = 'public/photos';
const MANIFEST = 'src/data/photos.json';
const WIDTHS = [480, 960, 1920];
const FORMATS = { avif: { quality: 50 }, webp: { quality: 75 } };
const MAX_EDGE = 3840;

const variantFiles = (photo) =>
  photo.widths.flatMap((w) => Object.keys(FORMATS).map((ext) => `${photo.id}-${w}.${ext}`));
const hasVariants = (photo) => variantFiles(photo).every((f) => fs.existsSync(path.join(OUT, f)));
const readManifest = () =>
  fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) : {};

// Never upscale. Keep the original's own width when it adds real detail over the last standard one.
function widthsFor(width) {
  const widths = WIDTHS.filter((w) => w <= width);
  if (width < WIDTHS.at(-1) && width > (widths.at(-1) ?? 0) * 1.2) widths.push(width);
  return widths;
}

function readExif(buffer) {
  if (!buffer) return {};
  try {
    const { Image = {}, Photo = {}, GPSInfo: gps = {} } = exifReader(buffer);
    const degrees = ([d, m, s], ref) =>
      +((d + m / 60 + s / 3600) * (/[SW]/.test(ref) ? -1 : 1)).toFixed(5);
    const make = Image.Make?.trim();
    const model = Image.Model?.trim();
    const out = {};
    // EXIF times are local wall-clock; the zone is only known when the camera recorded an offset.
    if (Photo.DateTimeOriginal instanceof Date)
      out.takenAt =
        Photo.DateTimeOriginal.toISOString().slice(0, 19) + (Photo.OffsetTimeOriginal ?? '');
    if (gps.GPSLatitude && gps.GPSLongitude)
      out.gps = {
        lat: degrees(gps.GPSLatitude, gps.GPSLatitudeRef),
        lng: degrees(gps.GPSLongitude, gps.GPSLongitudeRef),
      };
    if (model)
      out.camera =
        !make || model.toLowerCase().startsWith(make.split(' ')[0].toLowerCase())
          ? model
          : `${make} ${model}`;
    return out;
  } catch (err) {
    console.warn(`photos: unreadable EXIF ignored (${err.message})`);
    return {};
  }
}

async function build(buf, id) {
  const meta = await sharp(buf).metadata();
  const { width, height } = meta.autoOrient;
  const widths = widthsFor(width);
  // sharp drops metadata on output, so variants carry no EXIF or GPS.
  await Promise.all(
    widths.flatMap((w) =>
      Object.entries(FORMATS).map(([ext, options]) =>
        sharp(buf)
          .autoOrient()
          .resize({ width: w })
          .toFormat(ext, options)
          .toFile(path.join(OUT, `${id}-${w}.${ext}`))
      )
    )
  );
  const blur = await sharp(buf).autoOrient().resize({ width: 16 }).webp({ quality: 40 }).toBuffer();
  return { id, width, height, widths, blur: blur.toString('base64'), ...readExif(meta.exif) };
}

async function shrink(buf, file) {
  const meta = await sharp(buf).metadata();
  if (Math.max(meta.width, meta.height) <= MAX_EDGE) return buf;
  // Re-encode in the format of the bytes, not the extension: some .png files here are JPEG data.
  const out = await sharp(buf)
    .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: 'inside' })
    .keepMetadata()
    .toFormat(meta.format, { quality: 85 })
    .toBuffer();
  fs.writeFileSync(file, out);
  const mb = (n) => (n / 1e6).toFixed(1);
  console.log(`shrunk ${file}: ${meta.width}x${meta.height}, ${mb(buf.length)} -> ${mb(out.length)} MB`);
  return out;
}

function check() {
  const manifest = readManifest();
  const missing = Object.entries(manifest).flatMap(([src, photo]) =>
    variantFiles(photo)
      .filter((f) => !fs.existsSync(path.join(OUT, f)))
      .map((f) => `  ${src} -> ${OUT}/${f}`)
  );
  if (missing.length) {
    console.error(`photos: ${missing.length} variant(s) missing, run "npm run photos":`);
    console.error(missing.join('\n'));
    process.exit(1);
  }
  console.log(`photos: ${Object.keys(manifest).length} manifest entries, all variants present`);
}

async function main() {
  const cached = new Map(Object.values(readManifest()).map((photo) => [photo.id, photo]));
  const manifest = {};
  let built = 0;
  fs.mkdirSync(OUT, { recursive: true });

  const files = fs
    .readdirSync(SRC, { recursive: true })
    .filter((f) => /\.(jpe?g|png|webp)$/i.test(f))
    .sort();
  for (const file of files) {
    const abs = path.join(SRC, file);
    let buf = fs.readFileSync(abs);
    if (process.argv.includes('--shrink')) buf = await shrink(buf, abs);

    const id = createHash('sha256').update(buf).digest('hex').slice(0, 12);
    let photo = cached.get(id);
    const current =
      photo && String(photo.widths) === String(widthsFor(photo.width)) && hasVariants(photo);
    if (!current) {
      photo = await build(buf, id);
      cached.set(id, photo);
      built++;
    }
    manifest[`/images/${file.split(path.sep).join('/')}`] = photo;
  }

  // OUT holds generated files only: anything the manifest no longer references is stale.
  const keep = new Set(Object.values(manifest).flatMap(variantFiles));
  const stale = fs.readdirSync(OUT).filter((f) => !keep.has(f));
  for (const f of stale) fs.rmSync(path.join(OUT, f));

  // One entry per line keeps diffs readable.
  const lines = Object.entries(manifest).map(
    ([src, photo]) => `  ${JSON.stringify(src)}: ${JSON.stringify(photo)}`
  );
  fs.writeFileSync(MANIFEST, `{\n${lines.join(',\n')}\n}\n`);

  const unique = new Set(Object.values(manifest).map((photo) => photo.id)).size;
  console.log(
    `photos: ${files.length} files, ${unique} unique, ${built} built, ` +
      `${unique - built} up to date, ${stale.length} stale variant(s) removed`
  );
}

if (process.argv.includes('--check')) check();
else await main();
