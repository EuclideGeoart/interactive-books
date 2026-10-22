import { NumericalFault, tensor, unavailable, type TensorRecord } from '../../../platform/numerics';
import { snapshot } from '../../../platform/trace';
import { EOS, textResult, textTrace, type TextResult, type TextState } from '../../p09/model/text';
import { PACKING_DEFAULTS, PAD, packingState, tokenizePackingDocument } from './packing';

export const DEFAULT_IV51 = PACKING_DEFAULTS;
export function deriveIV51(state: TextState): TextResult {
  try {
    const s = packingState(state);
    const documents = [tokenizePackingDocument(s.docA, s.merges, 'docA'), tokenizePackingDocument(s.docB, s.merges, 'docB')];
    const trace = textTrace(), tensors: TensorRecord[] = [], S = s.blockSize, C = 6 / S;
    const activeIDs = documents[0].activeIDs, sequence = documents.flatMap(doc => doc.sequenceIDs);
    const docIDs = documents.flatMap((doc, d) => doc.sequenceIDs.map(() => d));
    const docPositions = documents.flatMap(doc => doc.sequenceIDs.map((_, i) => i));
    const texts: Record<string, string | string[]> = {
      docA: s.docA, docB: s.docB,
      tokenizerPolicy: 'Two genuine IV39 calls, each with fixed corpus abab, requested merges and EOS off; both complete records are retained under docA_/docB_. No normalization, cropping or retokenization.',
      separatorPolicy: 'Append exactly one explicit EOS512 after each content stream. EOS is a real shifted target and does not itself forbid attention. PAD768 is physical storage only, outside the active classes.',
      contextPolicy: s.isolate === 1 ? 'Isolation: allow only valid causal keys in the same chunk and document; positionID is document-local. Each document first piece is given.' : 'Concatenation: allow valid causal keys in the same chunk, including earlier documents; positionID is chunk-local. Within-chunk EOS to next-document first-piece targets may be included.',
      targetPolicy: 'Five physical pairs i to i+1 are always retained. Cross-chunk, PAD and (when isolated) cross-document pairs are structurally masked; requested masks can only remove rows. targetRow -1 is metadata and is never gathered.',
      paddingPolicy: 'PAD query and key permissions are all false storage policy. No softmax is called; incorrectly querying such a row would meet the old FULLY_MASKED_ROW condition.',
      objectivePolicy: 'Integer packing and boolean permissions only: no neural forward, probabilities, NLL, objective, gradients, optimizer or training is computed. All-zero masks give a valid packing record with validTargets=0; IV52 must separately reject an undefined all-masked mean.',
      provenance: 'Authored toy documents; fixed authored corpus abab. Exact int32 arithmetic and boolean predicates, no random stream or external corpus.',
      modelVocabulary: activeIDs.map((id, row) => `compact row ${row}: public ID ${id}`),
    };
    trace.add('setup', 'Declare the two-document packing policy', 'slots=6; C=6/S; V=3+merges; two EOS-off tokenizers then two explicit EOS markers',
      'Validate all ten own data fields, both string types and all eight numeric domains before docA then docB Unicode/domain semantics. The tokenizer full-byte vocabulary differs from the restricted active classes.',
      { merges: s.merges, blockSize: S, isolate: s.isolate, m0: s.m0, m1: s.m1, m2: s.m2, m3: s.m3, m4: s.m4 },
      { slots: 6, chunks: C, classCount: activeIDs.length, byteBound: 2, tokenizerCalls: 2, EOS, PAD });
    const tokenizerSummary: Record<string, number> = {};
    documents.forEach((doc, d) => {
      const prefix = d === 0 ? 'docA' : 'docB';
      for (const step of doc.result.steps) trace.add(`${prefix}_${step.id}`, step.label, step.equation, step.explanation, step.inputs, step.outputs);
      tensors.push(...doc.result.tensors.map(record => ({ ...record, id: `${prefix}_${record.id}`, provenance: `Actual ${prefix} IV39 call; fixed corpus abab, EOS off. ${record.provenance}` })));
      for (const key of ['corpusBytes', 'byteCount', 'actualMerges', 'tokenCount', 'requestedMerges', 'corpusTokens', 'eos', 'byteBound', 'vocabularyItems', 'corpusEqual', 'equal']) tokenizerSummary[`${prefix}_${key}`] = doc.result.outputs[key];
      for (const [key, value] of Object.entries(doc.result.texts)) texts[`${prefix}_${key}`] = value;
      trace.add(`${prefix}_append_eos`, `${prefix}: append one explicit document separator`, 'sequenceIDs=[...actual EOS-off TargetIDs,512]',
        'The content IDs come from the genuine old tokenizer. Its EOS flag was zero; this separate append creates exactly one separator without retokenizing.',
        { docID: d, contentTokens: doc.contentIDs.length, tokenizerEOS: doc.result.outputs.eos },
        { eosPosition: doc.contentIDs.length, eosID: EOS, sequenceTokens: doc.sequenceIDs.length });
    });
    function save(id: string, shape: number[], axes: string[], values: number[] | boolean[], provenance: string, bool = false) {
      const record = tensor(id, shape, axes, values.map(Number), provenance);
      record.dtype = bool ? 'bool' : 'int32'; record.precision = 0;
      record.values = [...values]; tensors.push(record);
    }
    save('ActiveIDs', [activeIDs.length], ['Class'], activeIDs, 'Restricted prediction-class public IDs; PAD excluded; not the full tokenizer vocabulary.');
    documents.forEach((doc, d) => {
      const prefix = d === 0 ? 'docA' : 'docB';
      save(`${prefix}_ContentIDs`, [doc.contentIDs.length], ['ContentPosition'], doc.contentIDs, 'Actual old EOS-off TargetIDs, copied without lookup or retokenization.');
      save(`${prefix}_SequenceIDs`, [doc.sequenceIDs.length], ['DocumentPosition'], doc.sequenceIDs, 'Actual content IDs followed by exactly one explicit EOS512.');
    });
    const slotColumns: Record<string, number[] | boolean[]> = { SlotIDs: [], SlotGlobalIndices: [], SlotDocIDs: [], SlotDocPositions: [], SlotChunkIDs: [], SlotChunkPositions: [], SlotPositionIDs: [], SlotValid: [] };
    for (let i = 0; i < 6; i++) {
      const valid = i < sequence.length, id = valid ? sequence[i] : PAD, docID = valid ? docIDs[i] : -1, docPosition = valid ? docPositions[i] : -1;
      const chunkID = Math.floor(i / S), chunkPosition = i % S, positionID = valid ? (s.isolate === 1 ? docPosition : chunkPosition) : -1;
      const row = [id, i, docID, docPosition, chunkID, chunkPosition, positionID, valid];
      Object.values(slotColumns).forEach((column, j) => { (column as (number | boolean)[]).push(row[j]); });
      trace.add(`slot_${i}`, `Store physical slot ${i}`, 'chunkID=floor(i/S); chunkPosition=i%S; positionID=valid?(isolate?docPosition:chunkPosition):-1',
        'Copy the complete concatenated document streams in row-major order, then fill only the physical tail with PAD. Document and position sentinels -1 never name a token or a gather row.',
        { globalIndex: i, packedTokens: sequence.length, blockSize: S, isolate: s.isolate },
        { id, docID, docPosition, chunkID, chunkPosition, positionID, valid: Number(valid) });
    }
    for (const [id, values] of Object.entries(slotColumns)) save(id, [C, S], ['Chunk', 'Slot'], values, 'Six physical slots, row-major; actual document/chunk identities and declared position policy.', id === 'SlotValid');
    const col = (id: string) => slotColumns[id] as number[];
    const allowed: boolean[] = []; let allowedCells = 0;
    for (let q = 0; q < 6; q++) {
      const chunkID = col('SlotChunkIDs')[q], queryPosition = col('SlotChunkPositions')[q], queryValid = Number(slotColumns.SlotValid[q]);
      const inputs: Record<string, number> = { globalQuery: q, chunkID, queryPosition, queryID: col('SlotIDs')[q], queryDocID: col('SlotDocIDs')[q], queryValid, isolate: s.isolate };
      const outputs: Record<string, number> = {}; let rowAllowed = 0;
      for (let k = 0; k < S; k++) {
        const globalKey = chunkID * S + k, keyValid = Number(slotColumns.SlotValid[globalKey]);
        const causal = k <= queryPosition, sameDoc = col('SlotDocIDs')[q] === col('SlotDocIDs')[globalKey], isolationGate = s.isolate === 0 || sameDoc;
        const permit = !!queryValid && !!keyValid && causal && isolationGate;
        Object.assign(inputs, { [`key${k}GlobalIndex`]: globalKey, [`key${k}Position`]: k, [`key${k}ID`]: col('SlotIDs')[globalKey], [`key${k}DocID`]: col('SlotDocIDs')[globalKey], [`key${k}Valid`]: keyValid });
        Object.assign(outputs, { [`key${k}Causal`]: Number(causal), [`key${k}SameDoc`]: Number(sameDoc), [`key${k}IsolationGate`]: Number(isolationGate), [`key${k}Allowed`]: Number(permit) });
        allowed.push(permit); rowAllowed += Number(permit);
      }
      allowedCells += rowAllowed; Object.assign(outputs, { rowAllowed, allowedRunning: allowedCells });
      trace.add(`allowed_${q}`, `Save every key gate for global query ${q}`, 'allowed=qValid AND kValid AND (localKey<=localQuery) AND (!isolate OR sameDoc)',
        'One grouped row retains all S local key operands and results, including future, cross-document and PAD failures. Chunk membership is fixed by construction; no key outside this chunk is inspected.', inputs, outputs);
    }
    save('Allowed', [C, S, S], ['Chunk', 'Query', 'Key'], allowed, 'Actual conjunction of both validity flags, local causality and the declared document gate. No attention probabilities computed.', true);
    const alignment: Record<string, number[] | boolean[]> = {
      InputIDs: [], TargetIDs: [], InputDocIDs: [], TargetDocIDs: [], InputDocPositions: [], TargetDocPositions: [], InputChunkIDs: [], TargetChunkIDs: [], InputChunkPositions: [], TargetChunkPositions: [], InputPositionIDs: [], TargetPositionIDs: [],
      RequestedMask: [], InputValid: [], TargetValid: [], SameChunk: [], SameDoc: [], IsolationGate: [], StructuralMask: [], EffectiveMask: [], TargetRows: [], ValidTargetsRunning: [],
    };
    let validTargets = 0;
    for (let i = 0; i < 5; i++) {
      const inputs: Record<string, number> = { row: i, inputGlobalIndex: i, targetGlobalIndex: i + 1, isolate: s.isolate, requestedMask: s[`m${i}` as 'm0' | 'm1' | 'm2' | 'm3' | 'm4'] };
      for (const [name, slot] of [['ID', 'SlotIDs'], ['DocID', 'SlotDocIDs'], ['DocPosition', 'SlotDocPositions'], ['ChunkID', 'SlotChunkIDs'], ['ChunkPosition', 'SlotChunkPositions'], ['PositionID', 'SlotPositionIDs']] as const) {
        inputs[`input${name}`] = col(slot)[i]; inputs[`target${name}`] = col(slot)[i + 1];
      }
      const inputValid = Number(slotColumns.SlotValid[i]), targetValid = Number(slotColumns.SlotValid[i + 1]);
      const sameChunk = Number(inputs.inputChunkID === inputs.targetChunkID), sameDoc = Number(inputs.inputDocID === inputs.targetDocID), isolationGate = Number(s.isolate === 0 || !!sameDoc);
      const structuralMask = inputValid * targetValid * sameChunk * isolationGate, effectiveMask = inputs.requestedMask * structuralMask;
      const targetRow = targetValid ? activeIDs.indexOf(inputs.targetID) : -1; validTargets += effectiveMask;
      const outputs = { inputValid, targetValid, sameChunk, sameDoc, isolationGate, structuralMask, effectiveMask, targetRow, validTargetsRunning: validTargets };
      for (const name of ['ID', 'DocID', 'DocPosition', 'ChunkID', 'ChunkPosition', 'PositionID']) {
        (alignment[`Input${name}s`] as number[]).push(inputs[`input${name}`]); (alignment[`Target${name}s`] as number[]).push(inputs[`target${name}`]);
      }
      (alignment.RequestedMask as number[]).push(inputs.requestedMask);
      for (const [name, value] of Object.entries(outputs)) {
        const key = name === 'targetRow' ? 'TargetRows' : `${name[0].toUpperCase()}${name.slice(1)}`;
        (alignment[key] as (number | boolean)[]).push(['targetRow', 'validTargetsRunning'].includes(name) ? value : !!value);
      }
      trace.add(`alignment_${i}`, `Align physical input ${i} with target ${i + 1}`, 'structural=inputValid*targetValid*sameChunk*isolationGate; effective=requestedMask*structural; running+=effective',
        'Keep the actual outside-chunk or cross-document target ID visible even when excluded. EOS can be a real target. PAD has targetRow -1 metadata, never a gather. Requested masks cannot restore a structurally excluded pair.', inputs, outputs);
    }
    for (const [id, values] of Object.entries(alignment)) save(id, [5], ['PredictionRow'], values, 'All five physical shifted pairs, including excluded rows; copied saved operands and exact gate products.', !['InputIDs', 'TargetIDs', 'InputDocIDs', 'TargetDocIDs', 'InputDocPositions', 'TargetDocPositions', 'InputChunkIDs', 'TargetChunkIDs', 'InputChunkPositions', 'TargetChunkPositions', 'InputPositionIDs', 'TargetPositionIDs', 'RequestedMask', 'TargetRows', 'ValidTargetsRunning'].includes(id));
    trace.add('counts', 'Finish the actual ascending-order integer reductions', 'packedTokens=len(Asequence)+len(Bsequence); paddingSlots=6-packedTokens; allowedCells=sum(Allowed); validTargets=sum(EffectiveMask)',
      'Both sums accumulate actual saved cell/row results in row-major or ascending prediction-row order. validTargets is a metadata count, not a computed objective.',
      { docASequenceTokens: documents[0].sequenceIDs.length, docBSequenceTokens: documents[1].sequenceIDs.length, physicalSlots: 6, predictionRows: 5 },
      { packedTokens: sequence.length, paddingSlots: 6 - sequence.length, allowedCells, validTargets });
    trace.add('finish', 'Retain every old record and disclose the computation boundary', 'tokenizerCalls=2; appendedEOS=2; neuralCalls=0; objectiveComputed=0',
      'All tensors and six-field steps from both actual old tokenizers remain inspectable with unique scopes; no issuance history, hidden state, prediction or training claim exists.',
      { tokenizerFrames: documents[0].result.steps.length + documents[1].result.steps.length, tokenizerTensors: documents[0].result.tensors.length + documents[1].result.tensors.length },
      { tokenizerCalls: 2, appendedEOS: 2, neuralCalls: 0, objectiveComputed: 0 });
    return snapshot(textResult({
      packedTokens: sequence.length, paddingSlots: 6 - sequence.length, allowedCells, validTargets,
      merges: s.merges, blockSize: S, isolate: s.isolate, chunks: C, classCount: activeIDs.length, byteBound: 2, physicalSlots: 6, predictionRows: 5,
      tokenizerCalls: 2, appendedEOS: 2, neuralCalls: 0, objectiveComputed: 0,
      docAContentTokens: documents[0].contentIDs.length, docBContentTokens: documents[1].contentIDs.length,
      frames: trace.steps.length, tensorCount: tensors.length, ...tokenizerSummary,
    }, trace, tensors, texts));
  } catch (error) {
    if (error instanceof NumericalFault) return snapshot(unavailable(error));
    throw error;
  }
}
