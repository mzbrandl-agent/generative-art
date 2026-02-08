import { createNoise2D, createNoise3D } from 'simplex-noise';

// --- Re-export noise ---
export { createNoise2D, createNoise3D };

// --- Vector ---

export interface Vec2 {
  x: number;
  y: number;
}

export function vec2(x: number, y: number): Vec2 {
  return { x, y };
}

export function add(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x + b.x, y: a.y + b.y };
}

export function sub(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x - b.x, y: a.y - b.y };
}

export function scale(v: Vec2, s: number): Vec2 {
  return { x: v.x * s, y: v.y * s };
}

export function length(v: Vec2): number {
  return Math.sqrt(v.x * v.x + v.y * v.y);
}

export function normalize(v: Vec2): Vec2 {
  const len = length(v);
  if (len === 0) return { x: 0, y: 0 };
  return { x: v.x / len, y: v.y / len };
}

export function lerp2(a: Vec2, b: Vec2, t: number): Vec2 {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

export function dist(a: Vec2, b: Vec2): number {
  return length(sub(a, b));
}

export function fromAngle(angle: number): Vec2 {
  return { x: Math.cos(angle), y: Math.sin(angle) };
}

// --- Scalar Utilities ---

export function mapRange(
  value: number,
  inMin: number,
  inMax: number,
  outMin: number,
  outMax: number,
): number {
  return outMin + ((value - inMin) / (inMax - inMin)) * (outMax - outMin);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function wrap(value: number, min: number, max: number): number {
  const range = max - min;
  return ((((value - min) % range) + range) % range) + min;
}

// --- Noise Utilities ---

type Noise3DFn = (x: number, y: number, z: number) => number;

/**
 * Fractal Brownian Motion — layers multiple octaves of 3D noise
 * to produce detail at multiple scales.
 */
export function fbm3D(
  noise: Noise3DFn,
  x: number,
  y: number,
  z: number,
  octaves: number,
  lacunarity: number = 2.0,
  gain: number = 0.5,
): number {
  let sum = 0;
  let amplitude = 1;
  let frequency = 1;
  let maxValue = 0;

  for (let i = 0; i < octaves; i++) {
    sum += amplitude * noise(x * frequency, y * frequency, z * frequency);
    maxValue += amplitude;
    amplitude *= gain;
    frequency *= lacunarity;
  }

  return sum / maxValue;
}

/**
 * 2D curl of a 3D scalar noise field (taking partial derivatives in x and y).
 * Returns a divergence-free 2D vector — particles following this field
 * never clump or diverge, producing fluid/smoke-like motion.
 */
export function curlNoise3D(
  noise: Noise3DFn,
  x: number,
  y: number,
  z: number,
  epsilon: number = 0.001,
): Vec2 {
  // Approximate partial derivatives with central differences
  const dNdy = (noise(x, y + epsilon, z) - noise(x, y - epsilon, z)) / (2 * epsilon);
  const dNdx = (noise(x + epsilon, y, z) - noise(x - epsilon, y, z)) / (2 * epsilon);

  // Curl in 2D: rotate gradient 90 degrees
  return { x: dNdy, y: -dNdx };
}

// --- Constants ---

export const TAU = Math.PI * 2;
export const PI = Math.PI;
export const HALF_PI = Math.PI / 2;
