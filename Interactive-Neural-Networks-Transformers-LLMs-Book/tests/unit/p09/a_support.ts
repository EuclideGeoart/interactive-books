// SOURCE ONLY — UNRUN. Nothing here authorizes executing Python or importing models now.
import { expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import type { TextState, TextResult, DefinedTextResult } from '../../../src/parts/p09/model/text';
import { DEFAULT_IV37, deriveIV37 } from '../../../src/parts/p09/model/iv37';
import { DEFAULT_IV38, deriveIV38 } from '../../../src/parts/p09/model/iv38';
import f37 from '../../../fixtures/p09/iv37.json';
import f38 from '../../../fixtures/p09/iv38.json';

export type State = TextState;
export type Defined = DefinedTextResult;
export const entries = [
  { chapter: 37, defaults: DEFAULT_IV37, derive: deriveIV37, fixture: f37 },
  { chapter: 38, defaults: DEFAULT_IV38, derive: deriveIV38, fixture: f38 },
];
export function defined(derive: (s: State) => TextResult, state: State): Defined {
  const result = derive(state); expect(result.status).toBe('defined');
  if (result.status !== 'defined') throw new Error(result.reason);
  return result;
}
export function values(result: Defined, identifier: string): number[] {
  return (result.tensors.find(t => t.id === identifier)?.values ?? []) as number[];
}
export function unavailable(result: any, code?: string): void {
  expect(Object.keys(result)).toEqual(['status','code','reason']);
  expect(result.status).toBe('unavailable');
  if (code) expect(result.code).toBe(code);
  expect(typeof result.reason).toBe('string'); expect(result.reason.length).toBeGreaterThan(0);
}
// Integer equality has no floating tolerance. Order, own keys and dense storage matter.
export function exact(actual: any, expected: any, path = 'root'): void {
  if (expected === null || typeof expected !== 'object') {
    if (typeof expected === 'number') {
      expect(typeof actual, path).toBe('number'); expect(Number.isInteger(actual), path).toBe(true);
      expect(actual === expected, path).toBe(true);
    } else expect(actual, path).toBe(expected);
    return;
  }
  expect(actual !== null && typeof actual === 'object', path).toBe(true);
  expect(Array.isArray(actual), path).toBe(Array.isArray(expected));
  expect(Reflect.ownKeys(actual), path).toEqual(Reflect.ownKeys(expected));
  for (const key of Object.keys(expected)) exact(actual[key], expected[key], `${path}.${key}`);
}
export function contract(result: Defined) {
  // Step teaching prose may differ by language; all schema/numerics/tensor metadata
  // and EVERY raw original/decoded string and piece label are compared exactly.
  return { status:result.status, outputs:result.outputs,
    steps:result.steps.map(s => ({id:s.id,inputs:s.inputs,outputs:s.outputs})),
    tensors:result.tensors, texts:result.texts };
}
export function schema(chapter: number, state: State, result: Defined): void {
  expect(Object.keys(result)).toEqual(['status','outputs','steps','tensors','texts']);
  const summary = chapter === 37 ? ['utf16Units','scalarCount','byteCount','tokenCount','eos','EOS'] :
    ['byteCount','characterTokens','byteTokens','subwordTokens','scalarCount','utf16Units','activeSubwordEntries','characterVocabularyItems','byteVocabularyItems','subwordVocabularyItems','eos','EOS'];
  const flattened = result.steps.flatMap(s => Object.keys(s.outputs).map(key => `${s.id}_${key}`));
  expect(Object.keys(result.outputs)).toEqual([...summary,...flattened]);
  expect(result.steps[0].id).toBe('setup'); expect(result.steps.at(-1)!.id).toBe('roundtrip');
  expect(result.steps.length).toBeLessThanOrEqual(512);
  expect(new Set(result.steps.map(s => s.id)).size).toBe(result.steps.length);
  expect(Object.keys(result.steps[0].inputs)).toEqual(chapter === 37 ? ['eos'] : ['vocabLimit','eos']);
  expect(result.steps[0].inputs).toEqual(chapter === 37 ? {eos:state.eos} : {vocabLimit:state.vocabLimit,eos:state.eos});
  for (const step of result.steps) {
    expect(Object.keys(step)).toEqual(['id','label','equation','explanation','inputs','outputs']);
    for (const prose of [step.label,step.equation,step.explanation]) {
      expect(typeof prose).toBe('string'); expect(prose.length).toBeGreaterThan(0);
    }
    for (const value of [...Object.values(step.inputs),...Object.values(step.outputs)]) {
      expect(Number.isInteger(value) && value >= -2147483648 && value <= 2147483647).toBe(true);
    }
    for (const [key,value] of Object.entries(step.outputs)) expect(result.outputs[`${step.id}_${key}`] === value).toBe(true);
  }
  for (const value of Object.values(result.outputs)) expect(Number.isInteger(value) && value >= 0 && value <= 2147483647).toBe(true);
  const n = result.outputs.scalarCount, b = result.outputs.byteCount, eos = state.eos as number;
  const inventory: [string,string,number][] = chapter === 37 ? [
    ['CodePoints','Scalars',n],['UTF16Offsets','Scalars',n],['Bytes','Bytes',b],
    ['TokenIDs','Tokens',b+eos],['DecodedBytes','Bytes',b],
  ] : [
    ['CodePoints','Scalars',n],['Bytes','Bytes',b],['CharacterIDs','CharacterTokens',n+eos],
    ['ByteIDs','ByteTokens',b+eos],['SubwordIDs','SubwordTokens',result.outputs.subwordTokens],
    ...f38.vocabulary.slice(0,state.vocabLimit as number).map(v => [`Vocab${v.id}Bytes`,'PieceBytes',v.bytes.length] as [string,string,number]),
  ];
  expect(result.tensors.map(t => [t.id,t.axes[0],t.values.length])).toEqual(inventory.filter(([, ,length]) => length > 0));
  for (const t of result.tensors) {
    expect(Object.keys(t)).toEqual(['id','shape','axes','dtype','values','provenance','precision']);
    expect(t.shape).toEqual([t.values.length]); expect(t.axes).toHaveLength(1);
    expect(t.dtype).toBe('int32'); expect(t.precision).toBe(0);
    expect(t.values.length).toBeGreaterThan(0); expect(t.values.length).toBeLessThanOrEqual(64);
    expect(typeof t.provenance).toBe('string'); expect(t.provenance.length).toBeGreaterThan(0);
    for (let i=0;i<t.values.length;i++) { expect(Object.hasOwn(t.values,i)).toBe(true); expect(Number.isInteger(t.values[i])).toBe(true); }
  }
  const textKeys = chapter === 37 ? ['input','decoded','byteLabels','byteExpansions'] :
    ['input','characterDecoded','byteDecoded','subwordDecoded','characterLabels','characterExpansions','byteLabels','byteExpansions','subwordLabels','subwordExpansions','vocabularyLabels'];
  expect(Object.keys(result.texts)).toEqual(textKeys);
  for (const key of chapter === 37 ? ['input','decoded'] : ['input','characterDecoded','byteDecoded','subwordDecoded']) expect(result.texts[key]).toBe(state.text);
  for (const [key,value] of Object.entries(result.texts)) {
    if (key.endsWith('Labels') || key.endsWith('Expansions')) {
      expect(Array.isArray(value)).toBe(true);
      for (let i=0;i<value.length;i++) { expect(Object.hasOwn(value as string[],i)).toBe(true); expect(typeof value[i]).toBe('string'); }
    } else expect(typeof value).toBe('string');
  }
}
export function query(chapter: number, state: State, independent = true): any {
  const path = independent ? `oracle/p09/iv${chapter}_integer.py` : `code/python/p09/iv${chapter}.py`;
  const run = spawnSync(process.env.BOOK_PYTHON || 'python3', ['-E',path,JSON.stringify(state)], {encoding:'utf8',maxBuffer:4*1024*1024});
  expect(run.error).toBeUndefined(); expect(run.status,run.stderr).toBe(0);
  return JSON.parse(run.stdout);
}
export function assure(chapter: number, state: State, actual: TextResult): any {
  const expected = query(chapter,state);
  if (actual.status === 'unavailable') { unavailable(actual,expected.code); unavailable(expected,actual.code); return expected; }
  expect(expected.status).toBe('defined'); schema(chapter,state,actual); schema(chapter,state,expected);
  exact(contract(actual),contract(expected)); return expected;
}
export function literal(chapter: number, state: State, result: Defined, example: any): void {
  schema(chapter,state,result);
  const ids: Record<string,string> = chapter === 37 ? {codePoints:'CodePoints',utf16Offsets:'UTF16Offsets',bytes:'Bytes',ids:'TokenIDs'} :
    {codePoints:'CodePoints',bytes:'Bytes',characterIDs:'CharacterIDs',subwordIDs:'SubwordIDs'};
  for (const [key,identifier] of Object.entries(ids)) if (example[key]) exact(values(result,identifier),example[key]);
  if (example.summary) exact(Object.values(result.outputs).slice(0,4),example.summary);
}
export function boundaries(defaults: State, derive: (state: State) => TextResult): void {
  for (const value of [undefined,null,7,true,{},[],new String('text')]) unavailable(derive({...defaults,text:value} as State),'INVALID_INPUT');
  for (const key of Object.keys(defaults)) {
    const missing = {...defaults}; delete missing[key]; unavailable(derive(missing),'INVALID_INPUT');
    if (key === 'text') continue;
    for (const value of [NaN,Infinity,-Infinity,true,'1',null,undefined]) unavailable(derive({...defaults,[key]:value} as State),'NONFINITE');
    for (const value of [-1,0.5,key === 'vocabLimit' ? 9 : 2]) unavailable(derive({...defaults,[key]:value}),'INVALID_INPUT');
  }
  for (const state of [null,[],new Date(),Object.create(defaults),{...defaults,extra:0},{...defaults,[Symbol('extra')]:0}]) unavailable(derive(state as State),'INVALID_INPUT');
  for (const key of Object.keys(defaults)) {
    const state = {...defaults}; Object.defineProperty(state,key,{get(){throw new Error('Accessor must never execute');},enumerable:true});
    unavailable(derive(state),'INVALID_INPUT');
  }
  exact(derive(Object.assign(Object.create(null),defaults)),derive(defaults));
  exact(derive(Object.fromEntries(Object.entries(defaults).reverse())),derive(defaults));
  const state = {...defaults}, saved = defined(derive,state), before = JSON.stringify(saved);
  state.text = 'changed'; derive(state); expect(JSON.stringify(saved)).toBe(before);
  const arrays = saved.tensors.flatMap(t => [t.shape,t.axes,t.values]); expect(new Set(arrays).size).toBe(arrays.length);
}
