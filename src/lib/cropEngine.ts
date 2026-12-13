import { setJpegDpi } from './jpegDpi';
import {
  getExportPixelSize,
  getOrientedAspect,
  type CropAdjustment,
  type Orientation,
  type RatioPreset,
} from './ratios';

export interface RenderExportOptions {
  image: HTMLImageElement;
  preset: RatioPreset;
  orientation: Orientation;
  adjustment: CropAdjustment;
  dpi?: number;
  quality?: number;
  matColor?: string;
  preventUpscale?: boolean;
}

/**
 * Renders the cropped/fitted 300-DPI artwork onto a full-resolution canvas and returns
 * JPEG bytes with embedded 300-DPI JFIF metadata.
 */
export async function renderRatioJpegBytes(options: RenderExportOptions): Promise<Uint8Array> {
  const {
    image,
    preset,
    orientation,
    adjustment,
    dpi = 300,
    quality = 0.94,
    matColor = '#FFFFFF',
    preventUpscale = true,
  } = options;

  const srcW = image.naturalWidth || image.width;
  const srcH = image.naturalHeight || image.height;
  const { width: outW, height: outH } = getExportPixelSize(
    srcW,
    srcH,
    preset,
    orientation,
    adjustment,
    preventUpscale,
    dpi
  );
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  ctx.fillStyle = matColor;
  ctx.fillRect(0, 0, outW, outH);

  drawPositionedArtwork(ctx, image, outW, outH, preset, orientation, adjustment);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error('Failed to encode JPEG'));
      },
      'image/jpeg',
      quality
    );
  });

  const buf = new Uint8Array(await blob.arrayBuffer());
  return setJpegDpi(buf, dpi);
}

export async function canvasToPngBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error('Failed to encode PNG'));
    }, 'image/png');
  });
  return new Uint8Array(await blob.arrayBuffer());
}

/**
 * Shared drawing math used by both interactive live preview canvas and full-resolution export.
 */
export function drawPositionedArtwork(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  canvasW: number,
  canvasH: number,
  preset: RatioPreset,
  orientation: Orientation,
  adjustment: CropAdjustment
): void {
  const srcW = image.naturalWidth || image.width;
  const srcH = image.naturalHeight || image.height;
  const targetAspect = getOrientedAspect(preset, orientation);
  const srcAspect = srcW / Math.max(1, srcH);
  const zoom = Math.max(1, adjustment.zoom);

  if (adjustment.fitMode === 'fit') {
    // Fit whole image inside target frame with crisp archival mat border
    const paddingRatio = 0.94; // gentle 3% visual margin on outer edge
    const availW = canvasW * paddingRatio;
    const availH = canvasH * paddingRatio;
    let drawW = availW;
    let drawH = drawW / srcAspect;
    if (drawH > availH) {
      drawH = availH;
      drawW = drawH * srcAspect;
    }
    drawW *= zoom;
    drawH *= zoom;
    const maxShiftX = Math.max(0, (drawW - canvasW) / 2);
    const maxShiftY = Math.max(0, (drawH - canvasH) / 2);
    const dx = (canvasW - drawW) / 2 - adjustment.offsetX * maxShiftX;
    const dy = (canvasH - drawH) / 2 - adjustment.offsetY * maxShiftY;
    ctx.drawImage(image, 0, 0, srcW, srcH, dx, dy, drawW, drawH);
    return;
  }

  // Fill mode (crop without borders)
  let baseCropW: number;
  let baseCropH: number;
  if (srcAspect > targetAspect) {
    baseCropH = srcH;
    baseCropW = baseCropH * targetAspect;
  } else {
    baseCropW = srcW;
    baseCropH = baseCropW / targetAspect;
  }

  const cropW = baseCropW / zoom;
  const cropH = baseCropH / zoom;
  const maxPanX = Math.max(0, (srcW - cropW) / 2);
  const maxPanY = Math.max(0, (srcH - cropH) / 2);

  const sx = (srcW - cropW) / 2 + adjustment.offsetX * maxPanX;
  const sy = (srcH - cropH) / 2 + adjustment.offsetY * maxPanY;

  ctx.drawImage(image, sx, sy, cropW, cropH, 0, 0, canvasW, canvasH);
}
