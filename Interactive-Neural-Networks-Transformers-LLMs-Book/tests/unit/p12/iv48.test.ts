// SOURCE ONLY — no import, discovery, numerical query or assertion has run.
import { describe, expect, it } from 'vitest';
import fixture from '../../../fixtures/p12/iv48.json';
import { DEFAULT_IV48, deriveIV48 } from '../../../src/parts/p12/model/iv48';
import { exercisesIV48 } from "../../../src/parts/p12/IV48Lab";
import { cacheGrowthControls } from "../../../src/parts/p12/a_controls";
import { appendCached, cacheTensors, compareValues, emptyCache, prefillCache } from '../../../src/parts/p12/model/cache';
import { tinyTrace, TINY_NUMERIC_DEFAULTS } from '../../../src/parts/p10/model/tiny';
import { appendStepIDs, boundaries, clone, copies, defined, exact, fault, G, immutable, step, tsFull, unavailable, values } from './a_support';

const parameters=():Record<keyof typeof TINY_NUMERIC_DEFAULTS,number>=>({...TINY_NUMERIC_DEFAULTS});
const record=(state:any=DEFAULT_IV48)=>defined(deriveIV48(state));
const issued=(ids=[97,98],p=parameters())=>prefillCache(p,ids,tinyTrace()).cache;
function rejected(p:any,expected:any,cache:any,id:any,code:string,reason='',prefix:any='cache'):void {
  const trace=tinyTrace();fault(()=>appendCached(p,expected,cache,id,trace,prefix),code,reason);exact(trace.steps,[]);
}
function hostileArrays():any[] {
  const inherited=[97];Object.setPrototypeOf(inherited,Object.create(Array.prototype));
  const nullPrototype=[97];Object.setPrototypeOf(nullPrototype,null);
  const hole=Array(1),extra=Object.assign([97],{extra:0}),symbol=Object.assign([97],{[Symbol('x')]:0});
  return [new Int32Array([97]),{0:97,length:1},inherited,nullPrototype,hole,extra,symbol];
}
describe('IV48 actual cache growth and strict helper boundaries — SOURCE ONLY, UNRUN',()=>{
  it('retains the exact 27-field raw replacement contract',()=>{
    exact(DEFAULT_IV48,fixture.defaultState);exact(Object.keys(DEFAULT_IV48),['text',...Object.keys(TINY_NUMERIC_DEFAULTS)]);expect(Object.keys(DEFAULT_IV48).length).toBe(27);
    boundaries(DEFAULT_IV48,deriveIV48);
  });
  for(const c of fixture.cases)it(`handwritten case ${c.id}`,()=>{
    const state={...DEFAULT_IV48,...c.patch},r=record(state),N=c.ids.length;copies(48,r);tsFull(r,state,c.ids,'reference');
    exact(values(r,'ObservedIDs'),c.ids);exact(values(r,`growth${N-1}_AfterPositions`),c.positions);exact(r.outputs.classCount,c.V);
    if('lastY' in c)exact(values(r,`growth${N-1}_Y`),c.lastY);
    if('lastLogits' in c)exact(values(r,`growth${N-1}_Logits`),c.lastLogits);
  });
  for(const c of fixture.badPatches)it(`strict invalid case ${c.id}`,()=>unavailable(deriveIV48({...DEFAULT_IV48,...c.patch} as any),c.code));
  it('pins actual default and attainable maximum complete evidence counts',()=>{
    for(const [state,frames,tensors] of [[DEFAULT_IV48,371,306],[{...DEFAULT_IV48,text:'ababaa',merges:2},431,325]] as const){const r=record(state);copies(48,r);expect(r.steps.length).toBe(frames);expect(r.tensors.length).toBe(tensors);}
    const r=record();exact([r.outputs.cachedScoreCells,r.outputs.referenceScoreCells,r.outputs.actualHarnessRows],[6,9,6]);
  });
  it('empty cache has only detached metadata and emits no empty tensor',()=>{
    const p=parameters(),cache=emptyCache(p);exact(Object.keys(cache),['revision','parameters','ids','positions','keys','values']);exact(cache,{revision:'tiny-kv-v1',parameters:p,ids:[],positions:[],keys:[],values:[]});
    expect(cache.parameters).not.toBe(p);expect(cache.ids).not.toBe(cache.positions);expect(cache.keys).not.toBe(cache.values);exact(cacheTensors(cache,'Empty'),[]);
    expect(Object.isFrozen(cache)).toBe(true);expect(Object.isFrozen(cache.parameters)).toBe(true);expect(Object.isFrozen(cache.keys)).toBe(true);
    p.e00=0;expect(cache.parameters.e00).toBe(1);
  });
  it('constructs coherent prefills and keeps all actual full evidence plus one capture',()=>{
    const p=parameters(),input=[97,98],trace=tinyTrace(),saved=prefillCache(p,input,trace,'real');
    exact(Object.keys(saved),['cache','forward','tensors']);expect(saved.forward.tensors.length).toBe(57);expect(saved.tensors.length).toBe(61);expect(trace.steps.length).toBe(113);
    exact(saved.cache.keys,values(saved.forward,'RotatedKHeads'));exact(saved.cache.values,values(saved.forward,'ProjectionVHeads'));exact(saved.cache.positions,[0,1]);
    expect(saved.cache.keys).not.toBe(values(saved.forward,'RotatedKHeads'));input[0]=98;p.e00=0;exact(saved.cache.ids,[97,98]);expect(saved.cache.parameters.e00).toBe(1);
    expect(trace.steps.at(-1)!.id).toBe('real_capture');
  });
  it('gathers one new row, rotates at absolute N once and copies old K/V unchanged',()=>{
    const p=parameters(),cache=issued(),trace=tinyTrace(),before=JSON.stringify(cache),saved=appendCached(p,[97,98],cache,97,trace,'actual');
    exact(Object.keys(saved),['before','cache','position','newID','distribution','tensors']);exact(trace.steps.map(s=>s.id),appendStepIDs(2,3,'actual'));expect(trace.steps.length).toBe(G(3,3));
    exact(saved.position,2);exact(saved.cache.ids,[97,98,97]);exact(saved.cache.positions,[0,1,2]);exact(saved.cache.keys.slice(0,4),cache.keys);exact(saved.cache.values.slice(0,4),cache.values);
    expect(JSON.stringify(cache)).toBe(before);expect(saved.before).not.toBe(cache);expect(saved.before.keys).not.toBe(cache.keys);expect(saved.cache.keys).not.toBe(saved.before.keys);
    exact(values(saved,'actual_AfterValues').slice(-2),values(saved,'actual_ProjectionVHeads'));exact(values(saved,'actual_RoPEAngles'),[2]);
    expect(trace.steps.filter(s=>s.id.startsWith('actual_input_')).length).toBe(1);expect(trace.steps.some(s=>s.id.includes('input_1'))).toBe(false);
    exact(values(saved,'actual_Attentionallowed'),[true,true,true]);
  });
  it('validates prefix, then target parameters, before any cache inspection',()=>{
    let reads=0;const bad=Object.defineProperty({},'revision',{get(){reads++;throw Error('getter');}});
    for(const prefix of ['',null,0,true,new String('cache')])rejected(null,null,bad,null,'INVALID_INPUT','prefix',prefix);
    rejected({...parameters(),e00:NaN},null,bad,null,'NONFINITE','e00');expect(reads).toBe(0);
  });
  it('rejects every cache field accessor, extra, symbol, missing field and exotic object without getter calls',()=>{
    const p=parameters(),cache=issued();
    for(const key of Object.keys(cache)){
      let reads=0;const candidate={...cache};Object.defineProperty(candidate,key,{enumerable:true,get(){reads++;throw Error('getter');}});
      rejected(p,[97,98],candidate,97,'INVALID_INPUT','own data');expect(reads).toBe(0);
      const missing:any={...cache};delete missing[key];rejected(p,[97,98],missing,97,'INVALID_INPUT','exactly');
    }
    for(const bad of [null,[],new Date(),Object.create(cache),{...cache,extra:0},{...cache,[Symbol('x')]:0}])rejected(p,[97,98],bad,97,'INVALID_INPUT');
    rejected(p,[97,98],{...cache,revision:'other'},97,'INVALID_INPUT','revision');
    const valid=appendCached(p,[97,98],Object.assign(Object.create(null),cache),97,tinyTrace());expect(valid.position).toBe(2);
  });
  it('checks all four complete array structures and shapes before old entries',()=>{
    const p=parameters(),cache=issued();
    for(const field of ['ids','positions','keys','values']){
      for(const bad of hostileArrays())rejected(p,[97,98],{...cache,[field]:bad},97,'INVALID_INPUT');
      let reads=0;const bad=[0,0,0,0];Object.defineProperty(bad,'0',{get(){reads++;throw Error('getter');}});
      rejected(p,[97,98],{...cache,[field]:bad},97,'INVALID_INPUT','own data');expect(reads).toBe(0);
    }
    // A later container wins over invalid old-ID/position/finite entries.
    rejected(p,[97,98],{...cache,ids:[NaN,98],positions:[99,1],keys:[NaN,0,0,0],values:Array(4)},97,'INVALID_INPUT','cache.values');
    rejected(p,[97,98],{...cache,ids:[NaN,98],keys:[]},97,'SHAPE_MISMATCH');
    rejected(p,[97,98],{...cache,ids:[NaN,98],values:Array(7).fill(0)},97,'UNSUPPORTED_SIZE','cache.values');
    rejected(p,[97,98],{...cache,ids:[97,98,97,98],positions:[0,1,2,3],keys:[],values:[]},97,'UNSUPPORTED_SIZE','at most 3');
  });
  it('pins old-ID, position, K/V, expected-ID and scalar newID precedence',()=>{
    const p=parameters(),cache=issued();
    for(const bad of [NaN,Infinity,true,'97',97.5,256,null])rejected(p,[97,98],{...cache,ids:[bad,98]},NaN,'INVALID_INPUT','cache.ids');
    for(const bad of [NaN,Infinity,true,'0',-1,1,.5,null])rejected({...p,u00:.5},[98,97],{...cache,positions:[bad,1]},97,'INVALID_INPUT','CACHE_POSITION_MISMATCH');
    for(const field of ['keys','values'])rejected(p,[97,98],{...cache,[field]:[NaN,0,0,0]},97,'NONFINITE','cache.'+field);
    for(const bad of hostileArrays())rejected(p,bad,cache,NaN,'INVALID_INPUT');
    let reads=0;const accessor=[97,98];Object.defineProperty(accessor,'1',{get(){reads++;throw Error('getter');}});rejected(p,accessor,cache,NaN,'INVALID_INPUT');expect(reads).toBe(0);
    rejected(p,[256],cache,NaN,'INVALID_INPUT','expectedPrefixIDs');
    for(const bad of [NaN,Infinity,-Infinity,true,null,undefined,'97',{}])rejected({...p,u00:.5},[98,97],cache,bad,'NONFINITE','newID');
    for(const bad of [256,257,96,97.5])rejected({...p,u00:.5},[98,97],cache,bad,'INVALID_INPUT','newID');
  });
  it('compares all 26 model fields before requested prefix and capacity',()=>{
    const p=parameters(),cache=issued();
    for(const key of Object.keys(p)){const value=key==='merges'?1:p[key as keyof typeof p]+.25;rejected({...p,[key]:value},[98,97],cache,97,'UNAVAILABLE','CACHE_MODEL_MISMATCH');}
    for(const expected of [[],[97],[98,97],[97,97]])rejected(p,expected,cache,97,'UNAVAILABLE','CACHE_PREFIX_MISMATCH');
    const full=issued([97,98,97]);rejected({...p,u00:.5},[98,97,97],full,97,'UNAVAILABLE','CACHE_MODEL_MISMATCH');rejected(p,[98,97,97],full,97,'UNAVAILABLE','CACHE_PREFIX_MISMATCH');rejected(p,[97,98,97],full,97,'UNSUPPORTED_SIZE','exceed 3');
    const old={...p,merges:1},oldCache=issued([256],old);rejected(p,[97],oldCache,97,'UNAVAILABLE','CACHE_MODEL_MISMATCH');rejected(p,[256],oldCache,97,'INVALID_INPUT','expectedPrefixIDs');
  });
  it('accepts signed-zero model identity and real subnormal inputs without widening comparisons',()=>{
    const p=parameters(),cache=issued();expect(appendCached({...p,b0:-0},[97,98],cache,97,tinyTrace()).position).toBe(2);
    for(const patch of [{e00:Number.MIN_VALUE,e01:0},{b0:Number.MIN_VALUE},{u04:Number.MIN_VALUE}]){const q={...p,...patch},c=issued([97],q),r=appendCached(q,[97],c,98,tinyTrace());expect(r.position).toBe(1);}
    rejected({...p,b0:Number.MIN_VALUE},[97,98],cache,97,'UNAVAILABLE','CACHE_MODEL_MISMATCH');
  });
  it('prefill applies the same ordinary dense boundary and never accepts an empty prefix',()=>{
    for(const input of hostileArrays()){const trace=tinyTrace();fault(()=>prefillCache(parameters(),input,trace),'INVALID_INPUT');exact(trace.steps,[]);}
    for(const [input,code] of [[[],'UNAVAILABLE'],[[97,98,97,98],'UNSUPPORTED_SIZE'],[[NaN],'INVALID_INPUT'],[[256],'INVALID_INPUT']] as const){const trace=tinyTrace();fault(()=>prefillCache(parameters(),input as any,trace),code);exact(trace.steps,[]);}
    let reads=0;const accessor=[97];Object.defineProperty(accessor,'0',{get(){reads++;throw Error('getter');}});fault(()=>prefillCache(parameters(),accessor,tinyTrace()),'INVALID_INPUT');expect(reads).toBe(0);
  });
  it('states the finite external-payload precondition honestly; structural acceptance is no certification',()=>{
    const p=parameters(),coherent=issued(),forged=clone(coherent);forged.keys[0]=.25;forged.values[1]=.125;
    Object.freeze(forged.keys);Object.freeze(forged.values);Object.freeze(forged);
    const result=appendCached(p,[97,98],forged,97,tinyTrace());exact(result.before.keys,forged.keys);expect(result.before.keys).not.toEqual(coherent.keys);
    expect(record().texts.cacheTrust).toContain('do not certify');
    // Produced-record K/V mutation rejection is independently required in V5.
  });
  it('computes actual nonzero subtraction/abs/running maxima in every comparison family',()=>{
    for(const name of ['K','V','Attention','Y','Logits','P']){
      const trace=tinyTrace(),tensors:any[]=[],maximum=compareValues(name,[1,-2,4],[1+2**-52,1,2],[3],['Coordinate'],trace,tensors);
      exact(maximum,3);exact(values({tensors},'Compare'+name+'Delta'),[-(2**-52),-3,2]);exact(values({tensors},'Compare'+name+'Abs'),[2**-52,3,2]);exact(values({tensors},'Compare'+name+'RunningMax'),[2**-52,3,3]);
      exact(step(trace,'compare_'+name).outputs.maximum,3);
    }
    fault(()=>compareValues('Y',[1],[],[1],['Coordinate'],tinyTrace(),[]),'SHAPE_MISMATCH');
  });
  it('detaches and deeply freezes all actual records',()=>immutable(DEFAULT_IV48,deriveIV48));
});

describe('IV48 all five actual graded questions — SOURCE ONLY, UNRUN',()=>{
  it('binds every actual ID, complete prompt/options, answer and live branch',()=>{
    exact(cacheGrowthControls.map(c=>c.key),Object.keys(TINY_NUMERIC_DEFAULTS));
    for(const patch of [{},{text:'a'},{text:'ababaa',merges:2},{text:'aaa'}]){
      const r=record({...DEFAULT_IV48,...patch}),o=r.outputs,p=`growth${o.observedTokens-1}`,shape=(id:string)=>JSON.stringify(r.tensors.find(t=>t.id===p+'_'+id)!.shape),questions=exercisesIV48(r);
      exact(questions.map(q=>q.id),['iv48-cache-meaning','iv48-live-shapes','iv48-live-work','iv48-live-evidence','iv48-transfer-equal-values']);exact(questions.map(q=>q.answer),[0,1,2,0,1]);
      exact(questions.map(q=>q.prompt),[
        'Which past tensors does this one-layer KV cache retain?',
        `The current record has N=${o.observedTokens} observed tokens and V=${o.classCount} active classes. Which final-append shapes are actually saved?`,
        `For this actual N=${o.observedTokens} growth record, which row and raw-score-cell counts agree with the saved operations?`,
        `The saved final winner is ID${o.lastNextID}, probability=${o.lastNextProbability}; YMaxError=${o.YMaxError}, PMaxError=${o.PMaxError}. What do these values establish?`,
        'Counterexample: with the default model, use observed aaa. Could a wrong Q/K position rotation be hidden by the final weighted value?',
      ]);
      exact(questions.map(q=>q.options),[
        ['Already rotated keys and unrotated values, in observed-prefix order','Every old query, hidden output and probability so no new query is needed','Only the previous winning public token ID'],
        ['Q and K both have a query axis of length N; cached decoding recomputes all old queries',`Q=${shape('RotatedQHeads')}, K=${shape('AfterKeys')}, attention P=${shape('Attentionprobabilities')}, class P=${shape('ChoiceP')}`,'Class probabilities have five entries because E always stores five rows'],
        ['Caching evaluates no query rows because every output is copied','The reference and cached score counts are measurements of wall-clock latency',`Cached rows=${o.cachedQueryRows}, reference rows=${o.referenceQueryRows}, harness rows=${o.actualHarnessRows}; cached score cells=${o.cachedScoreCells}, reference score cells=${o.referenceScoreCells}`],
        ['They report actual saved predictions and computed comparison magnitudes; retained-copy equality is a separate, narrower check','Equal winning IDs alone certify every key, score and probability','The displayed errors were defined to be zero by the cache invariant'],
        ['No: any wrong score must change the winning token','Yes: identical unrotated V rows can give the same weighted value despite different scores; inspect rotated K and scores too','Yes: because the cache is allowed to rotate V a second time'],
      ]);
      expect(questions[0].explanation).toContain(`${o.cacheEntries} entries`);expect(questions[1].explanation).toContain(`shape ${shape('Logits')}`);expect(questions[3].explanation).toContain(`K=${o.KMaxError}, V=${o.VMaxError}, attention=${o.AttentionMaxError} and logits=${o.LogitsMaxError}`);expect(questions[4].explanation).toContain('exact real arithmetic');
      for(const q of questions){expect(q.explanation.length).toBeGreaterThan(80);expect(q.options.length).toBe(3);expect(q.options.every(s=>s.length>0)).toBe(true);}
    }
  });
});

describe('IV48 helper model descriptors and collision completeness — SOURCE ONLY, UNRUN',()=>{
  it('validates all numeric slots on emptyCache, prefill and old cache parameters',()=>{
    const p=parameters(),cache=issued();
    for(const key of Object.keys(p)){
      const missing:any={...p};delete missing[key];fault(()=>emptyCache(missing),'INVALID_INPUT');
      let reads=0;const accessor={...p};Object.defineProperty(accessor,key,{get(){reads++;throw Error('getter');}});
      fault(()=>emptyCache(accessor),'INVALID_INPUT');rejected(p,[97,98],{...cache,parameters:accessor,values:[]},97,'INVALID_INPUT');expect(reads).toBe(0);
      fault(()=>emptyCache({...p,[key]:NaN}),'NONFINITE');
      rejected(p,[97,98],{...cache,parameters:{...p,[key]:NaN},values:[]},97,'NONFINITE',key);
    }
    for(const bad of [{...p,extra:0},{...p,[Symbol('x')]:0},Object.create(p)])fault(()=>emptyCache(bad),'INVALID_INPUT');
    for(const prefix of ['',null,true,0]){const trace=tinyTrace();fault(()=>prefillCache(null as any,null as any,trace,prefix as any),'INVALID_INPUT','prefix');exact(trace.steps,[]);}
    rejected(p,[97,98,97,98],cache,NaN,'UNSUPPORTED_SIZE');
    let conversions=0;const hostile={valueOf(){conversions++;throw Error('coerced');}};rejected(p,[97,98],cache,hostile,'NONFINITE');expect(conversions).toBe(0);
    const allData=Object.fromEntries(Object.entries(cache).reverse());expect(appendCached(p,[97,98],allData as any,97,tinyTrace()).position).toBe(2);
  });
});
