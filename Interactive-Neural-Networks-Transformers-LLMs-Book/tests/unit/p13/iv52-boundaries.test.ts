// SOURCE ONLY — imports, derivations and assertions are entirely UNRUN.
import { describe,expect,it } from 'vitest';
import { DEFAULT_IV52,deriveIV52 } from '../../../src/parts/p13/model/iv52';
import type { TextState } from '../../../src/parts/p09/model/text';
import { defined } from './a_support';
const same=(actual:unknown,expected:unknown)=>expect(JSON.stringify(actual)).toBe(JSON.stringify(expected));
const defaults:TextState={...DEFAULT_IV52};
const keys=['docA','docB','merges','batchSize','u00','u01','u02','u03','u04','u10','u11','u12','u13','u14','b0','b1','b2','b3','b4','eta','optimizer','beta1','beta2','epsilon','mA0','mA1','mB0','mB1'];
function fault(raw:unknown,code:string){const r=deriveIV52(raw as TextState);expect(r.status).toBe('unavailable');if(r.status==='unavailable'){expect(Object.keys(r)).toEqual(['status','code','reason']);expect(r.code).toBe(code);expect(r.reason.length).toBeGreaterThan(0);}return r;}
describe('IV52 raw28 and failure precedence — SOURCE ONLY, UNRUN',()=>{
  it('requires all descriptors before captured values and validates every inactive field',()=>{
    expect(Object.keys(defaults)).toEqual(keys);
    for(const key of keys){
      const missing={...defaults};delete missing[key];fault(missing,'INVALID_INPUT');
      for(const bad of [undefined,null,true,{},[],NaN,Infinity,-Infinity])fault({...defaults,[key]:bad},key==='docA'||key==='docB'?'INVALID_INPUT':'NONFINITE');
      if(key!=='docA'&&key!=='docB')fault({...defaults,[key]:'1'},'NONFINITE');
      let reads=0;const accessor={...defaults};Object.defineProperty(accessor,key,{get(){reads++;throw Error('getter invoked');}});fault(accessor,'INVALID_INPUT');expect(reads).toBe(0);
    }
    for(const raw of [null,[],new Date(),Object.create(defaults),{...defaults,extra:0},{...defaults,[Symbol('extra')]:0}])fault(raw,'INVALID_INPUT');
    fault({...defaults,batchSize:1,mB1:2},'INVALID_INPUT');fault({...defaults,merges:0,u04:NaN},'NONFINITE');fault({...defaults,optimizer:0,beta2:1},'INVALID_INPUT');
    for(const [key,value] of [['merges',3],['batchSize',0],['batchSize',1.5],['u00',2.0001],['u14',-2.0001],['b0',4.0001],['eta',-1],['eta',1.0001],['optimizer',2],['beta1',1],['beta2',-Number.MIN_VALUE],['epsilon',0],['epsilon',1.0001],['mA1',.5],['mB1',2],['u04',Number.MAX_VALUE]] as const)fault({...defaults,[key]:value},'INVALID_INPUT');
  });
  it('checks both string types, then all numerics, then A and B semantics before the mask denominator',()=>{
    const string=fault({...defaults,docA:'\ud800',docB:1,eta:NaN},'INVALID_INPUT');if(string.status==='unavailable')expect(string.reason).toContain('docB');
    const numeric=fault({...defaults,docA:'\ud800',mB1:NaN},'NONFINITE');if(numeric.status==='unavailable')expect(numeric.reason).toContain('mB1');
    const early={...defaults,docA:1};Object.defineProperty(early,'mB1',{get(){throw Error('getter invoked');}});const descriptor=fault(early,'INVALID_INPUT');if(descriptor.status==='unavailable')expect(descriptor.reason).toContain('mB1');
    const a=fault({...defaults,docA:'',docB:'aaa'},'UNAVAILABLE');if(a.status==='unavailable')expect(a.reason).toContain('docA');
    fault({...defaults,docB:'\ud800',mA0:0,mA1:0,mB0:0,mB1:0},'INVALID_INPUT');
    fault({...defaults,batchSize:1,mA0:0,mA1:1,mB0:1,mB1:1},'UNAVAILABLE'); // A has one actual row; inactive A1/B masks cannot rescue it.
    fault({...defaults,mA0:0,mA1:0,mB0:0,mB1:0},'UNAVAILABLE');
  });
  it('preserves outer UTF16, strict surrogate, byte-size, alphabet and empty ordering for both docs',()=>{
    for(const field of ['docA','docB'])for(const [text,code] of [['aaa','UNSUPPORTED_SIZE'],['aa\ud800','UNSUPPORTED_SIZE'],['\ud800','INVALID_INPUT'],['a\udc00','INVALID_INPUT'],['é\ud800','INVALID_INPUT'],['😀','UNSUPPORTED_SIZE'],['€','UNSUPPORTED_SIZE'],['é','UNAVAILABLE'],['a ','UNAVAILABLE'],['','UNAVAILABLE']] as const)fault({...defaults,[field]:text},code);
  });
  it('avoids original Proxy get traps, accepts reordered/null-prototype data and propagates unknown failures',()=>{
    const raw=new Proxy({...defaults},{get(){throw Error('original get trap invoked');}});same(deriveIV52(raw),deriveIV52(defaults));
    same(deriveIV52(Object.fromEntries(Object.entries(defaults).reverse())),deriveIV52(defaults));same(deriveIV52(Object.assign(Object.create(null),defaults)),deriveIV52(defaults));
    const sentinel=new Error('unknown iv52 reflection sentinel');expect(()=>deriveIV52(new Proxy({...defaults},{getPrototypeOf(){throw sentinel;}}))).toThrow(sentinel);
  });
  it('accepts a real update beyond initial bias bounds and exposes a valid loss-increase counterexample',()=>{
    const patch:TextState={docA:'a',docB:'aa',merges:0,batchSize:2,eta:1,optimizer:0,mA0:1,mA1:1,mB0:1,mB1:0,b0:1,b1:-4,b2:-1,b3:0,b4:0};
    for(const key of keys.filter(k=>k.startsWith('u')))patch[key]=0;
    const r=defined(deriveIV52({...defaults,...patch}));expect(r.outputs.validTargets).toBe(2);expect(r.outputs.completedUpdates).toBe(1);expect(r.outputs.meanNLLAfter).toBeGreaterThan(r.outputs.meanNLLBefore);
    // Independent exact-real proof is recorded before producer source in B_FIRST_PREPARATION; full RN/parity witness is a separate obligation.
  });
});
