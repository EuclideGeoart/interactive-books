// Deferred V5 complete numeric/step/tensor records; no execution during authoring.
import { describe, expect, it } from 'vitest';
import { clone, transport } from '../p13/float_support';
import { launchAsync as p13LaunchAsync } from '../p13/a_support';
import { resolve } from 'node:path';
import { NumericalFault } from '../../../src/platform/numerics';
import { classRow, contentRow, distribution, languageState, languageTrace, targetLoss } from '../../../src/parts/p10/model/language';
import { compare, entries, exact, numeric, schema, unavailable, type State } from '../p10/a_support';

async function query(chapter:number, state:State, independent=true): Promise<any> {
  const path = independent ? `oracle/p10/iv${chapter}_decimal.py` : `code/python/p10/iv${chapter}.py`;
  const run = await p13LaunchAsync([path,transport(state)],undefined,process.cwd(),undefined,8*1024*1024);
  expect(run.error).toBeUndefined(); expect(run.stdinError).toBeUndefined(); expect(run.status,run.stderr).toBe(0);
  return JSON.parse(run.stdout);
}

async function parity(chapter:number,state:State): Promise<void> {
  const entry = entries.find(e=>e.chapter===chapter)!;
  // Keep direct nonfinite API faults separate from their existing JSON-null wire faults.
  const wireState = Object.values(state).some(v => typeof v === 'number' && !Number.isFinite(v)) ? JSON.parse(JSON.stringify(state)) : state;
  const ts = entry.derive(state), canonical = await query(chapter,wireState,false), independent = await query(chapter,wireState);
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
    for (const example of entry.fixture.cases) it(`IV${entry.chapter} literal ${example.id}`, async () => await parity(entry.chapter,{...entry.defaults,...example.patch} as State));
    for (const example of entry.fixture.badPatches) it(`IV${entry.chapter} invalid ${JSON.stringify(example.patch)}`, async () => await parity(entry.chapter,{...entry.defaults,...example.patch} as State));
    it(`IV${entry.chapter} mixed-invalid ordered raw precedence`, async () => {
      const first = entry.chapter===40 ? 'T' : entry.chapter===41 ? 's0' : 'z00', late = entry.chapter===42 ? 'm2' : 'b2';
      const bad = entry.chapter===40 ? 0 : entry.chapter===41 ? 999 : 41;
      await parity(entry.chapter,{...entry.defaults,[first]:bad,[late]:NaN});
      await parity(entry.chapter,{...entry.defaults,[first]:NaN,[late]:999});
      for (const key of Object.keys(entry.defaults)) {
        for (const value of [null,true,'1']) await parity(entry.chapter,{...entry.defaults,[key]:value} as State);
        const missing:State = {...entry.defaults}; delete missing[key]; await parity(entry.chapter,missing);
      }
      await parity(entry.chapter,{...entry.defaults,extra:0});
    },120_000);
  }
  it('all eight masks, real computed rows and target permutations', async () => {
    const a = entries[1], b = entries[2];
    for (const m0 of [0,1]) for (const m1 of [0,1]) for (const m2 of [0,1]) {
      await parity(41,{...a.defaults,m0,m1,m2}); await parity(41,{...a.defaults,s2:97,s3:512,m0,m1,m2});
      for (const y0 of [97,98,512]) await parity(42,{...b.defaults,y0,m0,m1,m2});
    }
  },120_000);
  it('nonidentity/fractional affine cases and rounded cancellation winner', async () => {
    for (const entry of entries.slice(0,2)) for (const patch of [
      {e00:0.25,e01:-0.5,e10:-0.75,e11:0.125,u00:0.5,u01:-1.25,u02:1.75,u10:-0.25,u11:0.75,u12:-1.5,b0:0.25,b1:-0.5,b2:0.125},
      {e00:0.1,e01:0.3,u00:0.3,u10:-0.1,u01:0,u11:0,u02:0,u12:0},
      {e00:Number.MIN_VALUE,e01:0,u00:1,u01:2,u02:0,b0:0,b1:0,b2:0},
      {e00:2,e01:-2,u00:2,u10:-2,u01:-2,u11:2,u02:2,u12:-2,b0:4,b1:-4,b2:4},
    ] as State[]) await parity(entry.chapter,{...entry.defaults,...patch});
  },120_000);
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

it('future no-arg oracle assertions, reference self-checks, dtype and hostile Python boundaries — UNRUN', async () => {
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
  const run = await p13LaunchAsync(['-c',script,resolve('.')],undefined,process.cwd(),undefined,8*1024*1024);
  expect(run.error).toBeUndefined(); expect(run.stdinError).toBeUndefined(); expect(run.status,run.stderr).toBe(0);
  expect(run.stdout.trim()).toBe('Deferred p10a canonical/authority source assertions complete');
  // File-relative canonical loading: the entire JSON replacement works from /tmp.
  for (const entry of entries) {
    const run = await p13LaunchAsync([resolve(`code/python/p10/iv${entry.chapter}.py`),transport(entry.defaults)],undefined,'/tmp',undefined,8*1024*1024);
    expect(run.error).toBeUndefined(); expect(run.stdinError).toBeUndefined(); expect(run.status,run.stderr).toBe(0);
    exact(Object.keys(JSON.parse(run.stdout)),['status','outputs','steps','tensors']);
  }
},120_000);

it('future CLI no-arg oracle self-check and one complete stdin query — UNRUN', async () => {
  for (const entry of entries) {
    const self = await p13LaunchAsync([`oracle/p10/iv${entry.chapter}_decimal.py`],undefined,process.cwd(),undefined,8*1024*1024);
    expect(self.error).toBeUndefined(); expect(self.stdinError).toBeUndefined(); expect(self.status,self.stderr).toBe(0);
    expect(self.stdout.trim()).toBe(`IV${entry.chapter} independent authority assertions complete`);
    for (const independent of [false,true]) {
      const path = independent ? `oracle/p10/iv${entry.chapter}_decimal.py` : `code/python/p10/iv${entry.chapter}.py`;
      const run = await p13LaunchAsync([path,'-'],transport(entry.defaults),process.cwd(),undefined,8*1024*1024);
      expect(run.error).toBeUndefined(); expect(run.stdinError).toBeUndefined(); expect(run.status,run.stderr).toBe(0);
      expect(JSON.parse(run.stdout).status).toBe('defined');
    }
  }
},120_000);

it('preserves actual parameter/direct-logit WORD zeros and detects a sign-only copy edit — UNRUN',async ()=>{
  for (const entry of entries) for (const zero of [0,-0]) {
    const state={...entry.defaults,...(entry.chapter===42 ? {z00:zero} : {e00:zero})}; await parity(entry.chapter,state);
    for (const actual of [entry.derive(state),await query(entry.chapter,state,false)]) {
      if (actual.status!=='defined') throw new Error(actual.reason);
      schema(entry.chapter,state,actual);
      const id=entry.chapter===42 ? 'Logits' : 'E';
      expect(actual.tensors.find((t:any)=>t.id===id)!.values[0]).toBe(zero);
      const changed=clone(actual), tensor=changed.tensors.find((t:any)=>t.id===id)!;
      expect(tensor.values[0]).toBe(zero); tensor.values[0]=Object.is(zero,-0) ? 0 : -0;
      expect(transport(changed)).not.toBe(transport(actual)); expect(()=>schema(entry.chapter,state,changed)).toThrow();
    }
  }
},120_000);

it('declares literal strict CLI boundaries plus valid full replacement and stdin — UNRUN',async ()=>{
  for (const entry of entries) {
    const key=entry.chapter===42 ? 'z00' : 'b0', state:State={...entry.defaults,[key]:0.25}, wire=transport(state), field=new RegExp(`"${key}":[^,}]+`);
    const malformed=[
      '{}', '', wire.slice(0,-1)+',"extra":0}', wire.slice(0,-1)+`,"${key}":${transport(state[key])}}`,
      wire+' {}', '{',
      wire.replace(field,`"${key}":{"k":0,"k":0}`),
      wire.replace(field,`"${key}":{"k":0,"\\u006b":0}`),
      ...['NaN','Infinity','-Infinity'].map(token=>wire.replace(field,`"${key}":${token}`)),
    ];
    for (const path of [`code/python/p10/iv${entry.chapter}.py`, `oracle/p10/iv${entry.chapter}_decimal.py`]) {
      const independent=path.startsWith('oracle/'), modes=independent && entry.chapter<40 ? [false] : [false,true];
      const launch=async (raw:string,stdin:boolean)=>{
        const run=await p13LaunchAsync([path,stdin ? '-' : raw],stdin ? raw : undefined,process.cwd(),undefined,16*1024*1024);
        expect(run.error).toBeUndefined(); expect(run.stdinError).toBeUndefined(); expect(run.status,run.stderr).toBe(0);
        return JSON.parse(run.stdout);
      };
      const expectation=async (input:State)=>await query(entry.chapter,input);
      const verify=(actual:any,input:State,expected:any)=>{
        expect(actual.status).toBe('defined'); expect(expected.status).toBe('defined');
        if (independent) expect(actual).toEqual(expected);
        else { schema(entry.chapter,input,actual); compare(numeric(actual),numeric(expected)); }
      };
      const expected=await expectation(state), replacement=await launch(wire,false);
      verify(replacement,state,expected);
      // P08/P09 independent wrappers retain their existing argv-only queries.
      if (modes.includes(true)) {
        const stdin=await launch(wire,true); verify(stdin,state,expected); expect(stdin).toEqual(replacement);
      }
      for (const fromStdin of modes) {
        for (const raw of malformed) unavailable(await launch(raw,fromStdin),'INVALID_INPUT');
        const control=await launch(wire.replace(field,`"${key}":{"k":0}`),fromStdin);
        unavailable(control,'NONFINITE'); expect(control.reason).toContain(key);
        // Both signs are valid JSON numbers; required-field finite guards own overflow.
        for (const token of ['1e999','-1e999']) {
          const raw=wire.replace(field,`"${key}":${token}`); expect(raw).not.toBe(wire);
          const fault=await launch(raw,fromStdin); unavailable(fault,'NONFINITE'); expect(fault.reason).toContain(key);
        }
      }
      const zeroKey=entry.chapter===42 ? 'z00' : 'e00', raw=wire.replace(new RegExp(`"${zeroKey}":[^,}]+`),`"${zeroKey}":-0`);
      const zeroState=JSON.parse(raw) as State; expect(Object.is(zeroState[zeroKey],-0)).toBe(true);
      const zeroExpected=await expectation(zeroState);
      // Observe the existing expectation's entry before Fraction/Decimal or integer conversion.
      // The real main, decoder hooks, precision decorators and expectation still run.
      const capture=String.raw`
import json, math, runpy, sys
from pathlib import Path
path=Path(sys.argv[1]).resolve()
key,chapter=sys.argv[2],int(sys.argv[3])
args=sys.argv[4:]
source=path if chapter<40 else path.with_name('language_authority.py' if chapter<43 else 'tiny_authority.py' if chapter==43 else 'inference_authority.py')
function='expectation' if chapter<44 else 'expectation'+str(chapter)
seen=[]
def observe(frame,event,arg):
    if event=='call' and frame.f_code.co_name==function and Path(frame.f_code.co_filename).resolve()==source:
        state=frame.f_locals['state']
        assert type(state[key]) is float and math.copysign(1.0,state[key])==-1.0
        seen.append(dict(state))
sys.path.insert(0,str(path.parent))
sys.argv=[str(path),*args]
sys.setprofile(observe)
try:
    runpy.run_path(str(path),run_name='__main__')
finally:
    sys.setprofile(None)
assert len(seen)==1, len(seen)
print(json.dumps(seen[0],allow_nan=False),file=sys.stderr)
`;
      for (const fromStdin of modes) {
        if (independent) {
          const run=await p13LaunchAsync(['-c',capture,path,zeroKey,String(entry.chapter),fromStdin ? '-' : raw],fromStdin ? raw : undefined,process.cwd(),undefined,16*1024*1024);
          expect(run.error).toBeUndefined(); expect(run.stdinError).toBeUndefined(); expect(run.status,run.stderr).toBe(0);
          const actual=JSON.parse(run.stdout), parsedState=JSON.parse(run.stderr);
          expect(parsedState).toEqual(zeroState); expect(Object.is(parsedState[zeroKey],-0)).toBe(true);
          verify(actual,zeroState,zeroExpected);
        } else {
          const actual=await launch(raw,fromStdin); verify(actual,zeroState,zeroExpected);
          expect(Object.is(actual.steps[0].inputs[zeroKey],-0)).toBe(true);
          const id=entry.chapter===42 ? 'Logits' : 'E'; expect(Object.is(actual.tensors.find((t:any)=>t.id===id)!.values[0],-0)).toBe(true);
        }
      }
    }
  }
},120_000);
