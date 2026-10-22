import { finite, NumericalFault, tensor, unavailable, type TensorRecord } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import { EOS, integerTensor, textResult, type TextResult, type TextState } from '../../p09/model/text';
import { TINY_NUMERIC_DEFAULTS, forwardTiny, tinyTrace, type TinyForward, type TinyDistribution } from '../../p10/model/tiny';
import { tokenizePackingDocument } from './packing';
import { TRAINING_DEFAULTS, TRAINABLE_KEYS, trainingState, finiteReadout, readoutGradients, optimizerUpdate, type TrainingState, type TrainingRow, type OptimizerState } from './training';

export const DEFAULT_IV52 = TRAINING_DEFAULTS;
interface TrainingLossRow {
  docID: number; position: number; targetID: number; targetRow: number; mask: number;
  max: number; targetLogit: number; probability: number; gap: number; nll: number; weightedNLL: number; previousSum: number; lossSum: number;
}
interface TrainingForwardRecord { prefix: string; result: TinyForward; frames: number }

export function deriveIV52(state: TextState): TextResult {
  try {
    const raw = trainingState(state);
    const documents = [tokenizePackingDocument(raw.docA, raw.merges, 'docA'), tokenizePackingDocument(raw.docB, raw.merges, 'docB')];
    const trace = tinyTrace(), tensors: TensorRecord[] = [], tokenizerOutputs: Record<string, number> = {};
    const classIDs = documents[0].activeIDs, V = classIDs.length;
    const texts: Record<string, string | string[]> = {
      docA: raw.docA, docB: raw.docB,
      trainingScope: 'Actual readout-only training of ten U weights and five biases. The old embedding, causal attention, RoPE, normalization and 2x3x2 FFN stay fixed at actual defaults. No full Transformer backpropagation is claimed.',
      tokenizerPolicy: 'Two actual IV51 document-helper calls reuse the full old EOS-off IV39 records with fixed corpus abab. Append exactly one explicit EOS per document; no normalization, lookup substitute or retokenization.',
      batchPolicy: 'Batch size 1 selects A; 2 selects A then B. Both raw documents and all four masks validate and both tokenizers run. Each selected document has its own old B=1 forward with positions restarting at zero; no arbitrary packed-mask decoder is claimed.',
      objectivePolicy: 'The first piece is given. Score every selected real shifted target, including EOS, with its requested 0/1 loss mask. Sum mask*NLL in A then B position order and divide once by the total included targets. Unused raw mask slots create no row.',
      gradientPolicy: 'Active logit derivatives are mask*(P-indicator)/N. Inactive five-class slots have structural zero gradients without invented probabilities. Contract all fifteen parameter gradients from the actual saved old Y and probabilities.',
      updatePolicy: raw.optimizer === 0 ? 'One simultaneous SGD update from the same old gradient vector. Unused Adam m/v stay zero and tAdam stays 0; completedUpdates becomes 1.' : 'One simultaneous Adam update from zero moments; tAdam becomes 1. Bias corrections are computed once; epsilon is outside sqrt. Eta 0 may preserve weights while moments and counters change.',
      postPolicy: 'Actual old Y is independent of U/bias. Recompute finite updated affine readout, old directDistribution and factored NLL on that same Y. No second full forward or reuse of readout-dependent cache evidence; no raw bound check or clipping of updated weights.',
      numericCoherence: 'Public helpers validate numeric structure and finite domains, not encoder origin or objective identity. The wrapper supplies actual old Y and same-evaluation probabilities/classes/targets/masks and retains their complete witnesses.',
      lossChangePolicy: 'A real update can increase, decrease or preserve this masked objective. These values are computed from the supplied authored toy data, not a generated learning curve or a monotonicity promise.',
      provenance: 'Authored raw a/b documents, fixed authored tokenizer corpus abab, deterministic old model defaults; no random stream, external corpus, pretrained model or hidden history.',
      modelVocabulary: classIDs.map((id, row) => `compact row ${row}: public ID ${id}`),
    };
    const numeric = Object.fromEntries(Object.keys(TRAINING_DEFAULTS).slice(2).map(key => [key, raw[key as keyof TrainingState] as number]));
    trace.add('setup', 'Declare actual isolated readout-only training', 'two EOS-off tokenizers; one EOS/doc; selected inputs=sequence[:-1]; targets=sequence[1:]; train U[2,5] and bias[5]',
      'All own descriptors precede captured value reads; both string types and every numeric domain precede A then B text semantics. Initial bounds are separate from finite derived weights.',
      numeric, { byteBound: 2, tokenizerCalls: 2, appendedEOS: 2, classCount: V, trainableParameters: 15, fixedEncoder: 1 });
    documents.forEach((doc, d) => {
      const prefix = d === 0 ? 'docA' : 'docB';
      for (const step of doc.result.steps) trace.add(`${prefix}_${step.id}`, step.label, step.equation, step.explanation, step.inputs, step.outputs);
      tensors.push(...doc.result.tensors.map(record => ({ ...record, id: `${prefix}_${record.id}`, provenance: `Actual ${prefix} IV39 call; fixed corpus abab, EOS off. ${record.provenance}` })));
      for (const key of ['corpusBytes', 'byteCount', 'actualMerges', 'tokenCount', 'requestedMerges', 'corpusTokens', 'eos', 'byteBound', 'vocabularyItems', 'corpusEqual', 'equal']) tokenizerOutputs[`${prefix}_${key}`] = doc.result.outputs[key];
      for (const [key, value] of Object.entries(doc.result.texts)) texts[`${prefix}_${key}`] = value;
      trace.add(`${prefix}_append_eos`, `${prefix}: append exactly one EOS`, 'sequenceIDs=[...actual EOS-off TargetIDs,512]',
        'The helper returned these genuine content IDs and this one appended EOS. This frame records that actual append; no second append is performed.',
        { docID: d, contentTokens: doc.contentIDs.length, tokenizerEOS: doc.result.outputs.eos }, { eosPosition: doc.contentIDs.length, eosID: EOS, sequenceTokens: doc.sequenceIDs.length });
      tensors.push(...integerTensor(`${prefix}_ContentIDs`, 'ContentPosition', doc.contentIDs, 'Actual old EOS-off TargetIDs, copied without lookup or retokenization.'),
        ...integerTensor(`${prefix}_SequenceIDs`, 'DocumentPosition', doc.sequenceIDs, 'Actual content IDs followed by exactly one explicit EOS512.'));
    });
    tensors.push(...integerTensor('ActiveIDs', 'Class', classIDs, 'Restricted active prediction classes, not the full tokenizer vocabulary; public IDs are labels.'));
    const selectedRows: { docID: number; position: number; inputID: number; targetID: number; targetRow: number; mask: number }[] = [];
    const countInputs: Record<string, number> = { batchSize: raw.batchSize }, countOutputs: Record<string, number> = {};
    let validTargets = 0;
    for (let d = 0; d < raw.batchSize; d++) {
      const doc = documents[d], masks = d === 0 ? [raw.mA0, raw.mA1] : [raw.mB0, raw.mB1];
      for (let t = 0; t < doc.contentIDs.length; t++) {
        const r = selectedRows.length, inputID = doc.sequenceIDs[t], targetID = doc.sequenceIDs[t + 1], targetRow = classIDs.indexOf(targetID), mask = masks[t];
        if (targetRow < 0) throw new NumericalFault('INVALID_INPUT', 'Every shifted target must be an active model class.');
        selectedRows.push({ docID: d, position: t, inputID, targetID, targetRow, mask });
        Object.assign(countInputs, { [`docID${r}`]: d, [`position${r}`]: t, [`inputID${r}`]: inputID, [`targetID${r}`]: targetID, [`targetRow${r}`]: targetRow, [`mask${r}`]: mask });
        validTargets += mask; countOutputs[`running${r}`] = validTargets;
      }
    }
    if (validTargets === 0) throw new NumericalFault('UNAVAILABLE', 'No selected real target has mask 1; the masked mean is undefined.');
    Object.assign(countOutputs, { predictionRows: selectedRows.length, validTargets });
    trace.add('count', 'Count selected real target masks before neural work', 'N starts at 0; visit selected docs A then B and positions ascending; running_r=previous+mask_r',
      'Both documents were tokenized already. Unselected B and unused mask slots create no neural row or denominator term. N=0 is unavailable before any full forward or update.', countInputs, countOutputs);
    for (const [id, key] of [['RowDocIDs', 'docID'], ['RowPositions', 'position'], ['InputIDs', 'inputID'], ['TargetIDs', 'targetID'], ['TargetRows', 'targetRow'], ['RequestedMask', 'mask']] as const)
      tensors.push(...integerTensor(id, 'PredictionRow', selectedRows.map(row => row[key]), 'Selected real shifted rows in document then ascending position order; no padding or unselected document rows.'));
    const initialTheta = TRAINABLE_KEYS.map(key => numeric[key]);
    const optimizerBefore: OptimizerState = { theta: initialTheta, m: Array(15).fill(0), v: Array(15).fill(0), tAdam: 0, completedUpdates: 0 };
    const parameters = { ...TINY_NUMERIC_DEFAULTS, merges: raw.merges, ...Object.fromEntries(TRAINABLE_KEYS.map((key, k) => [key, initialTheta[k]])) };
    const forwards: TrainingForwardRecord[] = [];
    for (let d = 0; d < raw.batchSize; d++) {
      const saved = tinyTrace(), prefix = d === 0 ? 'forwardA' : 'forwardB';
      const result = forwardTiny(parameters, documents[d].sequenceIDs.slice(0, -1), saved);
      forwards.push({ prefix, result, frames: saved.steps.length });
      for (const step of saved.steps) trace.add(`${prefix}_${step.id}`, step.label, step.equation, step.explanation, step.inputs, step.outputs);
      tensors.push(...result.tensors.map(record => ({ ...record, id: `${prefix}_${record.id}`, provenance: `Actual isolated ${prefix} at initial weights; positions restart at zero. ${record.provenance}` })));
    }
    const gradientRows: TrainingRow[] = [], beforeRows: TrainingLossRow[] = [], afterRows: TrainingLossRow[] = [];
    function lossRow(row: typeof selectedRows[number], distribution: TinyDistribution, previousSum: number, id: string): TrainingLossRow {
      const { docID, position, targetID, targetRow, mask } = row, max = distribution.max;
      const targetLogit = distribution.logits[targetRow], probability = distribution.probabilities[targetRow];
      const gap = finite(max - targetLogit, 'target gap'), nll = finite(gap + distribution.logS, 'target NLL');
      const weightedNLL = finite(mask * nll, 'masked NLL'), lossSum = finite(previousSum + weightedNLL, 'masked loss running sum');
      trace.add(id, `Score document ${docID}, position ${position}`, 'gap=max-targetLogit; nll=gap+logS; weightedNLL=mask*nll; lossSum=previousSum+weightedNLL',
        'Keep even a masked row’s genuine distribution and NLL. Factored finite NLL avoids probability clipping and rounded LSE subtraction; accumulate A then B in position order.',
        { docID, position, targetID, targetRow, mask, max, targetLogit, logS: distribution.logS, probability, previousSum }, { gap, nll, weightedNLL, lossSum });
      return { docID, position, targetID, targetRow, mask, max, targetLogit, probability, gap, nll, weightedNLL, previousSum, lossSum };
    }
    let lossSumBefore = 0;
    selectedRows.forEach(row => {
      const forward = forwards[row.docID].result, y = (forward.tensors.find(record => record.id === 'Y')!.values as number[]).slice(row.position * 2, row.position * 2 + 2);
      const distribution = forward.rows[row.position], loss = lossRow(row, distribution, lossSumBefore, `${forwards[row.docID].prefix}_loss_${row.position}`);
      beforeRows.push(loss); lossSumBefore = loss.lossSum;
      gradientRows.push({ y, probabilities: distribution.probabilities, targetID: row.targetID, mask: row.mask });
    });
    const meanNLLBefore = finite(lossSumBefore / validTargets, 'mean NLL before');
    trace.add('before_mean', 'Reduce the genuine masked objective before the update', 'meanNLLBefore=lossSumBefore/validTargets',
      'One total token denominator, not a mean of document means. Every selected document was fully evaluated even when all its rows have mask zero.',
      { lossSumBefore, validTargets }, { meanNLLBefore });
    const gradients = readoutGradients(gradientRows, classIDs, trace, 'gradient');
    const optimizerAfter = optimizerUpdate(optimizerBefore, gradients.gradient, { eta: raw.eta, optimizer: raw.optimizer, beta1: raw.beta1, beta2: raw.beta2, epsilon: raw.epsilon }, trace, 'optimizer');
    let lossSumAfter = 0, postReadoutRows = 0;
    selectedRows.forEach((row, r) => {
      const prefix = `post${row.docID === 0 ? 'A' : 'B'}_${row.position}`;
      const result = finiteReadout(gradientRows[r].y, optimizerAfter.theta, classIDs, trace, prefix);
      postReadoutRows++;
      tensors.push(...result.tensors.map(record => ({ ...record, id: `${prefix}_${record.id}`, provenance: `Actual ${prefix} updated readout on saved initial Y, not another encoder forward. ${record.provenance}` })));
      const loss = lossRow(row, result, lossSumAfter, `${prefix}_loss`); afterRows.push(loss); lossSumAfter = loss.lossSum;
    });
    const meanNLLAfter = finite(lossSumAfter / validTargets, 'mean NLL after'), lossChange = finite(meanNLLAfter - meanNLLBefore, 'loss change');
    trace.add('after_mean', 'Reduce the genuine masked objective after the update', 'meanNLLAfter=lossSumAfter/validTargets; lossChange=meanNLLAfter-meanNLLBefore',
      'The actual new parameters supply every updated logit. A positive lossChange is a valid result; no decrease is forced.',
      { lossSumAfter, validTargets, meanNLLBefore }, { meanNLLAfter, lossChange });
    const R = selectedRows.length;
    for (const [phase, rows] of [['Before', beforeRows], ['After', afterRows]] as const)
      for (const [suffix, key] of [['Max', 'max'], ['TargetLogits', 'targetLogit'], ['TargetProbability', 'probability'], ['Gap', 'gap'], ['NLL', 'nll'], ['WeightedNLL', 'weightedNLL'], ['LossRunning', 'lossSum']] as const)
        tensors.push(tensor(`${phase}${suffix}`, [R], ['PredictionRow'], rows.map(row => row[key]), 'Actual saved phase-specific target/loss operands and ascending masked reduction; no display rounding.'));
    tensors.push(tensor('dLogits', [R, 5], ['PredictionRow', 'ModelRow'], gradients.rowGradients, 'Active mask*(P-indicator)/N from actual initial distributions; inactive structural zeros, no inactive P.'),
      tensor('dU', [2, 5], ['D', 'ModelRow'], gradients.dU, 'Immediate document/position-ascending sums of actual fixed Y times dLogits.'),
      tensor('db', [5], ['ModelRow'], gradients.db, 'Document/position-ascending sums of actual dLogits, including inactive zeros.'),
      tensor('Gradient', [15], ['Parameter'], gradients.gradient, 'Ordered u00..u04,u10..u14,b0..b4 analytic readout-only gradient.'));
    for (const [phase, state] of [['Before', optimizerBefore], ['After', optimizerAfter]] as const) {
      tensors.push(tensor(`Theta${phase}`, [15], ['Parameter'], state.theta, 'Detached simultaneous optimizer parameters in TRAINABLE_KEYS order.'),
        tensor(`M${phase}`, [15], ['Parameter'], state.m, 'Actual first moments; unused SGD moments are zero.'),
        tensor(`V${phase}`, [15], ['Parameter'], state.v, 'Actual nonnegative second moments; unused SGD moments are zero.'),
        ...integerTensor(`Counters${phase}`, 'Counter', [state.tAdam, state.completedUpdates], 'Ordered Adam-only tAdam, global completedUpdates; no update on an unavailable objective.'));
    }
    tensors.push(tensor('UAfter', [2, 5], ['D', 'ModelRow'], optimizerAfter.theta.slice(0, 10), 'Actual updated finite readout matrix; no raw-editor clamp.'),
      tensor('BiasAfter', [5], ['ModelRow'], optimizerAfter.theta.slice(10), 'Actual updated finite biases; may exceed initial raw bounds.'));
    trace.add('finish', 'Disclose actual calls and state counters', 'fullForwardCalls=batchSize; postReadoutRows=predictionRows; completedUpdates=1',
      'Both complete tokenizer records, every selected full forward and every updated direct distribution are preserved. No hidden cache, fabricated inactive probability, full-model gradient or second full-forward claim.',
      { tokenizerFrames: documents[0].result.steps.length + documents[1].result.steps.length, forwardFrames: forwards.reduce((sum, forward) => sum + forward.frames, 0), predictionRows: R, optimizer: raw.optimizer },
      { tokenizerCalls: 2, appendedEOS: 2, fullForwardCalls: forwards.length, postReadoutRows, validTargets, completedUpdates: optimizerAfter.completedUpdates, tAdam: optimizerAfter.tAdam });
    // Exact loop bound is 441 frames, attained at merges2, two two-byte non-ab documents, N>0.
    if (trace.steps.length > 441) throw new NumericalFault('UNSUPPORTED_SIZE', 'IV52 supports at most 441 complete trace frames.');
    return snapshot(textResult({
      meanNLLBefore, meanNLLAfter, validTargets, completedUpdates: optimizerAfter.completedUpdates,
      lossSumBefore, lossSumAfter, lossChange, merges: raw.merges, batchSize: raw.batchSize, classCount: V, byteBound: 2,
      tokenizerCalls: 2, appendedEOS: 2, fullForwardCalls: forwards.length, postReadoutRows, predictionRows: R,
      trainableParameters: 15, fixedEncoder: 1, tAdam: optimizerAfter.tAdam, frames: trace.steps.length, tensorCount: tensors.length,
      docAContentTokens: documents[0].contentIDs.length, docBContentTokens: documents[1].contentIDs.length, ...tokenizerOutputs,
    }, trace, tensors, texts));
  } catch (error) {
    if (error instanceof NumericalFault) return snapshot(unavailable(error));
    throw error;
  }
}
