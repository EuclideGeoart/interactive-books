import { deriveVector2 } from '../../math/vector2/vector2';
import { plane, progress, text } from '../drawing';
import type { Scene } from '../types';

type Point = readonly [x: number, y: number];

const verticalLeg = { id: 'b', label: 'Vertical leg', min: 2, max: 6, step: 1, initial: 4 };
const cases = Array.from({ length: verticalLeg.max - verticalLeg.min + 1 }, (_, index) =>
  deriveVector2({ x: 3, y: verticalLeg.min + index }),
);

const c = { id: 'hypotenuse-area', tex: 'c^2', role: 'primary' } as const;
const a = { id: 'horizontal-area', tex: 'a^2', role: 'x' } as const;
const b = { id: 'vertical-area', tex: 'b^2', role: 'y' } as const;
const board = { id: 'whole-board', tex: '(a+b)^2', role: 'derived' } as const;
const leftTriangles = { id: 'left-triangles', tex: String.raw`4\cdot\tfrac{ab}{2}` };
const rightTriangles = { ...leftTriangles, id: 'right-triangles' };
const leftPlus = { id: 'left-plus', tex: '+' };
const rightPlus = { id: 'right-plus', tex: '+' };
const betweenSquares = { id: 'between-squares', tex: '+' };
const equals = { id: 'equals', tex: '=' };

const scene: Scene = {
  duration: 14,
  parameters: [verticalLeg],
  checkpoints: [
    { at: 0, label: 'One open square', note: 'Call the leg lengths a and b and the hypotenuse c. The board contains a c by c opening and four triangles of area ab/2 each.', terms: [c, leftPlus, leftTriangles, equals, board] },
    { at: 3, label: 'Move the triangles', note: 'Three triangles slide to new positions. The board and the four triangle areas are conserved. Compare the two completed tilings.', terms: [c, leftPlus, leftTriangles, equals, board] },
    { at: 8, label: 'Two open squares', note: 'The same board now contains two leg squares. Substitute their combined area and the same four triangle areas for the area of the board.', terms: [c, leftPlus, leftTriangles, equals, a, betweenSquares, b, rightPlus, rightTriangles] },
    { at: 10, label: 'Remove the equal triangle areas', note: 'Take the same four triangle areas away from both sides. The opening areas must be equal.', terms: [c, leftPlus, { ...leftTriangles, cancel: true }, equals, a, betweenSquares, b, rightPlus, { ...rightTriangles, cancel: true }] },
    { at: 12, label: 'Read the area identity', note: 'The area of the hypotenuse square equals the sum of the two leg-square areas. The argument works as you change the vertical leg.', terms: [c, equals, a, betweenSquares, b] },
  ],
  draw(frame) {
    const { ctx, palette, time, parameters } = frame;
    const { x: a, y: b, xSquared, ySquared } = cases[parameters.b! - verticalLeg.min]!;
    const side = a + b;
    const triangles: readonly { vertices: readonly Point[]; move: Point }[] = [
      { vertices: [[0, 0], [a, 0], [0, b]], move: [0, a] },
      { vertices: [[side, 0], [side, a], [a, 0]], move: [0, 0] },
      { vertices: [[side, side], [b, side], [side, a]], move: [-b, 0] },
      { vertices: [[0, side], [0, b], [b, side]], move: [a, -b] },
    ];
    const { point } = plane(frame, -0.5, side + 0.5, -0.5, side + 0.5);
    const shift = progress(time, 3, 7.5);

    function polygon(vertices: readonly Point[], color: string, opacity: number) {
      ctx.beginPath();
      ctx.moveTo(...point(...vertices[0]!));
      for (const vertex of vertices.slice(1)) ctx.lineTo(...point(...vertex));
      ctx.closePath();
      ctx.save();
      ctx.fillStyle = color;
      ctx.globalAlpha = opacity;
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    polygon([[0, 0], [side, 0], [side, side], [0, side]], palette.axis, 0);
    for (const { vertices, move: [dx, dy] } of triangles) {
      polygon(vertices.map(([x, y]) => [x + shift * dx, y + shift * dy]), palette.axis, 0.12);
    }

    if (time < 3) {
      polygon([[a, 0], [side, a], [b, side], [0, b]], palette.primary, 0.15);
      text(ctx, 'c²', ...point(side / 2, side / 2), palette.primary, { align: 'center', math: true, size: 16 });
    }
    if (time >= 7.5) {
      polygon([[0, 0], [a, 0], [a, a], [0, a]], palette.x, 0.15);
      polygon([[a, a], [side, a], [side, side], [a, side]], palette.y, 0.15);
      text(ctx, `3² = ${xSquared}`, ...point(a / 2, a / 2), palette.x, { align: 'center', math: true, size: 16 });
      text(ctx, `${b}² = ${ySquared}`, ...point(a + b / 2, a + b / 2), palette.y, { align: 'center', math: true, size: 16 });
    }
  },
};

export default scene;
