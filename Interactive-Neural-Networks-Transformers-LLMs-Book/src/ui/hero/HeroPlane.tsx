/** A small coordinate plane for hero scenes: equal units on both axes, y up, and draggable points with keyboard parity. */
import { createContext, type ComponentChildren } from 'preact';
import { useContext, useId, useRef, useState } from 'preact/hooks';
import { clamp } from './timeline';

export interface Pt { readonly x: number; readonly y: number }
export interface PlaneWindow { readonly xMin: number; readonly xMax: number; readonly yMin: number; readonly yMax: number }
export type Role = 'a' | 'b' | 'c' | 'result' | 'guess' | 'ink';
const WIDTH = 480;
interface Ctx { at(p: Pt): Pt; world(event: { clientX: number; clientY: number }): Pt | null }
const PlaneContext = createContext<Ctx | null>(null);
export function usePlane(): Ctx { const value = useContext(PlaneContext); if (!value) throw new Error('Use plane marks inside HeroPlane.'); return value; }

export function HeroPlane({ window: w, label, description, axisNames = ['x', 'y'], children }: { window: PlaneWindow; label: string; description: string; axisNames?: readonly [string, string]; children: ComponentChildren }) {
  const id = useId(), svg = useRef<SVGSVGElement>(null), unit = WIDTH / (w.xMax - w.xMin), height = (w.yMax - w.yMin) * unit;
  const at = (p: Pt) => ({ x: (p.x - w.xMin) * unit, y: (w.yMax - p.y) * unit });
  const world = (event: { clientX: number; clientY: number }) => {
    const box = svg.current?.getBoundingClientRect(); if (!box?.width) return null;
    return { x: w.xMin + (event.clientX - box.left) / box.width * (w.xMax - w.xMin), y: w.yMax - (event.clientY - box.top) / box.height * (w.yMax - w.yMin) };
  };
  const ints = (lo: number, hi: number) => Array.from({ length: Math.floor(hi) - Math.ceil(lo) + 1 }, (_, i) => Math.ceil(lo) + i), o = at({ x: 0, y: 0 });
  return <PlaneContext.Provider value={{ at, world }}>
    <svg ref={svg} class="hero-plane" viewBox={`0 0 ${WIDTH} ${height}`} role="group" aria-label={label} aria-describedby={id}>
      <g aria-hidden="true">
        {ints(w.xMin, w.xMax).map(x => <line key={`x${x}`} class={x === 0 ? 'hp-axis' : 'hp-grid'} x1={at({ x, y: 0 }).x} x2={at({ x, y: 0 }).x} y1="0" y2={height} />)}
        {ints(w.yMin, w.yMax).map(y => <line key={`y${y}`} class={y === 0 ? 'hp-axis' : 'hp-grid'} y1={at({ x: 0, y }).y} y2={at({ x: 0, y }).y} x1="0" x2={WIDTH} />)}
        {ints(w.xMin, w.xMax).filter(x => x !== 0).map(x => <text key={`tx${x}`} class="hp-tick" x={at({ x, y: 0 }).x} y={o.y + 16} text-anchor="middle">{String(x).replace('-', '−')}</text>)}
        {ints(w.yMin, w.yMax).filter(y => y !== 0).map(y => <text key={`ty${y}`} class="hp-tick" x={o.x - 7} y={at({ x: 0, y }).y + 4} text-anchor="end">{String(y).replace('-', '−')}</text>)}
        <text class="hp-name" x={WIDTH - 6} y={o.y - 8} text-anchor="end">{axisNames[0]}</text><text class="hp-name" x={o.x + 9} y="16">{axisNames[1]}</text>
      </g>
      {children}
    </svg>
    <p id={id} class="sr-only">{description}</p>
  </PlaneContext.Provider>;
}

export function Arrow({ from = { x: 0, y: 0 }, to, role, width = 4, opacity = 1, dashed = false, name }: { from?: Pt; to: Pt; role: Role; width?: number; opacity?: number; dashed?: boolean; name: string }) {
  const { at } = usePlane(), a = at(from), b = at(to), dx = b.x - a.x, dy = b.y - a.y, length = Math.hypot(dx, dy);
  if (length < 1 || opacity <= 0) return null;
  const size = Math.min(6 + width * 2, length * .6), ux = dx / length, uy = dy / length, bx = b.x - ux * size, by = b.y - uy * size, half = size * .42;
  return <g class={`role-${role}`} data-part={name} style={{ opacity }} aria-hidden="true">
    <line class="hp-stroke" x1={a.x} y1={a.y} x2={bx} y2={by} stroke-width={width} stroke-dasharray={dashed ? '6 5' : undefined} />
    <polygon class="hp-fill" points={`${b.x},${b.y} ${bx - uy * half},${by + ux * half} ${bx + uy * half},${by - ux * half}`} /></g>;
}
export function Dot({ at: p, role, r = 7, opacity = 1, name }: { at: Pt; role: Role; r?: number; opacity?: number; name: string }) {
  const s = usePlane().at(p); return opacity <= 0 ? null : <circle class={`hp-fill role-${role}`} data-part={name} cx={s.x} cy={s.y} r={r} style={{ opacity }} aria-hidden="true" />;
}
export function Label({ at: p, dx = 0, dy = 0, role, anchor = 'middle', children }: { at: Pt; dx?: number; dy?: number; role: Role; anchor?: 'start' | 'middle' | 'end'; children: ComponentChildren }) {
  const s = usePlane().at(p); return <text class={`hp-label role-${role}`} x={s.x + dx} y={s.y + dy} text-anchor={anchor} aria-hidden="true">{children}</text>;
}

const ARROWS: Record<string, Pt> = { ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 }, ArrowUp: { x: 0, y: 1 }, ArrowDown: { x: 0, y: -1 } };
/** Draggable point. Arrow keys move one step (Shift: five); Enter or Space commits the point where it stands. */
export function Handle({ value, limits, step, role, label, onChange, onCommit }: { value: Pt; limits: PlaneWindow; step: number; role: Role; label: string; onChange(p: Pt): void; onCommit(p: Pt): void }) {
  const { at, world } = usePlane(), [dragging, setDragging] = useState(false), active = useRef(false), latest = useRef(value), s = at(value);
  latest.current = value;
  const snap = (v: number, lo: number, hi: number) => Number(clamp(Math.round(v / step) * step, lo, hi).toFixed(6));
  const move = (p: Pt) => { const next = { x: snap(p.x, limits.xMin, limits.xMax), y: snap(p.y, limits.yMin, limits.yMax) }; if (next.x !== latest.current.x || next.y !== latest.current.y) { latest.current = next; onChange(next); } };
  const finish = () => { if (active.current) { active.current = false; setDragging(false); onCommit(latest.current); } };
  return <g class={`hp-handle role-${role}${dragging ? ' is-dragging' : ''}`} role="button" tabIndex={0} aria-roledescription="draggable point" aria-label={`${label}. Use arrow keys to move it, Enter to confirm.`}
    onPointerDown={event => { event.preventDefault(); event.currentTarget.focus(); event.currentTarget.setPointerCapture(event.pointerId); active.current = true; setDragging(true); }}
    onPointerMove={event => { if (active.current) { const p = world(event); if (p) move(p); } }} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}
    onKeyDown={event => {
      const d = ARROWS[event.key], k = step * (event.shiftKey ? 5 : 1);
      if (d) { event.preventDefault(); move({ x: latest.current.x + d.x * k, y: latest.current.y + d.y * k }); onCommit(latest.current); }
      else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onCommit(latest.current); }
    }}>
    <circle class="hp-hit" cx={s.x} cy={s.y} r="36" /><circle class="hp-halo" cx={s.x} cy={s.y} r="15" /><circle class="hp-ring" cx={s.x} cy={s.y} r="9" /><circle class="hp-focus" cx={s.x} cy={s.y} r="20" /></g>;
}
