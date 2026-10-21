// SOURCE ONLY — no module, test, kernel, oracle or numerical code was executed.
import { describe, expect, it } from 'vitest';
import fixture from '../../../fixtures/p11/iv47.json';
import { DEFAULT_IV47, deriveIV47 } from '../../../src/parts/p11/model/iv47';
import { generationPrompt, generationState } from '../../../src/parts/p11/model/generation';
import { generationControls } from '../../../src/parts/p11/b_controls';
import { exercisesIV47 } from '../../../src/parts/p11/IV47Lab';
import type { DefinedTextResult } from '../../../src/parts/p09/model/text';
import { boundaries, clone, defined, exact, fault, immutable, lastRowCopies, prefixCopies, step, tsSchema, unavailable, values } from './b_support';
const record=(patch={})=>defined(deriveIV47({...DEFAULT_IV47,...patch})) as DefinedTextResult;
const zeroE=Object.fromEntries(Array.from({length:5},(_,r)=>[0,1].map(d=>[`e${r}${d}`,0])).flat());
const zeroU=Object.fromEntries([0,1].flatMap(d=>Array.from({length:5},(_,c)=>[`u${d}${c}`,0])));
const nonGreedy={...zeroE,b1:1,temperature:2,topK:2,topP:1,seed:634785765,maxNew:1};
describe('IV47 actual bounded generation — SOURCE ONLY, UNRUN',()=>{
  it('binds all33 raw fields, full controls and source-counted default inventories',()=>{
    exact(DEFAULT_IV47,fixture.defaultState);exact(Object.keys(DEFAULT_IV47),['text',...generationControls.map(c=>c.key)]);expect(Object.keys(DEFAULT_IV47).length).toBe(33);
    exact(Object.keys(generationState(DEFAULT_IV47)),['text','numeric','strategy','temperature','topK','topP','seed','maxNew']);
    for(const [strategy,steps,tensors] of [[1,236,227],[0,198,147]]){const state={...DEFAULT_IV47,strategy},r=record({strategy});tsSchema(47,r,state);expect(r.steps.length).toBe(steps);expect(r.tensors.length).toBe(tensors);}
  });
  for(const sample of fixture.cases)it(`handmade loop ${sample.id}`,()=>{
    const state={...DEFAULT_IV47,...sample.patch},r=defined(deriveIV47(state)) as DefinedTextResult,s=sample as any;tsSchema(47,r,state);
    for(const [key,id] of [['promptIDs','PromptIDs'],['generatedIDs','GeneratedIDs'],['logicalResultIDs','ResultIDs'],['selectedRows','SelectedRows']] as const)if(key in s)exact(values(r,id),s[key]);
    if(s.observedPrefixes)for(let j=0;j<s.observedPrefixes.length;j++)exact(values(r,`Call${j}InputIDs`),s.observedPrefixes[j]);
    if(s.lastLogits)exact(values(r,`Call${r.outputs.modelCalls-1}Logits`).slice(-r.outputs.classCount),s.lastLogits);
    if(s.greedyRows)exact(values(r,'Call0NextRows'),s.greedyRows);
    for(const key of ['modelCalls','workTokens','newTokensConsumed','finalSeed'])if(key in s)exact(r.outputs[key],s[key]);
    if('drawCount'in s)exact(r.outputs.rngDrawCount,s.drawCount);if('decoded'in s)exact(r.texts.decoded,s.decoded);if('stopReason'in s)exact(r.texts.stopReason,s.stopReason);
    if(s.forwardStepCount)expect(r.steps.filter(x=>/^call\d+_/.test(x.id)&&!/_sample_|_decision$|_append$/.test(x.id)).length).toBe(s.forwardStepCount);
    if(s.absentSamplingEvidence)expect(r.tensors.some(t=>t.id.includes('Sample'))).toBe(false);
  });
  for(const sample of fixture.badPatches)it(`strict full raw fault ${sample.id}`,()=>unavailable(deriveIV47({...DEFAULT_IV47,...sample.patch} as any),sample.code));
  it('validates all raw fields including inactive ones even for greedy/EOS, in original order',()=>{
    boundaries(DEFAULT_IV47,deriveIV47);
    const eos={...zeroU,b2:4,strategy:0};
    for(const key of Object.keys(DEFAULT_IV47).filter(k=>/^[eub]\d/.test(k))){const limit=key[0]==='b'?4:2;for(const n of [-limit-.01,limit+.01])unavailable(deriveIV47({...DEFAULT_IV47,...eos,[key]:n}),'INVALID_INPUT');for(const n of [-limit,limit])expect(deriveIV47({...DEFAULT_IV47,...eos,[key]:n}).status).toBe('defined');}
    for(const patch of [{merges:3},{merges:.5},{strategy:-1},{strategy:.5},{strategy:2},{maxNew:0},{maxNew:3},{maxNew:1.5},{strategy:0,topK:0},{strategy:0,topP:0},{strategy:0,seed:4294967296}])unavailable(deriveIV47({...DEFAULT_IV47,...patch}),'INVALID_INPUT');
    for(const [patch,code] of [[{text:null,merges:NaN},'INVALID_INPUT'],[{text:'\ud800',u04:NaN},'NONFINITE'],[{text:'',e41:3,strategy:NaN},'INVALID_INPUT'],[{text:'\ud800',strategy:2,temperature:NaN},'INVALID_INPUT'],[{text:'',temperature:0,maxNew:NaN},'INVALID_INPUT'],[{text:'\ud800',maxNew:0},'INVALID_INPUT']] as const)unavailable(deriveIV47({...DEFAULT_IV47,...patch} as any),code);
    let reads=0;const bad:any={...DEFAULT_IV47,text:0};Object.defineProperty(bad,'maxNew',{get(){reads++;throw Error('getter');}});unavailable(deriveIV47(bad),'INVALID_INPUT');expect(reads).toBe(0);
  });
  it('keeps direct text/type/merge/UTF16/surrogate/byte/alphabet/empty/token-cap precedence',()=>{
    for(const [text,merges,code] of [[null,NaN,'INVALID_INPUT'],['\ud800',NaN,'NONFINITE'],['a'.repeat(7),true,'NONFINITE'],['',3,'INVALID_INPUT'],['a',.5,'INVALID_INPUT'],['aaaaaa\ud800',0,'UNSUPPORTED_SIZE'],['\ud800',0,'INVALID_INPUT'],['éééé',0,'UNSUPPORTED_SIZE'],['ééé',0,'UNAVAILABLE'],['',0,'UNAVAILABLE'],['aaaa',0,'UNSUPPORTED_SIZE'],['bbbbbb',2,'UNSUPPORTED_SIZE']] as const)fault(()=>generationPrompt(text as string,merges as number),code);
    const prompt=generationPrompt('aaa',0);exact(prompt.ids,[97,97,97]);expect(prompt.result.outputs.eos).toBe(0);expect(prompt.result.outputs.byteBound).toBe(24);expect(Object.isFrozen(prompt.ids)).toBe(true);
    exact(generationPrompt('ababab',2).ids,[257,256]);
  });
  it('gathers a genuinely non-greedy selected class at all three different probability stages',()=>{
    const r=record(nonGreedy),o=r.outputs;tsSchema(47,r,{...DEFAULT_IV47,...nonGreedy});
    exact(values(r,'Call0Logits'),[0,1,0]);exact(values(r,'Call0NextIDs'),[98]);exact(values(r,'GeneratedIDs'),[97]);exact(values(r,'SelectedRows'),[0]);
    exact([o.selectedModelProbability,o.selectedTemperatureBaseProbability,o.selectedSamplingProbability],[values(r,'Call0P')[0],values(r,'Call0SampleBaseP')[0],values(r,'Call0SampleFinalP')[0]]);
    expect(o.selectedModelProbability).not.toBe(values(r,'Call0NextProbability')[0]);expect(o.selectedModelProbability).toBeLessThan(o.selectedTemperatureBaseProbability);expect(o.selectedTemperatureBaseProbability).toBeLessThan(o.selectedSamplingProbability);
    exact([o.finalSeed,o.rngDrawCount,o.modelCalls,o.newTokensConsumed],[0,1,1,0]);exact(values(r,'ConsumedGenerated'),[0]);
    // Independent symbolic targets: 1/(e+2),1/(sqrt(e)+2),1/(sqrt(e)+1).
    // The V5 independent graph encloses actual stored floats; no target is used
    // as a replacement for the stored values in these exact-copy assertions.
    for(const key of ['selectedModelProbability','selectedTemperatureBaseProbability','selectedSamplingProbability']){
      const bad=clone(r);bad.outputs[key]=key==='selectedModelProbability'?values(r,'Call0NextProbability')[0]:o.selectedModelProbability;expect(()=>lastRowCopies(bad,0)).toThrow();
    }
  });
  it('preserves causal-prefix and temperature1 identities without widening floating bounds',()=>{
    for(const patch of [{},{text:'ab'},{text:'ababab',merges:2,topK:1,...zeroU,b0:4},{...nonGreedy,temperature:1}]){
      const r=record(patch);prefixCopies(r);for(let j=0;j<r.outputs.modelCalls;j++)lastRowCopies(r,j);
    }
    const r=record(),last=r.outputs.modelCalls-1,stem=`Call${last}`,V=r.outputs.classCount;
    const stale=clone(r),p=stale.tensors.find(t=>t.id===stem+'P')!;p.values[(values(r,stem+'InputIDs').length-1)*V+1]=(p.values[(values(r,stem+'InputIDs').length-1)*V+1] as number)*(1+Number.EPSILON);
    // This narrow check reaches the LAST row, independently of old-prefix checks.
    expect(()=>lastRowCopies(stale,last)).toThrow();
    for(const [id,width] of [['Y',2],['Logits',V],['P',V]] as const){const bad=clone(r),t=bad.tensors.find(t=>t.id==='Call1'+id)!;const index=Math.min(width-1,t.values.length-1),n=t.values[index] as number;t.values[index]=n===0?Number.MIN_VALUE:n*(1+2*Number.EPSILON);expect(()=>prefixCopies(bad)).toThrow();}
    const wrongGather=clone(r);wrongGather.outputs.call1SelectedModelProbability*=1+Number.EPSILON;expect(()=>lastRowCopies(wrongGather,1)).toThrow();
  });
  it('stops EOS before budget/context and retains an unprocessed logical tail',()=>{
    for(const [patch,reason,flags] of [[{text:'aaa',strategy:0,...zeroU,b2:4,maxNew:1},'EOS',[1,1,1]],[{text:'aaa',strategy:0,maxNew:1},'TOKEN_BUDGET',[0,1,1]],[{text:'aaa',strategy:0},'CONTEXT_LIMIT',[0,0,1]]] as const){const r=record(patch),a=step(r,'call0_append').outputs;exact(r.texts.stopReason,reason);exact([a.stoppedEOS,a.budgetReached,a.contextExceeded],flags);exact(r.outputs.modelCalls,1);exact(values(r,'ConsumedGenerated'),[0]);expect(r.tensors.some(t=>t.id.startsWith('Call1'))).toBe(false);expect(values(r,'Call0InputIDs').includes(512)).toBe(false);exact(values(r,'ResultIDs').length,4);exact(values(r,'Call0Y').length,6);}
    const r=record();exact(values(r,'Call0InputIDs'),[97]);exact(values(r,'Call1InputIDs'),[97,97]);exact(values(r,'ResultIDs'),[97,97,97]);exact(values(r,'ObservedIDs'),[97,97]);exact(values(r,'ConsumedGenerated'),[1,0]);exact(values(r,'OutputPositions'),[1,2]);exact(r.texts.decoded,'aaa');
  });
  it('ignores validated filters for greedy choice without phantom arrays or seed draws',()=>{
    const a=record({strategy:0}),b=record({strategy:0,temperature:4,topK:1,topP:Number.MIN_VALUE,seed:4294967295});exact(values(a,'GeneratedIDs'),values(b,'GeneratedIDs'));exact(b.outputs.finalSeed,4294967295);exact(b.outputs.rngDrawCount,0);expect(b.outputs.selectedModelProbability).toBeLessThan(1);tsSchema(47,b,{...DEFAULT_IV47,strategy:0,temperature:4,topK:1,topP:Number.MIN_VALUE,seed:4294967295});
  });
  it('preserves fixed BPE boundaries/repetition and inactive parameter provenance',()=>{
    const patch={text:'ab',merges:2,strategy:0,...zeroU,b0:-4,b1:-4,b2:-4,b3:4,b4:-4},r=record(patch);exact(values(r,'PromptIDs'),[256]);exact(values(r,'ResultIDs'),[256,256,256]);exact(values(r,'Call1InputIDs'),[256,256]);exact(r.texts.decoded,'ababab');exact(generationPrompt('abab',2).ids,[257]);
    const base=record(),edited=record({e20:2,e21:-2,e30:-1,e31:1,e40:2,e41:-2,u03:2,u04:-2,u13:-1,u14:1,b3:4,b4:-4});
    for(let j=0;j<2;j++)for(const id of ['InputIDs','InputRows','X','Y','Logits','P','NextIDs'])exact(values(edited,`Call${j}${id}`),values(base,`Call${j}${id}`));expect(values(edited,'Call0E')).not.toEqual(values(base,'Call0E'));
  });
  it('deep-detaches/freezes deterministic records and never mutates inputs',()=>{const state={...DEFAULT_IV47},before=clone(state);exact(deriveIV47(state),deriveIV47(state));exact(state,before);immutable(DEFAULT_IV47,deriveIV47);});
  it('grades all five actual questions in sampling/greedy and all EOS/context/budget branches',()=>{
    const ids=['generation-loop-meaning','live-emitted-consumed-work','live-selected-probabilities','live-stop-and-pending','fixed-boundary-repetition-transfer'];
    for(const patch of [{},nonGreedy,{strategy:0},{text:'aaa',strategy:0},{text:'aaa',strategy:0,maxNew:1},{strategy:0,...zeroU,b2:4}]){
      const r=record(patch),q=exercisesIV47(r),o=r.outputs;exact(q.map(x=>x.id),ids);exact(q.map(x=>x.answer),[0,2,1,0,2]);
      for(const x of q){expect(x.options.length).toBe(3);expect(x.explanation.length).toBeGreaterThan(50);expect(x.options[x.answer].length).toBeGreaterThan(20);}
      expect(q[1].options[2]).toContain(`workTokens=${o.workTokens}`);expect(q[1].options[2]).toContain(`newTokensConsumed=${o.newTokensConsumed}`);expect(q[2].prompt).toContain(`P=${o.selectedModelProbability}`);
      if(o.strategy===1){expect(q[2].prompt).toContain(`P=${o.selectedSamplingProbability}`);expect(q[2].options[1]).toContain('selected class');}else{expect(q[2].options[1]).toContain('no sampled probability or RNG draw');expect(q[2].explanation).toContain(`${o.initialSeed}`);}
      expect(q[3].options[0]).toContain(o.stoppedEOS?'EOS won':o.stoppedContext?'exceed context3':'new-token budget stopped');expect(q[3].prompt).toContain(`slot${o.pendingPosition}`);expect(q[4].options[2]).toContain('[256,256,256]');
    }
  });
});
