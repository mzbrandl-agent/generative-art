import { describe, it, expect } from 'vitest';
import { sampleBrightness, sampleDarkness } from './image-processing';
import type { BrightnessGrid } from './image-processing';

function makeGrid(width: number, height: number, fill: number): BrightnessGrid {
  return { data: new Uint8Array(width * height).fill(fill), width, height };
}

describe('sampleBrightness', () => {
  it('returns correct value for uniform grid', () => {
    const grid = makeGrid(10, 10, 128);
    expect(sampleBrightness(grid, 5, 5)).toBeCloseTo(128 / 255);
  });

  it('returns 0 for black grid', () => {
    const grid = makeGrid(10, 10, 0);
    expect(sampleBrightness(grid, 5, 5)).toBe(0);
  });

  it('returns 1 for white grid', () => {
    const grid = makeGrid(10, 10, 255);
    expect(sampleBrightness(grid, 5, 5)).toBe(1);
  });

  it('clamps out-of-bounds coordinates', () => {
    const grid = makeGrid(10, 10, 200);
    expect(sampleBrightness(grid, -5, -5)).toBeCloseTo(200 / 255);
    expect(sampleBrightness(grid, 100, 100)).toBeCloseTo(200 / 255);
  });

  it('reads correct pixel from non-uniform grid', () => {
    const grid: BrightnessGrid = {
      data: new Uint8Array([0, 64, 128, 255]),
      width: 2,
      height: 2,
    };
    expect(sampleBrightness(grid, 0, 0)).toBe(0);
    expect(sampleBrightness(grid, 1, 0)).toBeCloseTo(64 / 255);
    expect(sampleBrightness(grid, 0, 1)).toBeCloseTo(128 / 255);
    expect(sampleBrightness(grid, 1, 1)).toBe(1);
  });
});

describe('sampleDarkness', () => {
  it('is inverse of brightness', () => {
    const grid = makeGrid(10, 10, 128);
    const b = sampleBrightness(grid, 5, 5);
    const d = sampleDarkness(grid, 5, 5);
    expect(b + d).toBeCloseTo(1);
  });

  it('returns 1 for black grid', () => {
    const grid = makeGrid(10, 10, 0);
    expect(sampleDarkness(grid, 5, 5)).toBe(1);
  });

  it('returns 0 for white grid', () => {
    const grid = makeGrid(10, 10, 255);
    expect(sampleDarkness(grid, 5, 5)).toBe(0);
  });
});
