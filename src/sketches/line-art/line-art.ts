import { defineSketch } from '../../core/types';
import type { SketchContext } from '../../core/types';
import { loadImage, extractBrightness } from '../../core/image-processing';
import type { BrightnessGrid } from '../../core/image-processing';
import { generateHilbertPath, generateSpiralPath, generateTSPPath } from './algorithms';
import type { LineArtPath } from './algorithms';

// --- Module-level State ---

let brightnessGrid: BrightnessGrid | null = null;
let computedPath: LineArtPath | null = null;
let drawProgress = 0;
let needsRecompute = true;

// Cached previous param values for change detection
let prevAlgorithm = '';
let prevOrder = 0;
let prevSpacing = 0;
let prevWaveAmp = 0;
let prevWaveFreq = 0;
let prevPointCount = 0;
let prevTwoOptIter = 0;
let prevCanvasW = 0;
let prevCanvasH = 0;

// Event listener cleanup
let dropCleanup: (() => void) | null = null;

// Button API ref for updating title with filename
let imageButtonApi: { title: string } | null = null;

// --- Image Input Helpers ---

function handleLoadImage(): void {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.onchange = async () => {
    const file = input.files?.[0];
    if (file) await processImageFile(file);
  };
  input.click();
}

async function processImageFile(file: File): Promise<void> {
  const img = await loadImage(file);
  brightnessGrid = extractBrightness(img, 800, 800);
  needsRecompute = true;
  drawProgress = 0;

  // Show loaded filename on the button
  if (imageButtonApi) {
    const name = file.name.length > 20 ? file.name.slice(0, 17) + '...' : file.name;
    imageButtonApi.title = `\u2713 ${name}`;
  }
}

function setupImageInputListeners(canvas: HTMLCanvasElement): void {
  dropCleanup?.();

  const onDragOver = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const onDrop = async (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer?.files[0];
    if (file && file.type.startsWith('image/')) {
      await processImageFile(file);
    }
  };

  const onPaste = async (e: ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          await processImageFile(file);
          break;
        }
      }
    }
  };

  canvas.addEventListener('dragover', onDragOver);
  canvas.addEventListener('drop', onDrop);
  document.addEventListener('paste', onPaste);

  dropCleanup = () => {
    canvas.removeEventListener('dragover', onDragOver);
    canvas.removeEventListener('drop', onDrop);
    document.removeEventListener('paste', onPaste);
  };
}

// --- Param Change Detection ---

function paramsChanged(params: Record<string, any>, width: number, height: number): boolean {
  return (
    params.algorithm !== prevAlgorithm ||
    params.order !== prevOrder ||
    params.spacing !== prevSpacing ||
    params.waveAmplitude !== prevWaveAmp ||
    params.waveFrequency !== prevWaveFreq ||
    params.pointCount !== prevPointCount ||
    params.twoOptIterations !== prevTwoOptIter ||
    width !== prevCanvasW ||
    height !== prevCanvasH
  );
}

function cacheParams(params: Record<string, any>, width: number, height: number): void {
  prevAlgorithm = params.algorithm;
  prevOrder = params.order;
  prevSpacing = params.spacing;
  prevWaveAmp = params.waveAmplitude;
  prevWaveFreq = params.waveFrequency;
  prevPointCount = params.pointCount;
  prevTwoOptIter = params.twoOptIterations;
  prevCanvasW = width;
  prevCanvasH = height;
}

// --- Path Computation ---

function recomputePath(
  params: Record<string, any>,
  canvasWidth: number,
  canvasHeight: number,
): void {
  if (!brightnessGrid) return;

  needsRecompute = false;

  switch (params.algorithm) {
    case 'hilbert':
      computedPath = generateHilbertPath(
        brightnessGrid,
        params.order,
        canvasWidth,
        canvasHeight,
      );
      break;
    case 'spiral':
      computedPath = generateSpiralPath(
        brightnessGrid,
        params.spacing,
        params.waveAmplitude,
        params.waveFrequency,
        canvasWidth,
        canvasHeight,
      );
      break;
    case 'tsp':
      computedPath = generateTSPPath(
        brightnessGrid,
        params.pointCount,
        params.twoOptIterations,
        canvasWidth,
        canvasHeight,
      );
      break;
  }

  cacheParams(params, canvasWidth, canvasHeight);
  drawProgress = 0;
}

// --- Default Image ---

function generateDefaultGradient(width: number, height: number): BrightnessGrid {
  const w = Math.min(Math.round(width), 400);
  const h = Math.min(Math.round(height), 400);
  const data = new Uint8Array(w * h);
  const cx = w / 2;
  const cy = h / 2;
  const maxR = Math.sqrt(cx * cx + cy * cy);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const r = Math.sqrt(dx * dx + dy * dy);
      data[y * w + x] = Math.min(255, Math.round((r / maxR) * 255));
    }
  }

  return { data, width: w, height: h };
}

// --- Sketch Definition ---

export default defineSketch({
  name: 'Line Art',
  params: {
    loadImage: {
      type: 'button' as const,
      title: 'Load Image',
      onClick: handleLoadImage,
      ref: (api: { title: string }) => { imageButtonApi = api; },
      value: undefined as undefined,
      label: 'Image',
    },
    algorithm: {
      type: 'select' as const,
      value: 'hilbert',
      options: ['hilbert', 'spiral', 'tsp'],
      label: 'Algorithm',
    },
    // Hilbert params
    order: {
      type: 'number' as const,
      value: 5,
      min: 2,
      max: 8,
      step: 1,
      label: 'Hilbert Order',
      visibleWhen: { param: 'algorithm', value: 'hilbert' },
    },
    // Spiral params
    spacing: {
      type: 'number' as const,
      value: 4,
      min: 1,
      max: 20,
      step: 0.5,
      label: 'Spiral Spacing',
      visibleWhen: { param: 'algorithm', value: 'spiral' },
    },
    waveAmplitude: {
      type: 'number' as const,
      value: 3,
      min: 0.5,
      max: 15,
      step: 0.5,
      label: 'Wave Amplitude',
      visibleWhen: { param: 'algorithm', value: 'spiral' },
    },
    waveFrequency: {
      type: 'number' as const,
      value: 20,
      min: 1,
      max: 100,
      step: 1,
      label: 'Wave Frequency',
      visibleWhen: { param: 'algorithm', value: 'spiral' },
    },
    // TSP params
    pointCount: {
      type: 'number' as const,
      value: 2000,
      min: 500,
      max: 10000,
      step: 100,
      label: 'Point Count',
      visibleWhen: { param: 'algorithm', value: 'tsp' },
    },
    twoOptIterations: {
      type: 'number' as const,
      value: 50,
      min: 0,
      max: 500,
      step: 10,
      label: '2-opt Iterations',
      visibleWhen: { param: 'algorithm', value: 'tsp' },
    },
    // Drawing params
    animate: {
      type: 'boolean' as const,
      value: true,
      label: 'Animate Drawing',
    },
    drawSpeed: {
      type: 'number' as const,
      value: 0.01,
      min: 0.001,
      max: 0.1,
      step: 0.001,
      label: 'Draw Speed',
      visibleWhen: { param: 'animate', value: true },
    },
    lineWidth: {
      type: 'number' as const,
      value: 1,
      min: 0.2,
      max: 5,
      step: 0.1,
      label: 'Line Width',
    },
    lineColor: {
      type: 'color' as const,
      value: '#000000',
      label: 'Line Color',
    },
    bgColor: {
      type: 'color' as const,
      value: '#ffffff',
      label: 'Background',
    },
  },

  setup(context: SketchContext) {
    setupImageInputListeners(context.ctx.canvas);

    if (!brightnessGrid) {
      brightnessGrid = generateDefaultGradient(context.width, context.height);
    }

    drawProgress = 0;
    needsRecompute = true;

    // Fill initial background
    context.ctx.fillStyle = context.params.bgColor;
    context.ctx.fillRect(0, 0, context.width, context.height);
  },

  draw(context: SketchContext) {
    const { ctx, width, height, params } = context;

    // Detect param changes that require recomputation
    if (paramsChanged(params, width, height)) {
      needsRecompute = true;
      drawProgress = 0;
    }

    // Recompute path if needed
    if (needsRecompute && brightnessGrid) {
      recomputePath(params, width, height);
    }

    if (!computedPath || computedPath.points.length === 0) {
      ctx.fillStyle = params.bgColor;
      ctx.fillRect(0, 0, width, height);
      return;
    }

    // Update progress
    if (params.animate) {
      drawProgress = Math.min(1, drawProgress + params.drawSpeed);
    } else {
      drawProgress = 1;
    }

    // Clear and render
    ctx.fillStyle = params.bgColor;
    ctx.fillRect(0, 0, width, height);

    const totalPoints = computedPath.points.length;
    const drawCount = Math.floor(drawProgress * totalPoints);

    if (drawCount < 2) return;

    const { points, darkness } = computedPath;
    ctx.strokeStyle = params.lineColor;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Draw segments in batches grouped by quantized darkness level.
    // Each level gets a uniform lineWidth, keeping stroke calls to ~16 max.
    const LEVELS = 16;
    const maxLw = params.lineWidth;

    for (let level = 0; level < LEVELS; level++) {
      const minDark = level / LEVELS;
      const maxDark = (level + 1) / LEVELS;
      const avgDark = (minDark + maxDark) / 2;
      const lw = 0.1 + avgDark * (maxLw - 0.1);
      if (lw < 0.15) continue;

      ctx.lineWidth = lw;
      ctx.beginPath();
      let hasSegments = false;

      for (let i = 1; i < drawCount; i++) {
        const d = darkness[i];
        if (d >= minDark && (level === LEVELS - 1 ? d <= maxDark : d < maxDark)) {
          ctx.moveTo(points[i - 1].x, points[i - 1].y);
          ctx.lineTo(points[i].x, points[i].y);
          hasSegments = true;
        }
      }

      if (hasSegments) ctx.stroke();
    }
  },

  resize(width: number, height: number) {
    needsRecompute = true;
    drawProgress = 0;
  },

  destroy() {
    dropCleanup?.();
    dropCleanup = null;
    imageButtonApi = null;
    brightnessGrid = null;
    computedPath = null;
    drawProgress = 0;
    needsRecompute = true;
    prevAlgorithm = '';
  },
});
