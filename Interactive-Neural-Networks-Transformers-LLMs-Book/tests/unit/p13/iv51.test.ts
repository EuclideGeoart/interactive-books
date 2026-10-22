// SOURCE ONLY — every import, derivation and assertion remains UNRUN.
import { describe,expect,it } from 'vitest';
import { DEFAULT_IV51,deriveIV51 } from '../../../src/parts/p13/model/iv51';
import { PAD,packingState,tokenizePackingDocument } from '../../../src/parts/p13/model/packing';
import { deriveIV39 } from '../../../src/parts/p09/model/iv39';
import type { TextState } from '../../../src/parts/p09/model/text';
import { defined,exact,tensor,values } from './a_support';
const defaults:TextState={...DEFAULT_IV51};
const get=(patch:TextState={})=>defined(deriveIV51({...defaults,...patch}));
function fault(raw:unknown,code:string,reason?:string){
  const r=deriveIV51(raw as TextState);expect(r.status).toBe('unavailable');
  if(r.status==='unavailable'){expect(Object.keys(r)).toEqual(['status','code','reason']);expect(r.code).toBe(code);if(reason!==undefined)expect(r.reason).toBe(reason);}
}
describe('IV51 document/chunk/target mathematics — SOURCE ONLY, UNRUN',()=>{
  it('retains the complete default hand derivation and every actual gate',()=>{
    const r=get();expect(Object.keys(r)).toEqual(['status','outputs','steps','tensors','texts']);
    expect(Object.keys(r.outputs).slice(0,4)).toEqual(['packedTokens','paddingSlots','allowedCells','validTargets']);
    expect(r.outputs).toMatchObject({packedTokens:6,paddingSlots:0,allowedCells:12,validTargets:4,frames:62,tensorCount:72,tokenizerCalls:2,appendedEOS:2,neuralCalls:0,objectiveComputed:0});
    exact(values(r,'SlotIDs'),[97,98,512,98,97,512]);exact(values(r,'SlotDocIDs'),[0,0,0,1,1,1]);exact(values(r,'SlotPositionIDs'),[0,1,2,0,1,2]);
    exact(values(r,'Allowed'),[
      true,false,false,false,false,false, true,true,false,false,false,false, true,true,true,false,false,false,
      false,false,false,true,false,false, false,false,false,true,true,false, false,false,false,true,true,true,
    ]);
    exact(values(r,'EffectiveMask'),[true,true,false,true,true]);exact(values(r,'TargetRows'),[1,2,1,0,2]);exact(values(r,'ValidTargetsRunning'),[1,2,2,3,4]);
    const row=r.steps.find(s=>s.id==='allowed_3')!;expect(row.inputs).toMatchObject({queryID:98,queryDocID:1,key0ID:97,key0DocID:0});expect(row.outputs).toMatchObject({key0Causal:1,key0SameDoc:0,key0IsolationGate:0,key0Allowed:0,rowAllowed:1,allowedRunning:7});
    const joined=get({isolate:0});expect(joined.outputs).toMatchObject({allowedCells:21,validTargets:5});exact(values(joined,'SlotPositionIDs'),[0,1,2,3,4,5]);exact(values(joined,'EffectiveMask'),[true,true,true,true,true]);
  });
  it('distinguishes a separator, document isolation, chunk cuts and physical PAD',()=>{
    for(const merges of [1,2])for(const [blockSize,isolate,cells,mask,positions] of [
      [6,1,9,[1,0,1,1,0],[0,1,0,1,2,-1]], [6,0,15,[1,1,1,1,0],[0,1,2,3,4,-1]],
      [3,1,7,[1,0,0,1,0],[0,1,0,1,2,-1]], [3,0,9,[1,1,0,1,0],[0,1,2,0,1,-1]],
    ] as const){
      const r=get({merges,blockSize,isolate});exact(values(r,'SlotIDs'),[256,512,98,97,512,PAD]);exact(values(r,'SlotDocIDs'),[0,0,1,1,1,-1]);exact(values(r,'SlotPositionIDs'),positions);
      exact(values(r,'EffectiveMask'),mask.map(Boolean));expect(r.outputs.allowedCells).toBe(cells);expect(r.outputs.validTargets).toBe(mask.reduce<number>((a,b)=>a+b,0));
      exact(values(r,'TargetRows'),[2,1,0,2,-1]);expect(values(r,'ActiveIDs')).not.toContain(PAD);
      const allowed=values(r,'Allowed');expect(allowed.slice(5*blockSize,6*blockSize)).toEqual(Array(blockSize).fill(false));
      if(blockSize===3){const cut=r.steps.find(s=>s.id==='alignment_2')!;expect(cut.inputs).toMatchObject({inputID:98,targetID:97,inputDocID:1,targetDocID:1});expect(cut.outputs).toMatchObject({sameDoc:1,sameChunk:0,structuralMask:0,effectiveMask:0});}
      expect(tensor(r,'Allowed').shape).toEqual([6/blockSize,blockSize,blockSize]);
    }
    for(const isolate of [0,1]){const r=get({blockSize:3,isolate});expect(r.outputs).toMatchObject({allowedCells:12,validTargets:4});exact(values(r,'EffectiveMask'),[true,true,false,true,true]);}
    for(const [blockSize,isolate,cells,mask] of [[6,1,6,[1,0,1,0,0]],[6,0,10,[1,1,1,0,0]],[3,1,5,[1,0,0,0,0]],[3,0,7,[1,1,0,0,0]]] as const){
      const r=get({docA:'a',docB:'b',blockSize,isolate});expect(r.outputs.allowedCells).toBe(cells);exact(values(r,'SlotIDs'),[97,512,98,512,PAD,PAD]);exact(values(r,'EffectiveMask'),mask.map(Boolean));
      const padPair=r.steps.find(s=>s.id==='alignment_4')!;expect(padPair.outputs).toMatchObject({sameDoc:1,inputValid:0,targetValid:0,structuralMask:0,targetRow:-1});
    }
  });
  it('lets every requested bit remove only its structural row, including an all-zero defined record',()=>{
    const bases:TextState[]=[{},{merges:1,blockSize:3,isolate:1},{docA:'b',docB:'a',isolate:0}];
    for(const base of bases){
      const all=get(base),structural=values(all,'StructuralMask');
      for(let bits=0;bits<32;bits++){
        const patch=Object.fromEntries(Array.from({length:5},(_,i)=>['m'+i,(bits>>i)&1]));const r=get({...base,...patch});
        exact(values(r,'Allowed'),values(all,'Allowed'));exact(values(r,'StructuralMask'),structural);
        const effective=structural.map((v,i)=>!!v&&!!((bits>>i)&1));exact(values(r,'EffectiveMask'),effective);expect(r.outputs.validTargets).toBe(effective.filter(Boolean).length);expect(r.outputs.objectiveComputed).toBe(0);
      }
    }
  });
  it('keeps both genuine old records, EOS appends, all scalar aliases and exact reachable bounds',()=>{
    for(const [docA,docB,merges,frames,tensors] of [['ab','ba',0,62,72],['ab','ba',1,78,94],['ab','ba',2,89,110],['aa','bb',2,92,110]] as const){
      const r=get({docA,docB,merges});expect(r.steps).toHaveLength(frames);expect(r.tensors).toHaveLength(tensors);expect(r.outputs.frames).toBe(frames);expect(r.outputs.tensorCount).toBe(tensors);
      for(const [prefix,text] of [['docA',docA],['docB',docB]]){
        const old=defined(deriveIV39({corpus:'abab',text,merges,eos:0}));
        exact(r.steps.filter(s=>s.id.startsWith(prefix+'_')&&s.id!==prefix+'_append_eos'),old.steps.map(s=>({...s,id:prefix+'_'+s.id})));
        exact(r.tensors.filter(t=>old.tensors.some(o=>t.id===prefix+'_'+o.id)),old.tensors.map(t=>({...t,id:prefix+'_'+t.id,provenance:`Actual ${prefix} IV39 call; fixed corpus abab, EOS off. ${t.provenance}`})));
        for(const [key,v] of Object.entries(old.texts))exact(r.texts[prefix+'_'+key],v);
        exact(values(r,prefix+'_SequenceIDs'),[...values(old,'TargetIDs'),512]);
      }
      expect(r.steps.filter(s=>/^slot_/.test(s.id))).toHaveLength(6);expect(r.steps.filter(s=>/^allowed_/.test(s.id))).toHaveLength(6);expect(r.steps.filter(s=>/^alignment_/.test(s.id))).toHaveLength(5);
      expect(Object.keys(r.outputs)).toEqual([...Object.keys(r.outputs).slice(0,42),...r.steps.flatMap(s=>Object.keys(s.outputs).map(k=>s.id+'_'+k))]);expect(Object.keys(r.texts)).toHaveLength(32);
      for(const s of r.steps){expect(Object.keys(s)).toEqual(['id','label','equation','explanation','inputs','outputs']);for(const [key,v] of Object.entries(s.outputs))expect(r.outputs[s.id+'_'+key]===v).toBe(true);for(const v of [...Object.values(s.inputs),...Object.values(s.outputs)])expect(Number.isInteger(v)&&v>=-2147483648&&v<=2147483647).toBe(true);}
      for(const t of r.tensors){expect(Object.keys(t)).toEqual(['id','shape','axes','dtype','values','provenance','precision']);expect(t.precision).toBe(0);expect(t.shape.reduce((a,b)=>a*b,1)).toBe(t.values.length);expect(t.axes).toHaveLength(t.shape.length);expect(t.shape.every(n=>n>0&&n<=6)).toBe(true);for(let i=0;i<t.values.length;i++){expect(Object.hasOwn(t.values,i)).toBe(true);expect(typeof t.values[i]).toBe(t.dtype==='bool'?'boolean':'number');}}
      expect(tensor(r,'RequestedMask').dtype).toBe('int32');for(const id of ['SlotValid','Allowed','StructuralMask','EffectiveMask'])expect(tensor(r,id).dtype).toBe('bool');
    }
  });
  it('validates all own descriptors and both text types before every numeric and document semantic',()=>{
    for(const key of Object.keys(defaults)){
      const absent={...defaults};delete absent[key];fault(absent,'INVALID_INPUT');
      let reads=0;const accessor={...defaults};Object.defineProperty(accessor,key,{get(){reads++;throw Error('getter invoked');}});fault(accessor,'INVALID_INPUT',`state.${key} must be an own data field, not an accessor.`);expect(reads).toBe(0);
      for(const bad of [undefined,null,true,{},[],NaN,Infinity,-Infinity])fault({...defaults,[key]:bad},key==='docA'||key==='docB'?'INVALID_INPUT':'NONFINITE');
    }
    for(const key of Object.keys(defaults).slice(2))fault({...defaults,[key]:'1'},'NONFINITE');
    for(const bad of [null,[],new Date(),Object.create(defaults),{...defaults,extra:0},{...defaults,[Symbol('extra')]:0}])fault(bad,'INVALID_INPUT');
    for(const [key,v] of [['merges',.5],['merges',3],['blockSize',4],['isolate',2],['m0',-.5],['m4',2]] as const)fault({...defaults,[key]:v},'INVALID_INPUT');
    fault({...defaults,docA:'\ud800',docB:1,merges:NaN},'INVALID_INPUT','docB must be an actual string, without coercion.');
    fault({...defaults,docA:'\ud800',m4:NaN},'NONFINITE','m4 must be an actual finite number.');
    fault({...defaults,docA:'',docB:'aaa'},'UNAVAILABLE','docA: provide a nonempty document; its first content piece is given.');
    const early={...defaults,docA:1};Object.defineProperty(early,'m4',{get(){throw Error('getter invoked');}});fault(early,'INVALID_INPUT','state.m4 must be an own data field, not an accessor.');
    const noReads=new Proxy({...defaults},{get(){throw Error('original get trap invoked');}});exact(packingState(noReads),defaults);exact(deriveIV51(noReads),get());
    const sentinel=new Error('unknown reflection sentinel');expect(()=>deriveIV51(new Proxy({...defaults},{getPrototypeOf(){throw sentinel;}}))).toThrow(sentinel);
    const hidden=Object.fromEntries(Object.entries(defaults).reverse());for(const key of Object.keys(hidden))Object.defineProperty(hidden,key,{enumerable:false});exact(packingState(hidden),defaults);exact(deriveIV51(Object.assign(Object.create(null),defaults)),get());
  });
  it('keeps UTF16, strict surrogate, actual-byte, alphabet and empty precedence in both fields',()=>{
    for(const field of ['docA','docB'])for(const [text,code] of [['aaa','UNSUPPORTED_SIZE'],['\ud800aa','UNSUPPORTED_SIZE'],['\ud800','INVALID_INPUT'],['\udc00','INVALID_INPUT'],['a\ud800','INVALID_INPUT'],['é\ud800','INVALID_INPUT'],['😀','UNSUPPORTED_SIZE'],['€','UNSUPPORTED_SIZE'],['é','UNAVAILABLE'],['A','UNAVAILABLE'],[' a','UNAVAILABLE'],['','UNAVAILABLE']] as const)fault({...defaults,[field]:text},code);
    fault({...defaults,docA:'\ud800'},'INVALID_INPUT','docA: Unpaired high surrogate at UTF-16 offset 0.');
    fault({...defaults,docB:'a\udc00'},'INVALID_INPUT','docB: Unpaired low surrogate at UTF-16 offset 1.');
  });
  it('provides a pure detached helper and immutable full records without issuance history',()=>{
    const a=tokenizePackingDocument('ab',1),b=tokenizePackingDocument('ba',2,'docB');exact(Object.keys(a),['contentIDs','sequenceIDs','activeIDs','result']);exact(a.contentIDs,[256]);exact(a.sequenceIDs,[256,512]);exact(b.contentIDs,[98,97]);exact(b.activeIDs,[97,98,512,256,257]);
    const raw={...defaults},r=defined(deriveIV51(raw)),saved=JSON.stringify(r);raw.docA='a';deriveIV51(raw);expect(JSON.stringify(r)).toBe(saved);
    function frozen(v:unknown):void{if(v&&typeof v==='object'){expect(Object.isFrozen(v)).toBe(true);Object.values(v).forEach(frozen);}}frozen(r);frozen(a);expect(()=>{a.sequenceIDs[0]=99;}).toThrow(TypeError);
    expect(defined(deriveIV51(defaults)).tensors[0].values).not.toBe(r.tensors[0].values);
  });
});

// These are the actual five published questions, not a duplicate graded set.
import { exercisesIV51,iv51Controls } from '../../../src/parts/p13/IV51Lab';
it('IV51 five corrective questions bind saved counts and both actual cell branches — SOURCE ONLY, UNRUN',()=>{
  expect(iv51Controls.map(c=>c.key)).toEqual(Object.keys(defaults).slice(2));
  for(const [patch,allowed] of [[{},false],[{isolate:0},true],[{blockSize:3},true],[{merges:1,blockSize:3},true],[{m0:0,m1:0,m2:0,m3:0,m4:0},false]] as Array<[TextState,boolean]>){
    const r=get(patch),q=exercisesIV51(r),o=r.outputs;
    expect(q.map(q=>q.id)).toEqual(['iv51-separator-versus-policy','iv51-reset-shape-and-targets','iv51-live-counts','iv51-live-boundary-gate','iv51-transfer-chunk-cut']);expect(q.map(q=>q.answer)).toEqual([1,2,1,0,2]);
    for(const question of q){expect(question.options).toHaveLength(3);expect(new Set(question.options).size).toBe(3);expect(question.explanation.length).toBeGreaterThan(100);expect(question.prompt+question.explanation).not.toContain('undefined');}
    expect(q[0].options[1]).toBe('It adds one explicit separator token; attention isolation and target inclusion still depend on their saved gates');
    expect(q[1].options[2]).toBe('Shape [1,6], IDs [97,98,512,98,97,512], effective masks [1,1,0,1,1], and four included targets');
    expect(q[2].options[1]).toBe(`There are ${o.allowedCells} true query/key permission cells and ${o.validTargets} effective prediction rows; these count different saved objects and no objective was computed`);
    expect(q[3].options[0].startsWith(allowed?'Allowed:':'Forbidden:')).toBe(true);expect(q[3].explanation).toContain(`allowed=${allowed?1:0}`);
    expect(q[4].options[2]).toBe('No: its actual target a is visible in the record but lies in the next chunk, so the structural and effective masks are 0');expect(q[4].explanation).toContain('[1,0,0,1,0]');
  }
});
