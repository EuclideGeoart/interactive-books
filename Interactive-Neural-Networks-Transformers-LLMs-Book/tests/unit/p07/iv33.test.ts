import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import fixture from '../../../fixtures/p07/iv33.json';
import { DEFAULT_IV33, deriveIV33 } from '../../../src/parts/p07/model/iv33';
import { BLOCK_DEFAULTS, blockState } from '../../../src/parts/p07/model/block';
import { DEFAULT_IV25, deriveIV25 } from '../../../src/parts/p05/model/iv25';
import { boundaries, byId, close, defined, detachedTrace, exact, fullContract, values, EPS } from './b_support';

describe('IV33 complete pre-norm composition independent authority — UNRUN', () => {
  it('preserves all81 signed fields and validates inactive inputs and norm boundaries', () => {
    expect(DEFAULT_IV33).toEqual(fixture.defaultState); expect(Object.keys(DEFAULT_IV33)).toEqual(Object.keys(fixture.defaultState));
    expect(BLOCK_DEFAULTS).toEqual(DEFAULT_IV33); expect(Object.isFrozen(BLOCK_DEFAULTS)).toBe(true);
    expect(blockState(DEFAULT_IV33)).toEqual(DEFAULT_IV33); boundaries(deriveIV33,DEFAULT_IV33,true);
  });
  it('matches the full hand expression, all real stages, aliases and record schemas', () => {
    const r=defined(deriveIV33,DEFAULT_IV33); fullContract(r,DEFAULT_IV33,true); expect(r.tensors).toHaveLength(48); expect(r.steps).toHaveLength(136);
    const s=Math.exp(.25),a=(1-s*s)/(2*(1+s+s*s)),u=1/Math.sqrt(13),v=(1+a)/Math.sqrt((1+a)**2+3);
    exact(values(r,'N1'),fixture.defaultHand.N1);
    const hand={AttnY:[0,1,0,.5,0,2*a],R1:[3,2,2,2.5,-1,1+2*a],N2:[u,-u,-1/7,1/7,-v,v],F:[u,u/2,0,-1/14,0,-v/2],Y:[3+u,2+u/2,2,17/7,-1,1+2*a-v/2]};
    for(const [key,expected] of Object.entries(hand)) expected.forEach((e,n)=>close(values(r,key)[n],e));
    const expectedP=[1,0,0,.5,.5,0,1/(1+s+s*s),s/(1+s+s*s),s*s/(1+s+s*s)];
    for(let h=0;h<2;h++) expectedP.forEach((p,n)=>p===0?expect(values(r,'Attnprobabilities')[h*9+n]).toBe(0):close(values(r,'Attnprobabilities')[h*9+n],p));
    for(const id of ['N1','N2']) expect(byId(r,id+'Gamma').values).toEqual([1,1]);
  });
  for(const c of fixture.cases) it(c.id,()=>{
    const state={...DEFAULT_IV33,...c.patch},r=defined(deriveIV33,state); fullContract(r,state,true);
    for(const key of ['N1','AttnY','R1','N2','F','Y']) if(key in c) {
      const expected=(c as unknown as Record<string,number[]>)[key]; expected.forEach((e,n)=>e===0?expect(values(r,key)[n]).toBe(0):close(values(r,key)[n],e));
    }
    if(c.id==='derived-outside-raw-bounds') {
      const u=1/Math.sqrt(13); close(values(r,'Y')[0],8.5+u); close(values(r,'Y')[1],7.5+u/2);
      exact(values(r,'AttnX'),[6,-.5]); expect(r.steps.find(s=>s.id==='attn_project_Q_0_0_0_0')!.inputs.x0).toBe(6);
    }
  });
  for(const B of [1,2]) for(const T of [1,2,3]) for(const H of [1,2]) for(const Dk of [1,2]) for(const Dv of [1,2]) for(const mode of [0,1,2,3])
  it(`complete dimensions B${B}/T${T}/H${H}/Dk${Dk}/Dv${Dv}/mode${mode} without dropping operations`,()=>{
    const state={...DEFAULT_IV33,B,T,H,Dk,Dv,mode},r=defined(deriveIV33,state); fullContract(r,state,true);
    expect(r.steps.length).toBeLessThanOrEqual(364); expect(r.tensors).toHaveLength(48);
    const P=values(r,'Attnprobabilities'),allowed=byId(r,'Attnallowed'); expect(allowed.dtype).toBe('bool');
    P.forEach((p,n)=>{expect(typeof allowed.values[n]).toBe('boolean');if(!allowed.values[n]) expect(p).toBe(0);});
  });
  it('retains the364-record maximum without dropping operations',()=>{
    expect(defined(deriveIV33,{...DEFAULT_IV33,B:2,Dk:2,Dv:2}).steps).toHaveLength(364);
  });
  it('keeps all causal earlier tokens and other batches independent of future/batch edits',()=>{
    const s={...DEFAULT_IV33,B:2},base=defined(deriveIV33,s),future=defined(deriveIV33,{...s,x020:4,x021:-3}),batch=defined(deriveIV33,{...s,x100:4,x101:3});
    for(const id of ['N1','AttnY','R1','N2','F','Y']) {
      exact(values(base,id).slice(0,4),values(future,id).slice(0,4)); exact(values(base,id).slice(0,6),values(batch,id).slice(0,6));
    }
    const full=defined(deriveIV33,{...s,mode:0}),changed=defined(deriveIV33,{...s,mode:0,x020:4,x021:-3});
    expect(values(full,'Y').slice(0,2)).not.toEqual(values(changed,'Y').slice(0,2));
    const masked=defined(deriveIV33,{...s,mode:3,valid1:0});
    for(let b=0;b<2;b++) for(let h=0;h<2;h++) for(let i=0;i<3;i++) {
      expect(values(masked,'Attnprobabilities')[((b*2+h)*3+i)*3+1]).toBe(0);
      expect(masked.outputs[`y${b}1${i%2}`]).toBeDefined(); // Key validity does not remove this query.
    }
  });
  it('makes the entire block unavailable and bridges the distinct Python head fault',()=>{
    for(const patch of fixture.fullyMaskedPatches) {
      const r=deriveIV33({...DEFAULT_IV33,...patch}); expect(r.status).toBe('unavailable');
      if(r.status!=='unavailable') throw new Error('Partial success'); expect(r.code).toBe('FULLY_MASKED_ROW');
      for(const key of ['outputs','tensors','steps']) expect(r).not.toHaveProperty(key);
    }
    // Read source only at future test time: no canonical import is needed for this check.
    const source=readFileSync('code/python/p07/block_reference.py','utf8');
    expect(source).toMatch(/Path\(__file__\)\.resolve\(\)/); expect(source).toMatch(/except _head\.NumericalFault as error:/);
    expect(source).toMatch(/raise NumericalFault\(error\.code, str\(error\)\) from error/);
    expect(source).not.toMatch(/_head\.head_state\(/);
    for(const name of ['iv32_fraction.py','iv33_decimal.py']) {
      const oracle=readFileSync(`oracle/p07/${name}`,'utf8');
      expect(oracle).not.toMatch(/(?:from|import)\s+(?:numpy|torch|component_reference|head_reference|ffn_reference|block_reference|iv32|iv33)\b/);
    }
  });
  it('distinguishes zero FFN output, zero WO and bias counterexamples',()=>{
    const zero=Object.fromEntries(Object.keys(DEFAULT_IV33).filter(k=>/^f2\d\d$/.test(k)).map(k=>[k,0]));
    const s={...DEFAULT_IV33,...zero},r=defined(deriveIV33,s); exact(values(r,'F'),[0,0,0,0,0,0]); exact(values(r,'Y'),values(r,'R1')); expect(values(r,'Y')).not.toEqual(values(r,'X'));
    const bias=defined(deriveIV33,{...s,fb20:.25,fb21:-.5}); exact(values(bias,'F'),[.25,-.5,.25,-.5,.25,-.5]); expect(values(bias,'Y')).not.toEqual(values(bias,'R1'));
    const n2=defined(deriveIV33,{...DEFAULT_IV33,n2epsilon:1,n2gamma0:.5,n2beta1:.25});
    for(const id of ['N1','AttnY','R1']) exact(values(r,id),values(n2,id));
  });
  it('cross-references H1 Dk/Dv2 attention against protected IV25 at matched N1',()=>{
    const s={...DEFAULT_IV33,H:1,Dk:2,Dv:2},r=defined(deriveIV33,s),input:Record<string,number>={...DEFAULT_IV25};
    for(let t=0;t<3;t++) for(let d=0;d<2;d++) input[`x0${t}${d}`]=values(r,'N1')[t*2+d];
    // Explicit identity projections; both lessons use row-feature vectors and causal masks.
    const one=defined(deriveIV25,input);
    for(const [a,b] of [['AttnQHeads','Q'],['AttnKHeads','K'],['AttnVHeads','V'],['Attnscores','scores'],['Attnprobabilities','probabilities'],['AttnOHeads','O']]) exact(values(r,a),values(one,b));
  });
  it('requires every stored tiny nonzero P and distinguishes allowed underflow from forbidden zero',()=>{
    const tiny={...DEFAULT_IV33,T:2,H:1,mode:0,x010:1,x011:3,n1gamma0:4,n1gamma1:4,wq000:4,wq100:-4,wk000:4,wk100:-4};
    const r=defined(deriveIV33,tiny),tail=Math.exp(-512)/(1+Math.exp(-512)); expect(tail).toBeGreaterThan(0);
    for(const [i,j] of [[0,1],[1,0]]) {
      close(values(r,'Attnprobabilities')[i*2+j],tail,tail,true); close(r.outputs[`attn_p00${i}${j}`],tail,tail,true);
      close(r.steps.find(st=>st.id===`attn_row_0_0_${i}`)!.outputs[`p${j}`],tail,tail,true);
      close(r.steps.find(st=>st.id===`attn_head_mix_0_0_${i}_0`)!.inputs[`p${j}`],tail,tail,true);
      close(r.outputs[`attn_row_0_0_${i}_p${j}`],tail,tail,true);
    }
    const under=defined(deriveIV33,{...tiny,n1beta0:4,n1beta1:-4});
    expect(byId(under,'Attnallowed').values[1]).toBe(true); expect(values(under,'Attnprobabilities')[1]).toBe(0);
  });
  it('compares independent Decimal110 full-chain truth for conditioned edited cases',()=>{
    const patches=[{}, {B:2,T:2,H:1,Dk:2,Dv:2}, {mode:0}, {mode:3,valid1:0}, {n1epsilon:.25,n2epsilon:.5,n1gamma0:.5,n1beta1:.25,n2gamma1:-.5,n2beta0:.125,f100:-.5,f112:.5,fb10:.25,f201:.5,wq001:.5,wk110:-.5,wo101:.5}];
    for(const patch of patches) {
      const state={...DEFAULT_IV33,...patch},r=defined(deriveIV33,state);
      // Authored bridge only: nothing is launched until the human clears validation.
      const run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E','oracle/p07/iv33_decimal.py',JSON.stringify(state)],{encoding:'utf8'});
      expect(run.error).toBeUndefined(); expect(run.status,run.stderr).toBe(0); const authority=JSON.parse(run.stdout);
      for(const id of ['N1','Attnscores','Attnprobabilities','AttnOHeads','AttnC','AttnY','R1','N2','Z','Hidden','F','Y']) {
        const expected=(authority[id] as string[]).map(Number); expect(values(r,id)).toHaveLength(expected.length);
        expected.forEach((e,n)=>{
          const actual=values(r,id)[n];
          if(id==='Attnprobabilities' && e===0) expect(actual).toBe(0);
          else if(id==='Attnprobabilities' && e<1e-12) close(actual,e,e,true);
          else {
            const scale=id==='Y'?Number(authority.condition.outputScale[n]):Math.max(1,Math.abs(e));
            expect(Math.abs(actual-e)).toBeLessThanOrEqual(EPS*Math.max(1,Number(authority.condition.chain))*Math.max(1,scale));
          }
        });
      }
      expect(byId(r,'Attnallowed').values).toEqual(authority.Attnallowed);
    }
  });
  it('compares shifted conditioned full-chain output with Decimal truth',()=>{
    for(const shift of [-10000,10000]) {
      const state={...DEFAULT_IV33,shift},r=defined(deriveIV33,state);
      const run=spawnSync(process.env.BOOK_PYTHON||'python3',['-E','oracle/p07/iv33_decimal.py',JSON.stringify(state)],{encoding:'utf8',timeout:2000});
      expect(run.error).toBeUndefined(); expect(run.status,run.stderr).toBe(0);
      const authority=JSON.parse(run.stdout), allowed=byId(r,'Attnallowed').values;
      const count=state.B*state.H*state.T*state.T, outputCount=state.B*state.T*2;
      for(const [id,length] of [['Attnallowed',count],['Attnscores',count],['Attnprobabilities',count],['Y',outputCount]] as const) {
        expect(Array.isArray(authority[id])).toBe(true); expect(authority[id]).toHaveLength(length);
        expect(byId(r,id).values).toHaveLength(length);
      }
      expect(authority.condition.outputScale).toHaveLength(outputCount);
      expect(authority.condition.shiftDownstream).toHaveLength(outputCount);
      expect(typeof authority.condition.chain).toBe('string'); expect(Number.isFinite(Number(authority.condition.chain))).toBe(true); expect(Number(authority.condition.chain)).toBeGreaterThan(0);
      expect(authority.Attnallowed.every((v: unknown)=>typeof v==='boolean')).toBe(true);
      for(const id of ['Attnscores','Attnprobabilities','Y']) expect(authority[id].every((v: unknown)=>typeof v==='string' && v.trim()!=='' && Number.isFinite(Number(v)))).toBe(true);
      for(const id of ['outputScale','shiftDownstream']) expect(authority.condition[id].every((v: unknown)=>typeof v==='string' && v.trim()!=='' && Number.isFinite(Number(v)) && Number(v)>=0)).toBe(true);
      expect(authority.Attnprobabilities.some((v: string,i: number)=>allowed[i] && Number(v)>0)).toBe(true);
      expect(allowed).toEqual(authority.Attnallowed);
      const logits=(authority.Attnscores as string[]).map(s=>Number(s)+state.shift);
      const shiftBudgets=Array.from({length:state.B*state.H*state.T},(_,row)=>{
        const start=row*state.T, rowLogits=logits.slice(start,start+state.T).filter((_,i)=>authority.Attnallowed[start+i]);
        expect(rowLogits.length).toBeGreaterThan(0);
        return 128*Number.EPSILON+8*Number.EPSILON*(1+Math.max(...rowLogits.map(Math.abs)));
      });
      (authority.Attnprobabilities as string[]).map(Number).forEach((e,n)=>{
        const actual=values(r,'Attnprobabilities')[n], shiftBudget=shiftBudgets[Math.floor(n/state.T)];
        expect(Number.isFinite(actual)).toBe(true);
        if(!allowed[n]) { expect(e).toBe(0); expect(actual).toBe(0); }
        else if(e<1e-12) {
          expect(e).toBeGreaterThan(0);
          expect(actual).not.toBe(0);
          expect(Math.abs(actual-e)).toBeLessThanOrEqual((EPS*Math.max(1,Number(authority.condition.chain))+shiftBudget)*e);
        } else expect(Math.abs(actual-e)).toBeLessThanOrEqual(EPS*Math.max(1,Number(authority.condition.chain))+shiftBudget);
      });
      (authority.Y as string[]).map(Number).forEach((e,n)=>{
        const scale=Math.max(1,Number(authority.condition.outputScale[n]));
        const budget=EPS*Math.max(1,Number(authority.condition.chain))*scale+Number(authority.condition.shiftDownstream[n]);
        expect(Number.isFinite(values(r,'Y')[n])).toBe(true);
        expect(Math.abs(values(r,'Y')[n]-e)).toBeLessThanOrEqual(budget);
      });
    }
  });
  it('owns detached results and rejects all hand invalid cases',()=>{
    detachedTrace(deriveIV33,{...DEFAULT_IV33},{x000:1});
    for(const patch of fixture.badPatches) expect(deriveIV33({...DEFAULT_IV33,...patch}).status).toBe('unavailable');
  });
});
