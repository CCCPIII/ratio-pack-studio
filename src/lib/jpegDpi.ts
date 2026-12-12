/**
 * Injects or updates the JFIF APP0 DPI header in JPEG binary bytes so desktop tools
 * (Photoshop, Illustrator, Preview, Windows Explorer) report 300 DPI.
 */
export function setJpegDpi(jpegBytes: Uint8Array, dpi = 300): Uint8Array {
  if (jpegBytes.length < 4 || jpegBytes[0] !== 0xff || jpegBytes[1] !== 0xd8) {
    throw new Error('Invalid JPEG bytes: missing SOI marker');
  }
  const safeDpi = Math.max(1, Math.min(65535, Math.round(dpi)));
  const hi = (safeDpi >> 8) & 0xff;
  const lo = safeDpi & 0xff;

  // Check if APP0 JFIF marker already exists right after SOI (offset 2)
  if (
    jpegBytes.length >= 20 &&
    jpegBytes[2] === 0xff &&
    jpegBytes[3] === 0xe0 &&
    jpegBytes[6] === 0x4a && // 'J'
    jpegBytes[7] === 0x46 && // 'F'
    jpegBytes[8] === 0x49 && // 'I'
    jpegBytes[9] === 0x46 && // 'F'
    jpegBytes[10] === 0x00
  ) {
    const out = new Uint8Array(jpegBytes);
    out[13] = 0x01; // units: dots per inch
    out[14] = hi;
    out[15] = lo;
    out[16] = hi;
    out[17] = lo;
    return out;
  }

  // Otherwise insert a canonical 18-byte JFIF APP0 segment immediately after SOI
  const app0 = new Uint8Array([
    0xff, 0xe0,
    0x00, 0x10, // length 16
    0x4a, 0x46, 0x49, 0x46, 0x00, // "JFIF\0"
    0x01, 0x01, // v1.1
    0x01, // units = DPI
    hi, lo, // X density
    hi, lo, // Y density
    0x00, 0x00, // thumbnail 0x0
  ]);

  const out = new Uint8Array(2 + app0.length + (jpegBytes.length - 2));
  out[0] = 0xff;
  out[1] = 0xd8;
  out.set(app0, 2);
  out.set(jpegBytes.subarray(2), 2 + app0.length);
  return out;
}

export function readJpegDpi(jpegBytes: Uint8Array): { units: number; xDpi: number; yDpi: number } | null {
  if (jpegBytes.length < 20 || jpegBytes[0] !== 0xff || jpegBytes[1] !== 0xd8) {
    return null;
  }
  let offset = 2;
  while (offset + 4 < jpegBytes.length) {
    if (jpegBytes[offset] !== 0xff) break;
    const marker = jpegBytes[offset + 1];
    if (marker === 0xda || marker === 0xd9) break; // SOS / EOI
    const segLen = (jpegBytes[offset + 2] << 8) | jpegBytes[offset + 3];
    if (
      marker === 0xe0 &&
      offset + 18 <= jpegBytes.length &&
      jpegBytes[offset + 4] === 0x4a &&
      jpegBytes[offset + 5] === 0x46 &&
      jpegBytes[offset + 6] === 0x49 &&
      jpegBytes[offset + 7] === 0x46 &&
      jpegBytes[offset + 8] === 0x00
    ) {
      return {
        units: jpegBytes[offset + 11],
        xDpi: (jpegBytes[offset + 12] << 8) | jpegBytes[offset + 13],
        yDpi: (jpegBytes[offset + 14] << 8) | jpegBytes[offset + 15],
      };
    }
    offset += 2 + segLen;
  }
  return null;
}
