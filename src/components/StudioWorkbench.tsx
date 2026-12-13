import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Download,
  Eye,
  FileImage,
  Grid,
  Maximize2,
  RotateCcw,
  Sparkles,
  Upload,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  RATIO_PRESETS,
  assessFrameSizes,
  assessPrintDpi,
  buildRatioFileName,
  defaultAdjustment,
  getExportPixelSize,
  getOrientedAspect,
  type CropAdjustment,
  type FitMode,
  type Orientation,
} from '../lib/ratios';
import { canvasToPngBytes, drawPositionedArtwork, renderRatioJpegBytes } from '../lib/cropEngine';
import { generateSampleArtworkDataUrl } from '../lib/sampleArtwork';
import { buildReadmeTxt, renderSizeGuideCanvas } from '../lib/sizeGuideCanvas';
import { buildZipBlob } from '../lib/zipWriter';

export interface StudioInitialConfig {
  heroTitle: string;
  heroSubtitle: string;
  badgeText: string;
  initialPresetIds?: string[];
  defaultActiveId?: string;
}

interface LoadedArtwork {
  src: string;
  name: string;
  width: number;
  height: number;
  image: HTMLImageElement;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function StudioWorkbench({ config }: { config: StudioInitialConfig }) {
  const [artwork, setArtwork] = useState<LoadedArtwork | null>(null);
  const [orientation, setOrientation] = useState<Orientation>('portrait');
  const [selectedIds, setSelectedIds] = useState<string[]>(
    config.initialPresetIds || RATIO_PRESETS.filter((r) => r.defaultSelected).map((r) => r.id)
  );
  const [activeId, setActiveId] = useState<string>(config.defaultActiveId || '2x3');
  const [adjustments, setAdjustments] = useState<Record<string, CropAdjustment>>({});
  const [showBleed, setShowBleed] = useState<boolean>(true);
  const [includeSizeGuide, setIncludeSizeGuide] = useState<boolean>(true);
  const [shopName, setShopName] = useState<string>('Atelier Prints');
  const [filePrefix, setFilePrefix] = useState<string>('Solstice_Print');
  const [jpegQuality, setJpegQuality] = useState<number>(0.94);
  const [preventUpscale, setPreventUpscale] = useState<boolean>(true);
  const [lastZipBytes, setLastZipBytes] = useState<number | null>(null);
  const [busyMessage, setBusyMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [guidePreviewUrl, setGuidePreviewUrl] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState<boolean>(false);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const panDragRef = useRef<{
    startX: number;
    startY: number;
    origOffsetX: number;
    origOffsetY: number;
  } | null>(null);

  const activePreset = useMemo(
    () => RATIO_PRESETS.find((r) => r.id === activeId) || RATIO_PRESETS[0],
    [activeId]
  );

  const activeAdjustment = adjustments[activePreset.id] || defaultAdjustment();

  const updateActiveAdjustment = (patch: Partial<CropAdjustment>) => {
    setAdjustments((prev) => ({
      ...prev,
      [activePreset.id]: {
        ...(prev[activePreset.id] || defaultAdjustment()),
        ...patch,
      },
    }));
  };

  const applyAllMode = (mode: FitMode) => {
    setAdjustments((prev) => {
      const next = { ...prev };
      for (const preset of RATIO_PRESETS) {
        next[preset.id] = { ...(next[preset.id] || defaultAdjustment()), fitMode: mode };
      }
      return next;
    });
  };

  const loadImageFromSrc = async (src: string, rawName: string) => {
    setErrorMessage(null);
    const img = new Image();
    img.src = src;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Could not decode that image file. Try PNG, JPG, or WebP.'));
    });

    const w = img.naturalWidth;
    const h = img.naturalHeight;
    const baseName = rawName.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]+/g, '_') || 'Artwork';
    setFilePrefix(baseName);
    setOrientation(w > h ? 'landscape' : 'portrait');
    setArtwork({ src, name: rawName, width: w, height: h, image: img });
    setStatusMessage(`Loaded ${rawName} (${w} × ${h} px) locally in your browser.`);
  };

  const handleFile = async (file: File) => {
    try {
      const reader = new FileReader();
      const dataUrl = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
      });
      await loadImageFromSrc(dataUrl, file.name);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to load image');
    }
  };

  const handleLoadSample = async () => {
    try {
      setBusyMessage('Generating 3600×4800 sample poster...');
      const sample = await generateSampleArtworkDataUrl();
      await loadImageFromSrc(sample.dataUrl, sample.fileName);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to generate sample');
    } finally {
      setBusyMessage(null);
    }
  };

  // Close modal with Escape key
  useEffect(() => {
    if (!guidePreviewUrl) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setGuidePreviewUrl(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [guidePreviewUrl]);

  // Draw live interactive crop canvas
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const aspect = getOrientedAspect(activePreset, orientation);
    const maxDim = 560;
    const cw = aspect >= 1 ? maxDim : Math.round(maxDim * aspect);
    const ch = aspect >= 1 ? Math.round(maxDim / aspect) : maxDim;
    canvas.width = cw;
    canvas.height = ch;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, cw, ch);

    if (artwork) {
      drawPositionedArtwork(
        ctx,
        artwork.image,
        cw,
        ch,
        activePreset,
        orientation,
        activeAdjustment
      );
    } else {
      ctx.fillStyle = '#FAF9F6';
      ctx.fillRect(0, 0, cw, ch);
      ctx.strokeStyle = '#D6D3CD';
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(18, 18, cw - 36, ch - 36);
      ctx.setLineDash([]);
      ctx.fillStyle = '#71717A';
      ctx.textAlign = 'center';
      ctx.font = '600 18px system-ui, sans-serif';
      ctx.fillText(`${activePreset.label} Preview`, cw / 2, ch / 2 - 8);
      ctx.font = '400 13px system-ui, sans-serif';
      ctx.fillText('Upload artwork or click "Load Sample Poster"', cw / 2, ch / 2 + 18);
    }

    if (showBleed) {
      const margin = Math.round(Math.min(cw, ch) * 0.04);
      ctx.save();
      ctx.strokeStyle = 'rgba(200, 75, 49, 0.78)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(margin, margin, cw - margin * 2, ch - margin * 2);
      ctx.fillStyle = 'rgba(200, 75, 49, 0.9)';
      ctx.font = '600 11px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('SAFE FRAME / TRIM LINE', margin + 8, margin + 16);
      ctx.restore();
    }
  }, [artwork, activePreset, orientation, activeAdjustment, showBleed]);

  const activeAssessment = useMemo(() => {
    if (!artwork) return null;
    return assessPrintDpi(
      artwork.width,
      artwork.height,
      activePreset,
      orientation,
      activeAdjustment,
      300
    );
  }, [artwork, activePreset, orientation, activeAdjustment]);

  const activeFrameSizes = useMemo(() => {
    if (!artwork) return null;
    return assessFrameSizes(
      artwork.width,
      artwork.height,
      activePreset,
      orientation,
      activeAdjustment
    );
  }, [artwork, activePreset, orientation, activeAdjustment]);

  const activeExportSize = useMemo(() => {
    if (!artwork) return null;
    return getExportPixelSize(
      artwork.width,
      artwork.height,
      activePreset,
      orientation,
      activeAdjustment,
      preventUpscale,
      300
    );
  }, [artwork, activePreset, orientation, activeAdjustment, preventUpscale]);

  const selectedPresets = useMemo(
    () => RATIO_PRESETS.filter((r) => selectedIds.includes(r.id)),
    [selectedIds]
  );

  const handleDownloadSingle = async () => {
    if (!artwork) return;
    try {
      setBusyMessage(`Rendering ${activePreset.label} at 300 DPI...`);
      setErrorMessage(null);
      const bytes = await renderRatioJpegBytes({
        image: artwork.image,
        preset: activePreset,
        orientation,
        adjustment: activeAdjustment,
        dpi: 300,
        quality: jpegQuality,
        preventUpscale,
      });
      const copy = new Uint8Array(bytes.byteLength);
      copy.set(bytes);
      const filename = buildRatioFileName(filePrefix, activePreset, orientation, 'jpeg');
      triggerDownload(new Blob([copy.buffer], { type: 'image/jpeg' }), filename);
      setStatusMessage(`Exported ${filename} with embedded 300 DPI metadata.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Single export failed');
    } finally {
      setBusyMessage(null);
    }
  };

  const handleDownloadZip = async () => {
    if (!artwork) return;
    if (selectedPresets.length === 0) {
      setErrorMessage('Select at least one ratio preset to include in the ZIP pack.');
      return;
    }

    try {
      setErrorMessage(null);
      const entries: Array<{ name: string; data: Uint8Array }> = [];
      for (let i = 0; i < selectedPresets.length; i++) {
        const preset = selectedPresets[i];
        setBusyMessage(`Encoding ${i + 1}/${selectedPresets.length}: ${preset.label} (300 DPI)...`);
        const adj = adjustments[preset.id] || defaultAdjustment();
        const jpgBytes = await renderRatioJpegBytes({
          image: artwork.image,
          preset,
          orientation,
          adjustment: adj,
          dpi: 300,
          quality: jpegQuality,
          preventUpscale,
        });
        entries.push({
          name: buildRatioFileName(filePrefix, preset, orientation, 'jpeg'),
          data: jpgBytes,
        });
      }

      if (includeSizeGuide) {
        setBusyMessage('Generating Etsy Buyer Print Size Guide...');
        const guideCanvas = renderSizeGuideCanvas({
          shopName,
          artworkTitle: filePrefix.replace(/_/g, ' '),
          orientation,
          presets: selectedPresets,
        });
        const guidePng = await canvasToPngBytes(guideCanvas);
        entries.push({
          name: `${filePrefix}_Print_Size_Guide.png`,
          data: guidePng,
        });
      }

      const readme = buildReadmeTxt({
        shopName,
        artworkTitle: filePrefix.replace(/_/g, ' '),
        orientation,
        presets: selectedPresets,
      });
      entries.push({
        name: 'README_Print_Sizes.txt',
        data: new TextEncoder().encode(readme),
      });

      setBusyMessage('Packaging ZIP archive...');
      const zipBlob = buildZipBlob(entries);
      setLastZipBytes(zipBlob.size);
      const zipName = `${filePrefix}_Etsy_300DPI_Print_Pack.zip`;
      triggerDownload(zipBlob, zipName);
      const mbStr = (zipBlob.size / (1024 * 1024)).toFixed(2);
      setStatusMessage(
        `Downloaded ${zipName} (${entries.length} files, ${mbStr} MB, all 300 DPI JFIF tagged).`
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'ZIP export failed');
    } finally {
      setBusyMessage(null);
    }
  };

  const handlePreviewSizeGuide = () => {
    const list = selectedPresets.length > 0 ? selectedPresets : RATIO_PRESETS.slice(0, 5);
    const canvas = renderSizeGuideCanvas({
      shopName,
      artworkTitle: filePrefix.replace(/_/g, ' '),
      orientation,
      presets: list,
    });
    setGuidePreviewUrl(canvas.toDataURL('image/png'));
  };

  const togglePresetSelection = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Compact Hero */}
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-zinc-200 pb-6 lg:flex-row lg:items-end">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#C84B31]/25 bg-[#C84B31]/10 px-3 py-1 text-xs font-semibold text-[#C84B31]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{config.badgeText}</span>
          </div>
          <h1 className="font-serif-editorial mt-3 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
            {config.heroTitle}
          </h1>
          <p className="mt-2.5 text-base leading-relaxed text-zinc-600">{config.heroSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleLoadSample}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-800 shadow-2xs transition hover:border-zinc-400 hover:bg-zinc-50"
          >
            <FileImage className="h-4 w-4 text-[#C84B31]" />
            <span>Load Sample Poster</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#C84B31] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#b13f27]"
          >
            <Upload className="h-4 w-4" />
            <span>Upload Artwork</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFile(f);
            }}
          />
        </div>
      </div>

      {/* Feedback Banner */}
      {errorMessage && (
        <div className="mb-5 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <span>{errorMessage}</span>
          <button type="button" onClick={() => setErrorMessage(null)} className="cursor-pointer p-1">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
      {statusMessage && !errorMessage && (
        <div className="mb-5 flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
            <span>{statusMessage}</span>
          </div>
          <button type="button" onClick={() => setStatusMessage(null)} className="cursor-pointer p-1">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Main Split Workbench */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column: Upload & Ratio Cards */}
        <div className="space-y-5 lg:col-span-5">
          {/* Dropzone / Source Info */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              const f = e.dataTransfer.files?.[0];
              if (f) void handleFile(f);
            }}
            className={`rounded-xl border-2 border-dashed p-5 transition ${
              dragActive
                ? 'border-[#C84B31] bg-[#C84B31]/5'
                : 'border-zinc-300 bg-white'
            }`}
          >
            {artwork ? (
              <div className="flex items-center gap-4">
                <img
                  src={artwork.src}
                  alt="Source preview"
                  className="h-16 w-16 rounded-md border border-zinc-200 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-zinc-900">{artwork.name}</div>
                  <div className="tabular-nums mt-0.5 text-xs text-zinc-600">
                    Source: {artwork.width} × {artwork.height} px •{' '}
                    {artwork.width > artwork.height ? 'Landscape' : 'Portrait'}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="cursor-pointer text-xs font-semibold text-[#C84B31] hover:underline"
                    >
                      Replace file
                    </button>
                    <span className="text-zinc-300">•</span>
                    <button
                      type="button"
                      onClick={() =>
                        setOrientation((o) => (o === 'portrait' ? 'landscape' : 'portrait'))
                      }
                      className="cursor-pointer text-xs font-semibold text-zinc-700 hover:underline"
                    >
                      Flip to {orientation === 'portrait' ? 'Landscape' : 'Portrait'}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center">
                <p className="text-sm font-medium text-zinc-800">
                  Drop high-res PNG, JPG, or WebP artwork here
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  Processed 100% locally in your browser — ideal for unreleased Etsy listings.
                </p>
              </div>
            )}
          </div>

          {/* Ratio Selector List */}
          <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-2xs">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold tracking-wide text-zinc-900 uppercase">
                1. Print Ratios ({selectedPresets.length} in ZIP)
              </h2>
              <div className="flex gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setSelectedIds(RATIO_PRESETS.map((r) => r.id))}
                  className="cursor-pointer font-medium text-zinc-600 hover:text-zinc-900"
                >
                  All
                </button>
                <span className="text-zinc-300">/</span>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedIds(RATIO_PRESETS.filter((r) => r.defaultSelected).map((r) => r.id))
                  }
                  className="cursor-pointer font-medium text-[#C84B31] hover:underline"
                >
                  Etsy 5-Pack
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {RATIO_PRESETS.map((preset) => {
                const isSelected = selectedIds.includes(preset.id);
                const isActive = activePreset.id === preset.id;
                const adj = adjustments[preset.id] || defaultAdjustment();
                const dpiInfo = artwork
                  ? assessPrintDpi(artwork.width, artwork.height, preset, orientation, adj, 300)
                  : null;

                return (
                  <div
                    key={preset.id}
                    onClick={() => setActiveId(preset.id)}
                    className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border p-3 transition ${
                      isActive
                        ? 'border-[#C84B31] bg-[#C84B31]/[0.04]'
                        : 'border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <input
                        type="checkbox"
                        aria-label={`Include ${preset.label}`}
                        checked={isSelected}
                        onChange={(e) => {
                          e.stopPropagation();
                          togglePresetSelection(preset.id);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="mt-1 h-4 w-4 cursor-pointer accent-[#C84B31]"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-zinc-900">{preset.label}</span>
                          <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[11px] font-medium text-zinc-600 uppercase">
                            {adj.fitMode}
                          </span>
                        </div>
                        <div className="mt-0.5 text-xs text-zinc-500">
                          {preset.printSizesInches.slice(0, 4).join(', ')}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      {dpiInfo ? (
                        <span
                          className={`tabular-nums whitespace-nowrap inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            dpiInfo.tier === 'crisp'
                              ? 'bg-emerald-100 text-emerald-800'
                              : dpiInfo.tier === 'good'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {dpiInfo.effectiveDpi} DPI
                        </span>
                      ) : (
                        <span className="tabular-nums text-xs text-zinc-400">300 DPI out</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {activeFrameSizes && activeFrameSizes.length > 0 && (
              <div className="mt-4 border-t border-zinc-100 pt-3">
                <div className="mb-2 text-xs font-semibold text-zinc-600">
                  Per-Frame Print Sharpness Breakdown ({activePreset.label}):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeFrameSizes.map((fs) => (
                    <span
                      key={fs.sizeLabel}
                      className={`tabular-nums inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold ${
                        fs.tier === 'crisp'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : fs.tier === 'good'
                            ? 'border-amber-200 bg-amber-50 text-amber-800'
                            : 'border-red-200 bg-red-50 text-red-800'
                      }`}
                    >
                      <span>{fs.sizeLabel}</span>
                      <span className="opacity-80">
                        ({fs.effectiveDpi >= 300 ? '300+ DPI ✓' : `${fs.effectiveDpi} DPI`})
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Export Settings & Actions */}
          <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-2xs space-y-4">
            <h2 className="text-sm font-bold tracking-wide text-zinc-900 uppercase">
              2. Export &amp; Buyer Guide
            </h2>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-zinc-700">
              <input
                type="checkbox"
                checked={preventUpscale}
                onChange={(e) => setPreventUpscale(e.target.checked)}
                className="h-4 w-4 accent-[#C84B31]"
              />
              <span>Prevent Upscaling (keep native sharpness, smaller ZIP)</span>
            </label>

            <label className="block text-xs font-medium text-zinc-700">
                ZIP File Prefix
                <input
                  type="text"
                  value={filePrefix}
                  onChange={(e) => setFilePrefix(e.target.value)}
                  className="mt-1 w-full rounded-md border border-zinc-300 px-2.5 py-1.5 text-sm text-zinc-900 focus:border-[#C84B31] focus:outline-none"
                />
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-zinc-700">
              <input
                type="checkbox"
                checked={preventUpscale}
                onChange={(e) => setPreventUpscale(e.target.checked)}
                className="h-4 w-4 accent-[#C84B31]"
              />
              <span>Prevent Upscaling (keep native sharpness, smaller ZIP)</span>
            </label>

            <label className="block text-xs font-medium text-zinc-700">
                Shop Name (on Guide)
                <input
                  type="text"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  className="mt-1 w-full rounded-md border border-zinc-300 px-2.5 py-1.5 text-sm text-zinc-900 focus:border-[#C84B31] focus:outline-none"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-700">
              <label className="inline-flex cursor-pointer items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={includeSizeGuide}
                  onChange={(e) => setIncludeSizeGuide(e.target.checked)}
                  className="h-4 w-4 accent-[#C84B31]"
                />
                <span>Include Buyer Print Size Guide PNG in ZIP</span>
              </label>
              <button
                type="button"
                onClick={handlePreviewSizeGuide}
                className="inline-flex cursor-pointer items-center gap-1 font-semibold text-[#C84B31] hover:underline"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Preview Guide</span>
              </button>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-zinc-700">
              <input
                type="checkbox"
                checked={preventUpscale}
                onChange={(e) => setPreventUpscale(e.target.checked)}
                className="h-4 w-4 accent-[#C84B31]"
              />
              <span>Prevent Upscaling (keep native sharpness, smaller ZIP)</span>
            </label>

            <label className="block text-xs font-medium text-zinc-700">
              <div className="flex justify-between">
                <span>JPEG Quality</span>
                <span className="tabular-nums font-semibold">
                  {Math.round(jpegQuality * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.8}
                max={1}
                step={0.02}
                value={jpegQuality}
                onChange={(e) => setJpegQuality(Number(e.target.value))}
                className="mt-1 w-full accent-[#C84B31]"
              />
            </label>

            <div className="grid gap-2.5 pt-1 sm:grid-cols-2">
              <button
                type="button"
                disabled={!artwork || Boolean(busyMessage)}
                onClick={handleDownloadZip}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#C84B31] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#b13f27] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Archive className="h-4 w-4" />
                <span>Download ZIP Pack</span>
              </button>
              <button
                type="button"
                disabled={!artwork || Boolean(busyMessage)}
                onClick={handleDownloadSingle}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-800 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                <span>Only {activePreset.shortCode}</span>
              </button>
            </div>

            {lastZipBytes !== null && (
              <div
                className={`tabular-nums rounded-lg border px-3 py-2 text-xs font-semibold ${
                  lastZipBytes <= 20 * 1024 * 1024
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-amber-200 bg-amber-50 text-amber-900'
                }`}
              >
                {lastZipBytes <= 20 * 1024 * 1024
                  ? `${(lastZipBytes / (1024 * 1024)).toFixed(2)} MB / 20 MB Etsy Limit • Ready to Upload`
                  : `${(lastZipBytes / (1024 * 1024)).toFixed(2)} MB exceeds Etsy's 20 MB per-file cap — lower JPEG quality or split ratios into 2 ZIPs.`}
              </div>
            )}

            {busyMessage && (
              <div className="rounded-md bg-zinc-100 px-3 py-2 text-xs font-medium text-zinc-700">
                {busyMessage}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Interactive Crop Stage + DPI Diagnostics */}
        <div className="space-y-5 lg:col-span-7">
          <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-2xs sm:p-5">
            {/* Toolbar */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-zinc-900">
                  Interactive Framing: {activePreset.label} ({orientation})
                </h2>
                <p className="text-xs text-zinc-500">
                  Drag inside the frame to adjust focal composition for this exact ratio.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-50 p-0.5 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => updateActiveAdjustment({ fitMode: 'fill' })}
                    className={`cursor-pointer rounded-md px-2.5 py-1 ${
                      activeAdjustment.fitMode === 'fill'
                        ? 'bg-white text-zinc-900 shadow-2xs'
                        : 'text-zinc-500'
                    }`}
                  >
                    Fill (Crop)
                  </button>
                  <button
                    type="button"
                    onClick={() => updateActiveAdjustment({ fitMode: 'fit' })}
                    className={`cursor-pointer rounded-md px-2.5 py-1 ${
                      activeAdjustment.fitMode === 'fit'
                        ? 'bg-white text-zinc-900 shadow-2xs'
                        : 'text-zinc-500'
                    }`}
                  >
                    Fit (Mat)
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => applyAllMode(activeAdjustment.fitMode)}
                  className="cursor-pointer rounded-md border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                >
                  Apply to All
                </button>

                <button
                  type="button"
                  onClick={() => setShowBleed((b) => !b)}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium ${
                    showBleed
                      ? 'border-[#C84B31]/40 bg-[#C84B31]/10 text-[#C84B31]'
                      : 'border-zinc-200 text-zinc-600'
                  }`}
                >
                  <Grid className="h-3.5 w-3.5" />
                  <span>Trim Line</span>
                </button>
              </div>
            </div>

            {/* Canvas Stage */}
            <div className="checker-bg flex min-h-[360px] items-center justify-center rounded-lg border border-zinc-200 p-4 sm:min-h-[460px]">
              <canvas
                ref={previewCanvasRef}
                onPointerDown={(e) => {
                  if (!artwork) return;
                  (e.target as HTMLElement).setPointerCapture(e.pointerId);
                  panDragRef.current = {
                    startX: e.clientX,
                    startY: e.clientY,
                    origOffsetX: activeAdjustment.offsetX,
                    origOffsetY: activeAdjustment.offsetY,
                  };
                }}
                onPointerMove={(e) => {
                  const d = panDragRef.current;
                  if (!d) return;
                  const dx = (e.clientX - d.startX) / 140;
                  const dy = (e.clientY - d.startY) / 140;
                  updateActiveAdjustment({
                    offsetX: Math.max(-1, Math.min(1, d.origOffsetX - dx)),
                    offsetY: Math.max(-1, Math.min(1, d.origOffsetY - dy)),
                  });
                }}
                onPointerUp={() => {
                  panDragRef.current = null;
                }}
                className={`max-h-[440px] max-w-full rounded shadow-md ${
                  artwork ? 'cursor-grab active:cursor-grabbing' : ''
                }`}
              />
            </div>

            {/* Zoom & Reset Controls */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-1 items-center gap-3 min-w-[210px]">
                <ZoomIn className="h-4 w-4 text-zinc-500" />
                <span className="text-xs font-medium text-zinc-700">Zoom</span>
                <input
                  type="range"
                  min={1}
                  max={2.2}
                  step={0.05}
                  value={activeAdjustment.zoom}
                  onChange={(e) => updateActiveAdjustment({ zoom: Number(e.target.value) })}
                  className="flex-1 accent-[#C84B31]"
                />
                <span className="tabular-nums w-11 text-right text-xs font-semibold text-zinc-700">
                  {activeAdjustment.zoom.toFixed(2)}×
                </span>
              </div>

              <button
                type="button"
                onClick={() => updateActiveAdjustment(defaultAdjustment())}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-zinc-200 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Framing</span>
              </button>
            </div>

            {activeFrameSizes && activeFrameSizes.length > 0 && (
              <div className="mt-4 border-t border-zinc-100 pt-3">
                <div className="mb-2 text-xs font-semibold text-zinc-600">
                  Per-Frame Print Sharpness Breakdown ({activePreset.label}):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeFrameSizes.map((fs) => (
                    <span
                      key={fs.sizeLabel}
                      className={`tabular-nums inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold ${
                        fs.tier === 'crisp'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : fs.tier === 'good'
                            ? 'border-amber-200 bg-amber-50 text-amber-800'
                            : 'border-red-200 bg-red-50 text-red-800'
                      }`}
                    >
                      <span>{fs.sizeLabel}</span>
                      <span className="opacity-80">
                        ({fs.effectiveDpi >= 300 ? '300+ DPI ✓' : `${fs.effectiveDpi} DPI`})
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* DPI & Print Spec Diagnostics Card */}
          <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-2xs sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold tracking-wide text-zinc-900 uppercase">
                300 DPI Print Sharpness Diagnostics
              </h3>
              {activeAssessment && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                    activeAssessment.tier === 'crisp'
                      ? 'bg-emerald-100 text-emerald-800'
                      : activeAssessment.tier === 'good'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-red-100 text-red-800'
                  }`}
                >
                  {activeAssessment.tier === 'crisp' ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {activeAssessment.tierLabel} ({activeAssessment.effectiveDpi} DPI at max size)
                  </span>
                </span>
              )}
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg bg-[#FAF9F6] p-3 border border-zinc-200/80">
                <div className="text-xs text-zinc-500">
                  Export Pixel Size ({activeExportSize?.wasCapped ? 'Native Cap' : '300 DPI'})
                </div>
                <div className="tabular-nums mt-1 text-sm font-bold text-zinc-900">
                  {activeExportSize
                    ? `${activeExportSize.width} × ${activeExportSize.height} px`
                    : `${Math.round(
                        (orientation === 'portrait'
                          ? activePreset.targetInches[0]
                          : activePreset.targetInches[1]) * 300
                      )} × ${Math.round(
                        (orientation === 'portrait'
                          ? activePreset.targetInches[1]
                          : activePreset.targetInches[0]) * 300
                      )} px`}
                </div>
              </div>
              <div className="rounded-lg bg-[#FAF9F6] p-3 border border-zinc-200/80">
                <div className="text-xs text-zinc-500">Max Crisp 300-DPI Print</div>
                <div className="tabular-nums mt-1 text-sm font-bold text-zinc-900">
                  {activeAssessment
                    ? `${activeAssessment.maxCrispInches.width}" × ${activeAssessment.maxCrispInches.height}"`
                    : 'Upload to inspect'}
                </div>
              </div>
              <div className="rounded-lg bg-[#FAF9F6] p-3 border border-zinc-200/80">
                <div className="text-xs text-zinc-500">Included Frame Sizes</div>
                <div className="mt-1 text-xs font-semibold text-zinc-800">
                  {activePreset.printSizesInches.join(', ')}
                </div>
              </div>
            </div>

            {activeFrameSizes && activeFrameSizes.length > 0 && (
              <div className="mt-4 border-t border-zinc-100 pt-3">
                <div className="mb-2 text-xs font-semibold text-zinc-600">
                  Per-Frame Print Sharpness Breakdown ({activePreset.label}):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeFrameSizes.map((fs) => (
                    <span
                      key={fs.sizeLabel}
                      className={`tabular-nums inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold ${
                        fs.tier === 'crisp'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : fs.tier === 'good'
                            ? 'border-amber-200 bg-amber-50 text-amber-800'
                            : 'border-red-200 bg-red-50 text-red-800'
                      }`}
                    >
                      <span>{fs.sizeLabel}</span>
                      <span className="opacity-80">
                        ({fs.effectiveDpi >= 300 ? '300+ DPI ✓' : `${fs.effectiveDpi} DPI`})
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Buyer Size Guide Modal */}
      {guidePreviewUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setGuidePreviewUrl(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-xl overflow-auto rounded-xl bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-zinc-900">
                <Maximize2 className="h-4 w-4 text-[#C84B31]" />
                <span>Buyer Print Size Guide Preview</span>
              </div>
              <button
                type="button"
                aria-label="Close Buyer Print Size Guide modal"
                onClick={() => setGuidePreviewUrl(null)}
                className="cursor-pointer rounded p-1 text-zinc-500 hover:bg-zinc-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <img
              src={guidePreviewUrl}
              alt="Buyer Print Size Guide"
              className="w-full rounded border border-zinc-200"
            />
          </div>
        </div>
      )}
    </section>
  );
}
