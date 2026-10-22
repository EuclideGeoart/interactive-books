import { finite, NumericalFault, tensor, unavailable, type TensorRecord } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import { integerTensor, textResult, type TextResult } from '../../p09/model/text';
import { TINY_NUMERIC_DEFAULTS, tinyTrace } from '../../p10/model/tiny';
import { appendCached, cacheTensors, prefillCache, type CachedAppend } from './cache';

export const DEFAULT_IV50 = Object.freeze({ B: 1, L: 1, Hkv: 1, T: 2, Dk: 2, Dv: 2, bits: 64, editKind: 0, delta: 0.5 });

export function iv50State(state: unknown): Record<string, number> {
  const names = Object.keys(DEFAULT_IV50);
  if (!state || typeof state !== 'object' || Array.isArray(state) || ![Object.prototype, null].includes(Object.getPrototypeOf(state)))
    throw new NumericalFault('INVALID_INPUT', 'Provide a plain object with exactly the nine IV50 data fields.');
  const keys = Reflect.ownKeys(state);
  if (keys.length !== names.length || keys.some(key => typeof key !== 'string' || !names.includes(key)))
    throw new NumericalFault('INVALID_INPUT', 'Provide every IV50 own field and no extra or symbol fields.');
  const descriptors = names.map(name => Object.getOwnPropertyDescriptor(state, name));
  if (descriptors.some(descriptor => !descriptor || !Object.hasOwn(descriptor, 'value')))
    throw new NumericalFault('INVALID_INPUT', 'Every IV50 field must be own data, not an accessor.');
  const ranges: Record<string, [number, number]> = { B: [1, 4], L: [1, 64], Hkv: [1, 32], T: [0, 8192], Dk: [1, 256], Dv: [1, 256], editKind: [0, 5] };
  const numeric: Record<string, number> = {};
  names.forEach((name, i) => {
    const value = finite(descriptors[i]!.value as number, name);
    if (name === 'bits') {
      if (![8, 16, 32, 64].includes(value)) throw new NumericalFault('INVALID_INPUT', 'bits must be one of 8, 16, 32, 64.');
    } else if (name === 'delta') {
      if (value < -1 || value > 1) throw new NumericalFault('INVALID_INPUT', 'delta must be between -1 and 1, including when inactive.');
    } else {
      const [min, max] = ranges[name];
      if (!Number.isInteger(value) || value < min || value > max)
        throw new NumericalFault('INVALID_INPUT', `${name} must be an integer from ${min} to ${max}.`);
    }
    numeric[name] = value;
  });
  return numeric;
}

function planner(s: Record<string, number>, trace: ReturnType<typeof tinyTrace>) {
  const { B, L, Hkv, T, Dk, Dv, bits } = s;
  const batchLayers = B * L, factor = batchLayers * Hkv, oldHeadRows = factor * T;
  const KElements = oldHeadRows * Dk, VElements = oldHeadRows * Dv, payloadElements = KElements + VElements;
  const payloadBits = payloadElements * bits, payloadBytes = payloadBits / 8;
  trace.add('planner_payload', 'Count logical old K and V payload only', 'batchLayers=B*L; factor=batchLayers*Hkv; oldHeadRows=factor*T; KElements=oldHeadRows*Dk; VElements=oldHeadRows*Dv; payloadElements=KElements+VElements; payloadBits=payloadElements*bits; payloadBytes=payloadBits/8',
    'Analytical integer counts only. No planner-sized neural array is allocated. Q, weights, metadata, heap and allocator overhead are excluded.',
    { B, L, Hkv, T, Dk, Dv, bits, bitsPerByte: 8 }, { batchLayers, factor, oldHeadRows, KElements, VElements, payloadElements, payloadBits, payloadBytes });
  const featureWidth = Dk + Dv, elementsPerToken = factor * featureWidth, bitsPerToken = elementsPerToken * bits;
  const bytesPerToken = bitsPerToken / 8, nextPayloadBytes = payloadBytes + bytesPerToken, nextPayloadBits = nextPayloadBytes * 8;
  trace.add('planner_token', 'Add one logical token without allocating it', 'featureWidth=Dk+Dv; elementsPerToken=factor*featureWidth; bitsPerToken=elementsPerToken*bits; bytesPerToken=bitsPerToken/8; nextPayloadBytes=payloadBytes+bytesPerToken; nextPayloadBits=nextPayloadBytes*8',
    'T is the old analytical context. Even at T=8192 the analytical next length8193 does not enlarge the fixed two-token neural probe.',
    { factor, Dk, Dv, bits, payloadBytes, bitsPerByte: 8 }, { featureWidth, elementsPerToken, bitsPerToken, bytesPerToken, nextPayloadBytes, nextPayloadBits });
  const Tk = T + 1, nextSquare = Tk * Tk, cachedScoreCells = factor * Tk, fullScoreCells = factor * nextSquare;
  const cachedProjectedHeadRows = factor, fullProjectedHeadRows = factor * Tk;
  trace.add('planner_work', 'Count next-query score cells and projected head rows', 'Tk=T+1; nextSquare=Tk*Tk; cachedScoreCells=factor*Tk; fullScoreCells=factor*nextSquare; cachedProjectedHeadRows=factor; fullProjectedHeadRows=factor*Tk',
    'Hq=Hkv simple MHA. One projected head row is the pair of K/V projected vectors for one head and token, not a distinct input embedding or a FLOP count. A cached query still reads all available keys and values; these are not timings or speedups.',
    { T, oneNewToken: 1, factor }, { Tk, nextSquare, cachedScoreCells, fullScoreCells, cachedProjectedHeadRows, fullProjectedHeadRows });
  return { batchLayers, factor, oldHeadRows, KElements, VElements, payloadElements, payloadBits, payloadBytes,
    featureWidth, elementsPerToken, bitsPerToken, bytesPerToken, nextPayloadBytes, nextPayloadBits,
    Tk, nextSquare, cachedScoreCells, fullScoreCells, cachedProjectedHeadRows, fullProjectedHeadRows };
}

function countTensor(id: string, axis: string, values: number[], provenance: string): TensorRecord {
  const record = tensor(id, [values.length], [axis], values, provenance); record.precision = 0; return record;
}

export function deriveIV50(state: Record<string, number>): TextResult {
  let s: Record<string, number>;
  try { s = iv50State(state); }
  catch (error) { if (!(error instanceof NumericalFault)) throw error; return snapshot(unavailable(error)); }
  const trace = tinyTrace();
  trace.add('setup', 'Separate a logical budget from a fixed actual invalidation probe', 'planner inputs never set neural dimensions; probe B=L=Hkv=1,N=2,Dk=Dv=2,bits=64,V=3,newID=97',
    'All nine raw fields, including inactive delta, validate before any calculation. The probe uses default26 untrained parameters and already observed IDs[97,98], without a tokenizer or full-append reference.',
    { ...s }, { probeB: 1, probeL: 1, probeHkv: 1, probeN: 2, probeDk: 2, probeDv: 2, probeBits: 64, probeClassCount: 3, newID: 97 });
  const p = planner(s, trace);
  const tensors: TensorRecord[] = [
    countTensor('PlannerPayload', 'PayloadMetric', [p.batchLayers, p.factor, p.oldHeadRows, p.KElements, p.VElements, p.payloadElements, p.payloadBits, p.payloadBytes], 'Analytical payload metrics in payloadMetricNames order; exact integer binary64, never int32; no payload allocation.'),
    countTensor('PlannerToken', 'TokenMetric', [p.featureWidth, p.elementsPerToken, p.bitsPerToken, p.bytesPerToken, p.nextPayloadBytes, p.nextPayloadBits], 'Analytical one-token metrics in tokenMetricNames order; hypothetical bits do not mutate the actual float64 probe.'),
    countTensor('PlannerWork', 'WorkMetric', [p.Tk, p.nextSquare, p.cachedScoreCells, p.fullScoreCells, p.cachedProjectedHeadRows, p.fullProjectedHeadRows], 'Analytical MHA work metrics in workMetricNames order; score cells and paired K/V head rows, not latency or FLOPs.'),
  ];
  const baseline: Record<string, number> = { ...TINY_NUMERIC_DEFAULTS }, prefill = prefillCache(baseline, [97, 98], trace, 'prefill');
  tensors.push(...prefill.tensors);
  const target: Record<string, number> = { ...baseline }, field = s.editKind === 1 ? 'e00' : s.editKind === 4 ? 'u00' : s.editKind === 5 ? 'e40' : '';
  const deltaUsed = field ? 1 : 0, targetValue = field ? finite(1 + s.delta, 'edited target') : 1;
  if (field) target[field] = targetValue;
  const expected = s.editKind === 2 ? [98, 97] : [97, 98];
  const attempt = snapshot({ ...prefill.cache, positions: s.editKind === 3 ? [1, 2] : [...prefill.cache.positions] });
  const modelChanged = Object.keys(baseline).some(key => baseline[key] !== target[key]) ? 1 : 0;
  trace.add('probe_edit', 'Prepare a detached request while preserving the coherent baseline', 'edit1:e00=1+delta; edit2:expected=[98,97]; edit3:attempt.positions=[1,2]; edit4:u00=1+delta; edit5:e40=1+delta; otherwise unchanged; modelChanged=any actual target!==baseline',
    'The actual represented addition decides model identity, including ties-to-even and subnormal deltas. No tolerance or nonzero-delta heuristic is used. The original prefill cache is immutable; the attempt is never repaired or rebuilt at a changed origin.',
    { editKind: s.editKind, delta: s.delta, baseValue: 1 },
    { deltaUsed, targetValue, modelChanged, expectedID0: expected[0], expectedID1: expected[1], attemptPosition0: attempt.positions[0], attemptPosition1: attempt.positions[1] });
  const parameterNames = Object.keys(baseline);
  tensors.push(tensor('ProbeBaselineParameters', [26], ['Parameter'], parameterNames.map(key => baseline[key]), 'All26 default prefill parameters in parameterNames order; baseline is independent of planner dimensions.'),
    tensor('ProbeTargetParameters', [26], ['Parameter'], parameterNames.map(key => target[key]), 'Actual represented requested parameters in parameterNames order, including inactive fields.'),
    ...integerTensor('ProbeExpectedIDs', 'RequestedPosition', expected, 'Independently requested ordered prefix, distinct from the attempted cache IDs.'),
    ...cacheTensors(attempt, 'attempt_'));
  const beforeAppendFrames = trace.steps.length;
  let appended: CachedAppend | undefined, failureCode = '', failureReason = '';
  try { appended = appendCached(target, expected, attempt, 97, trace, 'probe'); }
  catch (error) {
    if (!(error instanceof NumericalFault) || !(
      (error.code === 'UNAVAILABLE' && error.message === 'CACHE_MODEL_MISMATCH: all 26 numeric parameters must agree under numeric ===.') ||
      (error.code === 'UNAVAILABLE' && error.message === 'CACHE_PREFIX_MISMATCH: the requested ordered prefix must equal cache.ids.') ||
      (error.code === 'INVALID_INPUT' && error.message === 'CACHE_POSITION_MISMATCH: positions must be exact ordered integers 0..N-1.')
    )) throw error;
    failureCode = error.code; failureReason = error.message;
  }
  const appendFrames = trace.steps.length - beforeAppendFrames, reuseAccepted = appended ? 1 : 0;
  if (!appended && appendFrames !== 0) throw new Error('Rejected cache probe unexpectedly emitted neural frames.');
  if (appended) tensors.push(...appended.tensors);
  const appendCopies = appended ? trace.steps.find(step => step.id === 'probe_append')!.outputs : {};
  const accepted: Record<string, number> = appended ? {
    retainedExact: appendCopies.retainedExact,
    appendNextRow: appended.distribution.nextRow, appendNextID: appended.distribution.nextID, appendNextProbability: appended.distribution.nextProbability,
  } : {};
  const appendQueryRows = appended ? 1 : 0, appendScoreCells = appended ? 3 : 0, cacheEntries = appended ? appended.cache.ids.length : prefill.cache.ids.length;
  trace.add('probe_outcome', 'Save the actual guarded append outcome', 'reuseAccepted=(actual append returned); rejected attempt emits zero neural frames/tensors; accepted attempt keeps every actual output',
    'Only the three exact declared cache code/reason pairs are captured. Unknown errors propagate. On rejection append predictions, retained-copy flags and probe neural tensors are absent, not filled with zeros.',
    { editKind: s.editKind, modelChanged, beforeAppendFrames }, { reuseAccepted, appendFrames, appendQueryRows, appendScoreCells, cacheEntries, ...accepted });
  const prefillLast = prefill.forward.rows[1], actualHarnessRows = 2 + appendQueryRows, actualHarnessScoreCells = 4 + appendScoreCells;
  trace.add('finish', 'Count actual probe calls separately from analytical work', 'actualHarnessRows=2+appendQueryRows; actualHarnessScoreCells=4+appendScoreCells',
    'The actual harness has one two-row prefill and optionally one new-row append. Analytical T, layers, heads, widths and storage bits never change those calls. No elapsed time, measured speedup or quantizer is present.',
    { prefillQueryRows: 2, appendQueryRows, prefillScoreCells: 4, appendScoreCells }, { actualHarnessRows, actualHarnessScoreCells });
  return snapshot(textResult({
    payloadBytes: p.payloadBytes, nextPayloadBytes: p.nextPayloadBytes, bytesPerToken: p.bytesPerToken, reuseAccepted,
    ...s, batchLayers: p.batchLayers, factor: p.factor, oldHeadRows: p.oldHeadRows, KElements: p.KElements, VElements: p.VElements,
    payloadElements: p.payloadElements, payloadBits: p.payloadBits, featureWidth: p.featureWidth, elementsPerToken: p.elementsPerToken,
    bitsPerToken: p.bitsPerToken, nextPayloadBits: p.nextPayloadBits, Tk: p.Tk, nextSquare: p.nextSquare,
    cachedScoreCells: p.cachedScoreCells, fullScoreCells: p.fullScoreCells, cachedProjectedHeadRows: p.cachedProjectedHeadRows, fullProjectedHeadRows: p.fullProjectedHeadRows,
    probeB: 1, probeL: 1, probeHkv: 1, probeN: 2, probeDk: 2, probeDv: 2, probeBits: 64, probeClassCount: 3, newID: 97,
    deltaUsed, targetValue, modelChanged, prefillQueryRows: 2, appendQueryRows, prefillScoreCells: 4, appendScoreCells,
    actualHarnessRows, actualHarnessScoreCells, cacheEntries, appendFrames,
    prefillNextRow: prefillLast.nextRow, prefillNextID: prefillLast.nextID, prefillNextProbability: prefillLast.nextProbability, ...accepted,
  }, trace, tensors, {
    plannerScope: 'Logical K+V storage only; excludes queries, weights, metadata, heap and allocator overhead. No planner-sized allocation occurs.',
    storagePolicy: '8/16/32/64 bits are hypothetical logical storage scenarios. The actual probe remains float64; no quantizer or dtype mutation is implemented.',
    workPolicy: 'Hq=Hkv simple MHA. A projected head row is the pair of K/V vectors for one head and token, not distinct input embeddings or FLOPs. IV61 introduces GQA. Cached attention still reads all available keys and values, so longer contexts increase work and bandwidth; no latency or speedup is measured.',
    probeScope: 'Independent actual probe: B=L=Hkv=1, old N=2, Dk=Dv=2, bits64, merges0, default26 untrained parameters, observed IDs[97,98], supplied newID97. Analytical dimensions never feed neural arrays.',
    editField: field || 'none',
    attemptStatus: appended ? 'accepted' : 'rejected', failureCode, failureReason,
    modelIdentityPolicy: 'All26 numeric parameters must agree under numeric ===; signed zeros are equivalent. Actual readout-only or inactive embedding edits invalidate under this conservative policy even though they do not change old K/V mathematically in this one-layer toy.',
    positionPolicy: 'Origin0 only: positions must be exact ordered integers0..N-1 and expectedPrefixIDs must separately match cache.ids. A changed origin is rejected, never silently repaired.',
    roundingPolicy: 'At1 the spacing upward is2^-52 and downward2^-53. RN ties-even leaves1 unchanged for represented delta in[-2^-54,+2^-53], including both endpoints, signed zeros and +/-Number.MIN_VALUE. +2^-52 and -2^-53 change the target. Compare the actual represented1+delta, never a tolerance or merely delta!=0.',
    cacheTrust: 'The probe constructs its own coherent prefill and preserves that immutable baseline. Shape/finite/model/prefix checks cannot certify arbitrary externally supplied K/V; external helper coherence remains a precondition.',
    payloadMetricNames: ['batchLayers', 'factor', 'oldHeadRows', 'KElements', 'VElements', 'payloadElements', 'payloadBits', 'payloadBytes'],
    tokenMetricNames: ['featureWidth', 'elementsPerToken', 'bitsPerToken', 'bytesPerToken', 'nextPayloadBytes', 'nextPayloadBits'],
    workMetricNames: ['Tk', 'nextSquare', 'cachedScoreCells', 'fullScoreCells', 'cachedProjectedHeadRows', 'fullProjectedHeadRows'],
    parameterNames,
  }));
}

// Explicit opt-in source assertions; imports and ordinary derives never call this leaf. UNRUN under the human hold.
export function sourceSelfCheckIV50(): void {
  const anchors = [
    [0, 1], [-0, 1], [Number.MIN_VALUE, 1], [-Number.MIN_VALUE, 1],
    [2 ** -53, 1], [-(2 ** -54), 1], [2 ** -52, 1 + 2 ** -52], [-(2 ** -53), 1 - 2 ** -53],
  ];
  for (const [delta, target] of anchors) for (const editKind of [1, 4, 5]) {
    const record = deriveIV50({ ...DEFAULT_IV50, editKind, delta });
    if (record.status !== 'defined' || record.outputs.targetValue !== target || record.outputs.reuseAccepted !== (target === 1 ? 1 : 0) ||
      record.outputs.appendFrames !== (target === 1 ? 57 : 0) || record.steps.length !== (target === 1 ? 177 : 120) ||
      record.tensors.length !== (target === 1 ? 138 : 71)) throw new Error('IV50 represented-target/guard/source-count anchor failed.');
  }
  const maximum = planner(iv50State({ ...DEFAULT_IV50, B: 4, L: 64, Hkv: 32, T: 8192, Dk: 256, Dv: 256 }), tinyTrace());
  if (maximum.payloadBytes !== 274877906944 || maximum.nextPayloadBytes !== 274911461376 || maximum.bytesPerToken !== 33554432 ||
    maximum.nextPayloadBits !== 2199291691008 || maximum.cachedScoreCells !== 67117056 || maximum.fullScoreCells !== 549890039808)
    throw new Error('IV50 maximum logical-count anchor failed.');
  const empty = planner(iv50State({ ...DEFAULT_IV50, T: 0 }), tinyTrace());
  if (empty.payloadBytes !== 0 || empty.nextPayloadBytes !== 32 || empty.cachedScoreCells !== 1 || empty.fullScoreCells !== 1)
    throw new Error('IV50 T0 analytical-count anchor failed.');
}
