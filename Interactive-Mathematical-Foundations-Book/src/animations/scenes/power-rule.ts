import { progress, text } from '../drawing';
import type { Scene } from '../types';

const change = { id: 'change', tex: '(x+h)^3-x^3', role: 'derived' } as const;
const faces = { id: 'faces', tex: '3x^2h', role: 'x' } as const;
const edges = { id: 'edges', tex: '3xh^2', role: 'y' } as const;
const corner = { id: 'corner', tex: 'h^3', role: 'caution' } as const;
const equals = { id: 'equals', tex: '=' };
const plusEdges = { id: 'plus-edges', tex: '+' };
const plusCorner = { id: 'plus-corner', tex: '+' };
const cubeRate = { ...change, tex: '\\frac{d}{dx}x^3' };
const faceRate = { ...faces, tex: '3x^2' };

const sideLength = { id: 'side', label: 'Cube side x', min: 0.75, max: 1.25, step: 0.25, initial: 1 };

const scene: Scene = {
  duration: 12,
  parameters: [sideLength],
  checkpoints: [
    { at: 0, label: 'Start with a cube', note: 'Use x > 0 as a side length. A small positive increment h will extend each of the three dimensions.', terms: [
      { ...change, tex: 'V(x)' }, equals, { id: 'base-cube', tex: 'x^3', role: 'derived' },
    ] },
    { at: 3, label: 'Sort the shell', note: 'Each of the three face slabs gains h in one dimension. Each of the three edge prisms gains h in two and wraps two visible faces. The single corner gains h in all three.', terms: [
      change, equals, faces, plusEdges, edges, plusCorner, corner,
    ] },
    { at: 5, label: 'Divide by h', note: 'The shell stays the same size while each volume is divided by h. Each face slab contributes x² per unit of h. The edges and corner still contain powers of h.', terms: [
      { ...change, tex: '\\frac{(x+h)^3-x^3}{h}' }, equals,
      faceRate, plusEdges, { ...edges, tex: '3xh' }, plusCorner, { ...corner, tex: 'h^2' },
    ] },
    { at: 8, label: 'Keep the face rate', note: 'As h tends to zero, the edge and corner rates tend to zero. The three highlighted faces mark the slabs whose rates survive.', terms: [
      cubeRate, equals, faceRate,
    ] },
    { at: 10, label: 'Count one choice per factor', note: 'Choose h from one of n factors and x from the rest. Terms with more h factors vanish after division and the limit. This binomial argument holds for real x and positive integers n. For n = 1 the derivative is 1.', terms: [
      { ...cubeRate, tex: '\\frac{d}{dx}x^n' }, equals,
      { ...faceRate, tex: 'nx^{n-1}' }, { id: 'scope', tex: '\\quad n=1,2,3,\\ldots' },
    ] },
  ],
  draw({ ctx, width, height, time, palette, parameters }) {
    const wide = width >= 480;
    const plotWidth = wide ? width * 0.6 : width;
    const plotHeight = wide ? height : height * 0.67;
    const scale = Math.min((plotWidth - 48) / 3.1, (plotHeight - 32) / 3.45);
    const center = plotWidth / 2;
    const base = plotHeight * 0.66;
    const h = 0.48 * progress(time, 0, 3) * (1 - progress(time, 5, 8));
    const side = parameters.side ?? sideLength.initial;
    const sizes = [side, h];
    const offsets = [0, side];
    const colors = [time >= 8 ? palette.x : palette.derived, palette.x, palette.y, palette.caution];
    const afterDivision = time >= 5;
    const legendLeft = wide ? plotWidth + 4 : 20;
    const legendTop = wide ? height / 2 - 45 : plotHeight + 10;

    function point(x: number, y: number, z: number) {
      return [center + (x - y) * scale * 0.92, base + ((x + y - side) * 0.44 - z) * scale] as const;
    }

    for (const [face, planeColor] of [0.18, 0.11, 0.24].entries()) {
      function project(a: number, b: number) {
        const far = side + h;
        if (face === 0) return point(far, a, b);
        if (face === 1) return point(a, far, b);
        return point(a, b, far);
      }
      for (const [i, a] of sizes.entries()) {
        for (const [j, b] of sizes.entries()) {
          if (!a || !b) continue;
          const color = colors[h > 0 ? 1 + i + j : 0]!;
          const startA = offsets[i]!;
          const startB = offsets[j]!;
          ctx.beginPath();
          ctx.moveTo(...project(startA, startB));
          ctx.lineTo(...project(startA + a, startB));
          ctx.lineTo(...project(startA + a, startB + b));
          ctx.lineTo(...project(startA, startB + b));
          ctx.closePath();
          ctx.fillStyle = color;
          ctx.globalAlpha = planeColor + (i + j) * 0.08;
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.35;
          ctx.stroke();
        }
      }
    }

    const [labelX, labelY] = point(side / 2, side + h, side / 2);
    text(ctx, h > 0 ? 'x²h' : time >= 8 ? 'x²' : 'x³', labelX, labelY, colors[h > 0 ? 1 : 0]!, { align: 'center', math: true });
    if (time >= 10) text(ctx, 'Cube shown for n = 3', center, 18, palette.ink, { align: 'center', size: 13 });
    if (time < 3) return;
    const labels = afterDivision ? ['3 faces  ·  3x²', '3 edges  ·  3xh', '1 corner  ·  h²'] : ['3 face slabs  ·  3x²h', '3 edge prisms  ·  3xh²', '1 corner  ·  h³'];
    for (const [i, label] of labels.entries()) {
      const visibleLabel = time >= 8 && i > 0 ? ['', 'Edge rate → 0', 'Corner rate → 0'][i]! : label;
      text(ctx, visibleLabel, legendLeft, legendTop + i * (wide ? 27 : 21), colors[i + 1]!, { size: 13 });
    }
  },
};

export default scene;
