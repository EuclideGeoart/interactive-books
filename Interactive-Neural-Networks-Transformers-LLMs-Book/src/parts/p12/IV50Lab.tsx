import LessonLab, { type Exercise, type NumericControl } from '../../ui/LessonLab';
import type { NumericalResult } from '../../platform/numerics';
import type { DefinedTextResult } from '../p09/model/text';
import CacheBudgetView from './CacheBudgetView';
import { DEFAULT_IV50, deriveIV50 } from './model/iv50';

export const iv50Controls: NumericControl[] = [
  { key: 'B', label: 'B — sequences in the analytical batch', min: 1, max: 4, step: 1 },
  { key: 'L', label: 'L — analytical layers', min: 1, max: 64, step: 1 },
  { key: 'Hkv', label: 'Hkv — key/value heads per layer', min: 1, max: 32, step: 1 },
  { key: 'T', label: 'T — old analytical context tokens', min: 0, max: 8192, step: 1 },
  { key: 'Dk', label: 'Dk — features per key', min: 1, max: 256, step: 1 },
  { key: 'Dv', label: 'Dv — features per value', min: 1, max: 256, step: 1 },
  { key: 'bits', label: 'Hypothetical storage bits per element', min: 8, max: 64,
    choices: [8, 16, 32, 64].map(value => ({ value, label: String(value) })) },
  { key: 'editKind', label: 'Fixed probe request edit', min: 0, max: 5, choices: [
    { value: 0, label: '0 — Same model, prefix and positions' },
    { value: 1, label: '1 — Past a embedding: e00 = 1 + delta' },
    { value: 2, label: '2 — Request swapped prefix IDs [98,97]' },
    { value: 3, label: '3 — Attempt shifted positions [1,2]' },
    { value: 4, label: '4 — Readout only: u00 = 1 + delta' },
    { value: 5, label: '5 — Inactive embedding: e40 = 1 + delta' },
  ] },
  { key: 'delta', label: 'delta — model edit amount (always validated)', min: -1, max: 1 },
];

export function exercisesIV50(result: NumericalResult): Exercise[] {
  if (result.status !== 'defined') return [];
  const saved = result as DefinedTextResult, o = saved.outputs, texts = saved.texts, accepted = o.reuseAccepted === 1;
  const shape = (id: string) => JSON.stringify(saved.tensors.find(record => record.id === id)!.shape);
  const decision = accepted
    ? o.deltaUsed === 1 ? `The actual represented target is ${o.targetValue}; all26 model values still equal the baseline, so the real append accepts`
      : 'The actual model, separately requested ordered prefix and origin0 positions agree, so the real append accepts'
    : `The actual helper rejects with ${texts.failureCode}: ${texts.failureReason}`;
  return [
    { id: 'iv50-live-payload', prompt: `For the current analytical B=${o.B}, L=${o.L}, Hkv=${o.Hkv}, old T=${o.T}, Dk=${o.Dk}, Dv=${o.Dv}, bits=${o.bits}, which logical K+V budget is saved?`,
      options: [`Old payload=${o.payloadBytes} bytes; next payload=${o.nextPayloadBytes} bytes; one token adds ${o.bytesPerToken} bytes`,
        'The payload is just T bytes because each token is one byte', 'The logical payload includes every query, model weight, JavaScript object and allocator overhead'], answer: 0,
      explanation: `The saved products give K=${o.KElements} and V=${o.VElements} elements, combined=${o.payloadElements}, payloadBits=${o.payloadBits}, then divide by8. One token adds ${o.elementsPerToken} elements, ${o.bitsPerToken} bits. These are exact logical counts, with hypothetical storage bits and no planner-sized allocation. They exclude Q, weights, metadata, heap and allocator overhead; the actual probe remains float64.` },
    { id: 'iv50-live-work', prompt: `The analytical next length is Tk=${o.Tk} and factor=B*L*Hkv=${o.factor}. Which saved work counts and units are correct?`,
      options: ['Caching means constant work: the next query never reads old keys or values',
        `Score cells=${o.cachedScoreCells} cached / ${o.fullScoreCells} full; paired K/V projected head rows=${o.cachedProjectedHeadRows} cached / ${o.fullProjectedHeadRows} full`,
        'Divide the two score counts to obtain a measured wall-clock speedup'], answer: 1,
      explanation: `One cached query scores every available key, whereas a full next-prefix call counts all Tk-by-Tk raw score cells. A projected head row is the pair of K/V vectors for one head and token, not Hkv distinct input embeddings or a FLOP count. Hq=Hkv is this MHA assumption; IV61 covers GQA. Increasing context still increases key/value reads and bandwidth. Neither count measures latency. The actual probe separately has ${o.actualHarnessRows} neural rows and ${o.actualHarnessScoreCells} score cells.` },
    { id: 'iv50-probe-evidence', prompt: `The planner has old T=${o.T}, but the fixed probe is ${texts.attemptStatus}. Which neural evidence actually exists?`,
      options: ['The planner dimensions allocate the probe cache, so its neural old context equals T',
        'A rejected request creates zero-filled new Q, logits and probabilities so the view can keep showing an append winner',
        accepted ? `A real two-row prefill plus one real append: Q=${shape('probe_RotatedQHeads')}, available K=${shape('probe_AfterKeys')}, Logits=${shape('probe_Logits')}, class P=${shape('probe_ChoiceP')}`
          : `The real two-row prefill K=${shape('prefill_CacheKeys')} remains; rejected append adds zero neural frames and has no new Q, logits, class P or winner`], answer: 2,
      explanation: accepted
        ? `The fixed probe uses observed [97,98], then supplied97, absolute new position2 and three keys, independent of planner controls. It saves every actual prefill and append operation. retainedExact=${o.retainedExact} comes from real coordinate copy flags. Actual append winner ID${o.appendNextID}, probability=${o.appendNextProbability}; that prediction never selects the externally observed input.`
        : `The guard rejected before neural work: ${texts.failureReason} appendFrames=${o.appendFrames}, appendQueryRows=${o.appendQueryRows}, appendScoreCells=${o.appendScoreCells}. Only baseline prefill and detached request metadata remain. Attempt positions/IDs/K/V describe what was supplied, not a newly computed or certified cache. No failed-append prediction is manufactured.` },
    { id: 'iv50-live-invalidation', prompt: `Current editKind=${o.editKind}, delta=${o.delta}, edit field=${texts.editField}, represented target=${o.targetValue}, modelChanged=${o.modelChanged}. What explains the saved reuse outcome?`,
      options: [decision, 'Any nonzero delta always changes the model, including when unused or rounded away',
        'Matching finite tensor shapes proves any supplied cache is coherent, regardless of model, prefix or absolute positions'], answer: 0,
      explanation: `The result comes from the actual guarded append, not a predicted fault table. deltaUsed=${o.deltaUsed}; delta always validates. Prefix swap and shifted origin are separate failures; positions stay origin0 and are never silently repaired. Readout u00 and inactive e40 need not change old K/V in this one-layer toy, but the conservative full26 numeric identity policy rejects their actual changes too. Signed zeros and an actual target still equal to1 preserve identity. ${accepted ? 'All real appended tensors are retained.' : `Saved exact fault: ${texts.failureCode} / ${texts.failureReason}`} Structural checks alone cannot certify arbitrary finite K/V.` },
    { id: 'iv50-transfer-rounding', prompt: 'Transfer: edit a model field initially equal to1. Which binary64 round-to-nearest, ties-to-even outcome should the actual identity guard use?',
      options: ['Treat +2^-53 and -2^-53 symmetrically as changes, because every nonzero mathematical edit changes the stored field',
        'The target stays1 for delta in [-2^-54,+2^-53], including endpoints and +/-MIN_VALUE; +2^-52 and -2^-53 change it',
        'Accept any small model change below an arbitrary tolerance and rotate the old cache again'], answer: 1,
      explanation: 'At the power-of-two boundary1, the next larger binary64 value is1+2^-52 but the next smaller is1-2^-53. Half those gaps are +2^-53 and -2^-54; both ties choose the even representation1. The downward spacing is half the upward spacing, so -2^-53 actually changes the target while +2^-53 does not. The guard compares the actual computed1+delta without tolerance. This applies equally to e00, u00 and inactive e40 under the full26 policy; +/-MIN_VALUE is too small to change1.' },
  ];
}

export default function IV50Lab() {
  return <>
    <p>Budget the logical memory for stored keys and values, then inspect an independent real cache-reuse request. Seven analytical controls change counts without allocating their payload. The last two controls edit a fixed untrained toy request; its old context always has two observed tokens.</p>
    <LessonLab id="IV-50" title="KV Cache Memory, Latency and Invalidation" initial={{ ...DEFAULT_IV50 }} controls={iv50Controls} derive={deriveIV50} exercises={exercisesIV50}
      projection={(result, step) => {
        const saved = result as DefinedTextResult;
        return <CacheBudgetView result={saved} selectedStep={step} />;
      }}>
      <p>Try T=0 and T=8192: the analytical payload changes while the real probe keeps the same two-row prefill. Try each request edit. For model edits use delta=0, then delta=0.5, and inspect the actual represented target. Reset, input edits and trace navigation clear graded answers. Saved-path selectors only inspect evidence.</p>
    </LessonLab>
  </>;
}
