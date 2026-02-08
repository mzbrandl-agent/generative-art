import { defineSketch } from '../core/types';
import type { SketchContext } from '../core/types';
import { createNoise3D, fbm3D, curlNoise3D } from '../core/math';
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
    particleCount: { type: 'number', value: 2000, min: 100, max: 10000, step: 100, label: 'Particles' },
    speed: { type: 'number', value: 2, min: 0.1, max: 10, step: 0.1, label: 'Speed' },
    noiseType: { type: 'select', value: 'simplex', options: ['simplex', 'fbm', 'curl'], label: 'Noise Type' },
    noiseScale: { type: 'number', value: 0.003, min: 0.0005, max: 0.02, step: 0.0005, label: 'Noise Scale' },
    noiseSpeed: { type: 'number', value: 0.3, min: 0, max: 2, step: 0.05, label: 'Noise Speed' },
    octaves: { type: 'number', value: 4, min: 1, max: 8, step: 1, label: 'FBM Octaves', visibleWhen: { param: 'noiseType', value: 'fbm' } },
    lineWidth: { type: 'number', value: 1, min: 0.2, max: 5, step: 0.1, label: 'Line Width' },
    opacity: { type: 'number', value: 0.15, min: 0.01, max: 1, step: 0.01, label: 'Opacity' },
    color: { type: 'color', value: '#4fc3f7', label: 'Color' },
    bgColor: { type: 'color', value: '#0a0a0a', label: 'Background' },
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
      noiseType,
      noiseScale,
      noiseSpeed,
      octaves,
      lineWidth,
      opacity,
      color,
    } = params;

    // Adjust particle count if changed
    if (particles.length !== particleCount) {
      resetParticles(particleCount, width, height);
    }

    const r = parseInt(color.slice(1, 3), 16);
    const g = parseInt(color.slice(3, 5), 16);
    const b = parseInt(color.slice(5, 7), 16);

    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${opacity})`;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';

    const z = time * noiseSpeed;

    ctx.beginPath();
    for (const p of particles) {
      const nx = p.x * noiseScale;
      const ny = p.y * noiseScale;

      let dx: number;
      let dy: number;

      if (noiseType === 'curl') {
        const curl = curlNoise3D(noise3D, nx, ny, z);
        dx = curl.x * speed;
        dy = curl.y * speed;
      } else {
        const value = noiseType === 'fbm'
          ? fbm3D(noise3D, nx, ny, z, octaves)
          : noise3D(nx, ny, z);
        const angle = value * TAU;
        dx = Math.cos(angle) * speed;
        dy = Math.sin(angle) * speed;
      }

      // Move particle
      p.prevX = p.x;
      p.prevY = p.y;
      p.x += dx;
      p.y += dy;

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
