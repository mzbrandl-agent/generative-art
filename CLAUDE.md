# Generative Art Studio

Interactive platform for creating 2D generative art, animations, and pen plotter artwork.

## Quick Start

```bash
npm run dev      # Start dev server with hot reload
npm run build    # Type-check + production build
npm run preview  # Preview production build
npm run test     # Run tests in watch mode
npm run test:run # Run tests once
npm run test:ui  # Open Vitest UI
```

## Project Structure

```
src/
├── core/
│   ├── types.ts            # Sketch, ParamDef, SketchContext interfaces
│   ├── sketch-runner.ts    # Animation loop, canvas setup, lifecycle
│   ├── registry.ts         # Sketch registration & lookup
│   └── math.ts             # Vectors, noise (simplex-noise), helpers
├── sketches/
│   ├── flow-field.ts       # Flow field with particles
│   └── index.ts            # Registers all sketches
├── ui/
│   └── controls.ts         # Tweakpane pane, param binding, toolbar
├── export/
│   └── png.ts              # PNG export at 1x/2x/4x resolution
├── main.ts                 # Entry point — wires everything together
└── style.css               # Fullscreen canvas reset
```

## Architecture

### Sketch System

Each sketch is a self-contained generative art piece defined via `defineSketch()`. Sketches declare their parameters, and the framework auto-generates Tweakpane controls.

```typescript
import { defineSketch } from '../core/types';

export default defineSketch({
  name: 'My Sketch',
  params: {
    speed: { type: 'number', value: 1, min: 0, max: 5, step: 0.1, description: 'Movement speed' },
    color: { type: 'color', value: '#ff6600', description: 'Primary color' },
    enabled: { type: 'boolean', value: true, description: 'Toggle the effect' },
    mode: { type: 'select', value: 'normal', options: ['normal', 'turbo'], description: 'Rendering mode' },
  },
  setup(ctx) {
    // Called once when sketch loads. Initialize state here.
  },
  draw(ctx) {
    // Called every frame. ctx.params has live values from UI.
    // ctx.ctx is the CanvasRenderingContext2D
    // ctx.width, ctx.height, ctx.time, ctx.deltaTime, ctx.frame
  },
  resize(width, height) {
    // Optional: called on window resize
  },
  destroy() {
    // Optional: cleanup when switching to another sketch
  },
});
```

### Adding a New Sketch

1. Create `src/sketches/my-sketch.ts` using the pattern above
2. Register it in `src/sketches/index.ts`:
   ```typescript
   import mySketch from './my-sketch';
   registerSketch(mySketch);
   ```
3. It appears in the Tweakpane sketch selector automatically

### Parameter Types

| Type | Properties | Tweakpane Control |
|------|-----------|-------------------|
| `number` | `value, min, max, step?, label?, description?` | Slider |
| `color` | `value (hex), label?, description?` | Color picker |
| `boolean` | `value, label?, description?` | Checkbox |
| `select` | `value, options[], label?, description?` | Dropdown |

All parameter types support an optional `description` field that is displayed as a read-only text below the control in the Tweakpane UI.

### SketchContext

Available in `setup()` and `draw()`:

- `ctx` — `CanvasRenderingContext2D` (already DPR-scaled)
- `width`, `height` — logical canvas size in CSS pixels
- `time` — total elapsed seconds
- `deltaTime` — seconds since last frame (capped at 0.1)
- `frame` — frame counter
- `params` — live parameter values (mutated by Tweakpane)

### Math Utilities (`src/core/math.ts`)

- **Noise**: `createNoise2D()`, `createNoise3D()` from simplex-noise
- **Vectors**: `vec2()`, `add()`, `sub()`, `scale()`, `normalize()`, `length()`, `dist()`, `lerp2()`, `fromAngle()`
- **Scalars**: `mapRange()`, `clamp()`, `lerp()`, `wrap()`
- **Constants**: `TAU`, `PI`, `HALF_PI`

## Technology Stack

| Layer | Choice |
|-------|--------|
| Build | Vite |
| Language | TypeScript (strict) |
| Rendering | Canvas 2D API |
| UI | Tweakpane v4 + @tweakpane/plugin-essentials |
| Noise | simplex-noise |
| Testing | Vitest + jsdom |

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Space` | Play / Pause |

## Behavior

- Animation starts **paused** on load. Press Space or the Play button to start.
- The first frame is always drawn immediately so the canvas isn't blank.

## Testing

Tests live alongside source files as `*.test.ts`. Run with `npm run test:run`.

- **math.test.ts** — vector ops, scalar utilities, constants
- **registry.test.ts** — sketch registration and lookup
- **sketch-runner.test.ts** — lifecycle, play/pause, step, resize, context

When adding a new module, add a corresponding `*.test.ts` file with unit tests.

## Conventions

- Sketches use module-level state (particles array, noise instance, etc.)
- `draw()` should be fast — avoid allocations in the hot loop
- Use `ctx.beginPath()` + batch `moveTo/lineTo` + single `ctx.stroke()` for many lines
- Canvas is DPR-scaled by the runner; draw in CSS pixel coordinates
- Hex colors for param values (Tweakpane uses hex strings)
- Always add a `description` to sketch parameters for UI tooltips

## Roadmap

### Phase 2 — Shaders, Export & Performance
- GLSL shader sketch type (fragment shaders via vite-plugin-glsl)
- SVG export for pen plotters
- Video export (CCapture.js)
- Seed-based PRNG for reproducibility
- Preset save/load
- Web Workers for heavy computation

### Phase 3 — Image-to-Line Art & Advanced
- Single continuous line image reproduction (Hilbert curve, spiral, TSP art)
- WebAssembly via AssemblyScript for CPU-heavy algorithms
- WebGL transform feedback for GPU particle systems
- WebGPU compute shaders
