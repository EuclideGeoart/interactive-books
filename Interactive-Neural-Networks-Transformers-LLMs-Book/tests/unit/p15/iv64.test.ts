// Manual signed worksheets and actual-source inventories; ALL imports/calls/assertions UNRUN.
import { expect, it } from 'vitest';
import { DEFAULT_IV64, deriveIV64 } from '../../../src/parts/p15/model/iv64';
import { evaluateSystems, systemsState, systemsTrace } from '../../../src/parts/p15/model/systems';
import { createToyWork } from '../../../src/parts/p15/model/timing-work';
import type { DefinedTextResult } from '../../../src/parts/p09/model/text';

function root(state: unknown = DEFAULT_IV64): DefinedTextResult {
  const result = deriveIV64(state); if (result.status !== 'defined') throw Error(result.reason); return result;
}
function values(record: DefinedTextResult, suffix: string): number[] {
  const tensor = record.tensors.find(value => value.id === `systems_${suffix}`);
  if (!tensor) throw Error(`Missing actual saved tensor ${suffix}.`); return tensor.values as number[];
}
it('matches the complete signed default resource worksheet and exact small public inventory — UNRUN', () => {
  const actual = root();
  const expected = { d: 2, J: 2, groupWidth: 2, parameters: 256, weightBytes: 512, metadataBytes: 0,
    prefillKBytes: 24, prefillVBytes: 24, prefillCacheBytes: 48,
    finalKBytes: 40, finalVBytes: 40, finalCacheBytes: 80, cacheGrowthBytes: 16,
    prefillDenseCells: 36, prefillAllowedCells: 24, appendScoreCells: 36, baseMACPerToken: 256,
    prefillMAC: 912, appendMAC: 656, totalMAC: 1568, matrixFLOPs: 3136,
    prefillScratchBytes: 576, prefillAccountedBytes: 1136, finalScratchBytes: 224, finalAccountedBytes: 816,
    finalHistory: 5, selectedOutputsWithoutEOS: 3, oneRowChecksum: 3, threeRowChecksum: 12, frames: 79, tensorCount: 33 };
  for (const [key, value] of Object.entries(expected)) expect(actual.outputs[key]).toBe(value);
  expect(actual.steps).toHaveLength(79); expect(actual.tensors).toHaveLength(33);
  expect(actual.tensors.reduce((count, tensor) => count + tensor.values.length, 0)).toBe(432);
  expect(Object.keys(actual.outputs)).toHaveLength(358); expect(Object.keys(actual.texts)).toHaveLength(29);
  expect(values(actual, 'ParameterLedger')).toEqual([4,4,16,16,4,2,8,24,4,2,8,32,4,4,16,48,4,8,32,80,8,4,32,112]);
  expect(values(actual, 'AppendRows')).toEqual([1,4,16,320,32,32,64,208,784,16,320,2,5,20,336,40,40,80,224,816,36,656]);
  expect(actual.texts.timingStatus).toBe('NOT_MEASURED');
});
it('computes zero append work without an invented append row, and distinguishes final selection from final forward — UNRUN', () => {
  const noAppend = root({ ...DEFAULT_IV64, D: -0 });
  expect(noAppend.outputs.appendScoreCells === 0).toBe(true); expect(noAppend.outputs.appendMAC === 0).toBe(true);
  expect(noAppend.outputs.finalCacheBytes).toBe(48); expect(noAppend.outputs.finalScratchBytes).toBe(576);
  expect(noAppend.outputs.finalHistory).toBe(3); expect(noAppend.outputs.selectedOutputsWithoutEOS).toBe(1);
  expect(noAppend.tensors.some(tensor => tensor.id === 'systems_AppendRows')).toBe(false);
  expect(noAppend.steps.some(step => /^systems_append_\d+$/.test(step.id))).toBe(false);
  expect(noAppend.texts.appendAbsence).toContain('D=0'); expect(noAppend.steps).toHaveLength(73);
  expect(noAppend.tensors).toHaveLength(32); expect(Object.keys(noAppend.outputs)).toHaveLength(282);
  expect(noAppend.tensors.reduce((count, tensor) => count + tensor.values.length, 0)).toBe(364);
  const extraForward = root({ ...DEFAULT_IV64, D: 3 });
  expect(extraForward.outputs.totalMAC).toBe(1920); expect(extraForward.outputs.totalMAC - root().outputs.totalMAC).toBe(352);
  expect(extraForward.outputs.finalCacheBytes).toBe(96); expect(extraForward.outputs.finalHistory).toBe(6);
});
it('batches work/cache/scratch while sharing weights, and changes KV groups without reducing query score paths — UNRUN', () => {
  const one = root(), two = root({ ...DEFAULT_IV64, B: 2 }), mha = root({ ...DEFAULT_IV64, Hkv: 2 });
  expect(two.outputs.weightBytes).toBe(512); expect(two.outputs.totalMAC).toBe(3136);
  expect(two.outputs.finalCacheBytes).toBe(160); expect(two.outputs.prefillScratchBytes).toBe(1152);
  expect(mha.outputs.J).toBe(4); expect(mha.outputs.parameters).toBe(288); expect(mha.outputs.weightBytes).toBe(576);
  expect(mha.outputs.finalCacheBytes).toBe(160); expect(mha.outputs.totalMAC).toBe(1728);
  expect(mha.outputs.prefillDenseCells).toBe(one.outputs.prefillDenseCells);
  expect(values(one, 'HeadToGroup')).toEqual([0, 0]); expect(values(mha, 'HeadToGroup')).toEqual([0, 1]);
});
it('logical byte choices do not alter MACs or the actual binary64 toy computation — UNRUN', () => {
  const ordinary = root(), narrow = root({ ...DEFAULT_IV64, weightBits: 8, kvBits: 8 });
  expect(narrow.outputs.weightBytes).toBe(256); expect(narrow.outputs.prefillCacheBytes).toBe(24);
  expect(narrow.outputs.finalCacheBytes).toBe(40); expect(narrow.outputs.totalMAC).toBe(1568);
  expect(narrow.outputs.prefillScratchBytes).toBe(576);
  expect(narrow.tensors.filter(tensor => tensor.id.startsWith('systems_toy'))).toEqual(ordinary.tensors.filter(tensor => tensor.id.startsWith('systems_toy')));
  expect(narrow.texts.representationPolicy).toContain('No packing');
});
it('matches simultaneous hand upper bounds without allocating a hypothetical neural model — UNRUN', () => {
  const actual = root({ B:4,L:4,T:16,D:8,M:16,Hq:4,Hkv:4,F:32,V:32,weightBits:32,kvBits:32 });
  for (const [key, value] of Object.entries({ parameters:8704,weightBytes:34816,baseMACPerToken:8704,prefillDenseCells:16384,
    appendScoreCells:10496,prefillMAC:688128,appendMAC:362496,totalMAC:1050624,matrixFLOPs:2101248,
    prefillCacheBytes:32768,finalCacheBytes:49152,cacheGrowthBytes:2048,prefillScratchBytes:69632,
    prefillAccountedBytes:137216,finalScratchBytes:5376,finalAccountedBytes:89344 })) expect(actual.outputs[key]).toBe(value);
  expect(actual.steps).toHaveLength(112); expect(Object.keys(actual.outputs)).toHaveLength(614);
  expect(actual.tensors.reduce((count, tensor) => count + tensor.values.length, 0)).toBe(677);
  for (const tensor of actual.tensors) {
    expect(tensor.values.length).toBeLessThanOrEqual(144);
    expect(tensor.shape.every(dimension => dimension > 0 && dimension <= 64)).toBe(true);
    if (!tensor.id.startsWith('systems_toy')) expect(tensor.values.every(Number.isSafeInteger)).toBe(true);
  }
});
it('copies all actual factory WORD evidence, and exposes a complete helper collector without finish — UNRUN', () => {
  const trace = systemsTrace(), helper = evaluateSystems(DEFAULT_IV64, trace, 'Copy');
  expect(Object.keys(helper)).toEqual(['state', 'summary', 'tensors', 'texts']); expect(trace.steps).toHaveLength(78);
  expect(trace.steps.some(step => step.id === 'finish')).toBe(false);
  for (const rows of [1, 3]) {
    const actualWork = createToyWork(rows); actualWork.run(); const saved = actualWork.inspect();
    const fields = { X:saved.X,W1:saved.W1,W2:saved.W2,Affine1:saved.affine1,HiddenLinear:saved.hiddenLinear,
      Hidden:saved.hidden,Affine2:saved.affine2,Y:saved.Y,ChecksumFolds:saved.checksumFolds,Checksum:[saved.checksum] };
    for (const [suffix, expected] of Object.entries(fields)) {
      const tensor = helper.tensors.find(tensor => tensor.id === `Copy_toy${rows}_${suffix}`);
      expect(tensor).toBeDefined(); expect(tensor!.precision).toBe(8);
      expect(tensor!.values.length).toBe(expected.length);
      expected.forEach((word, index) => expect(Object.is(tensor!.values[index], word)).toBe(true));
    }
  }
  expect(Object.isFrozen(helper)).toBe(true); expect(Object.isFrozen(helper.tensors[0].values)).toBe(true);
});
it('preserves the signed sharing-check order after all individual domains — UNRUN', () => {
  for (const [changes, reason] of [
    [{M:3,Hq:2,Hkv:3},'M must be divisible by Hq.'],
    [{M:4,Hq:2,Hkv:3},'Hkv must be no greater than Hq.'],
    [{M:6,Hq:3,Hkv:2},'Hq must be divisible by Hkv.'],
  ] as const) expect(() => systemsState({ ...DEFAULT_IV64, ...changes })).toThrow(reason);
});
