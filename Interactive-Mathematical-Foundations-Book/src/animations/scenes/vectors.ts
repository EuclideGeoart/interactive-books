import { deriveVector2 } from '../../math/vector2/vector2';
import { plane, progress, text } from '../drawing';
import type { Scene } from '../types';

type Point = readonly [x: number, y: number];

const verticalLeg = { id: 'b', label: 'Vertical leg', min: 2, max: 6, step: 1, initial: 4 };
const cases = Array.from({ length: verticalLeg.max - verticalLeg.min + 1 }, (_, index) =>
  deriveVector2({ x: 3, y: verticalLeg.min + index }),
);

const scene: Scene = {
  duration: 10,
  parameters: [verticalLeg],
  checkpoints: [
    { at: 0, label: 'One open square', note: 'Four copies of the right triangle surround a square. Each side of the opening is a hypotenuse.', tex: String.raw`\text{open area}=\lVert\mathbf v\rVert^2` },
    { at: 3, label: 'Move the triangles', note: 'Three triangles slide to new positions. Each triangle keeps its shape and area.' },
    { at: 8, label: 'Two open squares', note: 'The same board and four triangles now leave one square with side 3 and another with the selected vertical leg as its side.', tex: String.raw`\lVert\mathbf v\rVert^2=x^2+y^2` },
  ],
  draw(frame) {
    const { ctx, palette, time, parameters } = frame;
    const { x: a, y: b, xSquared, ySquared, magnitudeSquared } = cases[parameters.b! - verticalLeg.min]!;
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
      text(ctx, `‖v‖² = ${magnitudeSquared}`, ...point(side / 2, side / 2), palette.primary, { align: 'center', math: true, size: 16 });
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
