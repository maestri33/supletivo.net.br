import { tilePhoto } from '../lib/photos';

interface TilePhotoProps {
  // Path of the 2 x 2 master sheet, as stored in supletivo-data.ts.
  sheet: string;
  col: 0 | 1;
  row: 0 | 1;
  // One of PHOTO_SIZES.
  sizes: string;
  eager?: boolean;
  priority?: boolean;
}

// Fills its parent. The parent keeps the label, the shape and the size.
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
