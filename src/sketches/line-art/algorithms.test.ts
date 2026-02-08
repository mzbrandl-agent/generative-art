import { describe, it, expect } from 'vitest';
import { d2xy, generateHilbertPath, generateSpiralPath, generateTSPPath } from './algorithms';
import type { BrightnessGrid } from '../../core/image-processing';

function makeGrid(w: number, h: number, fill: number): BrightnessGrid {
  return { data: new Uint8Array(w * h).fill(fill), width: w, height: h };
}

describe('d2xy', () => {
  it('maps index 0 to (0, 0) for any order', () => {
    expect(d2xy(4, 0)).toEqual([0, 0]);
    expect(d2xy(8, 0)).toEqual([0, 0]);
  });

  it('produces unique coordinates for all indices', () => {
    const n = 8;
    const seen = new Set<string>();
    for (let i = 0; i < n * n; i++) {
      const [x, y] = d2xy(n, i);
      const key = `${x},${y}`;
      expect(seen.has(key)).toBe(false);
      seen.add(key);
    }
    expect(seen.size).toBe(n * n);
  });

  it('all coordinates are within bounds', () => {
    const n = 16;
    for (let i = 0; i < n * n; i++) {
      const [x, y] = d2xy(n, i);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(n);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThan(n);
    }
  });

  it('adjacent indices produce adjacent cells', () => {
    const n = 8;
    for (let i = 0; i < n * n - 1; i++) {
      const [x1, y1] = d2xy(n, i);
      const [x2, y2] = d2xy(n, i + 1);
      const manhattan = Math.abs(x2 - x1) + Math.abs(y2 - y1);
      expect(manhattan).toBe(1);
    }
  });
});

describe('generateHilbertPath', () => {
  it('generates correct number of points', () => {
    const grid = makeGrid(64, 64, 128);
    expect(generateHilbertPath(grid, 2, 400, 400).points).toHaveLength(16);
    expect(generateHilbertPath(grid, 3, 400, 400).points).toHaveLength(64);
    expect(generateHilbertPath(grid, 4, 400, 400).points).toHaveLength(256);
  });

  it('all points are within canvas bounds', () => {
    const grid = makeGrid(64, 64, 128);
    const result = generateHilbertPath(grid, 4, 400, 300);
    for (const p of result.points) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(400);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(300);
    }
  });

  it('darkness array matches points length', () => {
    const grid = makeGrid(64, 64, 128);
    const result = generateHilbertPath(grid, 3, 400, 400);
    expect(result.darkness.length).toBe(result.points.length);
  });

  it('darkness is 1 for a black image', () => {
    const grid = makeGrid(64, 64, 0);
    const result = generateHilbertPath(grid, 2, 100, 100);
    for (let i = 0; i < result.darkness.length; i++) {
      expect(result.darkness[i]).toBe(1);
    }
  });

  it('darkness is 0 for a white image', () => {
    const grid = makeGrid(64, 64, 255);
    const result = generateHilbertPath(grid, 2, 100, 100);
    for (let i = 0; i < result.darkness.length; i++) {
      expect(result.darkness[i]).toBe(0);
    }
  });
});

describe('generateSpiralPath', () => {
  it('generates points', () => {
    const grid = makeGrid(64, 64, 128);
    const result = generateSpiralPath(grid, 5, 3, 20, 400, 400);
    expect(result.points.length).toBeGreaterThan(0);
  });

  it('starts near the center', () => {
    const grid = makeGrid(64, 64, 128);
    const result = generateSpiralPath(grid, 5, 3, 20, 400, 400);
    const first = result.points[0];
    expect(first.x).toBeCloseTo(200, 0);
    expect(first.y).toBeCloseTo(200, 0);
  });

  it('darkness array matches points length', () => {
    const grid = makeGrid(64, 64, 128);
    const result = generateSpiralPath(grid, 5, 3, 20, 400, 400);
    expect(result.darkness.length).toBe(result.points.length);
  });

  it('tighter spacing produces more points', () => {
    const grid = makeGrid(64, 64, 128);
    const tight = generateSpiralPath(grid, 2, 3, 20, 400, 400);
    const loose = generateSpiralPath(grid, 8, 3, 20, 400, 400);
    expect(tight.points.length).toBeGreaterThan(loose.points.length);
  });
});

describe('generateTSPPath', () => {
  it('generates a path from a dark image', () => {
    const grid = makeGrid(32, 32, 0); // all black
    const result = generateTSPPath(grid, 100, 0, 200, 200);
    expect(result.points.length).toBeGreaterThan(0);
    expect(result.points.length).toBeLessThanOrEqual(100);
  });

  it('handles a white image without hanging', () => {
    const grid = makeGrid(32, 32, 255); // all white
    const result = generateTSPPath(grid, 50, 0, 200, 200);
    // White image: darkness=0, rejection sampling accepts nothing
    expect(result.points.length).toBe(0);
  });

  it('darkness array matches points length', () => {
    const grid = makeGrid(32, 32, 0);
    const result = generateTSPPath(grid, 50, 0, 200, 200);
    expect(result.darkness.length).toBe(result.points.length);
  });

  it('2-opt produces a path with finite total distance', () => {
    const grid = makeGrid(32, 32, 0);
    const result = generateTSPPath(grid, 50, 10, 200, 200);
    let totalDist = 0;
    for (let i = 1; i < result.points.length; i++) {
      const dx = result.points[i].x - result.points[i - 1].x;
      const dy = result.points[i].y - result.points[i - 1].y;
      totalDist += Math.sqrt(dx * dx + dy * dy);
    }
    expect(Number.isFinite(totalDist)).toBe(true);
  });

  it('all points are within canvas bounds', () => {
    const grid = makeGrid(32, 32, 0);
    const result = generateTSPPath(grid, 100, 0, 300, 200);
    for (const p of result.points) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(300);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(200);
    }
  });
});
