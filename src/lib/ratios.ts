export type Orientation = 'portrait' | 'landscape';
export type FitMode = 'fill' | 'fit';
export type SharpnessTier = 'crisp' | 'good' | 'low';

export interface RatioPreset {
  id: string;
  label: string;
  shortCode: string;
  /** Width / Height in portrait orientation (width <= height) */
  portraitAspect: number;
  /** Standard max print target in inches (portrait: [w, h]) */
  targetInches: [number, number];
  /** Human-readable print sizes included in Etsy buyer pack */
  printSizesInches: string[];
  printSizesCm: string[];
  defaultSelected: boolean;
  description: string;
}

export const RATIO_PRESETS: RatioPreset[] = [
  {
    id: '2x3',
    label: '2:3 Ratio',
    shortCode: '2:3',
    portraitAspect: 2 / 3,
    targetInches: [24, 36],
    printSizesInches: ['4×6"', '6×9"', '8×12"', '10×15"', '12×18"', '16×24"', '20×30"', '24×36"'],
    printSizesCm: ['10×15 cm', '20×30 cm', '30×45 cm', '40×60 cm', '50×75 cm', '60×90 cm'],
    defaultSelected: true,
    description: 'Classic poster & DSLR frame ratio up to 24×36".',
  },
  {
    id: '3x4',
    label: '3:4 Ratio',
    shortCode: '3:4',
    portraitAspect: 3 / 4,
    targetInches: [18, 24],
    printSizesInches: ['6×8"', '9×12"', '12×16"', '15×20"', '18×24"'],
    printSizesCm: ['15×20 cm', '30×40 cm', '45×60 cm'],
    defaultSelected: true,
    description: 'Popular medium wall print ratio up to 18×24".',
  },
  {
    id: '4x5',
    label: '4:5 Ratio',
    shortCode: '4:5',
    portraitAspect: 4 / 5,
    targetInches: [16, 20],
    printSizesInches: ['4×5"', '8×10"', '12×15"', '16×20"', '24×30"'],
    printSizesCm: ['10×12.5 cm', '20×25 cm', '40×50 cm'],
    defaultSelected: true,
    description: 'Standard US tabletop & 8×10 / 16×20 gallery frame.',
  },
  {
    id: '11x14',
    label: '11×14 Size',
    shortCode: '11x14',
    portraitAspect: 11 / 14,
    targetInches: [11, 14],
    printSizesInches: ['11×14"', '22×28"'],
    printSizesCm: ['28×35.5 cm'],
    defaultSelected: true,
    description: 'Dedicated matted frame size (cannot be cropped cleanly from 4:5).',
  },
  {
    id: 'iso-a',
    label: 'ISO A-Series',
    shortCode: 'ISO-A',
    portraitAspect: 1 / Math.SQRT2,
    targetInches: [16.54, 23.39], // A2 at 300 DPI: 4961 x 7016 px
    printSizesInches: ['A5 (5.8×8.3")', 'A4 (8.3×11.7")', 'A3 (11.7×16.5")', 'A2 (16.5×23.4")', 'A1 (23.4×33.1")'],
    printSizesCm: ['A5 (14.8×21 cm)', 'A4 (21×29.7 cm)', 'A3 (29.7×42 cm)', 'A2 (42×59.4 cm)'],
    defaultSelected: true,
    description: 'International ISO 216 paper sizes for UK/EU/AU buyers.',
  },
  {
    id: '5x7',
    label: '5:7 Ratio',
    shortCode: '5:7',
    portraitAspect: 5 / 7,
    targetInches: [10, 14],
    printSizesInches: ['5×7"', '10×14"', '15×21"'],
    printSizesCm: ['13×18 cm', '25×35 cm'],
    defaultSelected: false,
    description: 'Greeting card & compact frame ratio.',
  },
  {
    id: '1x1',
    label: '1:1 Square',
    shortCode: '1:1',
    portraitAspect: 1,
    targetInches: [20, 20],
    printSizesInches: ['8×8"', '10×10"', '12×12"', '16×16"', '20×20"'],
    printSizesCm: ['20×20 cm', '30×30 cm', '50×50 cm'],
    defaultSelected: false,
    description: 'Square gallery wall & album cover format.',
  },
];

export interface CropAdjustment {
  offsetX: number; // -1..1
  offsetY: number; // -1..1
  zoom: number;    // 1..2.5
  fitMode: FitMode;
}

export function defaultAdjustment(): CropAdjustment {
  return { offsetX: 0, offsetY: 0, zoom: 1, fitMode: 'fill' };
}

export function getOrientedAspect(preset: RatioPreset, orientation: Orientation): number {
  if (preset.portraitAspect === 1) return 1;
  return orientation === 'portrait' ? preset.portraitAspect : 1 / preset.portraitAspect;
}

export function getTargetPixelSize(
  preset: RatioPreset,
  orientation: Orientation,
  dpi = 300
): { width: number; height: number } {
  const [pw, ph] = preset.targetInches;
  const wIn = orientation === 'portrait' ? pw : ph;
  const hIn = orientation === 'portrait' ? ph : pw;
  return {
    width: Math.round(wIn * dpi),
    height: Math.round(hIn * dpi),
  };
}

export interface DpiAssessment {
  effectiveDpi: number;
  tier: SharpnessTier;
  tierLabel: string;
  sourceCropWidthPx: number;
  sourceCropHeightPx: number;
  targetWidthPx: number;
  targetHeightPx: number;
  maxCrispInches: { width: number; height: number };
}

export interface FrameSizeSharpness {
  sizeLabel: string;
  effectiveDpi: number;
  tier: SharpnessTier;
}

export function getCropSourceDimensions(
  sourceWidth: number,
  sourceHeight: number,
  preset: RatioPreset,
  orientation: Orientation,
  adjustment: CropAdjustment
): { cropW: number; cropH: number } {
  const targetAspect = getOrientedAspect(preset, orientation);
  const srcAspect = sourceWidth / Math.max(1, sourceHeight);
  const zoom = Math.max(1, adjustment.zoom);

  if (adjustment.fitMode === 'fit') {
    return { cropW: sourceWidth / zoom, cropH: sourceHeight / zoom };
  }
  if (srcAspect > targetAspect) {
    const cropH = sourceHeight / zoom;
    return { cropW: cropH * targetAspect, cropH };
  }
  const cropW = sourceWidth / zoom;
  return { cropW, cropH: cropW / targetAspect };
}

export function getExportPixelSize(
  sourceWidth: number,
  sourceHeight: number,
  preset: RatioPreset,
  orientation: Orientation,
  adjustment: CropAdjustment,
  preventUpscale: boolean,
  dpi = 300
): { width: number; height: number; wasCapped: boolean } {
  const target = getTargetPixelSize(preset, orientation, dpi);
  if (!preventUpscale) {
    return { ...target, wasCapped: false };
  }
  const { cropW, cropH } = getCropSourceDimensions(
    sourceWidth,
    sourceHeight,
    preset,
    orientation,
    adjustment
  );
  if (cropW >= target.width && cropH >= target.height) {
    return { ...target, wasCapped: false };
  }
  const aspect = getOrientedAspect(preset, orientation);
  const cappedW = Math.max(120, Math.min(target.width, Math.round(cropW)));
  const cappedH = Math.max(120, Math.round(cappedW / aspect));
  return { width: cappedW, height: cappedH, wasCapped: true };
}

function parseSizeInches(label: string): [number, number] | null {
  // Handle ISO A-series like "A4 (8.3×11.7\")" or standard "8×10\""
  const parens = label.match(/(\d+(?:\.\d+)?)\s*[×x]\s*(\d+(?:\.\d+)?)/);
  if (!parens) return null;
  const a = Number(parens[1]);
  const b = Number(parens[2]);
  return Number.isFinite(a) && Number.isFinite(b) && a > 0 && b > 0 ? [a, b] : null;
}

export function assessFrameSizes(
  sourceWidth: number,
  sourceHeight: number,
  preset: RatioPreset,
  orientation: Orientation,
  adjustment: CropAdjustment
): FrameSizeSharpness[] {
  const { cropW, cropH } = getCropSourceDimensions(
    sourceWidth,
    sourceHeight,
    preset,
    orientation,
    adjustment
  );
  const results: FrameSizeSharpness[] = [];
  for (const label of preset.printSizesInches) {
    const dims = parseSizeInches(label);
    if (!dims) continue;
    const wIn = orientation === 'portrait' ? dims[0] : dims[1];
    const hIn = orientation === 'portrait' ? dims[1] : dims[0];
    const effectiveDpi = Math.round(Math.min(cropW / wIn, cropH / hIn));
    let tier: SharpnessTier = 'low';
    if (effectiveDpi >= 300) tier = 'crisp';
    else if (effectiveDpi >= 200) tier = 'good';
    results.push({ sizeLabel: label, effectiveDpi, tier });
  }
  return results;
}

/**
 * Evaluates true print sharpness given source dimensions, target ratio/orientation, and zoom.
 */
export function assessPrintDpi(
  sourceWidth: number,
  sourceHeight: number,
  preset: RatioPreset,
  orientation: Orientation,
  adjustment: CropAdjustment,
  targetDpi = 300
): DpiAssessment {
  const { cropW, cropH } = getCropSourceDimensions(
    sourceWidth,
    sourceHeight,
    preset,
    orientation,
    adjustment
  );

  const target = getTargetPixelSize(preset, orientation, targetDpi);
  const [pw, ph] = preset.targetInches;
  const wIn = orientation === 'portrait' ? pw : ph;
  const hIn = orientation === 'portrait' ? ph : pw;

  const dpiX = cropW / wIn;
  const dpiY = cropH / hIn;
  const effectiveDpi = Math.round(Math.min(dpiX, dpiY));

  let tier: SharpnessTier = 'low';
  let tierLabel = 'Low Res (<200 DPI)';
  if (effectiveDpi >= 300) {
    tier = 'crisp';
    tierLabel = 'Crisp 300+ DPI';
  } else if (effectiveDpi >= 200) {
    tier = 'good';
    tierLabel = 'Good 200–299 DPI';
  }

  return {
    effectiveDpi,
    tier,
    tierLabel,
    sourceCropWidthPx: Math.round(cropW),
    sourceCropHeightPx: Math.round(cropH),
    targetWidthPx: target.width,
    targetHeightPx: target.height,
    maxCrispInches: {
      width: Number((cropW / targetDpi).toFixed(1)),
      height: Number((cropH / targetDpi).toFixed(1)),
    },
  };
}

export function buildRatioFileName(
  prefix: string,
  preset: RatioPreset,
  orientation: Orientation,
  format: 'jpeg' | 'png' = 'jpeg'
): string {
  const cleanPrefix = prefix
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'Artwork';
  const orientTag = orientation === 'portrait' ? 'Portrait' : 'Landscape';
  const ext = format === 'png' ? 'png' : 'jpg';
  return `${cleanPrefix}_${preset.shortCode.replace(':', 'x')}_${orientTag}_300DPI.${ext}`;
}
