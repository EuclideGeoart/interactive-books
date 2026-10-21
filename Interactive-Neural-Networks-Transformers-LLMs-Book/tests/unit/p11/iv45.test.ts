// SOURCE ONLY — imports, math and all assertions are UNRUN.
import { describe, expect, it } from 'vitest';
import fixture from '../../../fixtures/p11/iv45.json';
import { DEFAULT_IV45, deriveIV45 } from '../../../src/parts/p11/model/iv45';
import { CHOICE_IDS, choiceTrace, directDistribution } from '../../../src/parts/p11/model/choice';
import { choiceControls } from '../../../src/parts/p11/a_controls';
import { exercisesIV45 } from '../../../src/parts/p11/IV45Lab';
import { boundaries, compare, decimalZero, defined, enclose, exact, immutable, schema, step, unavailable, values } from './a_support';

function helperFault(logits:unknown,ids:unknown,code:string,prefix:unknown='choice'):void {
  try { directDistribution(logits as number[],ids as number[],choiceTrace(),prefix as string); throw new Error('Invalid helper accepted'); }
  catch(error) { expect(error).toHaveProperty('code',code); }
}
describe('IV45 direct stable probability and exact-logit decision — SOURCE ONLY, UNRUN',()=>{
  it('binds all six raw controls to the literal default and compact active map',()=>{
    exact(DEFAULT_IV45,fixture.defaultState); exact(Object.keys(DEFAULT_IV45),choiceControls.map(control=>control.key));
    exact(CHOICE_IDS,[97,98,512,256,257]); exact(choiceControls[0].choices!.map(choice=>choice.value),[3,4,5]);
  });
  for (const sample of fixture.cases) it(`literal case ${sample.id}`,()=>{
    const state={...DEFAULT_IV45,...sample.patch}, result=defined(deriveIV45(state)), o=result.outputs;
    schema(45,result); exact([o.classCount,o.nextRow,o.nextID],[sample.V,sample.nextRow,sample.nextID]);
    exact(values(result,'RawZ'),Array.from({length:5},(_,c)=>(state as Record<string,number>)[`z${c}`]));
    exact(values(result,'ClassIDs'),CHOICE_IDS.slice(0,sample.V)); expect(values(result,'P').length).toBe(sample.V);
    const z=values(result,'Z'), p=values(result,'P'); let row=0;
    for (let c=1;c<z.length;c++) if (z[c]>z[row]) row=c;
    exact(step(result,'choice_argmax').inputs,Object.fromEntries(z.map((value,c)=>[`z${c}`,value])));
    exact(step(result,'choice_argmax').outputs,{nextRow:row,nextID:CHOICE_IDS[row],nextProbability:p[row]});
    exact([o.nextRow,o.nextID,o.nextProbability],[row,CHOICE_IDS[row],p[row]]);
    exact(values(result,'NextRow'),[row]); exact(values(result,'NextID'),[CHOICE_IDS[row]]); exact(values(result,'NextProbability'),[p[row]]);
    const normalize=step(result,'choice_normalize'); let sum=0;
    for (let c=0;c<sample.V;c++) { sum+=values(result,'Terms')[c]; exact(normalize.outputs[`running${c}`],sum); exact(p[c],values(result,'Terms')[c]/o.denominator); }
    exact(normalize.outputs.denominator,sum); exact(values(result,'Denominator'),[sum]);
    if (sample.id.startsWith('uniform-') || sample.id==='signed-zero-tie') exact(p,Array(sample.V).fill(1/sample.V));
    if (sample.id.includes('min-value')) {
      exact(p,[1/3,1/3,1/3]); expect(o.nextID).toBe(98);
      expect(values(result,'Z')[sample.id.startsWith('negative') ? 0 : 1]).toBe(sample.id.startsWith('negative') ? -Number.MIN_VALUE : Number.MIN_VALUE);
    }
    if (sample.id==='thin-positive-tail') { expect(p[0]).toBeGreaterThan(0); expect(p[2]).toBeGreaterThan(0); }
  });
  for (const sample of fixture.badPatches) it(`rejects ${sample.id}`,()=>unavailable(deriveIV45({...DEFAULT_IV45,...sample.patch} as unknown as Record<string,number>),sample.code));
  it('rejects every missing/accessor/nonnumeric field and invalid inactive value',()=>{
    boundaries(DEFAULT_IV45,deriveIV45);
    for (const key of ['z0','z1','z2','z3','z4']) {
      for (const value of [-40,40]) expect(deriveIV45({...DEFAULT_IV45,[key]:value}).status).toBe('defined');
      for (const value of [-41,41]) unavailable(deriveIV45({...DEFAULT_IV45,[key]:value}),'INVALID_INPUT');
    }
  });
  it('keeps inactive edits out of all active tensors and dependent outputs',()=>{
    const base=defined(deriveIV45(DEFAULT_IV45)), edited=defined(deriveIV45({...DEFAULT_IV45,z3:40,z4:-40}));
    exact(edited.tensors.slice(1),base.tensors.slice(1)); exact(edited.outputs,base.outputs);
    exact(values(edited,'RawZ'),[1,0,0,40,-40]); expect(step(edited,'setup').inputs.z3).toBe(40);
    expect(defined(deriveIV45({...DEFAULT_IV45,V:5,z4:40})).outputs.nextID).toBe(257);
  });
  it('supports derived inputs beyond slider bounds and preserves finite underflow',()=>{
    const trace=choiceTrace(), row=directDistribution([101,100,100],CHOICE_IDS.slice(0,3),trace,'scaled');
    exact(row.probabilities,values(defined(deriveIV45(DEFAULT_IV45)),'P')); expect(trace.steps.every(item=>item.id.startsWith('scaled_'))).toBe(true);
    expect(trace.steps.length).toBe(9); expect(row.tensors.length).toBe(11);
    exact(directDistribution([0,-1000,-1000],CHOICE_IDS.slice(0,3),choiceTrace()).probabilities,[1,0,0]);
    helperFault([1e308,-1e308,0],CHOICE_IDS.slice(0,3),'NONFINITE');
    const z=[1,0,0], ids=[97,98,512], saved=directDistribution(z,ids,choiceTrace());
    z[0]=20; ids[0]=-1; exact(saved.logits,[1,0,0]); exact(saved.classIDs,[97,98,512]);
    expect(saved.logits).not.toBe(saved.tensors.find(item=>item.id==='Z')!.values);
    expect(Object.isFrozen(saved.probabilities)).toBe(true);
  });
  it('rejects both hostile arrays before reading entries, inherited map or prefix coercion',()=>{
    let effects=0;
    class Exotic extends Array<number> {}
    Object.defineProperty(Exotic.prototype,'map',{get(){effects++;throw new Error('Inherited map executed');}});
    const badArrays=():unknown[]=>{
      const inherited=[1,0,0]; Object.setPrototypeOf(inherited,{get map(){effects++;throw new Error('Prototype map executed');}});
      const extra=[1,0,0]; Object.defineProperty(extra,'map',{get(){effects++;throw new Error('Own map executed');}});
      const accessor=[1,0,0]; Object.defineProperty(accessor,'1',{get(){effects++;throw new Error('Index getter executed');}});
      const symbol=[1,0,0]; Object.defineProperty(symbol,Symbol('extra'),{value:0});
      return [new Exotic(1,0,0),inherited,extra,accessor,[1,,0],symbol,new Float64Array([1,0,0]),null,{0:1,1:0,2:0,length:3}];
    };
    for (const bad of badArrays()) { helperFault(bad,[97,98,512],'INVALID_INPUT'); helperFault([1,0,0],bad,'INVALID_INPUT'); }
    const accessor=[97,98,512]; Object.defineProperty(accessor,'1',{get(){effects++;throw new Error('Must inspect before entries');}});
    helperFault([NaN,0,0],accessor,'INVALID_INPUT');
    const prefix={toString(){effects++;throw new Error('Prefix coerced');}};
    for (const bad of ['',null,0,true,prefix]) {
      const trace=choiceTrace();
      expect(()=>directDistribution([1,0,0],[97,98,512],trace,bad as string)).toThrow(); expect(trace.steps.length).toBe(0);
    }
    expect(effects).toBe(0);
    for (const [z,ids,code] of [[[1,0],[97,98],'UNSUPPORTED_SIZE'],[[1,0,0],[97,98,512,256],'SHAPE_MISMATCH'],[[1,0,0],[97,98,256],'INVALID_INPUT'],[[1,0,0],[99,NaN,512],'NONFINITE'],[[1,NaN,0],null,'INVALID_INPUT'],[[1,true,0],[97,98,512],'NONFINITE']] as const) helperFault(z,ids,code);
  });
  it('preserves exact Decimal singleton rejection and relative tiny-positive comparisons',()=>{
    for (const radius of ['0','-0.000E-200','0E+100']) { expect(decimalZero(radius)).toBe(true); expect(()=>enclose(Number.MIN_VALUE,{value:'0',error:radius})).toThrow(); }
    expect(decimalZero('1e-400')).toBe(false); enclose(Number.MIN_VALUE,{value:'0',error:'1e-400'});
    expect(()=>enclose(0,{value:'1e-35',error:'1e-49'})).toThrow();
    expect(()=>enclose(1+Number.EPSILON,{value:'1',error:'0'})).toThrow();
    // Preserve exact root/key order and phase labels when testing the consumer itself.
    expect(()=>compare({b:0,a:0},{a:0,b:0})).toThrow();
  });
  it('deep-detaches and freezes the direct chapter snapshot',()=>immutable(DEFAULT_IV45,deriveIV45));
  it('binds every actual question, saved normalization and tied/unique branches',()=>{
    const ids=['logit-probability-greedy','live-active-storage-shapes','live-stable-normalization','live-logit-tie-rule','minimum-positive-logit-transfer'];
    for (const patch of [{},{V:4,z3:2},{V:5,z0:0},{V:5,z0:0,z2:1,z3:1},{z0:0,z1:Number.MIN_VALUE}]) {
      const result=defined(deriveIV45({...DEFAULT_IV45,...patch})), questions=exercisesIV45(result), o=result.outputs;
      exact(questions.map(question=>question.id),ids); exact(questions.map(question=>question.answer),[1,2,0,2,1]);
      for (const question of questions) { expect(question.options.length).toBe(3); expect(question.prompt.length).toBeGreaterThan(20); expect(question.explanation.length).toBeGreaterThan(50); expect(question.options.every(option=>option.length>0)).toBe(true); }
      expect(questions[1].options[2]).toContain(`P[${o.classCount}]`);
      const exponent=step(result,`choice_exp_${o.nextRow}`);
      expect(questions[2].prompt).toContain(`logit=${exponent.inputs.logit}`); expect(questions[2].prompt).toContain(`term=${exponent.outputs.term}`);
      expect(questions[2].options[0]).toContain(`S=${o.denominator}`); expect(questions[3].options[2]).toContain(`row${o.nextRow}, public ID${o.nextID}`);
      const tied=values(result,'Z').filter(value=>value===o.max).length>1;
      expect(questions[3].prompt).toContain(tied ? 'At least two classes share' : 'There is one highest');
      expect(questions[4].options[1]).toContain('b98');
    }
    exact(exercisesIV45(deriveIV45({...DEFAULT_IV45,V:2})),[]);
  });
});
