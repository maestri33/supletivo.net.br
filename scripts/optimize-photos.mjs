// Builds the WebP files the home page serves from the master JPEGs in
// public/images. Run it by hand after a master changes:
//
//   node scripts/optimize-photos.mjs
//
// The masters stay untouched. Each grid master is a 2 x 2 sheet of photos, and
// every photo is cut out along the sheet's own cell lines, so the crop is the
// one the page already showed. The widths below must match src/lib/photos.ts.
// sharp is installed with Astro, so there is no extra dependency.
import { mkdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const imagesDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../public/images'
);
const tilesDir = path.join(imagesDir, 'tiles');

const SHEETS = ['grid-a', 'grid-b', 'grid-c'];
const TILE_WIDTH = 448;
const TILE_HEIGHT = 600;
const TILE_WIDTHS = [64, 96, 144, 216, 320, 448];
const SEAL_WIDTHS = [144, 256, 384];
const TILE_QUALITY = 80;
const SKY_QUALITY = 90;
const SEAL_QUALITY = 82;

async function report(file) {
  const { size } = await stat(file);
  console.log(`${path.relative(imagesDir, file).padEnd(34)} ${size} B`);
  return size;
}

async function main() {
  await mkdir(tilesDir, { recursive: true });
  let total = 0;

  for (const sheet of SHEETS) {
    const master = path.join(imagesDir, `${sheet}.jpg`);
    for (const row of [0, 1]) {
      for (const col of [0, 1]) {
        const tile = await sharp(master)
          .extract({
            left: col * TILE_WIDTH,
            top: row * TILE_HEIGHT,
            width: TILE_WIDTH,
            height: TILE_HEIGHT,
          })
          .png()
          .toBuffer();
        for (const width of TILE_WIDTHS) {
          const out = path.join(tilesDir, `${sheet}-r${row}c${col}-${width}.webp`);
          await sharp(tile)
            .resize({ width, kernel: 'lanczos3' })
            .webp({ quality: TILE_QUALITY, effort: 6, smartSubsample: true })
            .toFile(out);
          total += await report(out);
        }
      }
    }
  }

  const sky = path.join(imagesDir, 'dawn-sky.webp');
  await sharp(path.join(imagesDir, 'dawn-sky.jpg'))
    .webp({ quality: SKY_QUALITY, effort: 6, smartSubsample: true })
    .toFile(sky);
  total += await report(sky);

  for (const width of SEAL_WIDTHS) {
    const out = path.join(imagesDir, `diploma-seal-${width}.webp`);
    await sharp(path.join(imagesDir, 'diploma-seal.jpg'))
      .resize({ width, kernel: 'lanczos3' })
      .webp({ quality: SEAL_QUALITY, effort: 6, smartSubsample: true })
      .toFile(out);
    total += await report(out);
  }

  console.log(`total ${total} B`);
}

await main();
