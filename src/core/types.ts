// --- Parameter Definitions ---

/** Show this param only when another param has a specific value */
export interface VisibleWhen {
  param: string;
  value: string | number | boolean;
}

interface BaseParam {
  label?: string;
  /** Conditionally show this param based on another param's value */
  visibleWhen?: VisibleWhen;
}

export interface NumberParam extends BaseParam {
  type: 'number';
  value: number;
  min: number;
  max: number;
  step?: number;
}

export interface ColorParam extends BaseParam {
  type: 'color';
  value: string;
}

export interface BooleanParam extends BaseParam {
  type: 'boolean';
  value: boolean;
}

export interface SelectParam extends BaseParam {
  type: 'select';
  value: string;
  options: string[];
}

export interface ButtonParam extends BaseParam {
  type: 'button';
  /** Display text on the button */
  title: string;
  /** Callback invoked when button is clicked */
  onClick: () => void;
  /** Optional callback receiving the button API after creation (for updating title, etc.) */
  ref?: (api: { title: string }) => void;
  /** Buttons have no persistent value */
  value: undefined;
}

export type ParamDef = NumberParam | ColorParam | BooleanParam | SelectParam | ButtonParam;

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
