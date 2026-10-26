// SOURCE ONLY — no imports, subprocesses or assertions executed during authoring.
import { describe, expect, it } from 'vitest';
import { clone, transport } from '../p13/float_support';
import { launchAsync as p13LaunchAsync } from '../p13/a_support';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import fixture from '../../../fixtures/p10/iv43.json';
import { DEFAULT_IV43, deriveIV43 } from '../../../src/parts/p10/model/iv43';
import { compare, exact, numeric, ROOT, schema, unavailable, type State } from '../p10/b_support';

async function query(state: State, independent = true, mathOnly = false): Promise<any> {
  const path = independent ? 'oracle/p10/iv43_decimal.py' : 'code/python/p10/iv43.py';
  const run = await p13LaunchAsync([resolve(ROOT,path), ...(mathOnly ? ['--math'] : []), '-'],transport(state),ROOT,undefined,16*1024*1024);
  expect(run.error).toBeUndefined(); expect(run.stdinError).toBeUndefined(); expect(run.status, run.stderr).toBe(0);
  return JSON.parse(run.stdout);
}

async function parity(state:State): Promise<void> {
  const ts=deriveIV43(state), canonical=await query(state,false), independent=await query(state);
  if (independent.status==='unavailable') {
    for (const result of [ts,canonical,independent]) unavailable(result,independent.code);
    return;
  }
  for (const result of [ts,canonical]) {
    if (result.status!=='defined') throw new Error(`${result.code}: ${result.reason}`);
    schema(result);
    // The independent projection retains every numeric field, tensor literal and text.
    // Prose is reviewed separately; computed-winner predicates bind each actual record.
    compare(numeric(result),independent);
  }
}
async function python(args:string[], input?:string, cwd=ROOT):Promise<string> {
  const run=await p13LaunchAsync(args,input,cwd,undefined,16*1024*1024);
  expect(run.error).toBeUndefined(); expect(run.stdinError).toBeUndefined(); expect(run.status,run.stderr).toBe(0);
  return run.stdout.trim();
}

describe('IV43 V5 complete TS / NumPy / independent records — UNRUN',()=>{
  for (const sample of fixture.cases) it(`all ordered evidence: ${sample.id}`,async ()=>await parity({...DEFAULT_IV43,...sample.patch} as State));
  for (const sample of fixture.badPatches) it(`whole unavailable: ${sample.id}`,async ()=>await parity({...DEFAULT_IV43,...sample.patch} as State));
  it('checks every missing, nonnumeric and extra raw field plus ordered mixed faults',async ()=>{
    for (const key of Object.keys(DEFAULT_IV43)) {
      for (const value of [null,true,'1',[],{}]) {
        // text='1' is valid string type but outside the toy alphabet.
        await parity({...DEFAULT_IV43,[key]:value} as unknown as State);
      }
      const missing:State={...DEFAULT_IV43}; delete missing[key]; await parity(missing);
    }
    for (const state of [
      {...DEFAULT_IV43,extra:0}, {...DEFAULT_IV43,text:null,merges:null},
      {...DEFAULT_IV43,e00:3,b4:null}, {...DEFAULT_IV43,e00:null,b4:5},
      {...DEFAULT_IV43,text:'\ud800',u04:null}, {...DEFAULT_IV43,text:'',b4:null},
    ]) await parity(state as unknown as State);
  },120_000);

  it('explicitly invokes all three declared canonical self-checks once and guards hostile Python inputs',async ()=>{
    const script=String.raw`
import importlib.util
import sys
from pathlib import Path
from types import ModuleType
assert __debug__, 'Use -E without -O.'
root=Path(sys.argv[1])
sentinel=ModuleType('unrelated_component')
sys.modules['component_reference']=sentinel
checks=[]
def profile(frame,event,arg):
    if event=='call' and frame.f_code.co_name in ('self_check','source_self_check'):
        checks.append(frame.f_code.co_filename)
sys.setprofile(profile)
spec=importlib.util.spec_from_file_location('_deferred_iv43',root/'code/python/p10/iv43.py')
module=importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
h=module._helper
assert sys.modules['component_reference'] is sentinel
assert h._ffn.NumericalFault is h._component.NumericalFault
assert h._ffn.tensor is h._component.tensor and h._ffn.finite is h._component.finite
for name,relative in (('_component','p07/component_reference.py'),('_ffn','p07/ffn_reference.py'),('_head','p06/head_reference.py'),('_bpe','p09/bpe_reference.py'),('_token','p09/token_reference.py')):
    assert Path(getattr(h,name).__file__).resolve()==root/'code/python'/relative
base=dict(module.DEFAULT_IV43)
assert module.derive_iv43(base)['status']=='defined'
assert checks==[], 'Import/query must not run a self-check'
module.source_self_check()
h.source_self_check()
h._bpe.source_self_check()
sys.setprofile(None)
assert checks==[str(root/'code/python/p10/iv43.py'),str(root/'code/python/p10/tiny_reference.py'),str(root/'code/python/p09/bpe_reference.py')]
def fault(call,code):
    try:
        call()
    except h.NumericalFault as error:
        assert error.code==code,(error.code,code)
    else:
        raise AssertionError('Invalid helper input accepted')
for key in base:
    for bad in (10**1000,True,float('nan'),float('inf'),-float('inf')):
        r=module.derive_iv43({**base,key:bad})
        assert list(r)==['status','code','reason']
        assert r['code']==('INVALID_INPUT' if key=='text' else 'NONFINITE')
class GetterDict(dict):
    def __getitem__(self,key):
        raise AssertionError('Custom getter ran')
class GetterList(list):
    def __getitem__(self,key):
        raise AssertionError('Custom ID getter ran')
assert module.derive_iv43(GetterDict(base))['code']=='INVALID_INPUT'
fault(lambda:h.numeric_parameters(GetterDict(h.NUMERIC_DEFAULTS)),'INVALID_INPUT')
params=dict(h.NUMERIC_DEFAULTS)
for bad in (GetterList([97]),[True],['97'],[None],[97.5],[256],[257],[10**1000],[float('nan')],[float('inf')],h.np.array([True]),h.np.array([[97]]),h.np.array([97],dtype=object),{0:97}):
    fault(lambda:h.forward_tiny(params,bad,h.tiny_trace()),'INVALID_INPUT')
fault(lambda:h.forward_tiny(params,[],h.tiny_trace()),'UNAVAILABLE')
fault(lambda:h.forward_tiny(params,[97]*4,h.tiny_trace()),'UNSUPPORTED_SIZE')
fault(lambda:h.forward_tiny({**params,'b4':True},[],h.tiny_trace()),'NONFINITE')
for ids in ([512,97],(512,97),h.np.array([512,97],dtype=h.np.int32)):
    trace=h.tiny_trace()
    f=h.forward_tiny(params,ids,trace)
    assert f['inputRows']==[2,0]
    assert list(f)==['T','V','classIDs','inputIDs','inputRows','rows','tensors']
    assert list(f['rows'][0])==['logits','max','shifted','terms','denominator','logS','lse','probabilities','nextRow','nextID','nextProbability']
    assert len(f['tensors'])==57 and len(trace.steps)==112
# Re-import with a preexisting None entry as well as a real unrelated module.
sys.modules['component_reference']=None
spec2=importlib.util.spec_from_file_location('_deferred_iv43_again',root/'code/python/p10/iv43.py')
m2=importlib.util.module_from_spec(spec2)
spec2.loader.exec_module(m2)
assert 'component_reference' in sys.modules and sys.modules['component_reference'] is None
assert m2._helper._ffn.NumericalFault is m2._helper._component.NumericalFault
# The independent tokenizer loader restores absent, None and real bindings exactly.
spec3=importlib.util.spec_from_file_location('_deferred_authority',root/'oracle/p10/tiny_authority.py')
authority=importlib.util.module_from_spec(spec3)
spec3.loader.exec_module(authority)
names=('utf8_authority','bpe_authority','_iv43_p09_independent')
for previous in ('absent',None,sentinel):
    for name in names:
        sys.modules.pop(name,None)
        if previous!='absent': sys.modules[name]=previous
    record=authority._tokenizer_record(base)
    assert record['outputs']['tokenCount']==3
    for name in names:
        assert (name not in sys.modules) if previous=='absent' else (name in sys.modules and sys.modules[name] is previous)
print('IV43 deferred loader, self-check and hostile-boundary assertions complete')
`;
    // A cwd containing malicious names must never supply any numerical dependency.
    const directory=mkdtempSync(resolve(tmpdir(),'iv43-source-tests-'));
    try {
      for (const name of ['component_reference','tiny_reference','head_reference','ffn_reference','bpe_reference','token_reference','utf8_authority','bpe_authority'])
        writeFileSync(resolve(directory,`${name}.py`),"raise AssertionError('cwd dependency executed')\n");
      expect(await python(['-c',script,ROOT],undefined,directory)).toBe('IV43 deferred loader, self-check and hostile-boundary assertions complete');
    } finally { rmSync(directory,{recursive:true,force:true}); }
  },600_000);

  it('declares default/full-replacement/stdin/malformed CLI and independent explicit self-check coverage',async ()=>{
    // The independent no-argument CLI explicitly invokes its wrapper check once,
    // which invokes the tiny authority self_check once; normal queries do neither.
    expect(await python([resolve(ROOT,'oracle/p10/iv43_decimal.py')])).toBe('IV43 independent authority assertions complete');
    for (const relative of ['code/python/p10/iv43.py','oracle/p10/iv43_decimal.py']) {
      const path=resolve(ROOT,relative), state={...DEFAULT_IV43,text:'abab',merges:2};
      const supplied=JSON.parse(await python([path,transport(state)],undefined,tmpdir()));
      const stdin=JSON.parse(await python([path,'-'],transport(state),tmpdir()));
      exact(supplied,stdin); expect(supplied.status).toBe('defined');
      for (const text of ['{}','{"text":"ab"}','null','[]','{','{"text":'])
        unavailable(JSON.parse(await python([path,'-'],text,tmpdir())),'INVALID_INPUT');
    }
    const canonicalDefault=JSON.parse(await python([resolve(ROOT,'code/python/p10/iv43.py')],undefined,tmpdir()));
    schema(canonicalDefault); compare(numeric(canonicalDefault),await query(DEFAULT_IV43));
    const helperDefault=JSON.parse(await python([resolve(ROOT,'code/python/p10/tiny_reference.py')],undefined,tmpdir()));
    schema(helperDefault); exact(numeric(helperDefault),numeric(canonicalDefault));
  },120_000);
});

it('retains a real raw embedding zero word across both producers and structured copies — UNRUN',async ()=>{
  for (const zero of [0,-0]) {
    const state={...DEFAULT_IV43,e00:zero}; await parity(state);
    for (const actual of [deriveIV43(state),await query(state,false)]) {
      if (actual.status!=='defined') throw new Error(actual.reason);
      schema(actual);
      expect(actual.tensors.find((t:any)=>t.id==='E')!.values[0]).toBe(zero);
      const changed=clone(actual), tensor=changed.tensors.find((t:any)=>t.id==='E')!;
      expect(tensor.values[0]).toBe(zero); tensor.values[0]=Object.is(zero,-0) ? 0 : -0;
      expect(transport(changed)).not.toBe(transport(actual)); expect(()=>schema(changed)).toThrow();
    }
  }
},120_000);

it('declares literal strict CLI boundaries plus valid full replacement and stdin — UNRUN',async ()=>{
  for (const entry of [{chapter:43,defaults:DEFAULT_IV43}]) {
    const key='b0', state:State={...entry.defaults,[key]:0.25}, wire=transport(state), field=new RegExp(`"${key}":[^,}]+`);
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
      const expectation=async (input:State)=>await query(input);
      const verify=(actual:any,input:State,expected:any)=>{
        expect(actual.status).toBe('defined'); expect(expected.status).toBe('defined');
        if (independent) expect(actual).toEqual(expected);
        else { schema(actual); compare(numeric(actual),expected); }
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
      const zeroKey='e00', raw=wire.replace(new RegExp(`"${zeroKey}":[^,}]+`),`"${zeroKey}":-0`);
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
          const id='E'; expect(Object.is(actual.tensors.find((t:any)=>t.id===id)!.values[0],-0)).toBe(true);
        }
      }
    }
  }
},120_000);
