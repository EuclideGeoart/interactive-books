// SOURCE ONLY — every import, model/helper evaluation and assertion remains UNRUN.
import { describe,expect,it } from 'vitest';
import { NumericalFault } from '../../../src/platform/numerics';
import { generalizationData,generalizationTrace,evaluateGeneralization,generalizationSGD,type GeneralizationTrace } from '../../../src/parts/p13/model/generalization';
function fault(run:()=>unknown,code:string){try{run();}catch(error){expect(error).toBeInstanceOf(NumericalFault);if(!(error instanceof NumericalFault))throw error;expect(error.code).toBe(code);return;}throw Error('Expected known numerical fault');}
const data=(corrupt=0)=>generalizationData(corrupt,generalizationTrace(),'data');
describe('IV54 actual data/evaluation/SGD helper contract — SOURCE ONLY, UNRUN',()=>{
  it('computes the eight distinct fixed feature rows and only the first corrupted target',()=>{
    const clean=data(),noisy=data(1);expect(clean.map(row=>row[0])).toEqual([-1,-.5,.5,1,-.75,-.25,.25,.75]);
    expect(clean.map(row=>row.slice(1,3))).toEqual([[0,1],[0,.5],[.5,0],[1,0],[0,.75],[0,.25],[.25,0],[.75,0]]);
    expect(clean.every(row=>row[3]===Math.abs(row[0])&&row[4]===row[3])).toBe(true);expect(noisy[0]).toEqual([-1,0,1,1,1.5]);for(let i=1;i<8;i++)expect(noisy[i]).toEqual(clean[i]);
    expect(Object.isFrozen(clean)).toBe(true);expect(Object.isFrozen(clean[0])).toBe(true);
  });
  it('reconstructs the independent initial means, gradients and frozen selection',()=>{
    const rows=data(),full=evaluateGeneralization([0,0,0],rows,1,generalizationTrace(),'full'),restricted=evaluateGeneralization([0,0,0],rows,0,generalizationTrace(),'restricted');
    expect(full.observedTrainHalfMSE).toBe(5/16);expect(full.cleanTrainHalfMSE).toBe(5/16);expect(full.validationHalfMSE).toBe(5/32);expect(full.mathematicalGradient).toEqual([-5/16,-5/16,-3/4]);
    expect(restricted.mathematicalGradient).toEqual(full.mathematicalGradient);expect(restricted.effectiveGradient).toEqual([-5/16,0,-3/4]);expect(Object.is(restricted.effectiveGradient[1],0)).toBe(true);expect(restricted.mask).toEqual([1,0,1]);
    const changed=evaluateGeneralization([0,0,0],data(1),1,generalizationTrace(),'noisy');expect(changed.observedTrainHalfMSE).toBe(15/32);expect(changed.cleanTrainHalfMSE).toBe(5/16);expect(changed.validationHalfMSE).toBe(5/32);expect(changed.mathematicalGradient).toEqual([-5/16,-7/16,-7/8]);
  });
  it('updates all stored coordinates from the same old gradient and reevaluates genuine held-out points',()=>{
    const rows=data(),before=evaluateGeneralization([0,0,0],rows,1,generalizationTrace(),'before'),updated=generalizationSGD(before.theta,before.mathematicalGradient,before.effectiveGradient,1,.25,generalizationTrace(),'update');
    expect(updated.theta).toEqual([5/64,5/64,3/16]);const after=evaluateGeneralization(updated.theta,rows,1,generalizationTrace(),'after');expect(after.observedTrainHalfMSE).toBe(10061/65536);expect(after.validationHalfMSE).toBe(8381/131072);
    const noisyBefore=evaluateGeneralization([0,0,0],data(1),1,generalizationTrace(),'nb'),noisyUpdate=generalizationSGD(noisyBefore.theta,noisyBefore.mathematicalGradient,noisyBefore.effectiveGradient,1,.25,generalizationTrace(),'nu'),noisyAfter=evaluateGeneralization(noisyUpdate.theta,data(1),1,generalizationTrace(),'na');
    expect(noisyUpdate.theta).toEqual([5/64,7/64,7/32]);expect(noisyAfter.observedTrainHalfMSE).toBe(16201/65536);expect(noisyAfter.cleanTrainHalfMSE).toBe(8649/65536);expect(noisyAfter.validationHalfMSE).toBe(6969/131072);expect(noisyAfter.validationHalfMSE).toBeLessThan(after.validationHalfMSE);
  });
  it('retains the valid eta2 overshoot instead of applying an old learning-rate bound',()=>{
    const rows=data(),before=evaluateGeneralization([0,0,0],rows,1,generalizationTrace(),'b'),next=generalizationSGD(before.theta,before.mathematicalGradient,before.effectiveGradient,1,2,generalizationTrace(),'u'),after=evaluateGeneralization(next.theta,rows,1,generalizationTrace(),'a');
    expect(next.theta).toEqual([5/8,5/8,3/2]);expect(after.observedTrainHalfMSE).toBe(765/1024);expect(after.observedTrainHalfMSE).toBeGreaterThan(before.observedTrainHalfMSE);
  });
  it('forms every omission mean from three saved losses in original order',()=>{
    const trace=generalizationTrace(),r=evaluateGeneralization([0,0,0],data(),1,trace,'v'),losses=r.tensors.find(t=>t.id==='v_ValidationLoss')!.values;
    const halves=[0,1,2,3].map(i=>Number(losses[4*i+3]));
    for(let omitted=0;omitted<4;omitted++){let sum=0;for(let i=0;i<4;i++)if(i!==omitted)sum=sum+halves[i];expect(Object.is(r.omissionMeans[omitted],sum/3)).toBe(true);const saved=trace.steps.find(s=>s.id===`v_omit_${omitted}`)!;expect(saved.inputs.initialSum).toBe(0);expect(saved.inputs.divisor).toBe(3);expect(Object.values(saved.outputs).slice(0,3)).toHaveLength(3);}
    expect(r.omissionRange).toEqual([Math.min(...r.omissionMeans),Math.max(...r.omissionMeans)]);expect(r.predictions).toHaveLength(8); // Omissions do not create predictions or retraining.
  });
  it('guards numeric structure, exact effective gradients and positive frozen zero',()=>{
    fault(()=>evaluateGeneralization([0,0],data(),1,generalizationTrace(),'bad'),'SHAPE_MISMATCH');fault(()=>evaluateGeneralization([NaN,0,0],data(),1,generalizationTrace(),'bad'),'NONFINITE');
    const rows=data().map(row=>row.slice());delete rows[0][0];fault(()=>evaluateGeneralization([0,0,0],rows,1,generalizationTrace(),'bad'),'INVALID_INPUT');
    const g=[-5/16,-5/16,-3/4];fault(()=>generalizationSGD([0,0,0],g,g,0,.25,generalizationTrace(),'bad'),'INVALID_INPUT');fault(()=>generalizationSGD([0,-0,0],g,[-5/16,0,-3/4],0,.25,generalizationTrace(),'bad'),'INVALID_INPUT');fault(()=>generalizationSGD([0,0,0],g,[-5/16,-0,-3/4],0,.25,generalizationTrace(),'bad'),'INVALID_INPUT');
    fault(()=>generalizationSGD([0,0,0],g,g,1,2.1,generalizationTrace(),'bad'),'INVALID_INPUT');
  });
  it('uses the trusted structural observer protocol without private issuance or swallowed failures',()=>{
    const sentinel=new Error('unknown generalization observer'),observer:GeneralizationTrace={steps:[],add(){throw sentinel;}};
    expect(()=>generalizationData(0,observer,'data')).toThrow(sentinel);expect(()=>evaluateGeneralization([0,0,0],data(),1,observer,'eval')).toThrow(sentinel);
    const trace=generalizationTrace();generalizationData(0,trace,'same');fault(()=>generalizationData(0,trace,'same'),'INVALID_INPUT');expect(Object.isFrozen(trace)).toBe(true);
  });
});

it('captures the validated operand once on each side of the existing trace factory — SOURCE ONLY, UNRUN', () => {
  for (const side of ['inputs', 'outputs']) {
    let reads = 0; const changing = Object.defineProperty({}, 'value', { enumerable: true, get() { reads++; return reads === 1 ? -0 : NaN; } }) as Record<string, number>;
    const trace = generalizationTrace();
    trace.add('once', 'Title', 'x=x', 'Text', side === 'inputs' ? changing : { value: 1 }, side === 'outputs' ? changing : { value: 1 });
    expect(reads).toBe(1); expect(trace.steps).toHaveLength(1);
    expect(Object.is((side === 'inputs' ? trace.steps[0].inputs : trace.steps[0].outputs).value, -0)).toBe(true);
    expect(Object.isFrozen(trace.steps[0].inputs)).toBe(true); expect(Object.isFrozen(trace.steps[0].outputs)).toBe(true);
  }
});

it('keeps the existing ASCII prefix guard for all three public helpers — SOURCE ONLY, UNRUN', () => {
  const rows = data();
  for (const prefix of ['', '1bad', 'bad-prefix', 'ä', 'pair\n', 'pair\r', 'pair\r\n', 'pair\u2028', 'pair\u2029']) {
    fault(() => generalizationData(0, generalizationTrace(), prefix), 'INVALID_INPUT');
    fault(() => evaluateGeneralization([0, 0, 0], rows, 1, generalizationTrace(), prefix), 'INVALID_INPUT');
    fault(() => generalizationSGD([0, 0, 0], [0, 0, 0], [0, 0, 0], 1, .25, generalizationTrace(), prefix), 'INVALID_INPUT');
  }
  fault(() => generalizationData(NaN, generalizationTrace(), ''), 'INVALID_INPUT');
  const trace = generalizationTrace(); generalizationData(0, trace, 'A_09'); expect(trace.steps.every(s => s.id.startsWith('A_09_'))).toBe(true);
});
