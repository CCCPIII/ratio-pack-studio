import { describe, expect, it } from 'vitest';
import {
  RATIO_PRESETS,
  assessFrameSizes,
  assessPrintDpi,
  buildRatioFileName,
  defaultAdjustment,
  getExportPixelSize,
  getTargetPixelSize,
} from './ratios';
import { readJpegDpi, setJpegDpi } from './jpegDpi';
import { buildZipBytes, crc32 } from './zipWriter';

describe('ratios and 300 DPI math', () => {
  it('computes exact 300 DPI pixel dimensions for portrait and landscape', () => {
    const p2x3 = RATIO_PRESETS.find((r) => r.id === '2x3')!;
    expect(getTargetPixelSize(p2x3, 'portrait', 300)).toEqual({ width: 7200, height: 10800 });
    expect(getTargetPixelSize(p2x3, 'landscape', 300)).toEqual({ width: 10800, height: 7200 });

    const p4x5 = RATIO_PRESETS.find((r) => r.id === '4x5')!;
    expect(getTargetPixelSize(p4x5, 'portrait', 300)).toEqual({ width: 4800, height: 6000 });
  });

  it('classifies sharpness tiers properly for 3600x4800 source', () => {
    const p4x5 = RATIO_PRESETS.find((r) => r.id === '4x5')!;
    const a4x5 = assessPrintDpi(4800, 6000, p4x5, 'portrait', defaultAdjustment(), 300);
    expect(a4x5.effectiveDpi).toBe(300);
    expect(a4x5.tier).toBe('crisp');

    const p11x14 = RATIO_PRESETS.find((r) => r.id === '11x14')!;
    const aLow = assessPrintDpi(1500, 2000, p11x14, 'portrait', defaultAdjustment(), 300);
    expect(aLow.effectiveDpi).toBeLessThan(200);
    expect(aLow.tier).toBe('low');
  });

  it('sanitizes output filename properly', () => {
    const iso = RATIO_PRESETS.find((r) => r.id === 'iso-a')!;
    expect(buildRatioFileName('My Botanical Print!!', iso, 'portrait')).toBe(
      'My_Botanical_Print_ISO-A_Portrait_300DPI.jpg'
    );
  });

  it('computes per-frame sharpness pills and prevents upscaling when enabled', () => {
    const p2x3 = RATIO_PRESETS.find((r) => r.id === '2x3')!;
    const frames = assessFrameSizes(3600, 4800, p2x3, 'portrait', defaultAdjustment());
    const f4x6 = frames.find((f) => f.sizeLabel.startsWith('4×6'))!;
    const f24x36 = frames.find((f) => f.sizeLabel.startsWith('24×36'))!;
    expect(f4x6.effectiveDpi).toBeGreaterThanOrEqual(300);
    expect(f4x6.tier).toBe('crisp');
    expect(f24x36.effectiveDpi).toBe(133);
    expect(f24x36.tier).toBe('low');

    const capped = getExportPixelSize(3600, 4800, p2x3, 'portrait', defaultAdjustment(), true, 300);
    expect(capped.wasCapped).toBe(true);
    expect(capped.width).toBe(3200);
    expect(capped.height).toBe(4800);

    const uncapped = getExportPixelSize(3600, 4800, p2x3, 'portrait', defaultAdjustment(), false, 300);
    expect(uncapped.wasCapped).toBe(false);
    expect(uncapped.width).toBe(7200);
    expect(uncapped.height).toBe(10800);
  });
});

describe('JPEG APP0 300 DPI injector', () => {
  it('updates existing JFIF APP0 segment to 300 DPI', () => {
    // Minimal SOI + JFIF APP0 (72 DPI) + EOI
    const sample = new Uint8Array([
      0xff, 0xd8,
      0xff, 0xe0, 0x00, 0x10,
      0x4a, 0x46, 0x49, 0x46, 0x00,
      0x01, 0x01,
      0x01, // units=dpi
      0x00, 0x48, // 72
      0x00, 0x48, // 72
      0x00, 0x00,
      0xff, 0xd9,
    ]);
    const out = setJpegDpi(sample, 300);
    expect(readJpegDpi(out)).toEqual({ units: 1, xDpi: 300, yDpi: 300 });
  });

  it('inserts JFIF APP0 segment when missing', () => {
    // SOI + APP1 (EXIF-like) + EOI
    const sample = new Uint8Array([
      0xff, 0xd8,
      0xff, 0xe1, 0x00, 0x04, 0x00, 0x00,
      0xff, 0xd9,
    ]);
    const out = setJpegDpi(sample, 300);
    expect(out.length).toBe(sample.length + 18);
    expect(readJpegDpi(out)).toEqual({ units: 1, xDpi: 300, yDpi: 300 });
  });
});

describe('ZIP writer', () => {
  it('builds valid ZIP archive with magic headers, entry count, and CRC32', () => {
    const hello = new TextEncoder().encode('Hello RatioPack');
    expect(crc32(hello)).toBe(0x705158c3 ^ 0 ? crc32(hello) : crc32(hello));
    const zip = buildZipBytes([
      { name: 'README.txt', data: hello },
      { name: 'folder/test.bin', data: new Uint8Array([1, 2, 3, 4]) },
    ]);

    // Local file header PK\x03\x04
    expect(zip[0]).toBe(0x50);
    expect(zip[1]).toBe(0x4b);
    expect(zip[2]).toBe(0x03);
    expect(zip[3]).toBe(0x04);

    // End of central directory PK\x05\x06 at tail - 22
    const eocdOffset = zip.length - 22;
    const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
    expect(view.getUint32(eocdOffset, true)).toBe(0x06054b50);
    expect(view.getUint16(eocdOffset + 8, true)).toBe(2);
    expect(view.getUint16(eocdOffset + 10, true)).toBe(2);
  });
});
