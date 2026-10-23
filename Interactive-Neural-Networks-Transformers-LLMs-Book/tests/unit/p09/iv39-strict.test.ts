// Mechanical strict-entry extraction SOURCE. All imports/calls/checks UNRUN.
import {expect,it} from 'vitest';
import {DEFAULT_IV39,deriveIV39,evaluateIV39} from '../../../src/parts/p09/model/iv39';
it('keeps every defined wrapper record identical to the genuine strict calculation — UNRUN',()=>{
 for(const merges of [0,1,2])for(const text of ['a','ab','aa','ba','bb']){const state={...DEFAULT_IV39,text,merges};expect(deriveIV39(state)).toEqual(evaluateIV39(state));}
});
it('preserves SAME unexpected errors in strict composition and the existing chapter wrapper behavior — UNRUN',()=>{
 const marker=new RangeError('actual tokenizer reflection failure');
 const state=new Proxy({...DEFAULT_IV39},{ownKeys(){throw marker;}});
 try{evaluateIV39(state);throw Error('The strict calculation swallowed an unknown object.');}catch(error){expect(error).toBe(marker);}
 expect(deriveIV39(state)).toEqual({status:'unavailable',code:'UNAVAILABLE',reason:marker.message});
});
