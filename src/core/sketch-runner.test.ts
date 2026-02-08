import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { createSketchRunner } from './sketch-runner';
import type { Sketch, SketchContext } from './types';

describe('SketchRunner', () => {
  let canvas: HTMLCanvasElement;
  let mockCtx: CanvasRenderingContext2D;
  let mockSetup: ReturnType<typeof vi.fn>;
  let mockDraw: ReturnType<typeof vi.fn>;
  let mockResize: ReturnType<typeof vi.fn>;
  let mockDestroy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    // Create a canvas element
    canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 600;
    document.body.appendChild(canvas);

    // Mock the canvas context
    mockCtx = {
      setTransform: vi.fn(),
      canvas,
    } as unknown as CanvasRenderingContext2D;

    vi.spyOn(canvas, 'getContext').mockReturnValue(mockCtx);

    // Mock sketch methods
    mockSetup = vi.fn();
    mockDraw = vi.fn();
    mockResize = vi.fn();
    mockDestroy = vi.fn();

    // Mock window.devicePixelRatio
    Object.defineProperty(window, 'devicePixelRatio', {
      writable: true,
      configurable: true,
      value: 1,
    });

    // Mock getBoundingClientRect
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
      width: 800,
      height: 600,
      top: 0,
      left: 0,
      right: 800,
      bottom: 600,
      x: 0,
      y: 0,
      toJSON: () => {},
    } as DOMRect);
  });

  afterEach(() => {
    document.body.removeChild(canvas);
    vi.restoreAllMocks();
  });

  function createMockSketch(name: string = 'Test Sketch'): Sketch {
    return {
      name,
      params: {
        speed: { type: 'number', value: 1, min: 0, max: 10 },
        color: { type: 'color', value: '#ff0000' },
      },
      setup: mockSetup as unknown as Sketch['setup'],
      draw: mockDraw as unknown as Sketch['draw'],
      resize: mockResize as unknown as Sketch['resize'],
      destroy: mockDestroy as unknown as Sketch['destroy'],
    };
  }

  describe('initialization', () => {
    it('creates a runner with the given canvas', () => {
      const runner = createSketchRunner(canvas);
      expect(runner.canvas()).toBe(canvas);
    });

    it('starts in paused state', () => {
      const runner = createSketchRunner(canvas);
      expect(runner.isPlaying()).toBe(false);
    });

    it('has no current sketch initially', () => {
      const runner = createSketchRunner(canvas);
      expect(runner.currentSketch()).toBeNull();
      expect(runner.context()).toBeNull();
    });

    it('has initial fps of 0', () => {
      const runner = createSketchRunner(canvas);
      expect(runner.fps()).toBe(0);
    });
  });

  describe('loadSketch', () => {
    it('loads a sketch and calls setup', () => {
      const runner = createSketchRunner(canvas);
      const sketch = createMockSketch();
      runner.loadSketch(sketch);

      expect(runner.currentSketch()).toBe(sketch);
      expect(mockSetup).toHaveBeenCalledTimes(1);
    });

    it('provides correct context to setup', () => {
      const runner = createSketchRunner(canvas);
      const sketch = createMockSketch();
      runner.loadSketch(sketch);

      expect(mockSetup).toHaveBeenCalledWith(
        expect.objectContaining({
          ctx: mockCtx,
          width: 800,
          height: 600,
          time: 0,
          deltaTime: 0,
          frame: 0,
          params: {
            speed: 1,
            color: '#ff0000',
          },
        }),
      );
    });

    it('calls resize on the sketch', () => {
      const runner = createSketchRunner(canvas);
      const sketch = createMockSketch();
      runner.loadSketch(sketch);

      expect(mockResize).toHaveBeenCalledWith(800, 600);
    });

    it('calls destroy on previous sketch when loading a new one', () => {
      const runner = createSketchRunner(canvas);
      const sketch1 = createMockSketch('Sketch 1');
      const sketch2 = createMockSketch('Sketch 2');

      runner.loadSketch(sketch1);
      runner.loadSketch(sketch2);

      expect(mockDestroy).toHaveBeenCalledTimes(1);
      expect(runner.currentSketch()).toBe(sketch2);
    });

    it('does not draw when loaded while paused', () => {
      const runner = createSketchRunner(canvas);
      runner.pause();
      const sketch = createMockSketch();
      runner.loadSketch(sketch);

      // Canvas should stay blank until play is pressed
      expect(mockDraw).not.toHaveBeenCalled();
    });
  });

  describe('play/pause', () => {
    it('pauses the animation', () => {
      const runner = createSketchRunner(canvas);
      const sketch = createMockSketch();
      runner.loadSketch(sketch);

      runner.pause();
      expect(runner.isPlaying()).toBe(false);
    });

    it('resumes the animation', () => {
      const runner = createSketchRunner(canvas);
      const sketch = createMockSketch();
      runner.loadSketch(sketch);

      runner.pause();
      runner.play();
      expect(runner.isPlaying()).toBe(true);
    });

    it('does not start playing again if already playing', () => {
      const runner = createSketchRunner(canvas);
      runner.play();
      expect(runner.isPlaying()).toBe(true);
      runner.play();
      expect(runner.isPlaying()).toBe(true);
    });
  });

  describe('step', () => {
    it('does nothing when playing', () => {
      const runner = createSketchRunner(canvas);
      const sketch = createMockSketch();
      runner.loadSketch(sketch);
      runner.play(); // Start playing

      const drawCallsBefore = mockDraw.mock.calls.length;
      runner.step();
      const drawCallsAfter = mockDraw.mock.calls.length;

      // Should not have drawn because runner is playing
      expect(drawCallsAfter).toBe(drawCallsBefore);
    });

    it('draws one frame when paused', () => {
      const runner = createSketchRunner(canvas);
      runner.pause();
      const sketch = createMockSketch();
      runner.loadSketch(sketch);

      mockDraw.mockClear(); // Clear the initial draw call
      runner.step();

      expect(mockDraw).toHaveBeenCalledTimes(1);
    });

    it('increments frame counter when stepping', () => {
      const runner = createSketchRunner(canvas);
      runner.pause();
      const sketch = createMockSketch();
      runner.loadSketch(sketch);

      mockDraw.mockClear();
      runner.step();
      const firstFrame = mockDraw.mock.calls[0][0].frame;

      runner.step();
      const secondFrame = mockDraw.mock.calls[1][0].frame;

      // Frame counter should increment
      expect(secondFrame).toBe(firstFrame + 1);
    });
  });

  describe('context', () => {
    it('returns null when no sketch is loaded', () => {
      const runner = createSketchRunner(canvas);
      expect(runner.context()).toBeNull();
    });

    it('returns the sketch context after loading', () => {
      const runner = createSketchRunner(canvas);
      const sketch = createMockSketch();
      runner.loadSketch(sketch);

      const context = runner.context();
      expect(context).not.toBeNull();
      expect(context?.width).toBe(800);
      expect(context?.height).toBe(600);
    });

    it('context params are mutable by sketch', () => {
      const runner = createSketchRunner(canvas);
      const sketch = createMockSketch();
      runner.loadSketch(sketch);

      const context = runner.context();
      expect(context?.params.speed).toBe(1);

      // Simulate Tweakpane updating the params
      context!.params.speed = 5;
      expect(context?.params.speed).toBe(5);
    });
  });

  describe('resize', () => {
    it('updates canvas dimensions on resize', () => {
      const runner = createSketchRunner(canvas);
      const sketch = createMockSketch();
      runner.loadSketch(sketch);

      // Change the mock bounding rect
      vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
        width: 1024,
        height: 768,
        top: 0,
        left: 0,
        right: 1024,
        bottom: 768,
        x: 0,
        y: 0,
        toJSON: () => {},
      } as DOMRect);

      mockResize.mockClear();
      runner.resize();

      expect(mockResize).toHaveBeenCalledWith(1024, 768);
      expect(runner.context()?.width).toBe(1024);
      expect(runner.context()?.height).toBe(768);
    });

    it('handles device pixel ratio', () => {
      Object.defineProperty(window, 'devicePixelRatio', {
        value: 2,
      });

      const runner = createSketchRunner(canvas);
      const sketch = createMockSketch();
      runner.loadSketch(sketch);

      expect(canvas.width).toBe(800 * 2);
      expect(canvas.height).toBe(600 * 2);
      // Context width/height should still be in CSS pixels
      expect(runner.context()?.width).toBe(800);
      expect(runner.context()?.height).toBe(600);
    });
  });

  describe('clear', () => {
    it('does nothing when no sketch is loaded', () => {
      const runner = createSketchRunner(canvas);
      // Should not throw
      runner.clear();
    });

    it('re-runs setup and resets time/frame', () => {
      const runner = createSketchRunner(canvas);
      const sketch = createMockSketch();
      runner.loadSketch(sketch);

      mockSetup.mockClear();
      runner.clear();

      expect(mockSetup).toHaveBeenCalledTimes(1);
      expect(runner.context()?.time).toBe(0);
      expect(runner.context()?.frame).toBe(0);
    });
  });

  describe('onFpsUpdate', () => {
    it('allows subscribing to FPS updates', () => {
      const runner = createSketchRunner(canvas);
      const callback = vi.fn();
      runner.onFpsUpdate(callback);

      // Callback should be registered (will be called during animation)
      expect(callback).not.toHaveBeenCalled();
    });
  });
});
