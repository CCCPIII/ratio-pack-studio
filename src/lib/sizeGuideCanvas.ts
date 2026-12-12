import type { Orientation, RatioPreset } from './ratios';

export interface SizeGuideOptions {
  shopName: string;
  artworkTitle: string;
  orientation: Orientation;
  presets: RatioPreset[];
}

export function renderSizeGuideCanvas(options: SizeGuideOptions): HTMLCanvasElement {
  const width = 1600;
  const height = 2000;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  // Warm archival paper background
  ctx.fillStyle = '#FAF9F6';
  ctx.fillRect(0, 0, width, height);

  // Inner editorial frame border
  ctx.strokeStyle = '#D6D3CD';
  ctx.lineWidth = 3;
  ctx.strokeRect(64, 64, width - 128, height - 128);

  // Header badge
  ctx.fillStyle = '#C84B31';
  ctx.fillRect(110, 120, 14, 72);

  ctx.fillStyle = '#18181B';
  ctx.font = '700 54px Georgia, serif';
  ctx.fillText('Print Size & Framing Guide', 148, 166);

  ctx.fillStyle = '#52525B';
  ctx.font = '500 26px system-ui, -apple-system, sans-serif';
  const subtitle = `${options.shopName.trim() || 'Digital Print Studio'}  •  ${
    options.artworkTitle.trim() || '300 DPI Archival Download Pack'
  }  •  ${options.orientation === 'portrait' ? 'Portrait' : 'Landscape'}`;
  ctx.fillText(subtitle, 148, 212);

  // Divider
  ctx.strokeStyle = '#E4E2DC';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(110, 260);
  ctx.lineTo(width - 110, 260);
  ctx.stroke();

  // Intro tip box
  ctx.fillStyle = '#F2EFE9';
  ctx.fillRect(110, 295, width - 220, 112);
  ctx.fillStyle = '#27272A';
  ctx.font = '600 24px system-ui, -apple-system, sans-serif';
  ctx.fillText('How to pick the right file for your frame:', 142, 342);
  ctx.fillStyle = '#52525B';
  ctx.font = '400 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    'Each ZIP file is formatted at 300 DPI. Match your frame dimensions below so nothing gets awkwardly cropped.',
    142,
    380
  );

  // Ratio cards grid (up to 7 presets cleanly stacked)
  const startY = 450;
  const rowH = 190;
  const list = options.presets.slice(0, 7);

  list.forEach((preset, idx) => {
    const y = startY + idx * rowH;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#E4E2DC';
    ctx.lineWidth = 2;
    ctx.fillRect(110, y, width - 220, 164);
    ctx.strokeRect(110, y, width - 220, 164);

    // Visual mini-frame diagram on left
    const boxX = 148;
    const boxY = y + 26;
    const maxMini = 108;
    const asp = options.orientation === 'portrait' ? preset.portraitAspect : 1 / preset.portraitAspect;
    let rw = maxMini;
    let rh = maxMini / asp;
    if (rh > maxMini) {
      rh = maxMini;
      rw = maxMini * asp;
    }
    const rx = boxX + (maxMini - rw) / 2;
    const ry = boxY + (maxMini - rh) / 2;
    ctx.fillStyle = '#FAF9F6';
    ctx.strokeStyle = '#C84B31';
    ctx.lineWidth = 3;
    ctx.fillRect(rx, ry, rw, rh);
    ctx.strokeRect(rx, ry, rw, rh);

    // Title & file hint
    ctx.fillStyle = '#18181B';
    ctx.font = '700 30px Georgia, serif';
    ctx.fillText(preset.label, 290, y + 58);

    ctx.fillStyle = '#C84B31';
    ctx.font = '600 21px ui-monospace, monospace';
    ctx.fillText(`File tag: ${preset.shortCode.replace(':', 'x')}_300DPI`, 290, y + 92);

    ctx.fillStyle = '#27272A';
    ctx.font = '500 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(`Inches: ${preset.printSizesInches.join('  •  ')}`, 290, y + 126);

    ctx.fillStyle = '#71717A';
    ctx.font = '400 20px system-ui, -apple-system, sans-serif';
    ctx.fillText(`Metric: ${preset.printSizesCm.join('  •  ')}`, 290, y + 153);
  });

  // Footer printing tips
  const footY = height - 155;
  ctx.strokeStyle = '#E4E2DC';
  ctx.beginPath();
  ctx.moveTo(110, footY);
  ctx.lineTo(width - 110, footY);
  ctx.stroke();

  ctx.fillStyle = '#52525B';
  ctx.font = '400 20px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    'Printing Tip: Print at 100% / "Actual Size" (disable "Fit to Page") on matte archival paper (200–300 gsm).',
    110,
    footY + 42
  );
  ctx.fillStyle = '#71717A';
  ctx.font = '400 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('Generated locally with RatioPack Studio — 100% browser-side 300 DPI packaging', 110, footY + 78);

  return canvas;
}

export function buildReadmeTxt(options: SizeGuideOptions): string {
  const lines: string[] = [
    `${options.artworkTitle || 'Digital Print Pack'} — Print Size & Framing Guide`,
    `Shop / Studio: ${options.shopName || 'RatioPack Studio'}`,
    `Orientation: ${options.orientation.toUpperCase()}`,
    'Resolution: 300 DPI (Embedded JFIF DPI Header)',
    '',
    'INCLUDED FILES & MATCHING FRAME SIZES:',
    '---------------------------------------',
  ];
  for (const p of options.presets) {
    lines.push(`* ${p.label} [${p.shortCode.replace(':', 'x')}]`);
    lines.push(`  Inches: ${p.printSizesInches.join(', ')}`);
    lines.push(`  Metric: ${p.printSizesCm.join(', ')}`);
    lines.push('');
  }
  lines.push('PRINTING TIPS:');
  lines.push('- Always print at 100% / Actual Size (turn off Fit-to-Page).');
  lines.push('- For best results use 200-300 gsm matte archival cotton or fine-art paper.');
  lines.push('- Colors may vary slightly depending on printer calibration and paper finish.');
  return lines.join('\r\n');
}
