// SOURCE ONLY — every import, helper computation, dictionary scan and assertion is UNRUN.
import { describe,expect,it } from 'vitest';
import { NumericalFault } from '../../../src/platform/numerics';
import { evaluateTransfer,memorizeTransfer,transferData,transferSGD,transferTrace,type TransferTrace } from '../../../src/parts/p14/model/transfer';
const all=[1,1,1,1],diagonal=[1,0,0,1],prepared=[295/1024,0,0,295/1024];
const data=()=>transferData(transferTrace(),'data');
describe('IV55 actual matrix, objective, gradient and memorizer mechanisms — SOURCE ONLY, UNRUN',()=>{
 it('computes two distinct target rules over eight fixed feature rows',()=>{
  const rows=data();expect(rows.map(row=>row[0])).toEqual([-1,-.5,.5,1,-.75,-.25,.25,.75]);expect(rows.every(row=>row.length===7)).toBe(true);
  expect(rows[0]).toEqual([-1,0,1,0,1,.5,1]);expect(rows[1]).toEqual([-.5,0,.5,0,.5,.25,.5]);expect(rows[2]).toEqual([.5,.5,0,.5,0,.5,-.25]);expect(rows[3]).toEqual([1,1,0,1,0,1,-.5]);
  expect(Object.isFrozen(rows)).toBe(true);expect(Object.isFrozen(rows[0])).toBe(true);
 });
 it('averages FOUR samples of SUMMED output half-losses and differentiates all four weights',()=>{
  const rows=data(),pre=evaluateTransfer([0,0,0,0],rows,0,all,transferTrace(),'pre'),adapt=evaluateTransfer([0,0,0,0],rows,1,all,transferTrace(),'adapt');
  expect(pre.trainHalfMSE).toBe(5/16);expect(pre.validationHalfMSE).toBe(5/32);expect(pre.mathematicalGradient).toEqual([-5/16,0,0,-5/16]);
  expect(adapt.trainHalfMSE).toBe(25/64);expect(adapt.validationHalfMSE).toBe(25/128);expect(adapt.mathematicalGradient).toEqual([-5/16,-5/32,5/32,-5/16]);expect(adapt.predictions).toHaveLength(16);
  // Dividing the summed two-output objective by eight would fail these anchors.
 });
 it('actually pretrains from positive zeros with a simultaneous current-gradient update',()=>{
  const rows=data();let weights=[0,0,0,0];const anchors=[[5/32,0,0,5/32],[295/1024,0,0,295/1024],[13085/32768,0,0,13085/32768]];
  for(let s=0;s<3;s++){const current=evaluateTransfer(weights,rows,0,all,transferTrace(),`stage${s}`),next=transferSGD(weights,current.mathematicalGradient,current.effectiveGradient,all,.5,transferTrace(),`update${s}`);expect(next.weights).toEqual(anchors[s]);weights=next.weights;}
 });
 it('fine-tunes the actual prepared state and compares a fresh start on the SAME adaptation task',()=>{
  const rows=data(),before=evaluateTransfer(prepared,rows,1,all,transferTrace(),'before');expect(before.trainHalfMSE).toBe(3967925/16777216);expect(before.validationHalfMSE).toBe(3967925/33554432);expect(before.mathematicalGradient).toEqual([-3645/16384,-5/32,5/32,-3645/16384]);
  const next=transferSGD(before.weights,before.mathematicalGradient,before.effectiveGradient,all,.5,transferTrace(),'fine'),after=evaluateTransfer(next.weights,rows,1,all,transferTrace(),'after');expect(next.weights).toEqual([13085/32768,5/64,-5/64,13085/32768]);expect(after.trainHalfMSE).toBe(2892617325/17179869184);expect(after.validationHalfMSE).toBe(2892617325/34359738368);
  const fresh=evaluateTransfer([0,0,0,0],rows,1,all,transferTrace(),'fresh'),freshNext=transferSGD(fresh.weights,fresh.mathematicalGradient,fresh.effectiveGradient,all,.5,transferTrace(),'freshUpdate'),freshAfter=evaluateTransfer(freshNext.weights,rows,1,all,transferTrace(),'freshAfter');expect(freshNext.weights).toEqual([5/32,5/64,-5/64,5/32]);expect(freshAfter.trainHalfMSE).toBe(18225/65536);expect(freshAfter.validationHalfMSE).toBe(18225/131072);
 });
 it('retains mathematical frozen-coordinate derivatives and preserves the old stored words',()=>{
  const rows=data(),before=evaluateTransfer(prepared,rows,1,diagonal,transferTrace(),'before'),next=transferSGD(before.weights,before.mathematicalGradient,before.effectiveGradient,diagonal,.5,transferTrace(),'update'),after=evaluateTransfer(next.weights,rows,1,diagonal,transferTrace(),'after');
  expect(before.mathematicalGradient[1]).toBe(-5/32);expect(before.mathematicalGradient[2]).toBe(5/32);expect(Object.is(before.effectiveGradient[1],0)).toBe(true);expect(Object.is(before.effectiveGradient[2],0)).toBe(true);expect(next.weights).toEqual([13085/32768,0,0,13085/32768]);expect(after.trainHalfMSE).toBe(3279279725/17179869184);expect(after.validationHalfMSE).toBe(3279279725/34359738368);
  const arbitrary=transferSGD([.125,-0,.5,.75],[-1,2,-3,4],[-1,0,0,4],diagonal,.5,transferTrace(),'arbitrary');expect(arbitrary.weights[0]).toBe(.625);expect(Object.is(arbitrary.weights[1],-0)).toBe(true);expect(arbitrary.weights[2]).toBe(.5);expect(arbitrary.weights[3]).toBe(-1.25);
 });
 it('constructs a real perfect-training memorizer without changing the held-out fallback predictions',()=>{
  const rows=data(),pre=evaluateTransfer(prepared,rows,0,all,transferTrace(),'prepared'),trace=transferTrace(),lookup=memorizeTransfer(rows,pre.predictions,trace,'lookup');
  expect(lookup.matches).toEqual([0,1,2,3,-1,-1,-1,-1]);expect(Object.is(lookup.trainHalfMSE,0)).toBe(true);expect(lookup.validationHalfMSE).toBe(3967925/33554432);
  for(let i=0;i<8;i++)expect(lookup.predictions.slice(2*i,2*i+2)).toEqual(i<4?rows[i].slice(5,7):pre.predictions.slice(2*i,2*i+2));
  expect(trace.steps.length).toBeGreaterThan(0);expect(lookup.tensors.length).toBeGreaterThan(0); // All comparisons/selections/losses are retained; exact inventory follows actual FIRST adoption.
 });
 it('retains the FIRST coherent duplicate key while continuing all four comparisons',()=>{
  const rows=data().map(row=>row.slice());rows[1]=rows[0].slice();
  const pre=evaluateTransfer(prepared,rows,0,all,transferTrace(),'pre'),trace=transferTrace(),lookup=memorizeTransfer(rows,pre.predictions,trace,'lookup');
  expect(lookup.matches).toEqual([0,0,2,3,-1,-1,-1,-1]);
  for(const sample of [0,1]){
   const scan=trace.steps.find(step=>step.id===`lookup_scan_${sample}`)!,selection=trace.steps.find(step=>step.id===`lookup_select_${sample}`)!;
   expect(scan.outputs.equal0).toBe(1);expect(scan.outputs.equal1).toBe(1);expect(scan.outputs.match1).toBe(0);expect(scan.outputs.match3).toBe(0);
   expect(Object.keys(scan.outputs)).toEqual(['equal0','match0','equal1','match1','equal2','match2','equal3','match3']);
   expect(selection.outputs.sourceSample).toBe(0);expect(selection.outputs.sourceIndex0).toBe(1);expect(selection.outputs.sourceIndex1).toBe(2);
  }
 });
 it('uses a structural trusted observer and propagates unforeseen observer failures',()=>{
  const sentinel=new Error('unknown IV55 observer'),observer:TransferTrace={steps:[],add(){throw sentinel;}};
  expect(()=>transferData(observer,'data')).toThrow(sentinel);expect(()=>evaluateTransfer([0,0,0,0],data(),0,all,observer,'eval')).toThrow(sentinel);
 });
});

// These invalid cases follow the actual numerical FIRST guards read from transfer.ts.
function fault(run:()=>unknown,code:string){try{run();}catch(error){expect(error).toBeInstanceOf(NumericalFault);if(!(error instanceof NumericalFault))throw error;expect(error.code).toBe(code);return;}throw Error('Expected a known numerical helper fault');}
describe('IV55 helper boundaries and floating old-word rules — SOURCE ONLY, UNRUN',()=>{
 it('rejects holes, exotic arrays and nonfinite entries before numerical operations',()=>{
  fault(()=>evaluateTransfer([0,0,0],data(),0,all,transferTrace(),'bad'),'SHAPE_MISMATCH');
  const rows=data().map(row=>row.slice());delete rows[0][0];fault(()=>evaluateTransfer([0,0,0,0],rows,0,all,transferTrace(),'bad'),'INVALID_INPUT');
  fault(()=>evaluateTransfer([NaN,0,0,0],data(),0,all,transferTrace(),'bad'),'NONFINITE');
  const exotic=[0,0,0,0];Object.setPrototypeOf(exotic,null);fault(()=>evaluateTransfer(exotic,data(),0,all,transferTrace(),'bad'),'INVALID_INPUT');
  const accessor=[0,0,0,0];let reads=0;Object.defineProperty(accessor,'0',{get(){reads++;return 0;}});fault(()=>evaluateTransfer(accessor,data(),0,all,transferTrace(),'bad'),'INVALID_INPUT');expect(reads).toBe(0);
 });
 it('validates finite values before task, mask and rate domains and checks effective words',()=>{
  fault(()=>evaluateTransfer([0,0,0,0],data(),2,[1,NaN,1,1],transferTrace(),'bad'),'NONFINITE');
  fault(()=>transferSGD([0,0,0,0],[0,0,0,0],[0,0,0,0],[1,2,0,1],NaN,transferTrace(),'bad'),'NONFINITE');
  fault(()=>transferSGD([0,0,0,0],[1,2,3,4],[1,2,3,4],diagonal,.5,transferTrace(),'bad'),'INVALID_INPUT');
  fault(()=>transferSGD([0,0,0,0],[1,2,3,4],[1,-0,0,4],diagonal,.5,transferTrace(),'bad'),'INVALID_INPUT');
  fault(()=>transferSGD([0,0,0,0],[1,2,3,4],[1,0,0,4],diagonal,2.1,transferTrace(),'bad'),'INVALID_INPUT');
 });
 it('allows finite ambient states outside raw-control bounds and reports real intermediate overflow',()=>{
  expect(evaluateTransfer([3,0,0,-3],data(),1,all,transferTrace(),'ambient').weights).toEqual([3,0,0,-3]);
  fault(()=>evaluateTransfer([Number.MAX_VALUE,0,0,0],data(),1,all,transferTrace(),'overflow'),'NONFINITE');
  fault(()=>memorizeTransfer(data(),Array(16).fill(Number.MAX_VALUE),transferTrace(),'overflow'),'NONFINITE');
 });
});

it('captures the validated operand once on each side of the existing trace factory — SOURCE ONLY, UNRUN', () => {
  for (const side of ['inputs', 'outputs']) {
    let reads = 0; const changing = Object.defineProperty({}, 'value', { enumerable: true, get() { reads++; return reads === 1 ? -0 : NaN; } }) as Record<string, number>;
    const trace = transferTrace();
    trace.add('once', 'Title', 'x=x', 'Text', side === 'inputs' ? changing : { value: 1 }, side === 'outputs' ? changing : { value: 1 });
    expect(reads).toBe(1); expect(trace.steps).toHaveLength(1);
    expect(Object.is((side === 'inputs' ? trace.steps[0].inputs : trace.steps[0].outputs).value, -0)).toBe(true);
    expect(Object.isFrozen(trace.steps[0].inputs)).toBe(true); expect(Object.isFrozen(trace.steps[0].outputs)).toBe(true);
  }
});

it('keeps the existing ASCII prefix guard for all four public helpers — SOURCE ONLY, UNRUN', () => {
  const rows = data();
  for (const prefix of ['', '1bad', 'bad-prefix', 'ä', 'pair\n', 'pair\r', 'pair\r\n', 'pair\u2028', 'pair\u2029']) {
    fault(() => transferData(transferTrace(), prefix), 'INVALID_INPUT');
    fault(() => evaluateTransfer([0, 0, 0, 0], rows, 0, all, transferTrace(), prefix), 'INVALID_INPUT');
    fault(() => transferSGD([0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], all, .5, transferTrace(), prefix), 'INVALID_INPUT');
    fault(() => memorizeTransfer(rows, Array(16).fill(0), transferTrace(), prefix), 'INVALID_INPUT');
  }
  fault(() => evaluateTransfer([NaN, 0, 0, 0], rows, 0, all, transferTrace(), ''), 'INVALID_INPUT');
  const trace = transferTrace(); transferData(trace, 'A_09'); expect(trace.steps.every(s => s.id.startsWith('A_09_'))).toBe(true);
});
