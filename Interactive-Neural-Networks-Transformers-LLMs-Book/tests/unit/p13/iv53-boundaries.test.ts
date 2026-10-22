// SOURCE ONLY — all imports, model calls and assertions are UNRUN.
import { describe,expect,it } from 'vitest';
import { DEFAULT_IV53,deriveIV53 } from '../../../src/parts/p13/model/iv53';
import type { TextState } from '../../../src/parts/p09/model/text';
const defaults={seed:0,split:1,mode:0,eta:.1,optimizer:1};
function fault(value:unknown,code:string){
  const result=deriveIV53(value as TextState);expect(result.status).toBe('unavailable');
  if(result.status!=='unavailable')throw Error('Expected complete unavailable record');
  expect(Object.keys(result)).toEqual(['status','code','reason']);expect(result.code).toBe(code);expect(result.reason.length).toBeGreaterThan(0);return result;
}
describe('IV53 exact raw-five trust boundary — SOURCE ONLY, UNRUN',()=>{
  it('publishes exact ordered defaults and requires complete replacement',()=>{
    expect(Object.keys(DEFAULT_IV53)).toEqual(Object.keys(defaults));expect(DEFAULT_IV53).toEqual(defaults);
    for(const value of [null,undefined,[],{},true,1,'seed',new Date(),{...defaults,extra:0}])fault(value,'INVALID_INPUT');
    for(const key of Object.keys(defaults)){const value:Record<string,unknown>={...defaults};delete value[key];fault(value,'INVALID_INPUT');}
    const nullPrototype=Object.assign(Object.create(null),defaults);expect(deriveIV53(nullPrototype).status).toBe('defined');
  });
  for(const key of Object.keys(defaults))it(`rejects nonnumbers/nonfinite ${key} without coercion`,()=>{
    for(const value of [true,false,null,undefined,'1',{},[],NaN,Infinity,-Infinity])fault({...defaults,[key]:value},'NONFINITE');
  });
  it('validates all own descriptors before reads and all finite values before finite domains',()=>{
    let reads=0;const accessor={...defaults};Object.defineProperty(accessor,'seed',{enumerable:true,get(){reads++;return 0;}});
    fault(accessor,'INVALID_INPUT');expect(reads).toBe(0);
    const symbol={...defaults,[Symbol('extra')]:0};fault(symbol,'INVALID_INPUT');
    const inherited=Object.assign(Object.create({seed:0}),defaults);fault(inherited,'INVALID_INPUT');
    const hidden={...defaults};Object.defineProperty(hidden,'extra',{value:0,enumerable:false});fault(hidden,'INVALID_INPUT');
    fault({...defaults,seed:-1,optimizer:NaN},'NONFINITE');
    fault({...defaults,split:3,eta:'0.1'},'NONFINITE');
  });
  const invalids:Record<string,number[]>={seed:[-1,.5,4294967296,Number.MAX_VALUE],split:[0,1.5,3],mode:[-1,.5,4],eta:[-.1,1.1],optimizer:[-1,.5,2]};
  for(const [key,values] of Object.entries(invalids))it(`rejects finite domain ${key}`,()=>{for(const value of values)fault({...defaults,[key]:value},'INVALID_INPUT');});
  it('accepts actual uint32 endpoints, both splits, all declared recovery modes and zero learning rate',()=>{
    const cases:TextState[]=[{seed:4294967295},{split:2},{mode:1},{mode:2},{mode:3},{eta:0},{eta:1},{optimizer:0},{optimizer:0,eta:0,seed:2147483648}];
    for(const patch of cases){const result=deriveIV53({...defaults,...patch});expect(result.status).toBe('defined');if(result.status==='defined'){expect(Object.keys(result)).toEqual(['status','outputs','steps','tensors','texts']);expect(result.steps.length).toBeLessThanOrEqual(512);}}
  });
  it('propagates unknown reflection failures and leaves raw input unchanged',()=>{
    const sentinel=new Error('unknown IV53 ownKeys sentinel');
    expect(()=>deriveIV53(new Proxy({...defaults},{ownKeys(){throw sentinel;}}))).toThrow(sentinel);
    const raw={...defaults},before=JSON.stringify(raw);deriveIV53(raw);expect(JSON.stringify(raw)).toBe(before);
  });
});
