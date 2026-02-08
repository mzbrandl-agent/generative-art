import './style.css';
import './sketches'; // Register all sketches
import { createSketchRunner } from './core/sketch-runner';
import { getSketches, getSketchByName } from './core/registry';
import { createControls, bindSketchParams } from './ui/controls';

const canvas = document.getElementById('canvas') as HTMLCanvasElement;
const runner = createSketchRunner(canvas);

let cleanupParams: (() => void) | null = null;

function loadSketchByName(name: string) {
  const sketch = getSketchByName(name);
  if (!sketch) return;

  // Remove old param bindings
  cleanupParams?.();

  runner.loadSketch(sketch);

  // Bind new params
  const context = runner.context();
  if (context) {
    cleanupParams = bindSketchParams(controls.pane, sketch, context.params);
  }
}

const controls = createControls(runner, (name) => {
  loadSketchByName(name);
});

// Wrap the runner's draw loop to drive the FPS graph
const originalLoadSketch = runner.loadSketch.bind(runner);
runner.loadSketch = (sketch) => {
  originalLoadSketch(sketch);
};

// Hook FPS graph into the animation frame
// We do this by wrapping the sketch's draw to call begin/end on the fps graph
function wrapSketchWithFpsGraph() {
  const sketch = runner.currentSketch();
  if (!sketch) return;

  const originalDraw = sketch.draw.bind(sketch);
  sketch.draw = (ctx) => {
    controls.fpsGraph.begin();
    originalDraw(ctx);
    controls.fpsGraph.end();
  };
}

// Keyboard shortcuts
window.addEventListener('keydown', (e) => {
  // Space: play/pause
  if (e.code === 'Space' && e.target === document.body) {
    e.preventDefault();
    if (runner.isPlaying()) {
      runner.pause();
    } else {
      runner.play();
    }
    controls.syncPlayState(runner.isPlaying());
  }
});

// Load the first sketch
const sketches = getSketches();
if (sketches.length > 0) {
  loadSketchByName(sketches[0].name);
  wrapSketchWithFpsGraph();
}
