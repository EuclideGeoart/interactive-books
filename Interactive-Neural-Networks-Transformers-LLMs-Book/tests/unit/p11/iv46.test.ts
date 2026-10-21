// SOURCE ONLY — imports, helper calls and all assertions are UNRUN.
import { describe, expect, it } from 'vitest';
import fixture from '../../../fixtures/p11/iv46.json';
import { DEFAULT_IV46, deriveIV46 } from '../../../src/parts/p11/model/iv46';
import { ownDataFields, rngStep, sampleNext, samplingOptions, samplingState } from '../../../src/parts/p11/model/sampling';
import { choiceTrace } from '../../../src/parts/p11/model/choice';
import { deriveIV45 } from '../../../src/parts/p11/model/iv45';
import { samplingControls } from '../../../src/parts/p11/b_controls';
import { exercisesIV46 } from '../../../src/parts/p11/IV46Lab';
import { boundaries, clone, decimalZero, defined, enclose, exact, fault, immutable, samplerCopies, samplerIDs, samplerStepIDs, step, tsSchema, unavailable, values } from './b_support';
const options={temperature:1,topK:3,topP:1,seed:0};
const record=(patch={})=>defined(deriveIV46({...DEFAULT_IV46,...patch}));
const helper=(logits:number[],patch={})=>{const trace=choiceTrace(),result=sampleNext(logits,{...options,...patch},trace);samplerCopies({steps:trace.steps,tensors:result.tensors});return {trace,result};};
describe('IV46 full saved sampling evidence — SOURCE ONLY, UNRUN',()=>{
  it('binds the exact ten-field default, controls and state order',()=>{
    exact(DEFAULT_IV46,fixture.defaultState);exact(Object.keys(DEFAULT_IV46),samplingControls.map(c=>c.key));expect(Object.keys(DEFAULT_IV46).length).toBe(10);
    exact(Object.keys(samplingState(DEFAULT_IV46)),Object.keys(DEFAULT_IV46));expect(Object.isFrozen(DEFAULT_IV46)).toBe(true);
    const r=record();tsSchema(46,r,DEFAULT_IV46);expect(r.steps.length).toBe(21);expect(r.tensors.length).toBe(40);expect(Object.hasOwn(r,'texts')).toBe(false);
  });
  for(const sample of fixture.cases)it(`handmade literal ${sample.id}`,()=>{
    const state={...DEFAULT_IV46,...sample.patch},r=defined(deriveIV46(state)),s=sample as any;tsSchema(46,r,state);
    exact(r.outputs.sampledID,s.sampledID);exact(r.outputs.candidateCount,s.candidateCount);exact(r.outputs.drawCount,s.drawCount);
    for(const key of ['nextSeed','sampledProbability'])if(key in s)exact(r.outputs[key],s[key]);
    for(const [key,id] of [['rank','RankCompact'],['cdfRows','CDFCompact'],['topKMask','TopKMask'],['finalP','FinalP'],['cdf','CDFRunning']] as const)if(key in s)exact(values(r,id),s[key]);
    if(s.positiveFinalRows)for(const c of s.positiveFinalRows)expect(values(r,'FinalP')[c]).toBeGreaterThan(0);
    if(s.greedy45ID)exact(defined(deriveIV45({V:state.V,z0:state.z0,z1:state.z1,z2:state.z2,z3:state.z3,z4:state.z4})).outputs.nextID,s.greedy45ID);
    expect(r.outputs.fallback).toBe(0);
  });
  for(const sample of fixture.badPatches)it(`strict raw fault ${sample.id}`,()=>unavailable(deriveIV46({...DEFAULT_IV46,...sample.patch} as any),sample.code));
  it('validates every raw descriptor before values and every inactive numeric field',()=>{
    boundaries(DEFAULT_IV46,deriveIV46);
    for(const key of ['z0','z1','z2','z3','z4']){
      for(const n of [-40,40])expect(deriveIV46({...DEFAULT_IV46,[key]:n}).status).toBe('defined');
      for(const n of [-40.01,40.01])unavailable(deriveIV46({...DEFAULT_IV46,[key]:n}),'INVALID_INPUT');
    }
    for(const patch of [{V:3.5},{temperature:.249},{temperature:4.001},{topP:-1},{topP:0},{topP:1.01},{topK:1.1},{seed:4294967296}])unavailable(deriveIV46({...DEFAULT_IV46,...patch}),'INVALID_INPUT');
    for(const patch of [{temperature:.25},{temperature:4},{topP:Number.MIN_VALUE},{seed:4294967295},{seed:0}])expect(deriveIV46({...DEFAULT_IV46,...patch}).status).toBe('defined');
    let reads=0;const raw:any={...DEFAULT_IV46,V:NaN};Object.defineProperty(raw,'seed',{get(){reads++;throw Error('Getter ran');}});unavailable(deriveIV46(raw),'INVALID_INPUT');expect(reads).toBe(0);
    exact(ownDataFields(Object.assign(Object.create(null),{b:2,a:1}),['a','b']),{a:1,b:2});
    const base=record(),edit=record({z3:40,z4:-40});exact(edit.tensors.slice(1),base.tensors.slice(1));
    for(const s of base.steps.filter(s=>s.id!=='setup'))exact(step(edit,s.id),s);
  });
  it('validates direct V FIRST even with missing or accessor options',()=>{
    let reads=0;const accessor:any={...options};Object.defineProperty(accessor,'temperature',{get(){reads++;throw Error('Read');}});
    for(const [v,code] of [[NaN,'NONFINITE'],[Infinity,'NONFINITE'],[-Infinity,'NONFINITE'],[true,'NONFINITE'],[2,'INVALID_INPUT'],[3.5,'INVALID_INPUT']] as const)for(const bad of [{},accessor,null])fault(()=>samplingOptions(bad,v as number),code,'V');
    expect(reads).toBe(0);exact(samplingOptions(options,3),options);
    for(const key of Object.keys(options)){
      const missing:any={...options};delete missing[key];fault(()=>samplingOptions(missing,3),'INVALID_INPUT');
      for(const bad of [NaN,Infinity,true,null,'1'])fault(()=>samplingOptions({...options,[key]:bad},3),'NONFINITE');
    }
    fault(()=>samplingOptions({...options,temperature:0,topK:NaN},3),'INVALID_INPUT','temperature');
    fault(()=>samplingOptions({...options,topK:0,topP:NaN},3),'INVALID_INPUT','topK');
    fault(()=>samplingOptions({...options,topP:0,seed:NaN},3),'INVALID_INPUT','topP');
    for(const bad of [[],new Date(),Object.create(options),{...options,extra:0},{...options,[Symbol()]:0}])fault(()=>samplingOptions(bad,3),'INVALID_INPUT');
    fault(()=>samplingOptions(accessor,3),'INVALID_INPUT');expect(reads).toBe(0);
  });
  it('rejects prefix/container/descriptor/options faults without invoking getters or coercion',()=>{
    let effects=0;class Exotic extends Array<number>{}Object.defineProperty(Exotic.prototype,'map',{get(){effects++;throw Error('map');}});
    const custom=[1,0,0];Object.setPrototypeOf(custom,{get map(){effects++;throw Error('proto');}});
    const method=[1,0,0];Object.defineProperty(method,'map',{get(){effects++;throw Error('own');}});
    const accessor=[1,0,0];Object.defineProperty(accessor,'1',{get(){effects++;throw Error('entry');}});
    const symbol=[1,0,0];Object.defineProperty(symbol,Symbol(),{value:1});
    for(const bad of [null,{},new Float64Array([1,0,0]),new Exotic(1,0,0),custom,method,accessor,symbol,[1,,0],Object.assign([1,0,0],{extra:0})]){
      const trace=choiceTrace();fault(()=>sampleNext(bad as number[],options,trace),'INVALID_INPUT');exact(trace.steps,[]);
    }
    const coercion={toString(){effects++;throw Error('coerced');}};
    for(const prefix of ['',0,null,true,coercion]){const trace=choiceTrace();fault(()=>sampleNext(null as any,{} as any,trace,prefix as string),'INVALID_INPUT');exact(trace.steps,[]);}
    for(const row of [[],[1,0],[1,0,0,0,0,0]])fault(()=>sampleNext(row,{} as any,choiceTrace()),'UNSUPPORTED_SIZE');
    fault(()=>sampleNext([NaN,0,0],{...options,temperature:0},choiceTrace()),'INVALID_INPUT');
    fault(()=>sampleNext([NaN,0,0],{} as any,choiceTrace()),'INVALID_INPUT');
    for(const bad of [NaN,Infinity,-Infinity,true,null,'0'])fault(()=>sampleNext([1,bad,0] as number[],options,choiceTrace()),'NONFINITE');
    fault(()=>sampleNext([1e308,0,0],{...options,temperature:.25},choiceTrace()),'NONFINITE');
    fault(()=>sampleNext([1e308,-1e308,0],options,choiceTrace()),'NONFINITE');expect(effects).toBe(0);
  });
  it('retains all helper evidence, detached return fields and exact RNG anchors',()=>{
    for(const anchor of fixture.rngAnchors){const r=rngStep(anchor.seed),a=anchor as any;exact(Object.keys(r),['seed','signedProduct','increment','sum','nextSeed','uniform','drawCount']);exact(r.nextSeed,a.nextSeed);exact(r.uniform,a.uniformNumerator/a.uniformDenominator);exact(r.drawCount,1);if('signedLowProduct'in a)exact(r.signedProduct,a.signedLowProduct);if('sum'in a)exact(r.sum,a.sum);expect(Object.isFrozen(r)).toBe(true);}
    for(const [seed,code] of [[true,'NONFINITE'],[NaN,'NONFINITE'],[Infinity,'NONFINITE'],[-1,'INVALID_INPUT'],[.5,'INVALID_INPUT'],[4294967296,'INVALID_INPUT']] as const)fault(()=>rngStep(seed as number),code);
    const row=[1,0,0],opts={...options},trace=choiceTrace(),r=sampleNext(row,opts,trace,'chosen');
    exact(Object.keys(r),['classIDs','logits','scaled','base','rankCompact','rankIDs','topKMask','topKRunning','topKMass','topKP','nucleusCompact','nucleusIDs','nucleusBefore','nucleusRunning','nucleusCrossed','nucleusContinue','finalMask','finalRunning','finalMass','finalP','cdfCompact','cdfIDs','cdfBefore','cdfRunning','rng','selectedCDFIndex','sampledRow','sampledID','sampledProbability','candidateCount','positiveCount','fallback','tensors']);
    exact(Object.keys(r.base),['classIDs','logits','max','shifted','terms','denominator','logS','lse','probabilities','nextRow','nextID','nextProbability','tensors']);
    exact(trace.steps.map(s=>s.id),samplerStepIDs(3,'chosen'));exact(r.tensors.map(t=>t.id),samplerIDs);samplerCopies({steps:trace.steps,tensors:r.tensors},'','chosen');
    const before=JSON.stringify(r);row[0]=-40;opts.seed=100;exact(r.logits,[1,0,0]);expect(JSON.stringify(r)).toBe(before);expect(r.logits).not.toBe(r.tensors[0].values);expect(r.base.probabilities).not.toBe(r.tensors[9].values);expect(Object.isFrozen(r.finalP)).toBe(true);
    exact(record({seed:2782269413,topK:1}).tensors.find(t=>t.id==='RNGState')!.values,[2782269413,2147483648]);
  });
  it('handles computed score collapse, first crossing, p1 thin tails and genuine helper underflow',()=>{
    for(const sample of fixture.directHelperCases){const {result:r}=helper(sample.logits,sample.options),s=sample as any;exact(r.sampledID,s.sampledID);exact(r.candidateCount,s.candidateCount);if(s.scaled)exact(r.scaled,s.scaled);if(s.baseP)exact(r.base.probabilities,s.baseP);}
    const thin=helper([40,-40,-40],{temperature:.25}).result;exact(thin.nucleusCompact,[0,1,2]);exact(thin.nucleusContinue,[1,1,0]);expect(thin.finalP.every(p=>p>0)).toBe(true);expect(thin.finalP[1]).toBeLessThan(1e-100);
    const crossing=helper([0,0,-1],{topK:2,topP:.5}).result;exact(crossing.nucleusCompact,[0]);exact(crossing.nucleusCrossed,[1]);exact(crossing.finalP,[1,0,0]);
    for(const sample of fixture.boundaryHelperCases){const {result:r,trace}=helper(sample.logits,sample.options);exact(r.finalP,sample.finalP);exact(r.rng.uniform,sample.uniform);exact(r.sampledID,sample.sampledID);exact(r.fallback,0);const take=trace.steps.at(-1)!.outputs;if(sample.uniform===.5){exact(r.cdfRunning,[.5,1]);exact([take.below0,take.take0,take.take1],[0,0,1]);}else{exact(r.cdfRunning,[0,.5,1]);exact([take.positive0,take.below0,take.take0,take.take1],[0,0,0,1]);}}
  });
  it('rejects stale probability/cdf/flag copies without tolerance and protects Decimal zero spelling',()=>{
    const r=record();for(const mutate of [(x:any)=>x.tensors.find((t:any)=>t.id==='BaseP').values[2]*=1+Number.EPSILON,(x:any)=>x.steps.find((s:any)=>s.id==='sample_select').outputs.fallback=1,(x:any)=>x.tensors.find((t:any)=>t.id==='CDFRunning').values[0]=1]){const bad=clone(r);mutate(bad);expect(()=>samplerCopies(bad)).toThrow();}
    for(const zero of ['0','-0.000E-200','0E+100']){expect(decimalZero(zero)).toBe(true);expect(()=>enclose(Number.MIN_VALUE,{value:'0',error:zero})).toThrow();}
    expect(decimalZero('1e-400')).toBe(false);enclose(Number.MIN_VALUE,{value:'0',error:'1e-400'});expect(()=>enclose(0,{value:'1e-35',error:'1e-49'})).toThrow();expect(()=>enclose(1+Number.EPSILON,{value:'1',error:'0'})).toThrow();
  });
  it('deep-freezes and preserves input and deterministic fresh snapshots',()=>{const input={...DEFAULT_IV46},before=clone(input);const first=deriveIV46(input);exact(input,before);exact(first,deriveIV46(input));immutable(DEFAULT_IV46,deriveIV46);});
  it('grades all five real questions and tie/unique/defensive wording branches',()=>{
    const ids=['sampling-order','live-filter-shapes','live-cdf-and-rng','live-score-public-order','half-open-boundary-transfer'];
    for(const patch of [{},{z0:2,z1:1,z2:0},{V:5,z0:0,z2:1,z3:1,topK:1},{z0:0,z2:-1,topK:2,seed:2782269413}]){
      const r=record(patch),q=exercisesIV46(r),o=r.outputs;exact(q.map(x=>x.id),ids);exact(q.map(x=>x.answer),[1,2,0,2,1]);
      for(const x of q){expect(x.options.length).toBe(3);expect(x.explanation.length).toBeGreaterThan(50);expect(x.options[x.answer].length).toBeGreaterThan(20);}
      expect(q[1].options[2]).toContain(`FinalP[${o.classCount}]`);expect(q[1].options[2]).toContain(`CDFIDs[${o.candidateCount}]`);expect(q[2].options[0]).toContain(`public ID${o.sampledID}`);expect(q[2].prompt).toContain(JSON.stringify(values(r,'CDFRunning')));
      const scaled=values(r,'ScaledLogits'),tied=new Set(scaled).size<scaled.length;expect(q[3].prompt).toContain(tied?'At least one exact score tie':'All computed scaled scores are distinct');expect(q[3].options[2]).toContain(`FinalP[${o.sampledRow}]=${o.sampledProbability}`);expect(q[4].options[1]).toContain('b98');
    }
    // UI-only defensive text branch; deliberately NOT a reachable state/witness.
    const defensive=clone(record());defensive.outputs.fallback=1;expect(exercisesIV46(defensive)[2].options[0]).toContain('recorded last-positive fallback');
    exact(exercisesIV46(deriveIV46({...DEFAULT_IV46,V:2})),[]);
  });
});

it('direct options inspect every descriptor before any earlier numeric fault — SOURCE ONLY',()=>{
  let reads=0;
  for(const key of Object.keys(options)){
    const bad:any={...options,temperature:NaN};Object.defineProperty(bad,key,{enumerable:true,get(){reads++;throw Error('Option getter invoked');}});
    fault(()=>samplingOptions(bad,3),'INVALID_INPUT');
    const trace=choiceTrace();fault(()=>sampleNext([NaN,0,0],bad,trace),'INVALID_INPUT');exact(trace.steps,[]);
  }
  const methods=Object.assign({...options},{valueOf(){reads++;throw Error('Coercion invoked');}});
  fault(()=>samplingOptions(methods,3),'INVALID_INPUT');expect(reads).toBe(0);
});
