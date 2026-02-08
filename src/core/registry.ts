import type { Sketch } from './types';

const sketches: Sketch[] = [];

export function registerSketch(sketch: Sketch): void {
  sketches.push(sketch);
}

export function getSketches(): readonly Sketch[] {
  return sketches;
}

export function getSketchByName(name: string): Sketch | undefined {
  return sketches.find((s) => s.name === name);
}

/** @internal For testing only — clears all registered sketches */
export function __resetRegistry(): void {
  sketches.length = 0;
}
