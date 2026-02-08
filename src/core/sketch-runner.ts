import type { Sketch, SketchContext, SketchParams } from './types';

export interface SketchRunner {
  /** Load and start a sketch */
  loadSketch(sketch: Sketch): void;
  /** Get currently loaded sketch */
  currentSketch(): Sketch | null;
  /** Pause the animation loop */
  pause(): void;
  /** Resume the animation loop */
  play(): void;
  /** Advance one frame while paused */
  step(): void;
  /** Whether the loop is running */
  isPlaying(): boolean;
  /** Current FPS (smoothed) */
  fps(): number;
  /** Get the canvas element */
  canvas(): HTMLCanvasElement;
  /** Get the current sketch context */
  context(): SketchContext | null;
  /** Re-run setup to clear canvas and reset state */
  clear(): void;
  /** Force a resize recalculation */
  resize(): void;
  /** Subscribe to FPS updates */
  onFpsUpdate(cb: (fps: number) => void): void;
}

/** Extract runtime param values from definitions */
function extractParamValues(params: SketchParams): Record<string, any> {
  const values: Record<string, any> = {};
  for (const [key, def] of Object.entries(params)) {
    values[key] = def.value;
  }
  return values;
}

export function createSketchRunner(canvas: HTMLCanvasElement): SketchRunner {
  const ctx = canvas.getContext('2d')!;

  let currentSketchRef: Sketch | null = null;
  let sketchContext: SketchContext | null = null;
  let playing = false;
  let animFrameId: number | null = null;
  let startTime = 0;
  let lastFrameTime = 0;
  let frameCount = 0;

  // FPS tracking
  let currentFps = 0;
  let fpsFrames = 0;
  let fpsLastTime = 0;
  let fpsCallback: ((fps: number) => void) | null = null;

  function handleResize() {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (sketchContext) {
      sketchContext.width = rect.width;
      sketchContext.height = rect.height;
    }

    currentSketchRef?.resize?.(rect.width, rect.height);
  }

  function tick(timestamp: number) {
    if (!currentSketchRef || !sketchContext) return;

    const timeSeconds = (timestamp - startTime) / 1000;
    const dt = (timestamp - lastFrameTime) / 1000;
    lastFrameTime = timestamp;

    sketchContext.time = timeSeconds;
    sketchContext.deltaTime = Math.min(dt, 0.1); // cap to avoid spiral of death
    sketchContext.frame = frameCount;

    currentSketchRef.draw(sketchContext);
    frameCount++;

    // FPS calculation (update every 500ms)
    fpsFrames++;
    if (timestamp - fpsLastTime >= 500) {
      currentFps = Math.round((fpsFrames * 1000) / (timestamp - fpsLastTime));
      fpsFrames = 0;
      fpsLastTime = timestamp;
      fpsCallback?.(currentFps);
    }

    if (playing) {
      animFrameId = requestAnimationFrame(tick);
    }
  }

  function stopLoop() {
    if (animFrameId !== null) {
      cancelAnimationFrame(animFrameId);
      animFrameId = null;
    }
  }

  function startLoop() {
    stopLoop();
    lastFrameTime = performance.now();
    fpsLastTime = lastFrameTime;
    fpsFrames = 0;
    animFrameId = requestAnimationFrame(tick);
  }

  window.addEventListener('resize', handleResize);

  return {
    loadSketch(sketch: Sketch) {
      // Cleanup previous sketch
      if (currentSketchRef) {
        stopLoop();
        currentSketchRef.destroy?.();
      }

      currentSketchRef = sketch;
      const rect = canvas.getBoundingClientRect();

      sketchContext = {
        ctx,
        width: rect.width,
        height: rect.height,
        time: 0,
        deltaTime: 0,
        frame: 0,
        params: extractParamValues(sketch.params),
      };

      handleResize();

      frameCount = 0;
      startTime = performance.now();
      lastFrameTime = startTime;

      sketch.setup(sketchContext);

      if (playing) {
        startLoop();
      }
    },

    currentSketch() {
      return currentSketchRef;
    },

    pause() {
      playing = false;
      stopLoop();
    },

    play() {
      if (!playing) {
        playing = true;
        lastFrameTime = performance.now();
        startLoop();
      }
    },

    step() {
      if (playing) return; // only step when paused
      if (!currentSketchRef || !sketchContext) return;

      const now = performance.now();
      const dt = (now - lastFrameTime) / 1000;
      lastFrameTime = now;

      sketchContext.time += dt;
      sketchContext.deltaTime = Math.min(dt, 0.1);
      sketchContext.frame = frameCount;

      currentSketchRef.draw(sketchContext);
      frameCount++;
    },

    isPlaying() {
      return playing;
    },

    fps() {
      return currentFps;
    },

    canvas() {
      return canvas;
    },

    context() {
      return sketchContext;
    },

    clear() {
      if (!currentSketchRef || !sketchContext) return;
      frameCount = 0;
      startTime = performance.now();
      lastFrameTime = startTime;
      sketchContext.time = 0;
      sketchContext.deltaTime = 0;
      sketchContext.frame = 0;
      currentSketchRef.setup(sketchContext);
    },

    resize() {
      handleResize();
    },

    onFpsUpdate(cb: (fps: number) => void) {
      fpsCallback = cb;
    },
  };
}
