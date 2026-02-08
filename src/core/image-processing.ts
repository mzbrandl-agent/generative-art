// --- Brightness Grid ---

export interface BrightnessGrid {
  /** Brightness values 0-255, row-major order */
  data: Uint8Array;
  /** Grid width in pixels */
  width: number;
  /** Grid height in pixels */
  height: number;
}

// --- Image Loading ---

/**
 * Load an image from a File or URL string.
 */
export function loadImage(source: File | string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const isFile = source instanceof File;
    img.onload = () => {
      if (isFile) URL.revokeObjectURL(img.src);
      resolve(img);
    };
    img.onerror = () => {
      if (isFile) URL.revokeObjectURL(img.src);
      reject(new Error('Failed to load image'));
    };
    img.src = isFile ? URL.createObjectURL(source) : source;
  });
}

/**
 * Extract a brightness grid from an image, scaled to fit within maxWidth x maxHeight.
 * Uses luminance formula: 0.299*R + 0.587*G + 0.114*B
 */
export function extractBrightness(
  img: HTMLImageElement,
  maxWidth: number,
  maxHeight: number,
): BrightnessGrid {
  const scale = Math.min(maxWidth / img.naturalWidth, maxHeight / img.naturalHeight, 1);
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));

  const offscreen = document.createElement('canvas');
  offscreen.width = w;
  offscreen.height = h;
  const ctx = offscreen.getContext('2d')!;
  ctx.drawImage(img, 0, 0, w, h);

  const imageData = ctx.getImageData(0, 0, w, h);
  const brightness = new Uint8Array(w * h);

  for (let i = 0; i < w * h; i++) {
    const r = imageData.data[i * 4];
    const g = imageData.data[i * 4 + 1];
    const b = imageData.data[i * 4 + 2];
    brightness[i] = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
  }

  return { data: brightness, width: w, height: h };
}

// --- Sampling ---

function clampInt(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

/**
 * Sample brightness at grid coordinates using nearest-neighbor.
 * Returns 0-1 (0 = black, 1 = white).
 */
export function sampleBrightness(grid: BrightnessGrid, x: number, y: number): number {
  const gx = clampInt(Math.floor(x), 0, grid.width - 1);
  const gy = clampInt(Math.floor(y), 0, grid.height - 1);
  return grid.data[gy * grid.width + gx] / 255;
}

/**
 * Sample darkness at grid coordinates (inverted brightness).
 * Returns 0-1 (0 = white, 1 = black).
 */
export function sampleDarkness(grid: BrightnessGrid, x: number, y: number): number {
  return 1 - sampleBrightness(grid, x, y);
}
