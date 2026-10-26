// SOURCE ONLY — UNRUN. Independent authority processes execute only after owner clearance.
import { expect } from 'vitest';
import { transport } from '../p13/float_support';
import { spawnSync } from 'node:child_process';
import type { NumericalResult } from '../../../src/platform/numerics';
import f34 from '../../../fixtures/p08/iv34.json';
import f35 from '../../../fixtures/p08/iv35.json';
import f36 from '../../../fixtures/p08/iv36.json';
import { DEFAULT_IV34, deriveIV34 } from '../../../src/parts/p08/model/iv34';
import { DEFAULT_IV35, deriveIV35 } from '../../../src/parts/p08/model/iv35';
import { DEFAULT_IV36, deriveIV36 } from '../../../src/parts/p08/model/iv36';

export type State = Record<string, number>;
export type Defined = Extract<NumericalResult, { status: 'defined' }>;
export type Bound = { value: string; error: string };
export const entries = [
  { chapter: 34, defaults: DEFAULT_IV34, derive: deriveIV34, fixture: f34 },
  { chapter: 35, defaults: DEFAULT_IV35, derive: deriveIV35, fixture: f35 },
  { chapter: 36, defaults: DEFAULT_IV36, derive: deriveIV36, fixture: f36 },
];
export function defined(derive: (s: State) => NumericalResult, state: State): Defined {
  const r = derive(state); expect(r.status).toBe('defined');
  if (r.status !== 'defined') throw new Error(r.reason);
  return r;
}
export function values(result: Defined, id: string): number[] {
  const t = result.tensors.find(t => t.id === id); expect(t, id).toBeDefined();
  return t!.values as number[];
}
export function unavailable(result: NumericalResult, code?: string) {
  expect(result.status).toBe('unavailable');
  if (result.status !== 'unavailable') throw new Error('Partial defined output for invalid state');
  expect(Object.keys(result)).toEqual(['status', 'code', 'reason']);
  expect(typeof result.code).toBe('string');
  if (code) expect(result.code).toBe(code);
  expect(typeof result.reason).toBe('string'); expect(result.reason.length).toBeGreaterThan(0);
}
export function numeric(result: any) {
  return { outputs: result.outputs,
    steps: result.steps.map((s: any) => ({ id: s.id, inputs: s.inputs, outputs: s.outputs })),
    tensors: result.tensors.map((t: any) => ({ id: t.id, shape: t.shape, axes: t.axes, dtype: t.dtype, values: t.values, precision: t.precision })) };
}
export function authority(chapter: number, state: State): any {
  const run = spawnSync(process.env.BOOK_PYTHON || 'python3', ['-E', `oracle/p08/iv${chapter}_decimal.py`, transport(state)], { encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 });
  expect(run.error).toBeUndefined(); expect(run.status, run.stderr).toBe(0);
  return JSON.parse(run.stdout);
}
function probability(root: any, path: string) {
  if (/^outputs\.(left|right)_(p\d+|row_0_\d_p\d)$/.test(path)) return true;
  const st = path.match(/^steps\.(\d+)\.(inputs|outputs)\.p\d$/);
  if (st) return /^(left|right)_(row_|mix_)/.test(root.steps[Number(st[1])].id);
  const t = path.match(/^tensors\.(\d+)\.values\.\d+$/);
  return !!t && /^(Left|Right)probabilities$/.test(root.tensors[Number(t[1])].id);
}
export function radius(expected: Bound): number {
  const center = Number(expected.value), enclosure = Number(expected.error);
  // Decimal-string -> binary64 center conversion adds <=1ulp; no absolute floor.
  return enclosure === 0 ? 0 : enclosure + 2 * Number.EPSILON * Math.abs(center);
}
export function compare(actual: any, expected: any, root = expected, path = ''): void {
  if (expected && typeof expected === 'object' && Object.keys(expected).join(',') === 'value,error') {
    const center = Number(expected.value), budget = radius(expected);
    expect(typeof actual, path).toBe('number'); expect(Number.isFinite(actual), path).toBe(true);
    expect(Number.isFinite(center) && Number.isFinite(budget) && budget >= 0, path).toBe(true);
    if (budget === 0) { expect(actual === center, path).toBe(true); return; } // Mathematical singleton; WORD copies are checked separately.
    const relative = center !== 0 && (probability(root, path) || Math.abs(center) < 1e-10 && budget < Math.abs(center) * 1e-4);
    if (relative) {
      expect(actual !== 0 && Math.sign(actual) === Math.sign(center), path).toBe(true);
      expect(Math.abs((actual - center) / center), path).toBeLessThanOrEqual(budget / Math.abs(center));
    } else expect(Math.abs(actual - center), path).toBeLessThanOrEqual(budget);
    return;
  }
  if (expected === null || typeof expected !== 'object') {
    if (typeof expected === 'number') expect(actual === expected, path).toBe(true);
    else expect(actual, path).toBe(expected);
    return;
  }
  expect(actual !== null && typeof actual === 'object', path).toBe(true);
  expect(Array.isArray(actual), path).toBe(Array.isArray(expected));
  expect(Object.keys(actual), path).toEqual(Object.keys(expected));
  for (const key of Object.keys(expected)) compare(actual[key], expected[key], root, path ? `${path}.${key}` : key);
}
export function oracleContract(chapter: number, state: State, result: Defined) {
  const expected = authority(chapter, state); expect(expected.status).toBe('defined');
  compare(numeric(result), numeric(expected)); return expected;
}
const childTensors: [string, number[], string[], string][] = [
  ['X', [1,3,2], ['B','T','D'], 'float64'], ['WQ', [2,2], ['D','Dk'], 'float64'], ['WK', [2,2], ['D','Dk'], 'float64'], ['WV', [2,2], ['D','Dv'], 'float64'],
  ['Q', [1,3,2], ['B','T','Dk'], 'float64'], ['K', [1,3,2], ['B','T','Dk'], 'float64'], ['V', [1,3,2], ['B','T','Dv'], 'float64'],
  ['raw', [1,3,3], ['B','Query','Key'], 'float64'], ['scores', [1,3,3], ['B','Query','Key'], 'float64'], ['allowed', [1,3,3], ['B','Query','Key'], 'bool'],
  ['logits', [1,3,3], ['B','Query','Key'], 'float64'], ['probabilities', [1,3,3], ['B','Query','Key'], 'float64'], ['O', [1,3,2], ['B','Query','Dv'], 'float64'],
];
export function schema(chapter: number, state: State, r: Defined) {
  expect(Object.keys(r)).toEqual(['status', 'outputs', 'steps', 'tensors']);
  const inventory: [string, number[], string[], string][] = chapter === 34 ? [
    ['RawX',[1,3,2],['B','T','D'],'float64'], ['SlotSignals',[1,3,2],['B','T','D'],'float64'], ['Permutation',[3],['NewSlot'],'int32'],
    ...['Left','Right'].flatMap(prefix => childTensors.map(([id,shape,axes,dtype]) => [prefix+id,shape,axes,dtype] as [string,number[],string[],string])),
    ['Expected',[1,3,2],['B','T','D'],'float64'], ['Difference',[1,3,2],['B','T','D'],'float64'],
  ] : chapter === 35 ? [
    ['X',[3,4],['T','D'],'float64'], ['LearnedTable',[4,4],['Position','D'],'float64'], ['Positions',[3],['T'],'int32'], ['PE',[3,4],['T','D'],'float64'], ['Y',[3,4],['T','D'],'float64'],
  ] : [
    ...['Q','K','RotatedQ','RotatedK','RelativeK'].map(id => [id,[state.D],['Feature'],'float64'] as [string,number[],string[],string]),
    ['Frequencies',[state.D/2],['Pair'],'float64'], ['Angles',[3,state.D/2],['Route','Pair'],'float64'],
  ];
  expect(r.tensors.map(t => [t.id,t.shape,t.axes,t.dtype])).toEqual(inventory);
  expect(r.steps.length).toBe(chapter === 34 ? 93 : chapter === 35 ? state.kind === 1 ? 19 : 25 : state.D === 4 ? 14 : 8);
  expect(r.steps.length).toBeLessThanOrEqual(512); expect(new Set(r.steps.map(s => s.id)).size).toBe(r.steps.length);
  expect(r.steps[0].id).toBe('setup'); expect(r.steps[0].inputs).toEqual(state);
  expect(Object.keys(r.steps[0].inputs)).toEqual(Object.keys(entries.find(e => e.chapter === chapter)!.defaults));
  for (const t of r.tensors) {
    expect(Object.keys(t)).toEqual(['id','shape','axes','dtype','values','provenance','precision']); expect(t.precision).toBe(8);
    expect(new Set(t.axes).size).toBe(t.axes.length); expect(t.values).toHaveLength(t.shape.reduce((a,b) => a*b,1)); expect(typeof t.provenance).toBe('string'); expect(t.provenance.length).toBeGreaterThan(0);
    for (let i=0;i<t.values.length;i++) { expect(Object.hasOwn(t.values,i)).toBe(true); expect(t.dtype === 'bool' ? typeof t.values[i] === 'boolean' : typeof t.values[i] === 'number' && Number.isFinite(t.values[i])).toBe(true); }
    if (t.dtype === 'int32') expect(t.values.every(v => typeof v === 'number' && Number.isInteger(v))).toBe(true);
  }
  for (const s of r.steps) {
    expect(Object.keys(s)).toEqual(['id','label','equation','explanation','inputs','outputs']);
    for (const prose of [s.label,s.equation,s.explanation]) { expect(typeof prose).toBe('string'); expect(prose.length).toBeGreaterThan(0); }
    for (const v of [...Object.values(s.inputs),...Object.values(s.outputs)]) expect(Number.isFinite(v)).toBe(true);
    for (const [key,v] of Object.entries(s.outputs)) expect(r.outputs[`${s.id}_${key}`] === v).toBe(true);
  }
  for (const key of Object.keys(state).filter(key=>/^(x|l|q|k|wq|wk|wv)\d/.test(key))) expect(r.steps[0].inputs[key]).toBe(state[key]);
  const raw = chapter === 34 ? [['RawX',Array.from({length:6},(_,i)=>`x0${Math.floor(i/2)}${i%2}`)]]
    : chapter === 35 ? [['X',Array.from({length:12},(_,i)=>`x${Math.floor(i/4)}${i%4}`)],['LearnedTable',Array.from({length:16},(_,i)=>`l${Math.floor(i/4)}${i%4}`)]]
    : [['Q',Array.from({length:state.D},(_,i)=>`q${i}`)],['K',Array.from({length:state.D},(_,i)=>`k${i}`)]];
  for (const [id,keys] of raw as [string,string[]][]) keys.forEach((key,i) => {
    expect(r.steps[0].inputs[key]).toBe(state[key]); expect(values(r,id)[i]).toBe(state[key]);
  });
  if (chapter === 35) for (let t=0;t<3;t++) for (let d=0;d<4;d++) {
    const i=4*t+d, add=r.steps.find(s=>s.id===`add_${t}_${d}`)!;
    expect(add.inputs.token).toBe(values(r,'X')[i]); expect(add.inputs.position).toBe(values(r,'PE')[i]);
    expect(add.outputs.value).toBe(values(r,'Y')[i]); expect(r.outputs[`y${t}${d}`]).toBe(add.outputs.value); expect(r.outputs[`pe${t}${d}`]).toBe(add.inputs.position);
    if (state.kind===0) {
      const lookup=r.steps.find(s=>s.id===`lookup_${t}_${d}`)!;
      expect(lookup.inputs.source).toBe(values(r,'LearnedTable')[4*state[`p${t}`]+d]);
      expect(lookup.outputs.value).toBe(lookup.inputs.source); expect(values(r,'PE')[i]).toBe(lookup.outputs.value);
    }
  }
  const first = chapter === 34 ? ['maxAbsDifference','difference00','difference01','difference10'] : chapter === 35 ? ['y00','y01','y02','y03'] : ['dot','relativeDot','score','difference'];
  expect(Object.keys(r.outputs).slice(0,4)).toEqual(first);
}
export function boundaries(chapter: number, defaults: State, derive: (s: State) => NumericalResult) {
  for (const key of Object.keys(defaults)) {
    for (const bad of [NaN, Infinity, -Infinity, true, '1', null, undefined]) unavailable(derive({ ...defaults, [key]: bad } as State),'NONFINITE');
    const missing: State = { ...defaults }; delete missing[key]; unavailable(derive(missing),'INVALID_INPUT');
    const [lo,hi] = key === 'permutation' ? [0,5] : ['kind','signal'].includes(key) ? [0,1] : key === 'base' ? [1,10000] : key === 'D' ? [2,4] : /^(p[012]|m|n)$/.test(key) ? [0,8] : chapter === 34 ? [-2,2] : [-4,4];
    for (const bad of [lo-0.25,hi+0.25]) unavailable(derive({ ...defaults,[key]:bad }),'INVALID_INPUT');
    if (['permutation','signal','kind','D','p0','p1','p2','m','n'].includes(key)) unavailable(derive({ ...defaults,[key]:lo+0.5 }),'INVALID_INPUT');
  }
  for (const bad of [null,[],new Date(),Object.create(defaults),{...defaults,extra:0},{...defaults,[Symbol('extra')]:0}]) unavailable(derive(bad as State),'INVALID_INPUT');
  const nullProto = Object.assign(Object.create(null), defaults);
  expect(derive(nullProto)).toEqual(derive(defaults));
  const reversed = Object.fromEntries(Object.entries(defaults).reverse()); expect(derive(reversed)).toEqual(derive(defaults));
  const state = { ...defaults }, saved = defined(derive,state), json = JSON.stringify(saved);
  state[Object.keys(state).at(-1)!] = -1; derive(state); expect(JSON.stringify(saved)).toBe(json);
  const arrays = saved.tensors.flatMap(t => [t.shape,t.axes,t.values]); expect(new Set(arrays).size).toBe(arrays.length);
}
export function equalNumbers(actual: readonly number[], expected: readonly number[]) {
  expect(actual.length).toBe(expected.length);
  actual.forEach((value,i) => expect(value === expected[i],`literal coordinate${i}`).toBe(true));
}
