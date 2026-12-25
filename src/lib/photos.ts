// Responsive sources for the home photos. The files are written by
// scripts/optimize-photos.mjs, and the widths here must match that script.

const TILE_WIDTHS = [64, 96, 144, 216, 320, 448] as const;
const SEAL_WIDTHS = [144, 256, 384] as const;

export interface PhotoSource {
  src: string;
  srcSet: string;
  width: number;
  height: number;
}

function widthSet(base: string, widths: readonly number[]): string {
  return widths.map((width) => `${base}-${width}.webp ${width}w`).join(', ');
}

// A grid master is a 2 x 2 sheet of photos. This returns the photo in one cell,
// from the sheet path the data already uses, such as /images/grid-a.jpg.
export function tilePhoto(sheetUrl: string, col: 0 | 1, row: 0 | 1): PhotoSource {
  const sheet = sheetUrl.slice(sheetUrl.lastIndexOf('/') + 1).replace(/\.jpg$/, '');
  const base = `/images/tiles/${sheet}-r${row}c${col}`;
  return {
    src: `${base}-448.webp`,
    srcSet: widthSet(base, TILE_WIDTHS),
    width: 448,
    height: 600,
  };
}

export const SEAL_PHOTO: PhotoSource = {
  src: '/images/diploma-seal-256.webp',
  srcSet: widthSet('/images/diploma-seal', SEAL_WIDTHS),
  width: 256,
  height: 256,
};

// The sky always covers an area larger than the file, so it has one size.
export const SKY_PHOTO = {
  src: '/images/dawn-sky.webp',
  width: 1376,
  height: 768,
} as const;

// Same test as computeMetrics in tidewell-math.ts and the phone block in
// globals.css.
const PHONE = '(max-width: 819.98px) and (max-aspect-ratio: 11/10)';
// The sections below the story change to one column at this width.
const WIDE = '(min-width: 960.02px)';

// How wide each photo is drawn, so the browser can pick the smallest file
// that is sharp enough. These follow the layout rules in globals.css.
// The seal is small at rest, but the zoom into the diploma enlarges it before
// it leaves the screen, so its entry is the width it reaches in that zoom.
export const PHOTO_SIZES = {
  storyCard: `${PHONE} 29vw, 14.2vw`,
  processChip: `(max-width: 480px) 8.2vw, ${PHONE} 38px, 3.4vw`,
  manifestoChip: `${PHONE} 10.5vw, 5.1vw`,
  seal: `${PHONE} 40vw, 12.5vw`,
  declaration: `${WIDE} 160px, calc(100vw - 66px)`,
  stepCanvas: `(min-width: 1280px) 501px, ${WIDE} 39vw, calc(100vw - 36px)`,
  portrait: `(min-width: 1280px) 388px, ${WIDE} 30.3vw, calc(100vw - 36px)`,
  enroll: `(min-width: 1280px) 501px, ${WIDE} 39vw, calc(100vw - 36px)`,
  showcase: `${WIDE} 280px, calc(100vw - 128px)`,
  thumb:
    '(max-width: 389.98px) calc(100vw - 100px), (max-width: 559.98px) calc(50vw - 65px), 176px',
} as const;
