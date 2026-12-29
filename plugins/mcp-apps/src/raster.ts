/**
 * The raster mark of a catalogue entry, checked on its own bytes: the declared
 * type, a square side within bounds and a small file. Read from the header
 * alone, without a decoder.
 */

export const RASTER_TYPES = ['png', 'webp'] as const;
export type RasterType = (typeof RASTER_TYPES)[number];

/** The whole catalogue travels in one answer: a mark stays a tile-sized file. */
export const RASTER_MAX_BYTES = 24 * 1024;
export const RASTER_MIN_SIDE = 64;
export const RASTER_MAX_SIDE = 192;

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** The pixel size of a PNG or of a still WebP; `null` for anything else. */
function size(type: RasterType, bytes: Buffer): { width: number; height: number } | null {
  if (bytes.length < 30) return null;
  if (type === 'png') {
    // IHDR comes first by the format's own rule.
    if (!bytes.subarray(0, 8).equals(PNG_SIGNATURE) || bytes.toString('latin1', 12, 16) !== 'IHDR') return null;
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  }
  if (bytes.toString('latin1', 0, 4) !== 'RIFF' || bytes.toString('latin1', 8, 12) !== 'WEBP') return null;
  const chunk = bytes.toString('latin1', 12, 16);
  if (chunk === 'VP8 ') {
    if (bytes.readUIntBE(23, 3) !== 0x9d012a) return null;
    return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff };
  }
  if (chunk === 'VP8L') {
    if (bytes[20] !== 0x2f) return null;
    const bits = bytes.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
  }
  // The extended header, refused when it announces an animation.
  if (chunk === 'VP8X' && (bytes[20]! & 0x02) === 0) {
    return { width: bytes.readUIntLE(24, 3) + 1, height: bytes.readUIntLE(27, 3) + 1 };
  }
  return null;
}

/** Why these base64 bytes are no acceptable mark, or `null` when they are one. */
export function rasterProblem(type: RasterType, data: string): string | null {
  const bytes = Buffer.from(data, 'base64');
  if (bytes.length > RASTER_MAX_BYTES) return `image larger than ${RASTER_MAX_BYTES} bytes`;
  const found = size(type, bytes);
  if (!found) return `not a still ${type} image`;
  if (found.width !== found.height) return 'image is not square';
  if (found.width < RASTER_MIN_SIDE || found.width > RASTER_MAX_SIDE) {
    return `image side outside ${RASTER_MIN_SIDE}-${RASTER_MAX_SIDE} pixels`;
  }
  return null;
}
