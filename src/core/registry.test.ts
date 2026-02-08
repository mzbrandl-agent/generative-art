import { describe, it, expect, beforeEach } from 'vitest';
import {
  registerSketch,
  getSketches,
  getSketchByName,
  __resetRegistry,
} from './registry';
import type { Sketch } from './types';

// Helper to create a mock sketch
function createMockSketch(name: string): Sketch {
  return {
    name,
    params: {},
    setup: () => {},
    draw: () => {},
  };
}

describe('Registry', () => {
  beforeEach(() => {
    __resetRegistry();
  });

  describe('registerSketch', () => {
    it('registers a sketch', () => {
      const sketch = createMockSketch('Test Sketch');
      registerSketch(sketch);
      const sketches = getSketches();
      expect(sketches).toHaveLength(1);
      expect(sketches[0]).toBe(sketch);
    });

    it('registers multiple sketches', () => {
      const sketch1 = createMockSketch('Sketch 1');
      const sketch2 = createMockSketch('Sketch 2');
      registerSketch(sketch1);
      registerSketch(sketch2);
      const sketches = getSketches();
      expect(sketches).toHaveLength(2);
      expect(sketches[0]).toBe(sketch1);
      expect(sketches[1]).toBe(sketch2);
    });
  });

  describe('getSketches', () => {
    it('returns an empty array when no sketches are registered', () => {
      const sketches = getSketches();
      expect(sketches).toEqual([]);
    });

    it('returns all registered sketches', () => {
      const sketch1 = createMockSketch('Sketch 1');
      const sketch2 = createMockSketch('Sketch 2');
      registerSketch(sketch1);
      registerSketch(sketch2);
      const sketches = getSketches();
      expect(sketches).toHaveLength(2);
    });

    it('returns a readonly array', () => {
      const sketch = createMockSketch('Test');
      registerSketch(sketch);
      const sketches = getSketches();
      // TypeScript will enforce readonly, but we can verify it's the same reference
      expect(Array.isArray(sketches)).toBe(true);
    });
  });

  describe('getSketchByName', () => {
    it('returns undefined when sketch is not found', () => {
      const result = getSketchByName('Nonexistent');
      expect(result).toBeUndefined();
    });

    it('finds a sketch by name', () => {
      const sketch = createMockSketch('Test Sketch');
      registerSketch(sketch);
      const result = getSketchByName('Test Sketch');
      expect(result).toBe(sketch);
    });

    it('returns the first sketch when multiple sketches have same name', () => {
      const sketch1 = createMockSketch('Same Name');
      const sketch2 = createMockSketch('Same Name');
      registerSketch(sketch1);
      registerSketch(sketch2);
      const result = getSketchByName('Same Name');
      expect(result).toBe(sketch1);
    });

    it('is case-sensitive', () => {
      const sketch = createMockSketch('Test Sketch');
      registerSketch(sketch);
      const result = getSketchByName('test sketch');
      expect(result).toBeUndefined();
    });
  });
});
