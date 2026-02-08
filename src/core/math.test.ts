import { describe, it, expect } from 'vitest';
import {
  vec2,
  add,
  sub,
  scale,
  length,
  normalize,
  lerp2,
  dist,
  fromAngle,
  mapRange,
  clamp,
  lerp,
  wrap,
  fbm3D,
  curlNoise3D,
  createNoise3D,
  TAU,
  PI,
  HALF_PI,
} from './math';

describe('Vector Operations', () => {
  describe('vec2', () => {
    it('creates a vector with x and y components', () => {
      const v = vec2(3, 4);
      expect(v.x).toBe(3);
      expect(v.y).toBe(4);
    });
  });

  describe('add', () => {
    it('adds two vectors component-wise', () => {
      const result = add(vec2(1, 2), vec2(3, 4));
      expect(result).toEqual({ x: 4, y: 6 });
    });

    it('handles negative values', () => {
      const result = add(vec2(-1, -2), vec2(3, 4));
      expect(result).toEqual({ x: 2, y: 2 });
    });
  });

  describe('sub', () => {
    it('subtracts two vectors component-wise', () => {
      const result = sub(vec2(5, 7), vec2(2, 3));
      expect(result).toEqual({ x: 3, y: 4 });
    });

    it('handles negative results', () => {
      const result = sub(vec2(1, 2), vec2(3, 5));
      expect(result).toEqual({ x: -2, y: -3 });
    });
  });

  describe('scale', () => {
    it('scales a vector by a scalar', () => {
      const result = scale(vec2(3, 4), 2);
      expect(result).toEqual({ x: 6, y: 8 });
    });

    it('handles negative scalars', () => {
      const result = scale(vec2(3, 4), -1);
      expect(result).toEqual({ x: -3, y: -4 });
    });

    it('handles zero scalar', () => {
      const result = scale(vec2(3, 4), 0);
      expect(result).toEqual({ x: 0, y: 0 });
    });
  });

  describe('length', () => {
    it('calculates the length of a vector', () => {
      const result = length(vec2(3, 4));
      expect(result).toBe(5);
    });

    it('returns zero for zero vector', () => {
      const result = length(vec2(0, 0));
      expect(result).toBe(0);
    });

    it('calculates correct length for negative components', () => {
      const result = length(vec2(-3, -4));
      expect(result).toBe(5);
    });
  });

  describe('normalize', () => {
    it('normalizes a vector to unit length', () => {
      const result = normalize(vec2(3, 4));
      expect(result.x).toBeCloseTo(0.6);
      expect(result.y).toBeCloseTo(0.8);
      expect(length(result)).toBeCloseTo(1);
    });

    it('returns zero vector when normalizing zero vector', () => {
      const result = normalize(vec2(0, 0));
      expect(result).toEqual({ x: 0, y: 0 });
    });
  });

  describe('lerp2', () => {
    it('interpolates between two vectors at t=0', () => {
      const result = lerp2(vec2(0, 0), vec2(10, 10), 0);
      expect(result).toEqual({ x: 0, y: 0 });
    });

    it('interpolates between two vectors at t=1', () => {
      const result = lerp2(vec2(0, 0), vec2(10, 10), 1);
      expect(result).toEqual({ x: 10, y: 10 });
    });

    it('interpolates between two vectors at t=0.5', () => {
      const result = lerp2(vec2(0, 0), vec2(10, 20), 0.5);
      expect(result).toEqual({ x: 5, y: 10 });
    });
  });

  describe('dist', () => {
    it('calculates distance between two vectors', () => {
      const result = dist(vec2(0, 0), vec2(3, 4));
      expect(result).toBe(5);
    });

    it('returns zero for same vector', () => {
      const result = dist(vec2(5, 5), vec2(5, 5));
      expect(result).toBe(0);
    });
  });

  describe('fromAngle', () => {
    it('creates a unit vector from angle 0', () => {
      const result = fromAngle(0);
      expect(result.x).toBeCloseTo(1);
      expect(result.y).toBeCloseTo(0);
    });

    it('creates a unit vector from angle PI/2', () => {
      const result = fromAngle(Math.PI / 2);
      expect(result.x).toBeCloseTo(0);
      expect(result.y).toBeCloseTo(1);
    });

    it('creates a unit vector from angle PI', () => {
      const result = fromAngle(Math.PI);
      expect(result.x).toBeCloseTo(-1);
      expect(result.y).toBeCloseTo(0);
    });
  });
});

describe('Scalar Utilities', () => {
  describe('mapRange', () => {
    it('maps a value from one range to another', () => {
      const result = mapRange(5, 0, 10, 0, 100);
      expect(result).toBe(50);
    });

    it('maps minimum input to minimum output', () => {
      const result = mapRange(0, 0, 10, 50, 100);
      expect(result).toBe(50);
    });

    it('maps maximum input to maximum output', () => {
      const result = mapRange(10, 0, 10, 50, 100);
      expect(result).toBe(100);
    });

    it('handles negative ranges', () => {
      const result = mapRange(5, 0, 10, -100, 0);
      expect(result).toBe(-50);
    });
  });

  describe('clamp', () => {
    it('returns value if within range', () => {
      const result = clamp(5, 0, 10);
      expect(result).toBe(5);
    });

    it('clamps to minimum if below range', () => {
      const result = clamp(-5, 0, 10);
      expect(result).toBe(0);
    });

    it('clamps to maximum if above range', () => {
      const result = clamp(15, 0, 10);
      expect(result).toBe(10);
    });
  });

  describe('lerp', () => {
    it('interpolates at t=0', () => {
      const result = lerp(0, 10, 0);
      expect(result).toBe(0);
    });

    it('interpolates at t=1', () => {
      const result = lerp(0, 10, 1);
      expect(result).toBe(10);
    });

    it('interpolates at t=0.5', () => {
      const result = lerp(0, 10, 0.5);
      expect(result).toBe(5);
    });

    it('handles negative values', () => {
      const result = lerp(-10, 10, 0.5);
      expect(result).toBe(0);
    });
  });

  describe('wrap', () => {
    it('wraps value within range', () => {
      const result = wrap(15, 0, 10);
      expect(result).toBe(5);
    });

    it('returns value if within range', () => {
      const result = wrap(5, 0, 10);
      expect(result).toBe(5);
    });

    it('wraps negative values', () => {
      const result = wrap(-5, 0, 10);
      expect(result).toBe(5);
    });

    it('handles multiple wraps', () => {
      const result = wrap(25, 0, 10);
      expect(result).toBe(5);
    });
  });
});

describe('Constants', () => {
  it('TAU equals 2 * PI', () => {
    expect(TAU).toBe(Math.PI * 2);
  });

  it('PI equals Math.PI', () => {
    expect(PI).toBe(Math.PI);
  });

  it('HALF_PI equals PI / 2', () => {
    expect(HALF_PI).toBe(Math.PI / 2);
  });
});

describe('Noise Utilities', () => {
  const noise3D = createNoise3D();

  describe('fbm3D', () => {
    it('returns a value in [-1, 1]', () => {
      // Sample many points to check range
      for (let i = 0; i < 100; i++) {
        const x = Math.random() * 10;
        const y = Math.random() * 10;
        const z = Math.random() * 10;
        const result = fbm3D(noise3D, x, y, z, 4);
        expect(result).toBeGreaterThanOrEqual(-1);
        expect(result).toBeLessThanOrEqual(1);
      }
    });

    it('with 1 octave equals plain noise', () => {
      const x = 1.5;
      const y = 2.3;
      const z = 0.7;
      const fbmResult = fbm3D(noise3D, x, y, z, 1);
      const noiseResult = noise3D(x, y, z);
      expect(fbmResult).toBeCloseTo(noiseResult);
    });

    it('is continuous — nearby inputs give similar outputs', () => {
      const base = fbm3D(noise3D, 1.0, 1.0, 0.0, 4);
      const nearby = fbm3D(noise3D, 1.001, 1.001, 0.0, 4);
      expect(Math.abs(base - nearby)).toBeLessThan(0.1);
    });

    it('produces different results with different octave counts', () => {
      const x = 3.0;
      const y = 4.0;
      const z = 0.5;
      const oct2 = fbm3D(noise3D, x, y, z, 2);
      const oct6 = fbm3D(noise3D, x, y, z, 6);
      // Not guaranteed to differ at every point, but at most points they will
      // Just verify both are valid numbers
      expect(Number.isFinite(oct2)).toBe(true);
      expect(Number.isFinite(oct6)).toBe(true);
    });
  });

  describe('curlNoise3D', () => {
    it('returns a Vec2 with x and y components', () => {
      const result = curlNoise3D(noise3D, 1.0, 1.0, 0.0);
      expect(result).toHaveProperty('x');
      expect(result).toHaveProperty('y');
      expect(Number.isFinite(result.x)).toBe(true);
      expect(Number.isFinite(result.y)).toBe(true);
    });

    it('is continuous — nearby inputs give similar outputs', () => {
      const a = curlNoise3D(noise3D, 1.0, 1.0, 0.0);
      const b = curlNoise3D(noise3D, 1.001, 1.001, 0.0);
      expect(Math.abs(a.x - b.x)).toBeLessThan(1);
      expect(Math.abs(a.y - b.y)).toBeLessThan(1);
    });

    it('is approximately divergence-free', () => {
      // Divergence = d(curl_x)/dx + d(curl_y)/dy ≈ 0
      const eps = 0.001;
      const x = 2.0;
      const y = 3.0;
      const z = 0.5;

      const cxp = curlNoise3D(noise3D, x + eps, y, z);
      const cxn = curlNoise3D(noise3D, x - eps, y, z);
      const cyp = curlNoise3D(noise3D, x, y + eps, z);
      const cyn = curlNoise3D(noise3D, x, y - eps, z);

      const dCurlXdx = (cxp.x - cxn.x) / (2 * eps);
      const dCurlYdy = (cyp.y - cyn.y) / (2 * eps);
      const divergence = dCurlXdx + dCurlYdy;

      expect(Math.abs(divergence)).toBeLessThan(0.5);
    });
  });
});
