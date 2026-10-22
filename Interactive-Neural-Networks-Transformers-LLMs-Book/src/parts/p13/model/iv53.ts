import { finite, NumericalFault, tensor, unavailable, type TensorRecord } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import { EOS, integerTensor, textResult, type TextResult } from '../../p09/model/text';
import { TINY_NUMERIC_DEFAULTS, forwardTiny, tinyTrace } from '../../p10/model/tiny';
import { tokenizePackingDocument } from './packing';
import { TRAINABLE_KEYS, finiteReadout, readoutGradients, optimizerUpdate, type OptimizerConfig } from './training';
import { CHECKPOINT_IDENTITIES, MAX_CHECKPOINT_TEXT, checkpointState, encodeCheckpoint, decodeCheckpoint, type CheckpointState } from './checkpoint';

export const DEFAULT_IV53 = Object.freeze({ seed: 0, split: 1, mode: 0, eta: .1, optimizer: 1 });
type RawState = Record<keyof typeof DEFAULT_IV53, number>;
const DISCRETE_FIELDS = ['tAdam', 'completedUpdates', 'rng', 'order0', 'order1', 'cursor', 'epoch'];
function rawState(value: unknown): RawState {
  function invalid(reason: string): never { throw new NumericalFault('INVALID_INPUT', reason); }
  if (!value || typeof value !== 'object' || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) invalid('state must be a plain object.');
  const names = Object.keys(DEFAULT_IV53), keys = Reflect.ownKeys(value);
  if (keys.length !== names.length || keys.some(key => typeof key !== 'string' || !names.includes(key))) invalid(`state must have exactly ${names.join(', ')} as own fields.`);
  const descriptors = names.map(key => {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) invalid(`state.${key} must be an own data field, not an accessor.`);
    return descriptor;
  });
  const values = descriptors.map(descriptor => descriptor.value);
  values.forEach((entry, i) => {
    if (typeof entry !== 'number' || !Number.isFinite(entry)) throw new NumericalFault('NONFINITE', `${names[i]} must be an actual finite number.`);
  });
  const [seed, split, mode, eta, optimizer] = values as number[];
  if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295) invalid('seed must be a uint32 integer.');
  if (split !== 1 && split !== 2) invalid('split must be numeric 1 or 2.');
  if (!Number.isInteger(mode) || mode < 0 || mode > 3) invalid('mode must be an integer from 0 to 3.');
  if (eta < 0 || eta > 1) invalid('eta must be between 0 and 1.');
  if (optimizer !== 0 && optimizer !== 1) invalid('optimizer must be numeric 0 or 1.');
  return { seed, split, mode, eta, optimizer };
}
function discrete(state: CheckpointState): number[] { return [state.tAdam, state.completedUpdates, state.rng, ...state.order, state.cursor, state.epoch]; }
function intRecord(id: string, shape: number[], axes: string[], values: number[], provenance: string): TensorRecord {
  const record = tensor(id, shape, axes, values, provenance);
  if (values.some(value => !Number.isInteger(value) || value < -2147483648 || value > 2147483647)) throw new NumericalFault('INVALID_INPUT', `${id} requires signed int32 values.`);
  record.dtype = 'int32'; record.precision = 0; return record;
}
interface UpdateRow { docID: number; loss: number; gradient: number[]; after: CheckpointState }

export function deriveIV53(value: unknown): TextResult {
  try {
    const raw = rawState(value), config: OptimizerConfig = { eta: raw.eta, optimizer: raw.optimizer, beta1: .5, beta2: .5, epsilon: 1e-8 };
    const documents = [tokenizePackingDocument('a', 0, 'docA'), tokenizePackingDocument('b', 0, 'docB')];
    const trace = tinyTrace(), tensors: TensorRecord[] = [], tokenizerOutputs: Record<string, number> = {};
    const classIDs = documents[0].activeIDs;
    const texts: Record<string, string | string[]> = {
      docA: 'a', docB: 'b',
      trainingScope: 'Six genuine readout-only updates: baseline3 plus interrupted prefix and decoded suffix totaling3. Actual old fixed encoder features; no full Transformer gradients or final diagnostic evaluation.',
      tokenizerPolicy: 'Two actual IV51 helper calls use old EOS-off IV39 tokenization with corpus abab and merges0. Each helper appends exactly one explicit EOS512. Positions restart at zero.',
      objectivePolicy: 'Each consumed sample has one actual input token, known target EOS512, mask1 and N1. Its loss is evaluated BEFORE its associated update: gap=max-targetLogit; nll=gap+logS; weightedNLL=mask*nll; lossSum=0+weightedNLL; meanNLL=lossSum/N.',
      optimizerPolicy: 'Fixed beta1=beta2=0.5 and represented epsilon1e-8, outside sqrt. Every coordinate uses the same old theta, moments and gradient; SGD leaves unused Adam moments/tAdam zero. Eta0 still consumes data and advances counters; Adam still updates moments.',
      iteratorPolicy: 'Draw one pedagogical uint32 LCG state to prefetch the initial two-item order. Select order[cursor]. After a successful update advance cursor; cursor2 resets0, increments epoch and immediately draws/prefetches the next order. RNG is the state for the next fresh order; saved current order is independently authoritative.',
      recoveryPolicy: 'Decode the valid normal prefix first. Mode0 restores all fields; mode1 changes ONLY m/v to positive zeros; mode2 changes ONLY future RNG to raw seed; mode3 changes ONLY cursor to0. Some interventions coincide with the baseline; no divergence is forced.',
      checkpointPolicy: 'Array-only standard JSON with ten fixed slots. Forty-five state and four config floats use sixteen-digit lowercase big-endian binary64 words. Decode validates structure/config/context, not authentic origin. Saved original text is retained; no editable parser UI or re-encode computation is needed.',
      numericCoherence: 'Actual saved Y comes from two complete old forwards. Each readout, NLL and gradient uses the same current-theta evaluation. Finite public helper operands alone do not authenticate encoder origin or historical execution. Normal count/order relations are witnessed facts, never universal decoder guards.',
      backendPolicy: 'Mode0 identity follows from exact decoded state and deterministic transitions on the same operation backend. Word losslessness does not prove cross-language, CPU/GPU, libm, compiler, fusion or nondeterministic backend identity. Changing selected samples means these pre-update losses are not one monotone evaluation curve.',
      powerPremise: 'The helper computes and retains actual powers, corrections, root and epsilon arithmetic. The conditional operation premise for beta=1/2 at t1,2,3 is exact powers 1/2,1/4,1/8 and corrections 1/2,3/4,7/8; the later independent validation must check this premise. No arbitrary pow accuracy claim.',
      provenance: 'Authored fixed raw a/b documents, actual old tokenizer and full forwards, deterministic default encoder and explicit seeded pedagogical LCG. No hidden randomness, external corpus, pretrained weights or history registry.',
      modelVocabulary: classIDs.map((id, row) => `compact row ${row}: public ID ${id}`),
      parameterKeys: [...TRAINABLE_KEYS],
      stateFields: ['theta[15]', 'm[15]', 'v[15]', 'tAdam', 'completedUpdates', 'rng', 'order[2]', 'cursor', 'epoch'],
      checkpointSlots: ['version', 'modelIdentity', 'dataIdentity', 'operationIdentity', 'config', 'thetaWords', 'mWords', 'vWords', 'counters', 'iterator'],
      configFields: ['optimizer', 'etaWord', 'beta1Word', 'beta2Word', 'epsilonWord'],
      lossFields: ['max', 'targetLogit', 'logS', 'probability', 'gap', 'nll', 'weightedNLL', 'lossSum', 'meanNLL'],
      comparisonFields: [...DISCRETE_FIELDS],
      bitWordOrder: ['eta', 'beta1', 'beta2', 'epsilon', ...['theta', 'm', 'v'].flatMap(key => TRAINABLE_KEYS.map(name => `${key}:${name}`))],
      modelIdentity: CHECKPOINT_IDENTITIES.model, dataIdentity: CHECKPOINT_IDENTITIES.data, operationIdentity: CHECKPOINT_IDENTITIES.operation,
    };
    trace.add('setup', 'Declare the fixed three-update resumption experiment', 'baseline3; prefix=split; suffix=3-split; actual updates=6',
      'All five raw finite-number checks precede every finite domain check. Only the fifteen readout parameters train; all old full-forward evidence is retained.',
      { ...raw }, { totalUpdates: 3, realUpdates: 6, tokenizerCalls: 2, appendedEOS: 2, fullForwardCalls: 2, classCount: 3, trainableParameters: 15, beta1: .5, beta2: .5, epsilon: 1e-8 });
    documents.forEach((doc, d) => {
      const prefix = d === 0 ? 'docA' : 'docB';
      for (const step of doc.result.steps) trace.add(`${prefix}_${step.id}`, step.label, step.equation, step.explanation, step.inputs, step.outputs);
      tensors.push(...doc.result.tensors.map(record => ({ ...record, id: `${prefix}_${record.id}`, provenance: `Actual ${prefix} IV39 call; fixed corpus abab, EOS off. ${record.provenance}` })));
      for (const key of ['corpusBytes', 'byteCount', 'actualMerges', 'tokenCount', 'requestedMerges', 'corpusTokens', 'eos', 'byteBound', 'vocabularyItems', 'corpusEqual', 'equal']) tokenizerOutputs[`${prefix}_${key}`] = doc.result.outputs[key];
      for (const [key, entry] of Object.entries(doc.result.texts)) texts[`${prefix}_${key}`] = entry;
      trace.add(`${prefix}_append_eos`, `${prefix}: append exactly one EOS`, 'sequenceIDs=[...actual EOS-off TargetIDs,512]',
        'The helper returned these genuine content IDs and this one appended EOS. This frame records that actual append; no second append is performed.',
        { docID: d, contentTokens: doc.contentIDs.length, tokenizerEOS: doc.result.outputs.eos }, { eosPosition: doc.contentIDs.length, eosID: EOS, sequenceTokens: doc.sequenceIDs.length });
      tensors.push(...integerTensor(`${prefix}_ContentIDs`, 'ContentPosition', doc.contentIDs, 'Actual old EOS-off TargetIDs, copied without lookup or retokenization.'),
        ...integerTensor(`${prefix}_SequenceIDs`, 'DocumentPosition', doc.sequenceIDs, 'Actual content IDs followed by exactly one explicit EOS512.'));
    });
    tensors.push(...integerTensor('ActiveIDs', 'Class', classIDs, 'Restricted active prediction classes, not the full tokenizer vocabulary; public IDs are labels.'));
    const features: number[][] = [];
    let forwardFrames = 0;
    documents.forEach((doc, d) => {
      const saved = tinyTrace(), prefix = d === 0 ? 'forwardA' : 'forwardB';
      const result = forwardTiny({ ...TINY_NUMERIC_DEFAULTS }, doc.sequenceIDs.slice(0, -1), saved);
      forwardFrames += saved.steps.length;
      for (const step of saved.steps) trace.add(`${prefix}_${step.id}`, step.label, step.equation, step.explanation, step.inputs, step.outputs);
      tensors.push(...result.tensors.map(record => ({ ...record, id: `${prefix}_${record.id}`, provenance: `Actual isolated ${prefix} at initial weights; positions restart at zero. ${record.provenance}` })));
      features.push((result.tensors.find(record => record.id === 'Y')!.values as number[]).slice());
    });
    let rngDraws = 0, realUpdates = 0, readoutCalls = 0;
    function draw(rng: number, id: string) {
      const multiplier = 1664525, increment = 1013904223, modulus = 4294967296, highDivisor = 2147483648;
      const product = finite(multiplier * rng, 'LCG product'), sum = finite(product + increment, 'LCG sum');
      const next = sum % modulus, bit = Math.floor(next / highDivisor), order = bit === 0 ? [0, 1] : [1, 0]; rngDraws++;
      trace.add(id, 'Advance the actual future RNG and prefetch an order', 'product=1664525*rng; sum=product+1013904223; next=sum%4294967296; bit=floor(next/2147483648); order=bit0?[0,1]:[1,0]',
        'All integer operands/results are exact below 2^53. This explicit pedagogical LCG is not cryptographic and does not promise independent shuffles.',
        { rng, multiplier, increment, modulus, highDivisor }, { product, sum, next, bit, order0: order[0], order1: order[1] });
      return { rng: next, order };
    }
    function saveState(prefix: string, state: CheckpointState) {
      tensors.push(tensor(`${prefix}_Theta`, [15], ['Parameter'], state.theta, 'Detached actual continuation parameters in TRAINABLE_KEYS order; finite derived values have no raw editor clamp.'),
        tensor(`${prefix}_M`, [15], ['Parameter'], state.m, 'Detached actual first moments, preserving all finite bits including signed zero.'),
        tensor(`${prefix}_V`, [15], ['Parameter'], state.v, 'Detached actual nonnegative second moments; numerical nonnegativity admits signed zero.'),
        ...integerTensor(`${prefix}_Counters`, 'Counter', [state.tAdam, state.completedUpdates], 'Ordered Adam-only tAdam, global completedUpdates; bounded integer value semantics.'));
      const rng = tensor(`${prefix}_RNG`, [1], ['RNGState'], [state.rng], 'Exact uint32 future generator state stored as float64, never overflowed into signed int32.'); rng.precision = 0;
      tensors.push(rng, ...integerTensor(`${prefix}_Order`, 'OrderPosition', state.order, 'Actual independently authoritative current prefetched two-item order.'),
        ...integerTensor(`${prefix}_Position`, 'IteratorField', [state.cursor, state.epoch], 'Ordered cursor,epoch; structural state does not certify relation to completedUpdates.'));
    }
    const prefetched = draw(raw.seed, 'initial_rng');
    const initial = checkpointState({ theta: TRAINABLE_KEYS.map(key => TINY_NUMERIC_DEFAULTS[key as keyof typeof TINY_NUMERIC_DEFAULTS]), m: Array(15).fill(0), v: Array(15).fill(0), tAdam: 0, completedUpdates: 0,
      rng: prefetched.rng, order: prefetched.order, cursor: 0, epoch: 0 }, raw.optimizer, 3);
    saveState('Initial', initial);
    const initialHighBit = Math.floor(initial.rng / 2147483648);
    trace.add('initial_state', 'Detach the common prefetched starting state', 'theta=default U,bias; m=v=positive zeros; tAdam=completedUpdates=cursor=epoch=0; preserve actual prefetched RNG/order',
      'Baseline and interrupted runs each detach this identical actual starting state. Normal history relations hold here and are not decoder authenticity guards.',
      { seed: raw.seed, rng: initial.rng, order0: initial.order[0], order1: initial.order[1] },
      { tAdam: initial.tAdam, completedUpdates: initial.completedUpdates, cursor: initial.cursor, epoch: initial.epoch, normalCountRelation: Number(initial.completedUpdates === 2 * initial.epoch + initial.cursor), normalOrderRelation: Number(initial.order[0] === initialHighBit && initial.order[1] === 1 - initialHighBit) });
    function run(start: CheckpointState, count: number, branch: string) {
      let state = checkpointState(start, raw.optimizer, count);
      const rows: UpdateRow[] = [];
      for (let i = 0; i < count; i++) {
        const prefix = `${branch}_${state.completedUpdates + 1}`, docID = state.order[state.cursor], doc = documents[docID];
        const inputID = doc.sequenceIDs[0], targetID = doc.sequenceIDs[1], targetRow = classIDs.indexOf(targetID), mask = 1, validTargets = 1;
        saveState(`${prefix}_Before`, state);
        trace.add(`${prefix}_select`, 'Select the actual current prefetched sample', 'docID=order[cursor]; inputID=sequence[0]; targetID=sequence[1]; mask=1; N=1',
          'One real current sample, with the known appended EOS target. Neither a prediction nor a fabricated inactive probability selects data.',
          { completedUpdates: state.completedUpdates, rng: state.rng, order0: state.order[0], order1: state.order[1], cursor: state.cursor, epoch: state.epoch },
          { docID, inputID, targetID, targetRow, mask, position: 0, validTargets });
        const result = finiteReadout(features[docID], state.theta, classIDs, trace, prefix); readoutCalls++;
        tensors.push(...result.tensors.map(record => ({ ...record, id: `${prefix}_${record.id}`, provenance: `Actual ${prefix} current readout on saved initial Y, not another encoder forward. ${record.provenance}` })));
        const max = result.max, targetLogit = result.logits[targetRow], probability = result.probabilities[targetRow];
        const gap = finite(max - targetLogit, 'target gap'), nll = finite(gap + result.logS, 'target NLL');
        const weightedNLL = finite(mask * nll, 'masked NLL'), previousSum = 0, lossSum = finite(previousSum + weightedNLL, 'masked loss sum'), meanNLL = finite(lossSum / validTargets, 'mean NLL');
        trace.add(`${prefix}_loss`, 'Score the selected sample BEFORE its update', 'gap=max-targetLogit; nll=gap+logS; weightedNLL=mask*nll; lossSum=0+weightedNLL; meanNLL=lossSum/N',
          'The current genuine distribution supplies all operands. This is one pre-update loss, not a final-theta objective or a monotonic curve.',
          { docID, position: 0, targetID, targetRow, mask, max, targetLogit, logS: result.logS, probability, previousSum, validTargets },
          { gap, nll, weightedNLL, lossSum, meanNLL });
        tensors.push(tensor(`${prefix}_Loss`, [9], ['LossField'], [max, targetLogit, result.logS, probability, gap, nll, weightedNLL, lossSum, meanNLL], 'Actual same-evaluation pre-update loss fields in texts.lossFields order; every mask/add/division is performed.'));
        const gradients = readoutGradients([{ y: features[docID], probabilities: result.probabilities, targetID, mask }], classIDs, trace, `${prefix}_gradient`);
        tensors.push(tensor(`${prefix}_dLogits`, [1, 5], ['PredictionRow', 'ModelRow'], gradients.rowGradients, 'Actual same-evaluation mask*(P-indicator)/N; inactive structural zeros, no fabricated inactive P.'),
          tensor(`${prefix}_dU`, [2, 5], ['D', 'ModelRow'], gradients.dU, 'Actual fixed Y products accumulated from zero in the accepted helper order.'),
          tensor(`${prefix}_db`, [5], ['ModelRow'], gradients.db, 'Actual same-evaluation logit derivatives accumulated from zero.'),
          tensor(`${prefix}_Gradient`, [15], ['Parameter'], gradients.gradient, 'All fifteen analytic current-theta readout-only derivatives in TRAINABLE_KEYS order.'));
        const updated = optimizerUpdate({ theta: state.theta, m: state.m, v: state.v, tAdam: state.tAdam, completedUpdates: state.completedUpdates }, gradients.gradient, config, trace, `${prefix}_optimizer`); realUpdates++;
        const cursorIncrement = state.cursor + 1, wraps = cursorIncrement === 2;
        let rng = state.rng, order = state.order, cursor = cursorIncrement, epoch = state.epoch;
        if (wraps) { cursor = 0; epoch = state.epoch + 1; const next = draw(state.rng, `${prefix}_rng`); rng = next.rng; order = next.order; }
        const nextState = checkpointState({ ...updated, rng, order, cursor, epoch }, raw.optimizer);
        const highBit = Math.floor(rng / 2147483648), normalCount = 2 * epoch + cursor;
        trace.add(`${prefix}_advance`, 'Commit the optimizer and actual iterator transition', 'cursorIncrement=cursor+1; if2: cursor=0,epoch=epoch+1,draw/prefetch now; else keep RNG/order/epoch',
          'The complete next state is published after successful numerical work. Normal history relations are reported, not enforced after a declared faulty recovery.',
          { cursor: state.cursor, epoch: state.epoch, rng: state.rng, order0: state.order[0], order1: state.order[1], completedNew: updated.completedUpdates, tNew: updated.tAdam },
          { cursorIncrement, wraps: Number(wraps), cursor, epoch, rng, order0: order[0], order1: order[1], completedUpdates: nextState.completedUpdates, tAdam: nextState.tAdam, highBit, normalCount,
            normalCountRelation: Number(nextState.completedUpdates === normalCount), normalOrderRelation: Number(order[0] === highBit && order[1] === 1 - highBit) });
        saveState(`${prefix}_After`, nextState);
        rows.push(snapshot({ docID, loss: meanNLL, gradient: gradients.gradient, after: nextState })); state = nextState;
      }
      return snapshot({ state, rows });
    }
    const baseline = run(initial, 3, 'baseline'); saveState('BaselineFinal', baseline.state);
    const prefix = run(initial, raw.split, 'prefix'); saveState('Prefix', prefix.state);
    const encoded = encodeCheckpoint(prefix.state, config, trace);
    const decoded = decodeCheckpoint(encoded.text, config, trace, 3 - raw.split); saveState('Decoded', decoded.state);
    const recovered = checkpointState({ ...decoded.state,
      m: raw.mode === 1 ? Array(15).fill(0) : decoded.state.m, v: raw.mode === 1 ? Array(15).fill(0) : decoded.state.v,
      rng: raw.mode === 2 ? raw.seed : decoded.state.rng, cursor: raw.mode === 3 ? 0 : decoded.state.cursor }, raw.optimizer, 3 - raw.split);
    saveState('Recovered', recovered);
    trace.add('recovery', 'Apply only the declared recovery intervention AFTER valid decode', 'mode0: complete; mode1: m/v=positive zero; mode2: rng=raw seed; mode3: cursor=0',
      'Retain the original checkpoint text and decoded state. The transformed state passes the same structural guard; legal continuation state does not authenticate historical restoration.',
      { mode: raw.mode, seed: raw.seed, decodedRNG: decoded.state.rng, decodedCursor: decoded.state.cursor },
      { resetMoments: Number(raw.mode === 1), resetFutureRNG: Number(raw.mode === 2), resetCursor: Number(raw.mode === 3), rng: recovered.rng, cursor: recovered.cursor,
        epoch: recovered.epoch, tAdam: recovered.tAdam, completedUpdates: recovered.completedUpdates });
    const resumed = run(recovered, 3 - raw.split, 'resume'); saveState('ResumedFinal', resumed.state);
    texts.checkpointJSON = encoded.text; texts.checkpointWords = encoded.stateWords; texts.checkpointConfigWords = encoded.configWords;
    for (const [name, bits] of [['CheckpointBits', encoded.bits], ['DecodedBits', decoded.bits]] as const)
      tensors.push(intRecord(name, [49, 2], ['Word', 'Half'], bits, 'All49 actual big-endian binary64 conversions: four config then theta15,m15,v15; signed int32 high/low halves, no flattened oversized axis.'));
    const roundtrip: number[][] = [[], [], []], final: number[][] = [[], [], []];
    for (let k = 0; k < 15; k++) {
      const inputs: Record<string, number> = { k }, outputs: Record<string, number> = {};
      (['theta', 'm', 'v'] as const).forEach((key, a) => {
        Object.assign(inputs, { [`prefix${key}`]: prefix.state[key][k], [`decoded${key}`]: decoded.state[key][k], [`baseline${key}`]: baseline.state[key][k], [`resumed${key}`]: resumed.state[key][k] });
        const exact = Number(Object.is(prefix.state[key][k], decoded.state[key][k])), equal = Number(Object.is(baseline.state[key][k], resumed.state[key][k]));
        outputs[`roundtrip${key}`] = exact; outputs[`${key}Equal`] = equal; roundtrip[a].push(exact); final[a].push(equal);
      });
      trace.add(`compare_parameter_${k}`, 'Compare actual decoded and final coordinate bits', 'finite float equality=Object.is, including signed zero; compare theta,m,v separately',
        'Every coordinate is compared. Final differences are allowed for declared interventions; unchanged interventions are also legitimate.', inputs, outputs);
    }
    const prefixDiscrete = discrete(prefix.state), decodedDiscrete = discrete(decoded.state), baselineDiscrete = discrete(baseline.state), resumedDiscrete = discrete(resumed.state);
    const roundtripFields: number[] = [], finalFields: number[] = [], fieldInputs: Record<string, number> = {}, fieldOutputs: Record<string, number> = {};
    DISCRETE_FIELDS.forEach((key, i) => {
      Object.assign(fieldInputs, { [`prefix_${key}`]: prefixDiscrete[i], [`decoded_${key}`]: decodedDiscrete[i], [`baseline_${key}`]: baselineDiscrete[i], [`resumed_${key}`]: resumedDiscrete[i] });
      const exact = Number(prefixDiscrete[i] === decodedDiscrete[i]), equal = Number(baselineDiscrete[i] === resumedDiscrete[i]);
      fieldOutputs[`roundtrip_${key}`] = exact; fieldOutputs[`equal_${key}`] = equal; roundtripFields.push(exact); finalFields.push(equal);
    });
    trace.add('compare_fields', 'Compare every discrete continuation field', 'integer fields use exact numeric value equality; order has two separately compared entries',
      'Weights alone cannot certify future RNG, iterator or optimizer-counter restoration. No normal-history relation is substituted for these actual field comparisons.', fieldInputs, fieldOutputs);
    tensors.push(intRecord('RoundtripCoordinatesEqual', [3, 15], ['StateVector', 'Parameter'], roundtrip.flat(), 'Object.is equality for prefix versus decoded theta,m,v, in that vector order.'),
      intRecord('FinalCoordinatesEqual', [3, 15], ['StateVector', 'Parameter'], final.flat(), 'Object.is equality for actual baseline versus resumed final theta,m,v, in that vector order.'),
      ...integerTensor('RoundtripFieldsEqual', 'ContinuationField', roundtripFields, 'Exact numeric equality for prefix versus decoded fields in texts.comparisonFields order.'),
      ...integerTensor('FinalFieldsEqual', 'ContinuationField', finalFields, 'Exact numeric equality for baseline versus resumed fields in texts.comparisonFields order.'));
    const interruptedRows = [...prefix.rows, ...resumed.rows];
    const trajectory = { sampleLoss: [] as number[], gradient: [] as number[], theta: [] as number[], m: [] as number[], v: [] as number[], fields: [] as number[] };
    for (let i = 0; i < 3; i++) {
      const a = baseline.rows[i], b = interruptedRows[i], inputs: Record<string, number> = { baselineSample: a.docID, resumedSample: b.docID, baselineLoss: a.loss, resumedLoss: b.loss };
      const outputs: Record<string, number> = { sampleEqual: Number(a.docID === b.docID), lossEqual: Number(Object.is(a.loss, b.loss)) };
      trajectory.sampleLoss.push(outputs.sampleEqual, outputs.lossEqual);
      for (let k = 0; k < 15; k++) {
        inputs[`baselineGradient${k}`] = a.gradient[k]; inputs[`resumedGradient${k}`] = b.gradient[k];
        const equal = Number(Object.is(a.gradient[k], b.gradient[k])); outputs[`gradient${k}`] = equal; trajectory.gradient.push(equal);
        for (const key of ['theta', 'm', 'v'] as const) {
          inputs[`baseline${key}${k}`] = a.after[key][k]; inputs[`resumed${key}${k}`] = b.after[key][k];
          const coordinateEqual = Number(Object.is(a.after[key][k], b.after[key][k])); outputs[`${key}${k}`] = coordinateEqual; trajectory[key].push(coordinateEqual);
        }
      }
      const da = discrete(a.after), db = discrete(b.after);
      DISCRETE_FIELDS.forEach((key, f) => { inputs[`baseline_${key}`] = da[f]; inputs[`resumed_${key}`] = db[f]; const equal = Number(da[f] === db[f]); outputs[`equal_${key}`] = equal; trajectory.fields.push(equal); });
      trace.add(`compare_update_${i + 1}`, 'Compare corresponding actual update records', 'compare sample, pre-update loss, all15 gradients, all45 post-update coordinates and all7 discrete fields',
        'Corresponding optimizer-update indices are paired across different trace prefixes. Floating equality preserves zero signs; integer fields have value semantics.', inputs, outputs);
    }
    tensors.push(intRecord('TrajectorySampleLossEqual', [3, 2], ['Update', 'Comparison'], trajectory.sampleLoss, 'Per update: actual sample identity, then Object.is pre-update loss equality.'));
    for (const [id, values] of [['Gradient', trajectory.gradient], ['Theta', trajectory.theta], ['M', trajectory.m], ['V', trajectory.v]] as const)
      tensors.push(intRecord(`Trajectory${id}Equal`, [3, 15], ['Update', 'Parameter'], values, 'Object.is comparison of corresponding actual baseline/interrupted update records; no tolerance or display rounding.'));
    tensors.push(intRecord('TrajectoryFieldsEqual', [3, 7], ['Update', 'ContinuationField'], trajectory.fields, 'Per-update exact numeric field comparisons in texts.comparisonFields order.'));
    const all = (entries: number[]) => entries.every(entry => entry === 1);
    const roundtripEqual = Number(all(roundtrip.flat()) && all(roundtripFields)), thetaEqual = Number(all(final[0])), mEqual = Number(all(final[1])), vEqual = Number(all(final[2]));
    const stateEqual = Number(thetaEqual === 1 && mEqual === 1 && vEqual === 1 && all(finalFields)), trajectoryEqual = Number(Object.values(trajectory).every(all));
    trace.add('finish', 'Disclose the actual complete experiment and comparisons', 'realUpdates=3+split+(3-split); full state/trajectory equality reduce every saved flag',
      'No final objective evaluation, extra encoder calls, dropped no-op updates or truncated helper frames. Bit losslessness and same-backend deterministic continuation are separate from external origin/backend guarantees.',
      { tokenizerFrames: documents[0].result.steps.length + documents[1].result.steps.length, forwardFrames, split: raw.split, mode: raw.mode },
      { realUpdates, readoutCalls, rngDraws, roundtripEqual, thetaEqual, mEqual, vEqual, stateEqual, trajectoryEqual, baselineCompleted: baseline.state.completedUpdates, resumedCompleted: resumed.state.completedUpdates });
    if (trace.steps.length > 512) throw new NumericalFault('UNSUPPORTED_SIZE', 'IV53 supports at most 512 complete trace frames.');
    return snapshot(textResult({
      seed: raw.seed, split: raw.split, mode: raw.mode, eta: raw.eta, optimizer: raw.optimizer,
      totalUpdates: 3, realUpdates, baselineUpdates: baseline.rows.length, prefixUpdates: prefix.rows.length, resumeUpdates: resumed.rows.length,
      tokenizerCalls: 2, appendedEOS: 2, fullForwardCalls: 2, readoutCalls, classCount: classIDs.length, trainableParameters: 15, validTargets: 1,
      checkpointSlots: 10, stateWords: encoded.stateWords.length, configWords: encoded.configWords.length, totalWords: encoded.bits.length / 2,
      checkpointCharacters: encoded.text.length, checkpointLimit: MAX_CHECKPOINT_TEXT, encodeFrames: 16, decodeFrames: 16, rngDraws,
      roundtripEqual, thetaEqual, mEqual, vEqual, countersEqual: Number(finalFields[0] === 1 && finalFields[1] === 1), rngEqual: finalFields[2], orderEqual: Number(finalFields[3] === 1 && finalFields[4] === 1),
      cursorEqual: finalFields[5], epochEqual: finalFields[6], stateEqual, trajectoryEqual, baselineCompleted: baseline.state.completedUpdates, resumedCompleted: resumed.state.completedUpdates,
      baselineTAdam: baseline.state.tAdam, resumedTAdam: resumed.state.tAdam, baselineLossBefore3: baseline.rows[2].loss, resumedLossBefore3: interruptedRows[2].loss,
      frames: trace.steps.length, tensorCount: tensors.length, ...tokenizerOutputs,
    }, trace, tensors, texts));
  } catch (error) {
    if (error instanceof NumericalFault) return snapshot(unavailable(error));
    throw error;
  }
}
