import { tilePhoto } from '../lib/photos';

interface TilePhotoProps {
  // Path of the 2 x 2 master sheet, as stored in supletivo-data.ts.
  sheet: string;
  col: 0 | 1;
  row: 0 | 1;
  // One of PHOTO_SIZES.
  sizes: string;
  // Only for photos on the first screen. Every other photo waits until it is
  // near the screen.
  eager?: boolean;
  // Only for a photo that can be the largest picture on the first screen.
  // The browser fetches it ahead of the other photos.
  priority?: boolean;
}

// Fills its parent with one photo. The parent keeps the label, the shape and
// the size. The image stretches to the parent box, as the sheet did when it
// was a background at 200% by 200%.
export function TilePhoto({
  sheet,
  col,
  row,
  sizes,
  eager = false,
  priority = false,
}: TilePhotoProps) {
  const photo = tilePhoto(sheet, col, row);
  return (
    <img
      className="sb-photo"
      src={photo.src}
      srcSet={photo.srcSet}
      sizes={sizes}
      width={photo.width}
      height={photo.height}
      alt=""
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      draggable={false}
    />
  );
}
