// SOURCE ONLY — every import, model call and assertion is UNRUN.
import { describe,expect,it } from 'vitest';
import { DEFAULT_IV54,deriveIV54 } from '../../../src/parts/p13/model/iv54';
const defaults={capacity:1,updates:2,corrupt:0,eta:.25};
function fault(state:unknown,code:string){const result=deriveIV54(state);expect(result.status).toBe('unavailable');if(result.status!=='unavailable')throw Error('Expected complete unavailable result');expect(Object.keys(result)).toEqual(['status','code','reason']);expect(result.code).toBe(code);expect(result.reason.length).toBeGreaterThan(0);}
describe('IV54 exact raw-four boundary — SOURCE ONLY, UNRUN',()=>{
  it('publishes exact ordered defaults and requires complete own data fields',()=>{
    expect(DEFAULT_IV54).toEqual(defaults);expect(Object.keys(DEFAULT_IV54)).toEqual(Object.keys(defaults));
    for(const value of [null,undefined,[],{},true,1,'1',{...defaults,extra:0},new Date()])fault(value,'INVALID_INPUT');
    for(const key of Object.keys(defaults)){const value:Record<string,unknown>={...defaults};delete value[key];fault(value,'INVALID_INPUT');}
    expect(deriveIV54(Object.assign(Object.create(null),defaults)).status).toBe('defined');
  });
  for(const key of Object.keys(defaults))it(`rejects nonnumbers and nonfinite ${key}`,()=>{for(const value of [true,false,null,undefined,'1',[],{},NaN,Infinity,-Infinity])fault({...defaults,[key]:value},'NONFINITE');});
  it('captures all descriptors before values and checks all finite values before any domains',()=>{
    let reads=0;const value={...defaults};Object.defineProperty(value,'capacity',{enumerable:true,get(){reads++;return 1;}});fault(value,'INVALID_INPUT');expect(reads).toBe(0);
    fault({...defaults,[Symbol('extra')]:0},'INVALID_INPUT');fault(Object.assign(Object.create({capacity:1}),defaults),'INVALID_INPUT');
    fault({...defaults,capacity:2,eta:NaN},'NONFINITE');fault({...defaults,updates:4,corrupt:'1'},'NONFINITE');fault({...defaults,updates:0,eta:Infinity},'NONFINITE');
  });
  for(const [key,values] of Object.entries({capacity:[-1,.5,2],updates:[-1,.5,4],corrupt:[-1,.5,2],eta:[-.1,2.1,Number.MAX_VALUE]}))it(`rejects finite domain ${key}`,()=>{for(const value of values)fault({...defaults,[key]:value},'INVALID_INPUT');});
  it('accepts actual zero steps, no-effect eta, valid eta2 and all model/quality choices',()=>{
    const cases=[{capacity:0,updates:0,corrupt:0,eta:0},{capacity:1,updates:3,corrupt:1,eta:2},{capacity:0,updates:1,corrupt:1,eta:-0},{capacity:1,updates:2,corrupt:0,eta:Number.MIN_VALUE}];
    for(const state of cases){const r=deriveIV54(state);expect(r.status).toBe('defined');if(r.status==='defined'){expect(Object.keys(r)).toEqual(['status','outputs','steps','tensors','texts']);expect(r.steps.length).toBeLessThanOrEqual(512);}}
  });
  it('propagates unknown reflection errors and leaves caller input unchanged',()=>{
    const sentinel=new Error('unknown IV54 ownKeys');expect(()=>deriveIV54(new Proxy({...defaults},{ownKeys(){throw sentinel;}}))).toThrow(sentinel);
    const value={...defaults},before=JSON.stringify(value);deriveIV54(value);expect(JSON.stringify(value)).toBe(before);
  });
});
