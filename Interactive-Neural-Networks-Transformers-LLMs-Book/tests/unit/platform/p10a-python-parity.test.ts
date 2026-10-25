// Deferred V5 complete numeric/step/tensor records; no execution during authoring.
import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { NumericalFault } from '../../../src/platform/numerics';
import { classRow, contentRow, distribution, languageState, languageTrace, targetLoss } from '../../../src/parts/p10/model/language';
import { compare, entries, exact, numeric, query, schema, unavailable, type State } from '../p10/a_support';

function parity(chapter:number,state:State): void {
  const entry = entries.find(e=>e.chapter===chapter)!;
  const ts = entry.derive(state), canonical = query(chapter,state,false), independent = query(chapter,state);
  if (independent.status === 'unavailable') {
    for (const result of [ts,canonical,independent]) unavailable(result,independent.code);
    return;
  }
  if (ts.status !== 'defined') throw new Error(`${ts.code}: ${ts.reason}`);
  for (const result of [ts,canonical]) {
    schema(chapter,state,result);
    compare(numeric(result),numeric(independent));
    expect(Object.keys(result)).toEqual(Object.keys(independent));
    expect(result.steps.map((s:any)=>Object.keys(s))).toEqual(independent.steps.map((s:any)=>Object.keys(s)));
    expect(result.tensors.map((t:any)=>Object.keys(t))).toEqual(independent.tensors.map((t:any)=>Object.keys(t)));
  }
}

describe('p10a canonical NumPy / TS / independent full records — UNRUN', () => {
  for (const entry of entries) {
    for (const example of entry.fixture.cases) it(`IV${entry.chapter} literal ${example.id}`, () => parity(entry.chapter,{...entry.defaults,...example.patch} as State));
    for (const example of entry.fixture.badPatches) it(`IV${entry.chapter} invalid ${JSON.stringify(example.patch)}`, () => parity(entry.chapter,{...entry.defaults,...example.patch} as State));
    it(`IV${entry.chapter} mixed-invalid ordered raw precedence`, () => {
      const first = entry.chapter===40 ? 'T' : entry.chapter===41 ? 's0' : 'z00', late = entry.chapter===42 ? 'm2' : 'b2';
      const bad = entry.chapter===40 ? 0 : entry.chapter===41 ? 999 : 41;
      parity(entry.chapter,{...entry.defaults,[first]:bad,[late]:NaN});
      parity(entry.chapter,{...entry.defaults,[first]:NaN,[late]:999});
      for (const key of Object.keys(entry.defaults)) {
        for (const value of [null,true,'1']) parity(entry.chapter,{...entry.defaults,[key]:value} as State);
        const missing:State = {...entry.defaults}; delete missing[key]; parity(entry.chapter,missing);
      }
      parity(entry.chapter,{...entry.defaults,extra:0});
    });
  }
  it('all eight masks, real computed rows and target permutations', () => {
    const a = entries[1], b = entries[2];
    for (const m0 of [0,1]) for (const m1 of [0,1]) for (const m2 of [0,1]) {
      parity(41,{...a.defaults,m0,m1,m2}); parity(41,{...a.defaults,s2:97,s3:512,m0,m1,m2});
      for (const y0 of [97,98,512]) parity(42,{...b.defaults,y0,m0,m1,m2});
    }
  });
  it('nonidentity/fractional affine cases and rounded cancellation winner', () => {
    for (const entry of entries.slice(0,2)) for (const patch of [
      {e00:0.25,e01:-0.5,e10:-0.75,e11:0.125,u00:0.5,u01:-1.25,u02:1.75,u10:-0.25,u11:0.75,u12:-1.5,b0:0.25,b1:-0.5,b2:0.125},
      {e00:0.1,e01:0.3,u00:0.3,u10:-0.1,u01:0,u11:0,u02:0,u12:0},
      {e00:Number.MIN_VALUE,e01:0,u00:1,u01:2,u02:0,b0:0,b1:0,b2:0},
      {e00:2,e01:-2,u00:2,u10:-2,u01:-2,u11:2,u02:2,u12:-2,b0:4,b1:-4,b2:4},
    ] as State[]) parity(entry.chapter,{...entry.defaults,...patch});
  });
});

it('direct helper stage/namespace/array/mask guards are NumericalFaults — UNRUN', () => {
  const defaults = entries[0].defaults;
  const fault = (call:()=>unknown,code:string) => {
    try { call(); throw new Error('Invalid helper argument accepted'); }
    catch (error) { expect(error).toBeInstanceOf(NumericalFault); expect((error as NumericalFault).code).toBe(code); }
  };
  fault(()=>languageState(defaults,defaults,99 as 40),'INVALID_INPUT');
  for (const bad of [null,{},[],[1,2],[1,2,3,4],new Float64Array([1,2,3])])
    fault(()=>distribution(bad as number[],'bad',languageTrace()),'SHAPE_MISMATCH');
  fault(()=>distribution([1,,3] as number[],'bad',languageTrace()),'SHAPE_MISMATCH');
  for (const id of [0,1,2,768,513,NaN]) fault(()=>classRow(id),'INVALID_INPUT');
  for (const id of [0,1,512,768]) fault(()=>contentRow(id),'INVALID_INPUT');
  const row = distribution([0,0,0],'row',languageTrace());
  for (const weight of [-1,0.5,2,true,NaN]) fault(()=>targetLoss(row,97,weight as number,'bad',languageTrace()),'INVALID_INPUT');
});

it('future no-arg oracle assertions, reference self-checks, dtype and hostile Python boundaries — UNRUN', () => {
  const script = String.raw`
import importlib.util
import sys
from decimal import localcontext
from pathlib import Path
assert __debug__, 'Use -E without -O.'
root = Path(sys.argv[1])
sys.path.insert(0,str(root/'oracle/p10'))
import language_authority as authority
for chapter in (40,41,42):
    authority.self_check(chapter)
    path = root/f'code/python/p10/iv{chapter}.py'
    spec = importlib.util.spec_from_file_location(f'_p10_deferred_{chapter}',path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    module.source_self_check()
    default = dict(getattr(module,f'DEFAULT_IV{chapter}'))
    derive = getattr(module,f'derive_iv{chapter}')
    for key in default:
        for bad in (10**1000,float('nan'),float('inf'),True):
            result = derive(dict(default,**{key:bad}))
            assert result['status'] == 'unavailable' and result['code'] == 'NONFINITE'
    class Trapped(dict):
        def __getitem__(self,key):
            raise AssertionError('Subclass field read must not run')
    assert derive(Trapped(default))['code'] == 'INVALID_INPUT'
    helper = module._helper
    if chapter == 40:
        helper.source_self_check()
    state = helper.language_state(default,chapter)
    if chapter != 42:
        params = helper.parameters(state)
        assert params[0].shape == (2,2) and params[1].shape == (2,3)
        assert all(a.dtype == helper.np.dtype(helper.np.float64) for a in params)
print('Deferred p10a canonical/authority source assertions complete')
`;
  const run = spawnSync(process.env.BOOK_PYTHON || 'python3',['-E','-c',script,resolve('.')],{encoding:'utf8',maxBuffer:8*1024*1024});
  expect(run.error).toBeUndefined(); expect(run.status,run.stderr).toBe(0);
  expect(run.stdout.trim()).toBe('Deferred p10a canonical/authority source assertions complete');
  // File-relative canonical loading: the entire JSON replacement works from /tmp.
  for (const entry of entries) {
    const run = spawnSync(process.env.BOOK_PYTHON || 'python3',['-E',resolve(`code/python/p10/iv${entry.chapter}.py`),JSON.stringify(entry.defaults)],{cwd:'/tmp',encoding:'utf8',maxBuffer:8*1024*1024});
    expect(run.error).toBeUndefined(); expect(run.status,run.stderr).toBe(0);
    exact(Object.keys(JSON.parse(run.stdout)),['status','outputs','steps','tensors']);
  }
});

it('future CLI no-arg oracle self-check and one complete stdin query — UNRUN', () => {
  for (const entry of entries) {
    const self = spawnSync(process.env.BOOK_PYTHON || 'python3',['-E',`oracle/p10/iv${entry.chapter}_decimal.py`],{encoding:'utf8',maxBuffer:8*1024*1024});
    expect(self.error).toBeUndefined(); expect(self.status,self.stderr).toBe(0);
    expect(self.stdout.trim()).toBe(`IV${entry.chapter} independent authority assertions complete`);
    for (const independent of [false,true]) {
      const path = independent ? `oracle/p10/iv${entry.chapter}_decimal.py` : `code/python/p10/iv${entry.chapter}.py`;
      const run = spawnSync(process.env.BOOK_PYTHON || 'python3',['-E',path,'-'],{input:JSON.stringify(entry.defaults),encoding:'utf8',maxBuffer:8*1024*1024});
      expect(run.error).toBeUndefined(); expect(run.status,run.stderr).toBe(0);
      expect(JSON.parse(run.stdout).status).toBe('defined');
    }
  }
});
