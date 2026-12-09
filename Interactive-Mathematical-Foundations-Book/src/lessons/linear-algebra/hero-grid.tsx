import { worldToScreen } from '../../platform/geometry/viewport';
import { usePlane } from '../../ui/plane/PlaneContext';
import { apply, type M2 } from './transform-hero';

/* Shared by the linear-algebra hero scenes. Lines use .th-grid (transform-hero.css). */
/** The transformed grid: images of the lines x₁ = k (parallel to Ae₂, green) and x₂ = k (parallel to Ae₁, blue). */
export function TransformedGrid({ m, opacity, half }: { m: M2; opacity: number; half: number }) {
  const { vp } = usePlane();
  if (opacity <= 0) return null;
  // Every visible point p (|p|∞ ≤ half) comes from m⁻¹p, so source lines up to ‖m⁻¹‖∞·half cover the view (capped near singular).
  const det = m[0][0] * m[1][1] - m[0][1] * m[1][0];
  const invNorm = Math.abs(det) > 1e-9 ? Math.max(Math.abs(m[1][1]) + Math.abs(m[0][1]), Math.abs(m[1][0]) + Math.abs(m[0][0])) / Math.abs(det) : 10 / half;
  const R = Math.min(60, Math.ceil(invNorm * half) + 1), lines = [];
  for (let k = -R; k <= R; k++) {
    for (const [family, a, b] of [['y', [k, -R], [k, R]], ['x', [-R, k], [R, k]]] as const) {
      const p = worldToScreen(vp, apply(m, a)), q = worldToScreen(vp, apply(m, b));
      lines.push(<line key={`${family}${k}`} class={`th-grid role-${family}${k === 0 ? ' is-axis' : ''}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} />);
    }
  }
  return <g aria-hidden="true" style={{ opacity }}>{lines}</g>;
}
