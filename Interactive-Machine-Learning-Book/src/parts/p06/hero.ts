/**
 * III-30 hero scene: "Find the line with the most spread". Every picture is frame(t): a pure function of scene time.
 * The cloud, covariance, eigenvalues and PC1 all come from the chapter's own `pca` model, never from animation constants.
 */
import { seeded } from '../../platform/seed';
import { Timeline, easeInOutCubic, easeOutBack, lerp, window01, type Beat } from '../../ui/motion/timeline';
import { pca, type Point, type Vec2 } from './model/pca';

/** 24 deterministic observations: an elongated cloud tilted about 32°, off-centre so that centring is visible. */
export const HERO_CLOUD: readonly Point[] = (() => {
  const draw = seeded(30), tilt = 32 * Math.PI / 180, points: Point[] = [];
  for (let i = 0; i < 24; i++) {
    const r = Math.sqrt(-2 * Math.log(1 - draw())), a = 2 * Math.PI * draw(); // Box–Muller from two LCG draws
    const u = 1.55 * r * Math.cos(a), w = .55 * r * Math.sin(a);
    const x = 1.3 + u * Math.cos(tilt) - w * Math.sin(tilt), y = .7 + u * Math.sin(tilt) + w * Math.cos(tilt);
    points.push({ id: `p${i + 1}`, x: [Math.round(x * 10) / 10, Math.round(y * 10) / 10] });
  }
  return points;
})();

const fit = pca({ points: HERO_CLOUD, normalization: 'sample', k: 1 });
if (fit.status !== 'defined') throw new Error('Hero cloud must have a defined covariance.');
export const HERO_FIT = fit;
const [[A, B], [, C]] = fit.covariance;
/** Angle of a line through the origin, folded into [0, π): a line has no arrow. */
export const fold = (theta: number) => ((theta % Math.PI) + Math.PI) % Math.PI;
export const PC1_ANGLE = fold(Math.atan2(fit.axes[0][1], fit.axes[0][0]));
export const PC2_ANGLE = fold(PC1_ANGLE + Math.PI / 2);
/** Variance of the projected scores on the unit direction at angle θ: vᵀCv. */
export const spread = (theta: number) => { const c = Math.cos(theta), s = Math.sin(theta); return A * c * c + 2 * B * c * s + C * s * s; };
export const project = (x: Vec2, theta: number): Vec2 => { const c = Math.cos(theta), s = Math.sin(theta), z = x[0] * c + x[1] * s; return [z * c, z * s]; };

type Id = 'cloud' | 'center' | 'sweep' | 'settle' | 'orthogonal' | 'collapse';
export const HERO_BEATS: readonly Beat<Id>[] = [
  { id: 'cloud', label: 'Cloud', duration: 3, caption: 'Twenty-four observations. Which line through the middle captures the most spread?' },
  { id: 'center', label: 'Centre', duration: 3, caption: 'Subtract the mean. Every candidate line now passes through the origin. Before you see the answer: drag on the plot to guess the line with the most spread.' },
  { id: 'sweep', label: 'Sweep', duration: 8, caption: 'Project every point onto a candidate line. The spread of those shadows is vᵀCv; watch it trace a curve as the line turns.' },
  { id: 'settle', label: 'Peak', duration: 3, caption: 'The peak of the curve is PC1: the direction of largest variance, with value λ₁.' },
  { id: 'orthogonal', label: 'PC2', duration: 3, caption: 'A quarter-turn away is the trough: PC2, with the least spread λ₂. Peak and trough are always 90° apart.' },
  { id: 'collapse', label: 'Keep PC1', duration: 4, caption: 'Keep only PC1. Every point collapses onto its shadow; λ₁ / (λ₁ + λ₂) of the variance survives, the purple residuals are lost.' },
];
export const HERO_TIMELINE = new Timeline(HERO_BEATS);
export const EXPLORE_CAPTION = 'Your turn: turn the line through the centred cloud. The dot rides the curve; no angle beats the peak at PC1.';
/** Pause after centring so the reader can commit to a guess before the answer is shown. */
export const HERO_HOLDS = [HERO_TIMELINE.end('center')] as const;

export interface HeroFrame {
  readonly beat: number; readonly caption: string;
  readonly points: readonly { id: string; at: Vec2; scale: number }[];
  readonly mean: { at: Vec2; opacity: number };
  readonly line: { angle: number; opacity: number } | null;
  readonly shadows: { opacity: number; at: readonly Vec2[] };
  readonly curve: { upTo: number; dot: number | null; opacity: number };
  readonly pc1: number; readonly pc2: number; readonly residuals: number; readonly retainedBar: number;
  readonly guessable: boolean; readonly explorable: boolean;
}

const tl = HERO_TIMELINE;
/** Unfolded settle target: the sweep ends at π, so return to PC1 along the curve rather than jumping. */
const SETTLE_TARGET = PC1_ANGLE;

export function heroFrame(t: number, explore: number | null = null): HeroFrame {
  const { index, beat } = tl.locate(t);
  const appear = tl.progress('cloud', t), centre = easeInOutCubic(window01(tl.progress('center', t), .35, 1));
  const sweep = tl.progress('sweep', t), settle = easeInOutCubic(tl.progress('settle', t));
  const ortho = easeInOutCubic(tl.progress('orthogonal', t)), collapse = easeInOutCubic(tl.progress('collapse', t));
  const exploring = explore !== null && t >= tl.total;
  const n = HERO_CLOUD.length;
  const centred = fit.centered;
  const shown = HERO_CLOUD.map((p, i) => {
    const base: Vec2 = [lerp(p.x[0], centred[i]![0], centre), lerp(p.x[1], centred[i]![1], centre)];
    const onPC1 = project(centred[i]!, PC1_ANGLE), c = exploring ? 0 : collapse;
    return [lerp(base[0], onPC1[0], c), lerp(base[1], onPC1[1], c)] as Vec2;
  });
  const points = HERO_CLOUD.map((p, i) => ({ id: p.id, at: shown[i]!, scale: easeOutBack(window01(appear, i / n * .7, i / n * .7 + .3)) }));
  const meanAt: Vec2 = [lerp(fit.mean[0], 0, centre), lerp(fit.mean[1], 0, centre)];
  const meanOpacity = window01(tl.progress('center', t), 0, .25);

  let angle: number | null = null;
  if (exploring) angle = explore;
  else if (t > tl.start('sweep') && t < tl.start('orthogonal')) angle = t < tl.start('settle') ? Math.PI * easeInOutCubic(sweep) : lerp(Math.PI, SETTLE_TARGET, settle);
  const lineOpacity = exploring ? 1 : angle === null ? 0 : 1 - window01(tl.progress('settle', t), .75, 1);
  const shadowOpacity = exploring ? 1 : t <= tl.start('sweep') ? 0 : t < tl.start('orthogonal') ? window01(sweep, 0, .08) : t < tl.start('collapse') ? 1 : 1 - window01(collapse, .8, 1);
  const shadowAngle = angle ?? PC1_ANGLE;
  const curveOpacity = t > tl.start('sweep') ? 1 : 0;
  const upTo = exploring ? Math.PI : t < tl.start('settle') ? Math.PI * easeInOutCubic(sweep) : Math.PI;
  const dot = exploring ? fold(explore!) : angle !== null ? fold(angle === Math.PI ? Math.PI - 1e-9 : angle) : t >= tl.start('orthogonal') ? PC1_ANGLE : null;
  return {
    beat: index, caption: exploring ? EXPLORE_CAPTION : beat.caption, points,
    mean: { at: meanAt, opacity: meanOpacity },
    line: angle === null ? null : { angle, opacity: lineOpacity },
    shadows: { opacity: shadowOpacity, at: centred.map(x => project(x, shadowAngle)) },
    curve: { upTo, dot, opacity: curveOpacity },
    pc1: exploring ? .35 : window01(tl.progress('settle', t), .7, 1),
    pc2: exploring ? .35 : ortho,
    residuals: exploring ? 0 : window01(collapse, 0, .3),
    retainedBar: exploring ? 0 : collapse,
    guessable: t <= tl.end('center') + 1e-9 && t >= tl.start('center'),
    explorable: t >= tl.total,
  };
}
