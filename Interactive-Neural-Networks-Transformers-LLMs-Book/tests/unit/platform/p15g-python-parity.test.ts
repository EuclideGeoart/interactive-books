// Contract-FIRST SOURCE; actual A metadata subsequently adopted. Every import, capture, process and check UNRUN.
import { expect, it } from 'vitest';
import { resolve } from 'node:path';
import { ROOT, launchAsync as launch, pythonAsync as python } from '../p13/a_support';
import { clone, transport } from '../p13/float_support';
import { DEFAULT_IV65, deriveIV65 } from '../../../src/parts/p15/model/iv65';
const canonical=resolve(ROOT,'code/python/p15/iv65.py'),authority=resolve(ROOT,'oracle/p15/iv65_exact.py');
async function admit(state:unknown,record:any) {
  const report=JSON.parse(await python([authority,'--verify','-'],transport({state,record})));
  const expected=record.status==='defined'?{status:'verified',chapter:'IV-65',scope:'complete-ordered-public-record',frames:record.steps.length,tensors:record.tensors.length,outputs:Object.keys(record.outputs).length,texts:Object.keys(record.texts).length}
    :{status:'verified-expected-fault',chapter:'IV-65',scope:'complete-unavailable-record',code:record.code};
  expect(Object.keys(report)).toEqual(Object.keys(expected));expect(report).toEqual(expected);
}
const cases:unknown[]=[DEFAULT_IV65,{...DEFAULT_IV65,m:4,blend:1},{...DEFAULT_IV65,m:2,blend:0},{...DEFAULT_IV65,m:5},{...DEFAULT_IV65,m:6,blend:1},
  {...DEFAULT_IV65,tau:0},{...DEFAULT_IV65,tau:1},{...DEFAULT_IV65,p0:.5,p1:.5,p2:.5,p3:.5,p4:.5,p5:.5},
  {...DEFAULT_IV65,p0:.75,p1:.75,p2:.75,p3:.75,p4:.75,p5:.75},{...DEFAULT_IV65,p1:Number.MIN_VALUE},
  {...DEFAULT_IV65,p0:0,p1:2**-27,p2:0,p3:1,p4:1,p5:0},{...DEFAULT_IV65,p0:0,p1:2**-27,p2:2**-27,p3:1,p4:1,p5:0},
  {...DEFAULT_IV65,p1:-0,m:2,blend:0},{...DEFAULT_IV65,p1:-0,m:2,blend:-0},null,[],{},
  {...DEFAULT_IV65,m:.5},{...DEFAULT_IV65,m:7},{...DEFAULT_IV65,p0:-.1},{...DEFAULT_IV65,tau:1.1},{...DEFAULT_IV65,blend:2},{...DEFAULT_IV65,extra:0}];
it('admits actual TypeScript and separate canonical WHOLE records before any parity or mutation claim — UNRUN',async ()=>{
  for(const state of cases) {
    const actual:any=deriveIV65(state); // One actual TS capture; no generated positive gold.
    const reference=JSON.parse(await python([canonical,'-'],transport(state)));
    await admit(state,actual);await admit(state,reference);
    expect(reference.status).toBe(actual.status);expect(Object.keys(reference)).toEqual(Object.keys(actual));
    if(actual.status!=='defined')continue;
    const changed=clone(actual);changed.steps[0].label+=' changed';
    const result=await launch([authority,'--verify','-'],transport({state,record:changed}));
    expect(result.status).toBe(1);expect(JSON.parse(result.stdout).status).toBe('verification-failed');
    for(const field of ['steps','tensors','outputs','texts']) {
      const missing=clone(actual);delete missing[field];
      expect((await launch([authority,'--verify','-'],transport({state,record:missing}))).status).toBe(1);
    }
  }
},300_000);
