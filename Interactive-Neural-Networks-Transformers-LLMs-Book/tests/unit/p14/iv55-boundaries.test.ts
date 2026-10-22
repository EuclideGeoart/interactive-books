// SOURCE ONLY — all authored imports, model computations and assertions remain UNRUN.
import { describe,expect,it } from 'vitest';
import { DEFAULT_IV55,deriveIV55 } from '../../../src/parts/p14/model/iv55';
const defaults={preUpdates:2,updates:1,scope:0,eta:.5};
function fault(value:unknown,code:string){const r=deriveIV55(value);expect(r.status).toBe('unavailable');if(r.status!=='unavailable')throw Error('Expected known complete unavailable record');expect(Object.keys(r)).toEqual(['status','code','reason']);expect(r.code).toBe(code);expect(r.reason.length).toBeGreaterThan(0);}
describe('IV55 complete four-input boundary — SOURCE ONLY, UNRUN',()=>{
 it('publishes actual ordered frozen defaults and requires a complete own-data record',()=>{
  expect(DEFAULT_IV55).toEqual(defaults);expect(Object.keys(DEFAULT_IV55)).toEqual(['preUpdates','updates','scope','eta']);expect(Object.isFrozen(DEFAULT_IV55)).toBe(true);
  for(const value of [null,undefined,[],{},true,1,'1',new Date(),{...defaults,extra:0}])fault(value,'INVALID_INPUT');
  for(const key of Object.keys(defaults)){const value:Record<string,unknown>={...defaults};delete value[key];fault(value,'INVALID_INPUT');}
  expect(deriveIV55(Object.assign(Object.create(null),defaults)).status).toBe('defined');expect(deriveIV55(Object.freeze({...defaults})).status).toBe('defined');
  const hidden={};for(const [key,value] of Object.entries(defaults))Object.defineProperty(hidden,key,{value});expect(deriveIV55(hidden).status).toBe('defined');
 });
 for(const key of Object.keys(defaults))it(`rejects actual nonnumeric/nonfinite ${key}`,()=>{for(const value of [true,false,null,undefined,'1',[],{},NaN,Infinity,-Infinity,Symbol('nonnumeric'),1n])fault({...defaults,[key]:value},'NONFINITE');});
 it('captures all descriptors before values, then checks all finite numbers before any domains',()=>{
  let reads=0;const accessor={...defaults,preUpdates:NaN};Object.defineProperty(accessor,'eta',{enumerable:true,get(){reads++;return .5;}});fault(accessor,'INVALID_INPUT');expect(reads).toBe(0);
  fault({...defaults,[Symbol('extra')]:0},'INVALID_INPUT');fault(Object.assign(Object.create({extra:1}),defaults),'INVALID_INPUT');
  fault({...defaults,preUpdates:4,eta:NaN},'NONFINITE');fault({...defaults,updates:-1,scope:'0'},'NONFINITE');fault({...defaults,scope:2,eta:Infinity},'NONFINITE');fault({...defaults,updates:0,eta:Infinity},'NONFINITE');
 });
 for(const [key,values] of Object.entries({preUpdates:[-1,.5,4,Number.MAX_VALUE],updates:[-1,.5,4],scope:[-1,.5,2],eta:[-.1,2.1,Number.MAX_VALUE]}))it(`rejects finite domain ${key}`,()=>{for(const value of values)fault({...defaults,[key]:value},'INVALID_INPUT');});
 it('accepts no pretraining, no fine updates, zero/subnormal rates and either adaptation scope',()=>{
  for(const state of [{preUpdates:0,updates:0,scope:0,eta:0},{preUpdates:3,updates:3,scope:1,eta:2},{preUpdates:0,updates:3,scope:1,eta:-0},{preUpdates:2,updates:1,scope:0,eta:Number.MIN_VALUE}]){const r=deriveIV55(state);expect(r.status).toBe('defined');if(r.status==='defined'){expect(Object.keys(r)).toEqual(['status','outputs','steps','tensors','texts']);expect(r.steps.length).toBeLessThanOrEqual(512);}}
 });
 it('propagates unknown reflection failures and does not mutate caller data',()=>{
  const sentinel=new Error('unknown IV55 reflection failure');expect(()=>deriveIV55(new Proxy({...defaults},{ownKeys(){throw sentinel;}}))).toThrow(sentinel);
  const value={...defaults},before=Object.entries(value);deriveIV55(value);expect(Object.entries(value)).toEqual(before);
 });
});
