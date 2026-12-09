import { useRef, useState } from 'preact/hooks';
import { usePlayhead } from '../../ui/motion/usePlayhead';
import { IdScope, useScopedId } from '../../ui/ids';
import { EXPLORE_DEFAULT, LABELS, MAX_SEPARATION, N, P, ROC_BEATS, ROC_HOLDS, ROC_TIMELINE as tl, rocFrame, type Vertex } from './roc-hero';
import '../../ui/motion/motion.css';
import './roc-hero.css';

const SX = (s: number) => 30 + s * 540; // score axis in the strip
const ROW = (label: number, i: number) => (label ? 78 : 198) + ((i % 3) - 1) * 13;
const R0 = 50, R1 = 20, RS = 260; // ROC square: left, top, size
const RX = (fpr: number) => R0 + fpr * RS, RY = (tpr: number) => R1 + RS - tpr * RS;
const pathD = (path: readonly Vertex[]) => path.map((v, i) => `${i ? 'L' : 'M'}${RX(v.fpr).toFixed(1)} ${RY(v.tpr).toFixed(1)}`).join(' ');
const f2 = (v: number) => v.toFixed(2);
/** Rank labels sit in the empty band between the two rows; a label drops a level when it would touch its left neighbour. */
function rankLabelY(scores: readonly number[]): Map<number, number> {
  const negatives = scores.map((s, i) => ({ i, x: SX(s) })).filter(({ i }) => !LABELS[i]).sort((a, b) => a.x - b.x);
  const lastX = [-Infinity, -Infinity, -Infinity], out = new Map<number, number>();
  for (const { i, x } of negatives) {
    const level = Math.max(0, lastX.findIndex(prev => x - prev >= 26));
    lastX[level] = x; out.set(i, 126 + level * 21);
  }
  return out;
}

function Scene() {
  const uid = useScopedId(), root = useRef<HTMLDivElement>(null);
  const head = usePlayhead(tl.total, { holds: ROC_HOLDS, autoplayRef: root, initial: tl.end('threshold') });
  const [guess, setGuess] = useState<number | null>(null);
  const [explore, setExplore] = useState<{ threshold: number; separation: number } | null>(null);
  const frame = rocFrame(head.t, explore);
  const beat = ROC_BEATS[frame.beat]!;
  const mode = frame.explorable ? 'explore' : frame.guessable ? 'guess' : null;
  const atHold = Math.abs(head.t - tl.end('threshold')) < 1e-6;
  let caption = frame.caption;
  if (!frame.explorable && beat.id === 'area') caption = `${caption.slice(0, -1)} = ${f2(frame.auc)}.`;
  if (guess !== null && head.t >= tl.end('area') && head.t <= tl.end('ranking') + 1e-9) caption += ` Your guess was ${f2(guess)}; the AUC is ${f2(frame.auc)}.`;
  const rankTotal = frame.ranks.reduce<number>((s, r) => s + (r ?? 0), 0), rankY = rankLabelY(frame.scores);
  const order = frame.scores.map((s, i) => ({ s, label: LABELS[i]! })).sort((a, b) => b.s - a.s);
  const ex = explore ?? EXPLORE_DEFAULT;

  function goTo(i: number) {
    setExplore(null);
    const b = ROC_BEATS[i]!;
    if (head.motionAllowed) { head.seek(tl.start(b.id)); head.play(); } else { head.pause(); head.seek(tl.end(b.id)); }
  }
  const next = () => goTo(Math.min(ROC_BEATS.length - 1, frame.beat + (head.t >= tl.end(beat.id) - 1e-9 ? 1 : 0)));
  const predicted = (s: number) => frame.threshold !== null && frame.counts !== null && s >= frame.threshold;

  return <div ref={root} class="hero-scene roc-hero" data-hero-scene="roc-sweep" data-scene-time={head.t.toFixed(3)} data-beat={beat.id}
    data-playing={head.playing} data-guess={guess ?? undefined} data-auc={frame.area > 0 ? frame.auc : undefined} data-separation={frame.separation}>
    <p class="hero-step" aria-hidden="true">{frame.beat + 1} / {ROC_BEATS.length} · {beat.label}</p>
    <p class="hero-caption roc-caption" data-hero-caption aria-live="polite">{caption}</p>
    <div class="roc-grid">
      <div class="roc-left">
        <svg class="roc-strip" viewBox="0 0 600 292" role="img" aria-labelledby={`${uid}-st`}>
          <title id={`${uid}-st`}>{`Scores of ${P} actual positives (filled) and ${N} actual negatives (hollow) on a 0 to 1 axis${frame.threshold !== null ? `, threshold at ${f2(frame.threshold)}` : ''}.`}</title>
          {frame.threshold !== null && <rect class="roc-predicted" x={SX(frame.threshold)} y="34" width={Math.max(0, 570 - SX(frame.threshold))} height="198" style={{ opacity: frame.thresholdOpacity }} />}
          <g class="roc-axis" aria-hidden="true"><line x1="30" y1="244" x2="570" y2="244" />
            {[0, .25, .5, .75, 1].map(v => <g key={v}><line x1={SX(v)} x2={SX(v)} y1="244" y2="250" /><text x={SX(v)} y="268" text-anchor="middle">{v}</text></g>)}
            <text x="300" y="288" text-anchor="middle">score</text>
            <text x="34" y="48" class="roc-row">actual positives</text><text x="34" y="230" class="roc-row">actual negatives</text></g>
          {frame.scores.map((s, i) => {
            const label = LABELS[i]!, cx = SX(s), cy = ROW(label, i), k = frame.appear[i]!;
            return <g key={i} aria-hidden="true">
              {predicted(s) && <circle class="roc-halo" cx={cx} cy={cy} r={13 * k} />}
              {label ? <circle class="roc-pos" cx={cx} cy={cy} r={7.5 * k} /> : <circle class="roc-neg" cx={cx} cy={cy} r={6.5 * k} />}
              {!label && frame.rankReveal > 0 && <g class="roc-rank" style={{ opacity: frame.rankReveal }}>
                <line x1={cx} x2={cx} y1={rankY.get(i)! + 4} y2={cy - 8} /><text x={cx} y={rankY.get(i)} text-anchor="middle">{String(frame.ranks[i])}</text></g>}
            </g>;
          })}
          {frame.threshold !== null && <g class="roc-threshold" style={{ opacity: frame.thresholdOpacity }} data-threshold={frame.threshold} aria-hidden="true">
            <line x1={SX(frame.threshold)} x2={SX(frame.threshold)} y1="24" y2="244" />
            <text x={SX(frame.threshold)} y="18" text-anchor="middle">{frame.counts && frame.counts.tp + frame.counts.fp === 0 && head.t <= tl.start('sweep') ? 'above all' : `t = ${f2(frame.threshold)}`}</text></g>}
        </svg>
        {frame.counts && <dl class="roc-counts" data-counts={JSON.stringify(frame.counts)}>
          <div><dt>TP</dt><dd>{frame.counts.tp} / {P}</dd></div><div><dt>FP</dt><dd>{frame.counts.fp} / {N}</dd></div>
          <div><dt>TPR = TP/P</dt><dd>{f2(frame.counts.tp / P)}</dd></div><div><dt>FPR = FP/N</dt><dd>{f2(frame.counts.fp / N)}</dd></div></dl>}
        {frame.rankReveal > 0 && <p class="roc-sum" data-rank-total={rankTotal}>Σ counts = {rankTotal}, and {rankTotal} ÷ ({P} × {N}) = <strong>{f2(rankTotal / (P * N))}</strong> = AUC</p>}
        {/* Text equivalents of what sighted readers use: the ranking (for the guess) and each revealed rank count. */}
        {frame.appear.every(a => a >= 1) && <p class="sr-only" data-sr-order>Scores from highest to lowest: {order.map(o => `${f2(o.s)} ${o.label ? 'positive' : 'negative'}`).join(', ')}.</p>}
        {frame.rankReveal > 0 && <p class="sr-only" data-sr-ranks>Positives outscoring each negative, from the highest-scoring negative down: {order.filter(o => !o.label).map(o => { const i = frame.scores.indexOf(o.s, P); return String(frame.ranks[i]); }).join(', ')}.</p>}
      </div>
      <svg class="roc-plot" viewBox="0 0 330 330" role="img" aria-labelledby={`${uid}-rt`} style={{ opacity: frame.rocOpacity }} aria-hidden={frame.rocOpacity === 0 ? 'true' : undefined}>
        <title id={`${uid}-rt`}>{frame.area > 0 ? `ROC curve, AUC ${f2(frame.auc)}.` : 'ROC curve being traced: false positive rate across, true positive rate up.'}</title>
        <defs><clipPath id={`${uid}-area`}><rect x={R0} y={R1} width={RS * frame.area} height={RS} /></clipPath></defs>
        <g class="roc-axis" aria-hidden="true">
          <rect x={R0} y={R1} width={RS} height={RS} class="roc-frame" />
          <line class="roc-diagonal" x1={RX(0)} y1={RY(0)} x2={RX(1)} y2={RY(1)} />
          {[0, .5, 1].map(v => <g key={v}><text x={RX(v)} y={R1 + RS + 18} text-anchor="middle">{v}</text><text x={R0 - 8} y={RY(v) + 4} text-anchor="end">{v}</text></g>)}
          <text x={R0 + RS / 2} y={R1 + RS + 38} text-anchor="middle">FPR (false positive rate)</text>
          <text x="12" y={R1 + RS / 2} text-anchor="middle" transform={`rotate(-90 12 ${R1 + RS / 2})`}>TPR (true positive rate)</text></g>
        {frame.path.length > 1 && frame.area > 0 && <path class="roc-area" clip-path={`url(#${uid}-area)`}
          d={`${pathD(frame.path)} L${RX(frame.path[frame.path.length - 1]!.fpr)} ${RY(0)} L${RX(0)} ${RY(0)} Z`} />}
        {frame.path.length > 1 && <path class="roc-curve" data-roc-path d={pathD(frame.path)} />}
        {frame.dot && <circle class="roc-dot" data-roc-dot data-fpr={frame.dot.fpr} data-tpr={frame.dot.tpr} cx={RX(frame.dot.fpr)} cy={RY(frame.dot.tpr)} r="7" />}
        {frame.area > 0 && <text class="roc-auc" x={RX(.62)} y={RY(.18)} text-anchor="middle" data-auc-shown>{frame.area >= 1 ? 'AUC' : 'area so far'} = {f2(frame.aucShown)}</text>}
        {guess !== null && <text class="roc-guess" x={RX(.62)} y={RY(.08)} text-anchor="middle">your guess {f2(guess)}</text>}
      </svg>
    </div>
    <div class="hero-controls">
      {head.motionAllowed
        ? <button type="button" class="hero-play" data-hero-play onClick={() => { setExplore(null); head.toggle(); }}>
          {head.playing ? 'Pause' : head.t >= tl.total ? 'Replay' : atHold ? (guess === null ? 'Skip guess · continue' : 'Show me') : 'Play'}</button>
        : <button type="button" class="hero-play" data-hero-next onClick={next} disabled={head.t >= tl.total}>Next step</button>}
      <label class="hero-scrub"><span>Scene time</span>
        <input type="range" min="0" max={tl.total} step="0.05" value={head.t} data-hero-scrub aria-valuetext={`${head.t.toFixed(1)} of ${tl.total} seconds, ${beat.label}`}
          onInput={event => { setExplore(null); head.pause(); head.seek(Number(event.currentTarget.value)); }} /></label>
      {mode === 'guess' && <label class="hero-angle"><span>Your AUC guess · {f2(guess ?? .5)}</span>
        <input type="range" min="0.5" max="1" step="0.01" value={guess ?? .5} data-hero-guess
          onInput={event => { head.claim(); setGuess(Number(event.currentTarget.value)); }} /></label>}
      {mode === 'explore' && <>
        <label class="hero-angle"><span>Threshold · {f2(ex.threshold)}</span>
          <input type="range" min="0" max="1" step="0.01" value={ex.threshold} data-hero-threshold
            onInput={event => setExplore({ ...ex, threshold: Number(event.currentTarget.value) })} /></label>
        <label class="hero-angle"><span>Class separation d · {ex.separation.toFixed(2)}</span>
          <input type="range" min="0" max={MAX_SEPARATION} step="0.05" value={ex.separation} data-hero-separation
            onInput={event => setExplore({ ...ex, separation: Number(event.currentTarget.value) })} /></label></>}
      <ol class="hero-chips" aria-label="Scene steps">{ROC_BEATS.map((b, i) =>
        <li key={b.id}><button type="button" aria-current={i === frame.beat ? 'step' : undefined} data-hero-chip={b.id} onClick={() => goTo(i)}>{i + 1}. {b.label}</button></li>)}</ol>
    </div>
    <p class="hero-provenance">{P} positives score σ(z + d) and {N} negatives σ(z − d) for ten seeded latent values z (seed 15). Counts, vertices and AUC come from the same <code>confusion</code> and <code>roc</code> model as the sheet below.</p>
  </div>;
}
export default function RocHero({ scope }: { scope: string }) { return <IdScope name={scope}><Scene /></IdScope>; }
