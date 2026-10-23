import { finite, NumericalFault, tensor, type TensorRecord } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import { decoderTrace, type DecoderTrace } from './decoder';

export interface QuantizationState {
  bits: number; mode: number; clip: number;
  w00: number; w01: number; w10: number; w11: number; w20: number; w21: number;
  x0: number; x1: number; x2: number;
}
export interface QuantizationEvaluation {
  state: QuantizationState; output: TensorRecord; tensors: TensorRecord[];
  texts: Record<string, string | string[]>;
}
const RAW_FIELDS = ['bits', 'mode', 'clip', 'w00', 'w01', 'w10', 'w11', 'w20', 'w21', 'x0', 'x1', 'x2'];
const WEIGHT_FIELDS = ['w00', 'w01', 'w10', 'w11', 'w20', 'w21'];
const COUNT_FIELDS = ['clipped', 'saturated', 'lowEndpoint', 'highEndpoint', 'zeroPointCode'];
function invalid(reason: string): never { throw new NumericalFault('INVALID_INPUT', reason); }

export function roundTiesToEven(value: number): number {
  finite(value, 'roundTiesToEven input');
  if (value < -512 || value > 512) invalid('roundTiesToEven input must be between -512 and 512.');
  const lower = Math.floor(value), fraction = value - lower;
  const rounded = fraction < 0.5 ? lower : fraction > 0.5 ? lower + 1 : lower % 2 === 0 ? lower : lower + 1;
  return rounded === 0 ? 0 : rounded;
}

export function quantizationState(value: unknown): QuantizationState {
  if (!value || typeof value !== 'object' || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value)))
    invalid('state must be a plain object.');
  const keys = Reflect.ownKeys(value);
  if (keys.length !== RAW_FIELDS.length || keys.some(key => typeof key !== 'string' || !RAW_FIELDS.includes(key)))
    invalid(`state must have exactly ${RAW_FIELDS.join(', ')} as own fields.`);
  const descriptors = RAW_FIELDS.map(key => Object.getOwnPropertyDescriptor(value, key));
  descriptors.forEach((descriptor, i) => {
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) invalid(`state.${RAW_FIELDS[i]} must be an own data field, not an accessor.`);
  });
  const captured: Record<string, number> = {};
  descriptors.forEach((descriptor, i) => { captured[RAW_FIELDS[i]] = finite(descriptor!.value, `state.${RAW_FIELDS[i]}`); });
  for (const key of RAW_FIELDS) {
    const word = captured[key];
    if (key === 'bits') {
      if (!Number.isInteger(word) || ![2, 3, 4, 8].includes(word)) invalid('bits must be an integer in {2,3,4,8}.');
    } else if (key === 'mode') {
      if (!Number.isInteger(word) || (word !== 0 && word !== 1)) invalid('mode must be an integer in {0,1}.');
    } else if (key === 'clip') {
      if (word < 0.25 || word > 4) invalid('clip must be between 0.25 and 4.');
    } else if (word < -4 || word > 4) invalid(`${key} must be between -4 and 4.`);
  }
  return snapshot(captured as unknown as QuantizationState);
}

export const quantizationTrace = decoderTrace;

function integers(id: string, shape: number[], axes: string[], values: number[], provenance: string): TensorRecord {
  const record = tensor(id, shape, axes, values, provenance);
  if (values.some(value => !Number.isInteger(value) || value < -2147483648 || value > 2147483647)) invalid(`${id} requires int32 integers.`);
  record.dtype = 'int32'; record.precision = 0;
  return record;
}

function affine(weights: number[], x: number[], trace: DecoderTrace, prefix: string, path: string): TensorRecord[] {
  const products = new Array<number>(6), partials = new Array<number>(6), values: number[] = [];
  for (let j = 0; j < 2; j++) {
    let running = 0;
    for (let i = 0; i < 3; i++) {
      const cell = 2 * i + j, previous = running;
      const product = finite(x[i] * weights[cell], 'affine product');
      running = finite(previous + product, 'affine partial');
      products[cell] = product; partials[cell] = running;
      trace.add(`${prefix}_${path}_${i}_${j}`, `${path}: input ${i} contributes to output ${j}`, 'product=x*weight; partial=previous+product',
        'Compute this binary64 product, then add to the saved running sum. Visit output features 0,1 and input features 0,1,2; include every zero product.',
        { inputFeature: i, outputFeature: j, x: x[i], weight: weights[cell], previous }, { product, partial: running });
    }
    values.push(running);
  }
  return [
    tensor(`${prefix}_${path}_Products`, [3, 2], ['InputFeature', 'OutputFeature'], products, 'Actual x_i*weight_ij products, stored row-major; computation visits output feature then input feature.'),
    tensor(`${prefix}_${path}_Partials`, [3, 2], ['InputFeature', 'OutputFeature'], partials, 'Actual running binary64 sums after each product; each output starts from literal +0.'),
    tensor(`${prefix}_${path}_Y`, [2], ['OutputFeature'], values, 'Actual independently accumulated xW output for this path; no bias, FMA, reassociation or error-based reconstruction.'),
  ];
}

function errors(reference: number[], actual: number[], shape: number[], axes: string[], trace: DecoderTrace, prefix: string): TensorRecord[] {
  const differences: number[] = [], squares: number[] = [], absolutes: number[] = [], underflow: number[] = [], partials: number[] = [];
  let sse = 0, maxAbs = 0;
  for (let cell = 0; cell < reference.length; cell++) {
    const difference = finite(actual[cell] - reference[cell], 'error difference');
    const square = finite(difference * difference, 'error square'), absolute = Math.abs(difference);
    const squaredUnderflow = difference !== 0 && square === 0 ? 1 : 0, previousSSE = sse, previousMaxAbs = maxAbs;
    sse = finite(previousSSE + square, 'error SSE'); maxAbs = Math.max(previousMaxAbs, absolute);
    differences.push(difference); squares.push(square); absolutes.push(absolute); underflow.push(squaredUnderflow); partials.push(sse, maxAbs);
    trace.add(`${prefix}_${cell}`, `Error cell ${cell}: direct difference and independent reductions`, 'difference=actual-reference; square=difference*difference; SSE=previousSSE+square; maxAbs=max(previousMaxAbs,abs(difference))',
      'Retain the original signed residual even if its square underflows. Every error family has its own subtraction, square, ordered +0 SSE fold and +0 maximum fold; no component sums manufacture total error.',
      { cell, reference: reference[cell], actual: actual[cell], previousSSE, previousMaxAbs }, { difference, square, absolute, squaredUnderflow, sse, maxAbs });
  }
  return [
    tensor(`${prefix}_Difference`, shape, axes, differences, 'Actual direct actual-reference binary64 differences, preserving signed zero; not a sum of rounded component differences.'),
    tensor(`${prefix}_Squares`, shape, axes, squares, 'Actual difference*difference binary64 products; zero squares can conceal nonzero residuals.'),
    tensor(`${prefix}_Absolute`, shape, axes, absolutes, 'Actual Math.abs of each saved difference, in the original weight or output units.'),
    integers(`${prefix}_SquaredUnderflow`, shape, axes, underflow, 'Flag 1 exactly when difference!=0 and its actual rounded square==0; otherwise 0.'),
    tensor(`${prefix}_ReductionPartials`, [reference.length, 2], ['ErrorCell', 'ReductionField'], partials, 'Actual running SSE,maxAbs after each cell in row-major weight or increasing output-feature order, from literal +0,+0.'),
    tensor(`${prefix}_Summary`, [2], ['ReductionField'], [sse, maxAbs], 'Saved SSE,maxAbs; SSE has squared weight/output units and maxAbs has the original corresponding units. No square root or relative-error denominator.'),
  ];
}

export function evaluateQuantization(value: unknown, trace: DecoderTrace, prefix: string): QuantizationEvaluation {
  const state = quantizationState(value);
  if (typeof prefix !== 'string' || !/^[A-Za-z]/.test(prefix) || /[^A-Za-z0-9_]/.test(prefix))
    invalid('prefix must start with an ASCII letter and contain only ASCII letters, digits or underscores.');
  const raw = state as unknown as Record<string, number>, Q = 2 ** state.bits - 1, groups = state.mode === 0 ? 1 : 2;
  const original = WEIGHT_FIELDS.map(key => raw[key]), x = [state.x0, state.x1, state.x2];
  const clipped: number[] = [], clipFlags: number[] = [], cellGroups = original.map((_, cell) => state.mode === 0 ? 0 : cell % 2);
  trace.add(`${prefix}_inputs`, 'Capture all twelve validated raw controls', 'Q=2**bits-1; groups=(mode==0?1:2)',
    'All own data descriptors, then all finite operands, then all domains and finally the ASCII prefix were checked before this first frame. Weights use InputFeature,OutputFeature row storage.',
    { ...raw }, { Q, groups });
  for (let cell = 0; cell < 6; cell++) {
    const word = original[cell], c = Math.max(-state.clip, Math.min(state.clip, word)), changed = word < -state.clip || word > state.clip ? 1 : 0;
    clipped.push(c); clipFlags.push(changed);
    trace.add(`${prefix}_clip_${cell}`, `Clip weight cell ${cell}`, 'clipped=max(-clip,min(clip,original)); clippedFlag=(original<-clip||original>clip)',
      'Compare the original operand with the strict symmetric bounds. Equality is not clipping; preserve the original and selected clipped WORD including -0.',
      { cell, original: word, clip: state.clip }, { clipped: c, clippedFlag: changed });
  }
  const tensors: TensorRecord[] = [
    tensor(`${prefix}_Raw`, [12], ['RawField'], RAW_FIELDS.map(key => raw[key]), 'Captured raw12 in declared order: bits,mode VALUE; clip,all six weights,all three inputs WORD including -0.'),
    tensor(`${prefix}_X`, [3], ['InputFeature'], x, 'Actual captured x0,x1,x2 words; one row-feature input, no bias.'),
    tensor(`${prefix}_WOriginal`, [3, 2], ['InputFeature', 'OutputFeature'], original, 'All six captured original weight words in w00,w01,w10,w11,w20,w21 row-major order; explicit transpose of column-weight notation.'),
    tensor(`${prefix}_WClipped`, [3, 2], ['InputFeature', 'OutputFeature'], clipped, 'Actual max(-clip,min(clip,w)) selections before calibration; original W remains unchanged.'),
    integers(`${prefix}_ClipFlags`, [3, 2], ['InputFeature', 'OutputFeature'], clipFlags, 'Strict original<-clip or original>clip decisions; endpoints equal to clip are not clipped.'),
    integers(`${prefix}_CellGroups`, [3, 2], ['InputFeature', 'OutputFeature'], cellGroups, 'Global mode maps all cells to group0; per-output mode maps output feature j to group j.'),
  ];
  const codes = new Array<number>(6), reconstructed = new Array<number>(6), codeFlags = new Array<number>(24), counts = [0, 0, 0, 0, 0];
  const groupPolicies: string[] = [], uncomputed: string[] = [];
  for (let group = 0; group < groups; group++) {
    const gp = `${prefix}_g${group}`, members = cellGroups.flatMap((g, cell) => g === group ? [cell] : []);
    let lower = 0, upper = 0;
    const fitPartials: number[] = [];
    for (const cell of members) {
      const previousLower = lower, previousUpper = upper;
      lower = Math.min(previousLower, clipped[cell]); upper = Math.max(previousUpper, clipped[cell]); fitPartials.push(lower, upper);
      trace.add(`${gp}_fit_${cell}`, `Group ${group}: include cell ${cell} in calibration`, 'lower=min(previousLower,clipped); upper=max(previousUpper,clipped)',
        'Both fit bounds start at literal +0 and visit group cells in input/row-major order. The lower bound can retain -0 while the upper is +0.',
        { group, cell, previousLower, previousUpper, clipped: clipped[cell] }, { lower, upper });
    }
    const span = finite(upper - lower, 'calibration span'), zeroGroup = span === 0 ? 1 : 0;
    trace.add(`${gp}_span`, `Group ${group}: classify the actual span`, 'span=upper-lower; zeroGroup=(span==0)',
      'Including zero makes span zero exactly for a clipped all-zero group. A positive span whose scale underflows is a different branch.',
      { group, lower, upper }, { span, zeroGroup });
    let scale: number, zeroPoint: number;
    const arithmeticTensors: TensorRecord[] = [], groupCounts = [0, 0, 0, 0, 0];
    if (zeroGroup === 1) {
      scale = 1; zeroPoint = 0;
      groupPolicies.push(`${gp}: all-zero policy; scale=1, zeroPoint=0, codes=0, reconstructed=+0 assigned; no scale division, zero-point division/RNE, cell division/RNE or arithmetic dequantization executed.`);
      for (const suffix of ['ZeroPointOperands', 'RoundedZero', 'Scaled', 'IntegerStages'])
        uncomputed.push(`${gp}_${suffix}: omitted because this all-zero group assigns policy values without the corresponding arithmetic.`);
      trace.add(`${gp}_zero_policy`, `Group ${group}: assign the explicit all-zero convention`, 'policy: scale=1; zeroPoint=0',
        'These are assigned policy values, not a division or integer-rounding result. Uncomputed arithmetic tensors are omitted with saved reasons.',
        { group, lower, upper, span }, { scale, zeroPoint });
    } else {
      scale = finite(span / Q, 'calibration scale');
      trace.add(`${gp}_scale`, `Group ${group}: divide the nonzero span by Q`, 'scale=span/Q',
        'This is the actual stored binary64 quotient. If it is zero the computation becomes unavailable before any division by this scale; no epsilon or minimum-scale repair is allowed.',
        { group, span, Q }, { scale });
      if (scale === 0) throw new NumericalFault('UNAVAILABLE', 'A nonzero calibration span produced a zero scale; choose a larger span or fewer bits.');
      const negativeLower = -lower, zeroRatio = finite(negativeLower / scale, 'zero-point quotient'), roundedZero = roundTiesToEven(zeroRatio);
      zeroPoint = Math.max(0, Math.min(Q, roundedZero));
      trace.add(`${gp}_zero_point`, `Group ${group}: round the stored zero-point quotient`, 'negativeLower=-lower; zeroRatio=negativeLower/scale; roundedZero=RNE(zeroRatio); zeroPoint=max(0,min(Q,roundedZero))',
        'Integer nearest-even acts on the stored binary64 division result. Zero point and rounding decisions are small exact integers; the operand WORD signs are retained.',
        { group, lower, scale, Q }, { negativeLower, zeroRatio, roundedZero, zeroPoint });
      arithmeticTensors.push(
        tensor(`${gp}_ZeroPointOperands`, [2], ['ZeroPointOperand'], [negativeLower, zeroRatio], 'Actual unary -lower and stored (-lower)/scale operands; no ideal rational quotient substitution.'),
        integers(`${gp}_RoundedZero`, [1], ['Scalar'], [roundedZero], 'Actual nearest-even integer decision on the stored zero-point quotient, before clamping.'),
      );
      groupPolicies.push(`${gp}: nonzero calibration; actual span/Q, (-lower)/scale, integer nearest-even then zero-point clamp; every cell divides by the stored scale, rounds before adding zeroPoint, clamps, centers and multiplies.`);
    }
    const scaledValues: number[] = [], integerStages: number[] = [];
    for (const cell of members) {
      let code: number, r: number, saturated: number;
      if (zeroGroup === 1) {
        code = 0; r = 0; saturated = 0;
        trace.add(`${gp}_policy_${cell}`, `Group ${group}: assign zero policy at cell ${cell}`, 'policy: code=0; reconstructed=+0; saturated=0; lowEndpoint=1; highEndpoint=0; zeroPointCode=1',
          'The clipped cell is numerically zero. Code, reconstruction and decisions are assigned by the explicit policy; no scaled quotient, rounded integer, centered subtraction or dequantization product is claimed.',
          { group, cell, clipped: clipped[cell] }, { code, reconstructed: r, saturated, lowEndpoint: 1, highEndpoint: 0, zeroPointCode: 1 });
      } else {
        const scaled = finite(clipped[cell] / scale, 'weight quotient'), rounded = roundTiesToEven(scaled), candidate = rounded + zeroPoint;
        code = Math.max(0, Math.min(Q, candidate));
        const centered = code - zeroPoint;
        r = finite(centered * scale, 'reconstructed weight'); saturated = candidate < 0 || candidate > Q ? 1 : 0;
        scaledValues.push(scaled); integerStages.push(rounded, candidate, code, centered);
        trace.add(`${gp}_quantize_${cell}`, `Group ${group}: quantize cell ${cell} using its stored quotient`, 'scaled=clipped/scale; rounded=RNE(scaled); candidate=rounded+zeroPoint; code=max(0,min(Q,candidate)); centered=code-zeroPoint; reconstructed=centered*scale',
          'Round before adding the zero point, including negative halfway values. Strict candidate saturation differs from code endpoint occupancy. Reconstruction is this actual binary64 product.',
          { group, cell, clipped: clipped[cell], scale, zeroPoint, Q },
          { scaled, rounded, candidate, code, centered, reconstructed: r, saturated, lowEndpoint: code === 0 ? 1 : 0, highEndpoint: code === Q ? 1 : 0, zeroPointCode: code === zeroPoint ? 1 : 0 });
      }
      codes[cell] = code; reconstructed[cell] = r;
      const decisions = [saturated, code === 0 ? 1 : 0, code === Q ? 1 : 0, code === zeroPoint ? 1 : 0];
      for (let k = 0; k < 4; k++) codeFlags[4 * cell + k] = decisions[k];
      const cellCounts = [clipFlags[cell], ...decisions];
      for (let k = 0; k < 5; k++) { groupCounts[k] += cellCounts[k]; counts[k] += cellCounts[k]; }
    }
    if (zeroGroup === 0) arithmeticTensors.push(
      tensor(`${gp}_Scaled`, [members.length], ['GroupCell'], scaledValues, 'Actual clipped/scale binary64 quotient for each listed group member, before integer RNE.'),
      integers(`${gp}_IntegerStages`, [members.length, 4], ['GroupCell', 'IntegerStage'], integerStages, 'Actual rounded,candidate,code,centered integer decisions for each listed group member; RNE precedes zero-point addition.'),
    );
    tensors.push(
      integers(`${gp}_Members`, [members.length], ['GroupCell'], members, 'Actual row-major weight-cell indices in this calibration group, in fit and quantization visit order.'),
      tensor(`${gp}_FitOperands`, [members.length + 1], ['FitOperand'], [0, ...members.map(cell => clipped[cell])], 'Literal +0 followed by the actual clipped group words used by both ordered fit folds.'),
      tensor(`${gp}_FitPartials`, [members.length, 2], ['GroupCell', 'FitBound'], fitPartials, 'Actual lower,upper after each group member; retain lower -0 and upper +0 as produced.'),
      tensor(`${gp}_Calibration`, [4], ['CalibrationField'], [lower, upper, span, scale], 'Saved lower,upper,span,scale WORDs. For a zero group scale=1 is an explicit assigned policy, not a division result.'),
      integers(`${gp}_ZeroGroup`, [1], ['Scalar'], [zeroGroup], 'Decision 1 for span==0, otherwise 0; this does not classify a positive-span zero-scale fault as a zero group.'),
      integers(`${gp}_ZeroPoint`, [1], ['Scalar'], [zeroPoint], 'Saved integer zero point; assigned 0 for a zero group, otherwise clamped actual RNE((-lower)/scale).'),
      ...arithmeticTensors,
      integers(`${gp}_Counts`, [5], ['CountField'], groupCounts, 'Independently accumulated group counts: clipped,saturated,lowEndpoint,highEndpoint,zeroPointCode; occupancy does not imply saturation.'),
    );
    trace.add(`${gp}_counts`, `Group ${group}: save the five decision counts`, 'counts=sum(each actual cell decision in this group)',
      'Each decision is counted from its actual current cell; clipping, strict saturation and endpoint/zero-point occupancy remain distinct.',
      { group, cells: members.length }, Object.fromEntries(COUNT_FIELDS.map((key, i) => [key, groupCounts[i]])));
  }
  tensors.push(
    integers(`${prefix}_Codes`, [3, 2], ['InputFeature', 'OutputFeature'], codes, 'Actual code integers restored to original row-major weight order; ordinary int32 records, not packed b-bit allocations.'),
    tensor(`${prefix}_WReconstructed`, [3, 2], ['InputFeature', 'OutputFeature'], reconstructed, 'Actual centered*scale words for nonzero groups; explicit policy +0 for zero groups, restored to original weight order.'),
    integers(`${prefix}_CodeFlags`, [3, 2, 4], ['InputFeature', 'OutputFeature', 'CodeDecision'], codeFlags, 'Per-cell saturated,lowEndpoint,highEndpoint,zeroPointCode flags; zero policy assigns 0,1,0,1.'),
    integers(`${prefix}_Counts`, [5], ['CountField'], counts, 'Actual whole-tensor counts independently accumulated from cell decisions: clipped,saturated,lowEndpoint,highEndpoint,zeroPointCode.'),
  );
  trace.add(`${prefix}_counts`, 'Save whole-tensor decision counts', 'counts=sum(each actual cell decision across groups)',
    'These exact source decisions describe this quantizer, not measured hardware or model quality.',
    { cells: 6, groups }, Object.fromEntries(COUNT_FIELDS.map((key, i) => [key, counts[i]])));
  const originalPath = affine(original, x, trace, prefix, 'original'), clippedPath = affine(clipped, x, trace, prefix, 'clipped'), reconstructedPath = affine(reconstructed, x, trace, prefix, 'reconstructed');
  tensors.push(...originalPath, ...clippedPath, ...reconstructedPath);
  const outputIndex = tensors.length - 1, originalY = originalPath[2].values as number[], clippedY = clippedPath[2].values as number[], reconstructedY = reconstructedPath[2].values as number[];
  tensors.push(
    ...errors(original, clipped, [3, 2], ['InputFeature', 'OutputFeature'], trace, `${prefix}_weight_clipping`),
    ...errors(clipped, reconstructed, [3, 2], ['InputFeature', 'OutputFeature'], trace, `${prefix}_weight_quantization`),
    ...errors(original, reconstructed, [3, 2], ['InputFeature', 'OutputFeature'], trace, `${prefix}_weight_total`),
    ...errors(originalY, clippedY, [2], ['OutputFeature'], trace, `${prefix}_output_clipping`),
    ...errors(clippedY, reconstructedY, [2], ['OutputFeature'], trace, `${prefix}_output_quantization`),
    ...errors(originalY, reconstructedY, [2], ['OutputFeature'], trace, `${prefix}_output_total`),
  );
  const texts: Record<string, string | string[]> = {
    rawFields: [...RAW_FIELDS], weightFields: [...WEIGHT_FIELDS], modeNames: ['perTensor', 'perOutputChannel'],
    fitBoundFields: ['lower', 'upper'], calibrationFields: ['lower', 'upper', 'span', 'scale'], zeroPointOperandFields: ['negativeLower', 'zeroRatio'],
    integerStageFields: ['rounded', 'candidate', 'code', 'centered'], codeDecisionFields: ['saturated', 'lowEndpoint', 'highEndpoint', 'zeroPointCode'], countFields: [...COUNT_FIELDS],
    affinePaths: ['original', 'clipped', 'reconstructed'], errorFamilies: ['clipping', 'quantization', 'total'], reductionFields: ['sse', 'maxAbs'], groupPolicies, uncomputed,
    rawPolicy: 'Exactly twelve own data descriptors are captured before all finite guards, all finite guards before any domains, then prefix last; no coercion, getters, merge or reread. bits/mode are VALUE; all ten remaining raw floats and their copies are WORD including -0.',
    roundingPolicy: 'Actual stored binary64 quotient first; nearest represented integer with exact ties to even, including negative halves; integer zero canonical +0. Never Math.round, epsilon, decimal preprocessing or RNE(scaled+zeroPoint). Public RNE input bound [-512,512].',
    zeroPolicy: 'Zero span assigns scale1,zeroPoint0,codes0,reconstructed+0 without fictitious division/RNE/dequantization arithmetic. Per-group absent tensors and reasons are saved in uncomputed. A nonzero span producing scale0 throws UNAVAILABLE before division by that scale.',
    arithmeticPolicy: 'All floating arithmetic is separately binary64 RN-even with gradual underflow. Three complete affine paths independently compute every product then ordered +0 accumulation; all cell/feature orders and WORD signs are retained. No native elementary calls.',
    errorPolicy: 'Three direct weight differences and three direct output differences each own their squares, absolutes, underflow flags and ordered SSE/maxAbs reductions. SSE uses squared units, maxAbs original units. No sqrt, relative norm, tolerance or inferred total from components; SSE0 is numeric zero, not WORD identity.',
    limitsPolicy: 'Isolated authored weight-only affine xW toy, not a quantized transformer, training run, integer hardware kernel or packed allocation. No speed, RAM, latency, throughput, quality, perplexity or deployment claim. No model/API/download or hidden computation.',
  };
  const saved = snapshot({ state, tensors, texts });
  // snapshot detaches repeated objects independently; select output afterward to preserve the required alias.
  return Object.freeze({ state: saved.state, output: saved.tensors[outputIndex], tensors: saved.tensors, texts: saved.texts });
}
