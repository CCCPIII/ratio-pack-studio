/**
 * Generates a high-resolution (3600x4800) botanical geometric mid-century art poster
 * directly on an offscreen Canvas so users can test crisp 300-DPI cropping immediately.
 */
export async function generateSampleArtworkDataUrl(): Promise<{
  dataUrl: string;
  width: number;
  height: number;
  fileName: string;
}> {
  const width = 3600;
  const height = 4800;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  // Warm cream background
  ctx.fillStyle = '#F3EFE4';
  ctx.fillRect(0, 0, width, height);

  // Subtle paper grain dots
  ctx.fillStyle = 'rgba(24,24,27,0.03)';
  for (let i = 0; i < 4500; i++) {
    const x = (i * 7919) % width;
    const y = (i * 6271) % height;
    ctx.fillRect(x, y, 4, 4);
  }

  // Terracotta arch backdrop
  ctx.fillStyle = '#C85A3F';
  ctx.beginPath();
  ctx.arc(width / 2, 1900, 1180, Math.PI, 0, false);
  ctx.lineTo(width / 2 + 1180, 3850);
  ctx.lineTo(width / 2 - 1180, 3850);
  ctx.closePath();
  ctx.fill();

  // Golden sun disk
  ctx.fillStyle = '#E8B86D';
  ctx.beginPath();
  ctx.arc(width / 2 + 260, 1520, 460, 0, Math.PI * 2);
  ctx.fill();

  // Deep forest horizon hills
  ctx.fillStyle = '#253D34';
  ctx.beginPath();
  ctx.moveTo(width / 2 - 1180, 3150);
  ctx.quadraticCurveTo(width / 2 - 420, 2550, width / 2 + 220, 3050);
  ctx.quadraticCurveTo(width / 2 + 780, 3450, width / 2 + 1180, 2900);
  ctx.lineTo(width / 2 + 1180, 3850);
  ctx.lineTo(width / 2 - 1180, 3850);
  ctx.closePath();
  ctx.fill();

  // Botanical stem & leaves
  ctx.strokeStyle = '#F3EFE4';
  ctx.lineWidth = 24;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(width / 2 - 220, 3850);
  ctx.quadraticCurveTo(width / 2 - 140, 2750, width / 2 - 40, 1850);
  ctx.stroke();

  const leaves: Array<[number, number, number, number]> = [
    [width / 2 - 115, 2950, -0.7, 260],
    [width / 2 - 90, 2650, 0.65, 240],
    [width / 2 - 75, 2350, -0.6, 210],
    [width / 2 - 55, 2080, 0.55, 175],
  ];
  ctx.fillStyle = '#F3EFE4';
  for (const [lx, ly, angle, len] of leaves) {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.45, -len * 0.34, len, 0);
    ctx.quadraticCurveTo(len * 0.45, len * 0.34, 0, 0);
    ctx.fill();
    ctx.restore();
  }

  // Editorial caption below arch
  ctx.fillStyle = '#18181B';
  ctx.textAlign = 'center';
  ctx.font = '600 92px Georgia, serif';
  ctx.fillText('SOLSTICE BOTANICAL', width / 2, 4120);
  ctx.fillStyle = '#52525B';
  ctx.font = '500 44px system-ui, sans-serif';
  ctx.fillText('ARCHIVAL EDITION  •  3600 × 4800 PX', width / 2, 4215);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
  return {
    dataUrl,
    width,
    height,
    fileName: 'Solstice_Botanical_Sample.jpg',
  };
}
