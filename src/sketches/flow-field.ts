import { defineSketch } from '../core/types';
import type { SketchContext } from '../core/types';
import { createNoise3D } from '../core/math';
import { TAU, wrap } from '../core/math';

interface Particle {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
}

let particles: Particle[] = [];
let noise3D: ReturnType<typeof createNoise3D>;

function resetParticles(count: number, width: number, height: number) {
  particles = Array.from({ length: count }, () => {
    const x = Math.random() * width;
    const y = Math.random() * height;
    return { x, y, prevX: x, prevY: y };
  });
}

export default defineSketch({
  name: 'Flow Field',
  params: {
    particleCount: {
      type: 'number',
      value: 2000,
      min: 100,
      max: 10000,
      step: 100,
      label: 'Particles',
      description: 'Number of particles in the flow field',
    },
    speed: {
      type: 'number',
      value: 2,
      min: 0.1,
      max: 10,
      step: 0.1,
      label: 'Speed',
      description: 'How fast particles move along the flow field',
    },
    noiseScale: {
      type: 'number',
      value: 0.003,
      min: 0.0005,
      max: 0.02,
      step: 0.0005,
      label: 'Noise Scale',
      description: 'Controls the flow field pattern density (lower = larger curves)',
    },
    noiseSpeed: {
      type: 'number',
      value: 0.3,
      min: 0,
      max: 2,
      step: 0.05,
      label: 'Noise Speed',
      description: 'How quickly the flow field evolves over time',
    },
    lineWidth: {
      type: 'number',
      value: 1,
      min: 0.2,
      max: 5,
      step: 0.1,
      label: 'Line Width',
      description: 'Thickness of particle trails',
    },
    opacity: {
      type: 'number',
      value: 0.15,
      min: 0.01,
      max: 1,
      step: 0.01,
      label: 'Opacity',
      description: 'Trail transparency (lower = ethereal, higher = bold)',
    },
    color: {
      type: 'color',
      value: '#4fc3f7',
      label: 'Color',
      description: 'Color of the particle trails',
    },
    bgColor: {
      type: 'color',
      value: '#0a0a0a',
      label: 'Background',
      description: 'Canvas background color',
    },
    clearEachFrame: {
      type: 'boolean',
      value: false,
      label: 'Clear Each Frame',
      description: 'Clear canvas each frame (creates flowing lines vs accumulating trails)',
    },
  },

  setup(context: SketchContext) {
    noise3D = createNoise3D();
    resetParticles(context.params.particleCount, context.width, context.height);

    // Fill background
    context.ctx.fillStyle = context.params.bgColor;
    context.ctx.fillRect(0, 0, context.width, context.height);
  },

  draw(context: SketchContext) {
    const { ctx, width, height, time, params } = context;
    const {
      particleCount,
      speed,
      noiseScale,
      noiseSpeed,
      lineWidth,
      opacity,
      color,
      bgColor,
      clearEachFrame,
    } = params;

    // Adjust particle count if changed
    if (particles.length !== particleCount) {
      resetParticles(particleCount, width, height);
    }

    if (clearEachFrame) {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, width, height);
    }

    // Parse the hex color to extract r, g, b for rgba usage
    const r = parseInt(color.slice(1, 3), 16);
    const g = parseInt(color.slice(3, 5), 16);
    const b = parseInt(color.slice(5, 7), 16);

    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${opacity})`;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';

    const z = time * noiseSpeed;

    ctx.beginPath();
    for (const p of particles) {
      // Sample noise to get flow direction
      const angle = noise3D(p.x * noiseScale, p.y * noiseScale, z) * TAU;

      // Move particle
      p.prevX = p.x;
      p.prevY = p.y;
      p.x += Math.cos(angle) * speed;
      p.y += Math.sin(angle) * speed;

      // Draw line segment
      ctx.moveTo(p.prevX, p.prevY);
      ctx.lineTo(p.x, p.y);

      // Wrap around edges
      if (p.x < 0 || p.x > width || p.y < 0 || p.y > height) {
        p.x = wrap(p.x, 0, width);
        p.y = wrap(p.y, 0, height);
        p.prevX = p.x;
        p.prevY = p.y;
      }
    }
    ctx.stroke();
  },

  resize(width: number, height: number) {
    resetParticles(particles.length, width, height);
  },

  destroy() {
    particles = [];
  },
});
