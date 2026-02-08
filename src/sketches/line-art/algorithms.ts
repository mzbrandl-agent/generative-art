import { vec2, dist, TAU } from '../../core/math';
import type { Vec2 } from '../../core/math';
import { sampleDarkness } from '../../core/image-processing';
import type { BrightnessGrid } from '../../core/image-processing';

// --- Shared Types ---

export interface LineArtPath {
  /** Ordered points forming the continuous line */
  points: Vec2[];
  /** Per-point darkness values (0-1) for width modulation during rendering */
  darkness: Float32Array;
}

// --- Hilbert Curve ---

/**
 * Convert linear index d to (x, y) position on a Hilbert curve of order n.
 * n must be a power of 2.
 */
export function d2xy(n: number, d: number): [number, number] {
  let x = 0;
  let y = 0;
  for (let s = 1; s < n; s *= 2) {
    const rx = (d >> 1) & 1;
    const ry = (d & 1) ^ rx;
    // Rotate quadrant
    if (ry === 0) {
      if (rx === 1) {
        x = s - 1 - x;
        y = s - 1 - y;
      }
      const tmp = x;
      x = y;
      y = tmp;
    }
    x += s * rx;
    y += s * ry;
    d = Math.floor(d / 4);
  }
  return [x, y];
}

export function generateHilbertPath(
  grid: BrightnessGrid,
  order: number,
  canvasWidth: number,
  canvasHeight: number,
): LineArtPath {
  const n = 1 << order; // 2^order
  const totalPoints = n * n;
  const points: Vec2[] = new Array(totalPoints);
  const darkness = new Float32Array(totalPoints);

  for (let i = 0; i < totalPoints; i++) {
    const [hx, hy] = d2xy(n, i);
    const px = ((hx + 0.5) / n) * canvasWidth;
    const py = ((hy + 0.5) / n) * canvasHeight;
    points[i] = vec2(px, py);

    // Sample darkness at corresponding grid position
    const gx = (px / canvasWidth) * grid.width;
    const gy = (py / canvasHeight) * grid.height;
    darkness[i] = sampleDarkness(grid, gx, gy);
  }

  return { points, darkness };
}

// --- Spiral ---

export function generateSpiralPath(
  grid: BrightnessGrid,
  spacing: number,
  waveAmplitude: number,
  waveFrequency: number,
  canvasWidth: number,
  canvasHeight: number,
): LineArtPath {
  const cx = canvasWidth / 2;
  const cy = canvasHeight / 2;
  const maxRadius = Math.sqrt(cx * cx + cy * cy);
  const samplesPerRev = 360;
  const totalRevolutions = maxRadius / spacing;
  const totalSamples = Math.ceil(totalRevolutions * samplesPerRev);

  const points: Vec2[] = [];
  const darknessArr: number[] = [];

  for (let i = 0; i <= totalSamples; i++) {
    const t = i / samplesPerRev;
    const theta = t * TAU;
    const r = spacing * t;

    if (r > maxRadius) break;

    // Base spiral point
    const baseX = cx + r * Math.cos(theta);
    const baseY = cy + r * Math.sin(theta);

    // Sample darkness at this position
    const gx = (baseX / canvasWidth) * grid.width;
    const gy = (baseY / canvasHeight) * grid.height;
    // Clamp gx, gy to valid range for sampling
    const dark = (baseX >= 0 && baseX < canvasWidth && baseY >= 0 && baseY < canvasHeight)
      ? sampleDarkness(grid, gx, gy)
      : 0;

    // Perpendicular displacement based on darkness
    // Perpendicular to the radial direction is tangent direction
    const perpAngle = theta + Math.PI / 2;
    const waveOffset = dark * waveAmplitude * Math.sin(waveFrequency * theta);

    const px = baseX + waveOffset * Math.cos(perpAngle);
    const py = baseY + waveOffset * Math.sin(perpAngle);

    points.push(vec2(px, py));
    darknessArr.push(dark);
  }

  return { points, darkness: new Float32Array(darknessArr) };
}

// --- TSP Art ---

/**
 * Generate stipple points weighted by image darkness using rejection sampling.
 */
function generateStipplePoints(
  grid: BrightnessGrid,
  numPoints: number,
  canvasWidth: number,
  canvasHeight: number,
): Vec2[] {
  const points: Vec2[] = [];
  const maxAttempts = numPoints * 100;
  let attempts = 0;

  while (points.length < numPoints && attempts < maxAttempts) {
    attempts++;
    const x = Math.random() * canvasWidth;
    const y = Math.random() * canvasHeight;

    const gx = (x / canvasWidth) * grid.width;
    const gy = (y / canvasHeight) * grid.height;
    const dark = sampleDarkness(grid, gx, gy);

    if (Math.random() < dark) {
      points.push(vec2(x, y));
    }
  }

  return points;
}

/**
 * Greedy nearest-neighbor tour. Returns indices into the points array.
 */
function nearestNeighborTour(points: Vec2[]): number[] {
  const n = points.length;
  if (n === 0) return [];
  if (n === 1) return [0];

  const visited = new Uint8Array(n);
  const tour: number[] = new Array(n);
  tour[0] = 0;
  visited[0] = 1;

  for (let step = 1; step < n; step++) {
    const current = tour[step - 1];
    let bestDist = Infinity;
    let bestIdx = 0;

    for (let j = 0; j < n; j++) {
      if (visited[j]) continue;
      const d = dist(points[current], points[j]);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = j;
      }
    }

    tour[step] = bestIdx;
    visited[bestIdx] = 1;
  }

  return tour;
}

/**
 * 2-opt local search to improve the tour.
 * Reverses segments to reduce total tour distance.
 */
function twoOptImprove(points: Vec2[], tour: number[], maxIterations: number): number[] {
  const n = tour.length;
  if (n < 4) return tour;

  const result = tour.slice();

  for (let iter = 0; iter < maxIterations; iter++) {
    let improved = false;

    for (let i = 0; i < n - 2; i++) {
      for (let j = i + 2; j < n - 1; j++) {
        const a = result[i];
        const b = result[i + 1];
        const c = result[j];
        const d = result[j + 1];

        const currentDist = dist(points[a], points[b]) + dist(points[c], points[d]);
        const newDist = dist(points[a], points[c]) + dist(points[b], points[d]);

        if (newDist < currentDist - 1e-10) {
          // Reverse segment [i+1..j]
          let lo = i + 1;
          let hi = j;
          while (lo < hi) {
            const tmp = result[lo];
            result[lo] = result[hi];
            result[hi] = tmp;
            lo++;
            hi--;
          }
          improved = true;
        }
      }
    }

    if (!improved) break;
  }

  return result;
}

export function generateTSPPath(
  grid: BrightnessGrid,
  numPoints: number,
  twoOptIterations: number,
  canvasWidth: number,
  canvasHeight: number,
): LineArtPath {
  const stipplePoints = generateStipplePoints(grid, numPoints, canvasWidth, canvasHeight);

  if (stipplePoints.length < 2) {
    return { points: stipplePoints, darkness: new Float32Array(stipplePoints.length) };
  }

  // Build tour
  let tour = nearestNeighborTour(stipplePoints);

  // Optimize with 2-opt
  if (twoOptIterations > 0) {
    tour = twoOptImprove(stipplePoints, tour, twoOptIterations);
  }

  // Convert tour indices to ordered points
  const points: Vec2[] = new Array(tour.length);
  const darkness = new Float32Array(tour.length);

  for (let i = 0; i < tour.length; i++) {
    const p = stipplePoints[tour[i]];
    points[i] = p;

    const gx = (p.x / canvasWidth) * grid.width;
    const gy = (p.y / canvasHeight) * grid.height;
    darkness[i] = sampleDarkness(grid, gx, gy);
  }

  return { points, darkness };
}
