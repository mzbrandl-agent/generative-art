import { Pane, type ListBladeApi, type FolderApi } from 'tweakpane';
import * as EssentialsPlugin from '@tweakpane/plugin-essentials';
import type { BladeApi } from 'tweakpane';
import type { Sketch, SketchParams, ParamDef } from '../core/types';

type BindingRef = ReturnType<FolderApi['addBinding']>;
import type { SketchRunner } from '../core/sketch-runner';
import { getSketches } from '../core/registry';
import { exportPng } from '../export/png';

// The FPS graph blade type from the essentials plugin
interface FpsGraphBladeApi extends BladeApi {
  begin(): void;
  end(): void;
}

export interface ControlsPane {
  pane: Pane;
  fpsGraph: FpsGraphBladeApi;
  dispose(): void;
}

export function createControls(
  runner: SketchRunner,
  onSketchChange: (name: string) => void,
): ControlsPane {
  const pane = new Pane({ title: 'Controls', expanded: true });
  pane.registerPlugin(EssentialsPlugin);

  // --- Sketch selector ---
  const sketches = getSketches();
  const sketchNames = sketches.map((s) => s.name);
  const selectorState = { sketch: sketchNames[0] ?? '' };

  if (sketchNames.length > 0) {
    const listBlade = pane.addBlade({
      view: 'list',
      label: 'Sketch',
      options: sketchNames.map((name) => ({ text: name, value: name })),
      value: selectorState.sketch,
    }) as ListBladeApi<string>;

    listBlade.on('change', (ev) => {
      onSketchChange(ev.value);
    });
  }

  pane.addBlade({ view: 'separator' });

  // --- FPS graph ---
  const fpsGraph = pane.addBlade({
    view: 'fpsgraph',
    label: 'FPS',
    rows: 2,
  }) as FpsGraphBladeApi;

  // --- Playback controls ---
  const playbackFolder = pane.addFolder({ title: 'Playback' });

  playbackFolder.addButton({ title: 'Play / Pause' }).on('click', () => {
    if (runner.isPlaying()) {
      runner.pause();
    } else {
      runner.play();
    }
  });

  playbackFolder.addButton({ title: 'Step' }).on('click', () => {
    runner.step();
  });

  playbackFolder.addButton({ title: 'Clear' }).on('click', () => {
    runner.clear();
  });

  // --- Export ---
  const exportFolder = pane.addFolder({ title: 'Export' });

  exportFolder.addButton({ title: 'Save PNG (1x)' }).on('click', () => {
    exportPng(runner.canvas(), runner.currentSketch()?.name ?? 'sketch', 1);
  });

  exportFolder.addButton({ title: 'Save PNG (2x)' }).on('click', () => {
    exportPng(runner.canvas(), runner.currentSketch()?.name ?? 'sketch', 2);
  });

  exportFolder.addButton({ title: 'Save PNG (4x)' }).on('click', () => {
    exportPng(runner.canvas(), runner.currentSketch()?.name ?? 'sketch', 4);
  });

  return {
    pane,
    fpsGraph,
    dispose() {
      pane.dispose();
    },
  };
}

/**
 * Build Tweakpane bindings from a sketch's param definitions.
 * Returns a cleanup function that removes the folder.
 */
export function bindSketchParams(
  pane: Pane,
  sketch: Sketch,
  params: Record<string, any>,
): () => void {
  const folder = pane.addFolder({ title: sketch.name, expanded: true });

  // Track bindings by param key so we can wire up visibleWhen
  const bindings = new Map<string, BindingRef>();

  for (const [key, def] of Object.entries(sketch.params)) {
    const label = def.label ?? key;
    let binding: BindingRef;

    switch (def.type) {
      case 'number':
        binding = folder.addBinding(params, key, {
          label,
          min: def.min,
          max: def.max,
          step: def.step,
        });
        break;

      case 'color':
        binding = folder.addBinding(params, key, { label });
        break;

      case 'boolean':
        binding = folder.addBinding(params, key, { label });
        break;

      case 'select':
        binding = folder.addBinding(params, key, {
          label,
          options: Object.fromEntries(def.options.map((o) => [o, o])),
        });
        break;
    }

    bindings.set(key, binding!);
  }

  // Wire up conditional visibility
  for (const [key, def] of Object.entries(sketch.params)) {
    if (!def.visibleWhen) continue;

    const { param: depKey, value: depValue } = def.visibleWhen;
    const blade = bindings.get(key);
    const depBlade = bindings.get(depKey);
    if (!blade || !depBlade) continue;

    // Set initial visibility
    blade.hidden = params[depKey] !== depValue;

    // Update visibility when the dependency changes
    depBlade.on('change', () => {
      blade.hidden = params[depKey] !== depValue;
    });
  }

  return () => {
    pane.remove(folder);
  };
}
