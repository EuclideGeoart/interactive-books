import { clampRemap, easeInOutCubic } from '@canvas-commons/core';
import { fitViewport, worldToScreen } from '../platform/geometry/viewport';
import type { Frame } from './types';

/** Eased progress through one teaching beat. Frames outside the beat hold its endpoints. */
export function progress(time: number, start: number, end: number) {
  return easeInOutCubic(clampRemap(start, end, 0, 1, time));
}

export function line(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, lineWidth = 1) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

export function arrow(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, lineWidth = 2) {
  const length = Math.hypot(x2 - x1, y2 - y1);
  if (length < 0.5) return;
  line(ctx, x1, y1, x2, y2, color, lineWidth);
  const ux = (x2 - x1) / length;
  const uy = (y2 - y1) / length;
  const head = Math.min(7 + lineWidth, length / 2);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * (ux - uy / 2), y2 - head * (uy + ux / 2));
  ctx.lineTo(x2 - head * (ux + uy / 2), y2 - head * (uy - ux / 2));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

export function dot(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.fillStyle = color;
  ctx.fill();
}

export function text(ctx: CanvasRenderingContext2D, label: string, x: number, y: number, color: string, options: { align?: CanvasTextAlign; size?: number; math?: boolean } = {}) {
  ctx.font = `${options.size ?? 14}px ${options.math ? 'KaTeX_Main, Georgia, serif' : '"Instrument Sans Variable", system-ui, sans-serif'}`;
  ctx.textAlign = options.align ?? 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(label, x, y);
}

export function plane(frame: Frame, xMin: number, xMax: number, yMin: number, yMax: number) {
  const viewport = fitViewport({ xMin, xMax, yMin, yMax }, { width: frame.width - 32, height: frame.height - 32 });
  return {
    point(x: number, y: number) {
      const p = worldToScreen(viewport, { x, y });
      return [16 + p.x, 16 + p.y] as const;
    },
  };
}
