// --- Parameter Definitions ---

export interface NumberParam {
  type: 'number';
  value: number;
  min: number;
  max: number;
  step?: number;
  label?: string;
  description?: string;
}

export interface ColorParam {
  type: 'color';
  value: string;
  label?: string;
  description?: string;
}

export interface BooleanParam {
  type: 'boolean';
  value: boolean;
  label?: string;
  description?: string;
}

export interface SelectParam {
  type: 'select';
  value: string;
  options: string[];
  label?: string;
  description?: string;
}

export type ParamDef = NumberParam | ColorParam | BooleanParam | SelectParam;

export type SketchParams = Record<string, ParamDef>;

/** Extract runtime values from param definitions */
export type ParamValues<P extends SketchParams> = {
  [K in keyof P]: P[K]['value'];
};

// --- Sketch Context ---

export interface SketchContext {
  /** The 2D rendering context */
  ctx: CanvasRenderingContext2D;
  /** Canvas logical width (CSS pixels) */
  width: number;
  /** Canvas logical height (CSS pixels) */
  height: number;
  /** Total elapsed time in seconds */
  time: number;
  /** Time since last frame in seconds */
  deltaTime: number;
  /** Frame counter (starts at 0) */
  frame: number;
  /** Live parameter values — mutated by UI controls */
  params: Record<string, any>;
}

// --- Sketch Definition ---

export interface Sketch {
  /** Display name shown in the sketch selector */
  name: string;
  /** Parameter definitions — auto-generate Tweakpane controls */
  params: SketchParams;
  /** Called once when the sketch is loaded */
  setup(context: SketchContext): void;
  /** Called every frame */
  draw(context: SketchContext): void;
  /** Called when canvas is resized */
  resize?(width: number, height: number): void;
  /** Called when the sketch is unloaded (cleanup) */
  destroy?(): void;
}

/** Helper for type inference when defining a sketch */
export function defineSketch<P extends SketchParams>(sketch: Sketch & { params: P }): Sketch {
  return sketch;
}
