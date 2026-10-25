// IV39 independent assurance helpers, SOURCE ONLY — every import/assertion UNRUN.
import { expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import type { DefinedTextResult, TextResult, TextState } from '../../../src/parts/p09/model/text';
export type State = TextState;
export type Defined = DefinedTextResult;

export function exact(actual: any, expected: any, path = '$'): void {
  if (expected === null || typeof expected !== 'object') {
    if (typeof expected === 'number') { expect(typeof actual, path).toBe('number'); expect(actual === expected, path).toBe(true); }
    else expect(actual, path).toBe(expected);
    return;
  }
  expect(actual !== null && typeof actual === 'object', path).toBe(true);
  expect(Array.isArray(actual), path).toBe(Array.isArray(expected));
  expect(Object.keys(actual), path).toEqual(Object.keys(expected));
  for (const key of Object.keys(expected)) exact(actual[key], expected[key], `${path}.${key}`);
}
export function defined(derive: (state: State) => TextResult, state: State): Defined {
  const result = derive(state);
  expect(result.status).toBe('defined');
  if (result.status !== 'defined') throw new Error(`${result.code}: ${result.reason}`);
  return result;
}
export function unavailable(actual: any, code: string): void {
  expect(Object.keys(actual)).toEqual(['status','code','reason']);
  expect(actual.status).toBe('unavailable'); expect(actual.code).toBe(code);
  expect(typeof actual.reason).toBe('string'); expect(actual.reason.length).toBeGreaterThan(0);
  for (const key of ['outputs','steps','tensors','texts']) expect(Object.hasOwn(actual,key)).toBe(false);
}
export function values(result: Defined, id: string): number[] {
  return (result.tensors.find(t => t.id === id)?.values ?? []) as number[];
}
export function contract(result: Defined) {
  // Independent narration can differ; every ordered numerical/text/tensor field cannot.
  return {status:result.status, outputs:result.outputs,
    steps:result.steps.map(s => ({id:s.id,inputs:s.inputs,outputs:s.outputs})),
    tensors:result.tensors, texts:result.texts};
}
export function query(state: State, independent = true): any {
  const path = independent ? 'oracle/p09/iv39_integer.py' : 'code/python/p09/iv39.py';
  const run = spawnSync(process.env.BOOK_PYTHON || 'python3',['-E',path,JSON.stringify(state)],{encoding:'utf8',maxBuffer:8*1024*1024});
  expect(run.error).toBeUndefined(); expect(run.status,run.stderr).toBe(0);
  return JSON.parse(run.stdout);
}
export function rawBoundaries(defaults: State, derive: (state: State) => TextResult): void {
  for (const key of ['corpus','text']) for (const value of [undefined,null,7,true,{},[],new String('raw')])
    unavailable(derive({...defaults,[key]:value} as State),'INVALID_INPUT');
  for (const key of Object.keys(defaults)) {
    const missing = {...defaults}; delete missing[key]; unavailable(derive(missing),'INVALID_INPUT');
    const state = {...defaults};
    Object.defineProperty(state,key,{get(){throw new Error('State accessor must never execute');},enumerable:true});
    unavailable(derive(state),'INVALID_INPUT');
  }
  for (const key of ['merges','eos']) {
    for (const value of [NaN,Infinity,-Infinity,true,'1',null,undefined])
      unavailable(derive({...defaults,[key]:value} as State),'NONFINITE');
    for (const value of [-1,0.5,key === 'merges' ? 5 : 2])
      unavailable(derive({...defaults,[key]:value}),'INVALID_INPUT');
    unavailable(derive({...defaults,corpus:'\ud800',[key]:NaN}),'NONFINITE');
  }
  for (const state of [null,[],new Date(),Object.create(defaults),{...defaults,extra:0},{...defaults,[Symbol('extra')]:0}])
    unavailable(derive(state as State),'INVALID_INPUT');
  exact(derive(Object.assign(Object.create(null),defaults)),derive(defaults));
  exact(derive(Object.fromEntries(Object.entries(defaults).reverse())),derive(defaults));
  unavailable(derive({...defaults,corpus:7,eos:NaN}),'INVALID_INPUT');
  unavailable(derive({...defaults,corpus:'\ud800',text:'x'.repeat(25)}),'INVALID_INPUT');
  unavailable(derive({...defaults,corpus:'x'.repeat(25)+'\ud800'}),'UNSUPPORTED_SIZE');
  unavailable(derive({...defaults,corpus:'🦊'.repeat(7),text:'\ud800'}),'UNSUPPORTED_SIZE');
  for (const key of ['corpus','text']) {
    unavailable(derive({...defaults,[key]:'x'.repeat(25)}),'UNSUPPORTED_SIZE');
    unavailable(derive({...defaults,[key]:'🦊'.repeat(7)}),'UNSUPPORTED_SIZE');
    unavailable(derive({...defaults,[key]:'\ud800'}),'INVALID_INPUT');
  }
  const state = {...defaults}, first = defined(derive,state), before = JSON.stringify(first);
  state.corpus = ''; state.text = 'changed'; derive(state);
  expect(JSON.stringify(first)).toBe(before);
  const arrays = first.tensors.flatMap(t => [t.shape,t.axes,t.values]);
  expect(new Set(arrays).size).toBe(arrays.length);
}

export function schema(state: State, result: Defined): void {
  expect(Object.keys(result)).toEqual(['status','outputs','steps','tensors','texts']);
  const summary = ['corpusBytes','byteCount','actualMerges','tokenCount','requestedMerges','corpusTokens','eos','byteBound','vocabularyItems','corpusEqual','equal'];
  const flattened = result.steps.flatMap(s => Object.keys(s.outputs).map(key => `${s.id}_${key}`));
  expect(Object.keys(result.outputs)).toEqual([...summary,...flattened]);
  expect(result.steps[0].id).toBe('setup'); expect(result.steps.at(-1)!.id).toBe('roundtrip');
  expect(new Set(result.steps.map(s => s.id)).size).toBe(result.steps.length);
  const {corpusBytes,byteCount,actualMerges:k,tokenCount,corpusTokens} = result.outputs;
  expect(result.outputs.requestedMerges === state.merges).toBe(true);
  expect(result.outputs.eos === state.eos).toBe(true);
  expect(result.outputs.byteBound).toBe(24); expect(result.outputs.vocabularyItems).toBe(257+k);
  expect(result.outputs.corpusEqual).toBe(1); expect(result.outputs.equal).toBe(1);
  expect(result.steps.length).toBeLessThanOrEqual(149+94*k-3*k*(k-1)/2);
  expect(result.steps.length).toBeLessThanOrEqual(507);
  exact(result.steps[0].inputs,{requestedMerges:state.merges,eos:state.eos});
  const numbered = (stem: string, count: number) => Array.from({length:count},(_,i) => `${stem}${i}`);
  for (const step of result.steps) {
    expect(Object.keys(step)).toEqual(['id','label','equation','explanation','inputs','outputs']);
    for (const prose of [step.label,step.equation,step.explanation]) { expect(typeof prose).toBe('string'); expect(prose.length).toBeGreaterThan(0); }
    const i = step.inputs, o = step.outputs;
    let inputKeys: string[], outputKeys: string[];
    if (step.id === 'setup') {
      inputKeys = ['requestedMerges','eos']; outputKeys = ['corpusUnits','corpusScalars','utf16Units','scalarCount','byteBound','mergeBase','mergeBound','EOS'];
    } else if (/^(corpus|source)_scalar_/.test(step.id)) {
      inputKeys = ['scalarIndex','utf16Offset','utf16Width','codePoint',...numbered('unit',i.utf16Width)];
      outputKeys = ['byteOffset','byteWidth',...numbered('payload',o.byteWidth),...numbered('byte',o.byteWidth)];
    } else if (/^train_count_/.test(step.id)) {
      inputKeys = ['rank','position','left','right','countBefore']; outputKeys = ['countAfter','distinctPairs'];
    } else if (/^train_compare_/.test(step.id)) {
      inputKeys = ['candidateIndex','left','right','frequency','bestLeft','bestRight','bestFrequency'];
      outputKeys = ['take','frequencyGreater','frequencyEqual','lexSmaller','bestLeft','bestRight','bestFrequency'];
    } else if (/^train_select_/.test(step.id)) {
      inputKeys = ['rank','currentLength','candidateCount']; outputKeys = ['id','left','right','frequency'];
    } else if (/^train_rule_/.test(step.id)) {
      inputKeys = ['id','left','right','leftWidth','rightWidth',...numbered('leftByte',i.leftWidth),...numbered('rightByte',i.rightWidth)];
      outputKeys = ['byteWidth',...numbered('byte',o.byteWidth)];
      exact(numbered('byte',o.byteWidth).map(key => o[key]),[...numbered('leftByte',i.leftWidth).map(key => i[key]),...numbered('rightByte',i.rightWidth).map(key => i[key])]);
    } else if (/^(train|encode)_replace_/.test(step.id)) {
      inputKeys = ['rank','position','inputLength','left','right','newID','currentID','nextID','outputLength'];
      outputKeys = ['matched','id','consumed','nextPosition','outputLength'];
      expect(o.consumed).toBe(o.matched ? 2 : 1); expect(o.nextPosition).toBe(i.position+o.consumed);
      expect(o.outputLength).toBe(i.outputLength+1);
      if (i.position+1 === i.inputLength) expect(i.nextID).toBe(-1);
    } else if (step.id === 'train_stop') {
      inputKeys = ['rank','length','requestedMerges']; outputKeys = ['actualMerges'];
    } else if (step.id === 'target_eos') {
      inputKeys = ['index','eos']; outputKeys = ['id'];
    } else if (/^(corpus|target)_expand_/.test(step.id)) {
      inputKeys = ['index','id']; outputKeys = ['byteOffset','byteWidth',...numbered('byte',o.byteWidth)];
    } else if (step.id === 'target_strip_eos') {
      inputKeys = ['index','id']; outputKeys = ['stripped'];
    } else if (/^(corpus|target)_decode_/.test(step.id)) {
      inputKeys = ['scalarIndex','byteOffset','byteWidth',...numbered('byte',i.byteWidth)];
      outputKeys = [...Array.from({length:i.byteWidth},(_,j) => [`payload${j}`,`accumulator${j}`]).flat(),'codePoint','utf16Width',...numbered('unit',o.utf16Width)];
    } else {
      expect(step.id).toBe('roundtrip');
      inputKeys = ['corpusOriginalUnits','corpusDecodedUnits','corpusDecodedByteCount','originalUnits','decodedUnits','decodedByteCount'];
      outputKeys = ['corpusTokens','tokenCount','corpusEqual','equal'];
    }
    expect(Object.keys(i)).toEqual(inputKeys); expect(Object.keys(o)).toEqual(outputKeys);
    for (const value of [...Object.values(i),...Object.values(o)]) expect(Number.isInteger(value) && value >= -2147483648 && value <= 2147483647).toBe(true);
    for (const [key,value] of Object.entries(o)) expect(result.outputs[`${step.id}_${key}`] === value).toBe(true);
  }
  for (const value of Object.values(result.outputs)) expect(Number.isInteger(value) && value >= 0 && value <= 2147483647).toBe(true);
  const inventory: [string,string,number][] = [];
  for (const [stem,scalars,bytes] of [['Corpus',Array.from(state.corpus as string).length,corpusBytes],['Source',Array.from(state.text as string).length,byteCount]] as const) {
    for (const suffix of ['CodePoints','UTF16Offsets','UTF16Widths','ByteOffsets','ByteWidths']) inventory.push([stem+suffix,'Scalars',scalars]);
    inventory.push([stem+'Bytes','Bytes',bytes]);
  }
  inventory.push(['TrainInitialIDs','Tokens',corpusBytes]);
  for (let r=0;r<k;r++) {
    const selection = result.steps.find(s => s.id === `train_select_${r}`)!;
    for (const suffix of ['Left','Right','Frequency']) inventory.push([`TrainR${r}Candidate${suffix}`,'Candidates',selection.inputs.candidateCount]);
    const scans = result.steps.filter(s => s.id.startsWith(`train_replace_${r}_`));
    inventory.push([`TrainR${r}Before`,'Tokens',selection.inputs.currentLength],[`TrainR${r}After`,'Tokens',scans.length]);
    exact(values(result,`TrainR${r}After`),scans.map(s => s.outputs.id));
  }
  inventory.push(['CorpusIDs','Tokens',corpusTokens],['RuleIDs','Rules',k],['RuleLeft','Rules',k],['RuleRight','Rules',k]);
  for (let r=0;r<k;r++) inventory.push([`Rule${256+r}Bytes`,'Bytes',result.steps.find(s => s.id === `train_rule_${r}`)!.outputs.byteWidth]);
  inventory.push(['EncodeInitialIDs','Tokens',byteCount]);
  let targetLength = byteCount;
  for (let r=0;r<k;r++) {
    const scans = result.steps.filter(s => s.id.startsWith(`encode_replace_${r}_`));
    inventory.push([`EncodeR${r}Before`,'Tokens',targetLength],[`EncodeR${r}After`,'Tokens',scans.length]);
    exact(values(result,`EncodeR${r}After`),scans.map(s => s.outputs.id)); targetLength = scans.length;
  }
  inventory.push(['TargetIDs','Tokens',tokenCount],['CorpusDecodedBytes','Bytes',corpusBytes],['TargetDecodedBytes','Bytes',byteCount]);
  exact(result.tensors.map(t => [t.id,t.axes[0],t.values.length]),inventory.filter(([, ,length]) => length > 0));
  for (const t of result.tensors) {
    expect(Object.keys(t)).toEqual(['id','shape','axes','dtype','values','provenance','precision']);
    exact(t.shape,[t.values.length]); expect(t.axes).toHaveLength(1); expect(t.dtype).toBe('int32'); expect(t.precision).toBe(0);
    expect(t.values.length).toBeGreaterThan(0); expect(t.values.length).toBeLessThanOrEqual(64);
    expect(typeof t.provenance).toBe('string'); expect(t.provenance.length).toBeGreaterThan(0);
    for (let j=0;j<t.values.length;j++) { expect(Object.hasOwn(t.values,j)).toBe(true); expect(Number.isInteger(t.values[j])).toBe(true); }
  }
  expect(Object.keys(result.texts)).toEqual(['corpus','input','corpusDecoded','decoded','corpusLabels','corpusExpansions','targetLabels','targetExpansions','ruleLabels','ruleExpansions','trainingStop']);
  for (const key of ['corpus','corpusDecoded']) expect(result.texts[key]).toBe(state.corpus);
  for (const key of ['input','decoded']) expect(result.texts[key]).toBe(state.text);
  for (const [key,value] of Object.entries(result.texts)) {
    if (key.endsWith('Labels') || key.endsWith('Expansions')) {
      expect(Array.isArray(value)).toBe(true);
      for (let j=0;j<value.length;j++) { expect(Object.hasOwn(value as string[],j)).toBe(true); expect(typeof value[j]).toBe('string'); }
    } else expect(typeof value).toBe('string');
  }
}
export function literal(state: State, actual: Defined, example: any): void {
  schema(state,actual);
  if (Object.hasOwn(example,"stepCount")) expect(actual.steps.length).toBe(example.stepCount);
  if (Object.hasOwn(example,"tensorCount")) expect(actual.tensors.length).toBe(example.tensorCount);
  for (const [key,id] of [['corpusBytes','CorpusBytes'],['bytes','SourceBytes'],['corpusIDs','CorpusIDs'],['ids','TargetIDs']])
    if (Object.hasOwn(example,key)) exact(values(actual,id),example[key]);
  if (example.summary) exact(Object.values(actual.outputs).slice(0,4),example.summary);
  if (example.rules) exact(values(actual,'RuleLeft').map((left,i) => [left,values(actual,'RuleRight')[i]]),example.rules);
  if (example.expansions) exact(example.expansions.map((_:any,r:number) => values(actual,`Rule${256+r}Bytes`)),example.expansions);
  for (const [r,snapshot] of (example.rounds ?? []).entries()) {
    exact(values(actual,`TrainR${r}Before`),snapshot.before); exact(values(actual,`TrainR${r}After`),snapshot.after);
    exact(values(actual,`TrainR${r}CandidateLeft`).map((left,i) => [left,values(actual,`TrainR${r}CandidateRight`)[i],values(actual,`TrainR${r}CandidateFrequency`)[i]]),snapshot.pairs);
  }
  for (const [r,ids] of (example.passes ?? []).entries()) exact(values(actual,`EncodeR${r}After`),ids);
  if (example.replacementSpans) exact(actual.steps.filter(s => s.id.startsWith('train_replace_0_')).map(s => [s.inputs.position,s.outputs.consumed,s.outputs.nextPosition]),example.replacementSpans);
  if (example.greedyCounterexample) expect(JSON.stringify(values(actual,'TargetIDs'))).not.toBe(JSON.stringify(example.greedyCounterexample));
}
export function assure(state: State, actual: TextResult): any {
  const independent = query(state);
  if (actual.status === 'unavailable') { unavailable(actual,independent.code); unavailable(independent,actual.code); return independent; }
  expect(independent.status).toBe('defined'); schema(state,actual); schema(state,independent);
  exact(contract(actual),contract(independent)); return independent;
}
