// SOURCE ONLY — no imports, subprocesses or assertions executed during authoring.
import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import fixture from '../../../fixtures/p10/iv43.json';
import { DEFAULT_IV43, deriveIV43 } from '../../../src/parts/p10/model/iv43';
import { compare, exact, numeric, query, ROOT, schema, unavailable, type State } from '../p10/b_support';

function parity(state:State): void {
  const ts=deriveIV43(state), canonical=query(state,false), independent=query(state);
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
function python(args:string[], input?:string, cwd=ROOT):string {
  const run=spawnSync(process.env.BOOK_PYTHON || 'python3',['-E',...args],
    {cwd,input,encoding:'utf8',maxBuffer:16*1024*1024});
  expect(run.error).toBeUndefined(); expect(run.status,run.stderr).toBe(0);
  return run.stdout.trim();
}

describe('IV43 V5 complete TS / NumPy / independent records — UNRUN',()=>{
  for (const sample of fixture.cases) it(`all ordered evidence: ${sample.id}`,()=>parity({...DEFAULT_IV43,...sample.patch} as State));
  for (const sample of fixture.badPatches) it(`whole unavailable: ${sample.id}`,()=>parity({...DEFAULT_IV43,...sample.patch} as State));
  it('checks every missing, nonnumeric and extra raw field plus ordered mixed faults',()=>{
    for (const key of Object.keys(DEFAULT_IV43)) {
      for (const value of [null,true,'1',[],{}]) {
        // text='1' is valid string type but outside the toy alphabet.
        parity({...DEFAULT_IV43,[key]:value} as unknown as State);
      }
      const missing:State={...DEFAULT_IV43}; delete missing[key]; parity(missing);
    }
    for (const state of [
      {...DEFAULT_IV43,extra:0}, {...DEFAULT_IV43,text:null,merges:null},
      {...DEFAULT_IV43,e00:3,b4:null}, {...DEFAULT_IV43,e00:null,b4:5},
      {...DEFAULT_IV43,text:'\ud800',u04:null}, {...DEFAULT_IV43,text:'',b4:null},
    ]) parity(state as unknown as State);
  });

  it('explicitly invokes all three declared canonical self-checks once and guards hostile Python inputs',()=>{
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
      expect(python(['-c',script,ROOT],undefined,directory)).toBe('IV43 deferred loader, self-check and hostile-boundary assertions complete');
    } finally { rmSync(directory,{recursive:true,force:true}); }
  });

  it('declares default/full-replacement/stdin/malformed CLI and independent explicit self-check coverage',()=>{
    // The independent no-argument CLI explicitly invokes its wrapper check once,
    // which invokes the tiny authority self_check once; normal queries do neither.
    expect(python([resolve(ROOT,'oracle/p10/iv43_decimal.py')])).toBe('IV43 independent authority assertions complete');
    for (const relative of ['code/python/p10/iv43.py','oracle/p10/iv43_decimal.py']) {
      const path=resolve(ROOT,relative), state={...DEFAULT_IV43,text:'abab',merges:2};
      const supplied=JSON.parse(python([path,JSON.stringify(state)],undefined,tmpdir()));
      const stdin=JSON.parse(python([path,'-'],JSON.stringify(state),tmpdir()));
      exact(supplied,stdin); expect(supplied.status).toBe('defined');
      for (const text of ['{}','{"text":"ab"}','null','[]','{','{"text":'])
        unavailable(JSON.parse(python([path,'-'],text,tmpdir())),'INVALID_INPUT');
    }
    const canonicalDefault=JSON.parse(python([resolve(ROOT,'code/python/p10/iv43.py')],undefined,tmpdir()));
    schema(canonicalDefault); compare(numeric(canonicalDefault),query(DEFAULT_IV43));
    const helperDefault=JSON.parse(python([resolve(ROOT,'code/python/p10/tiny_reference.py')],undefined,tmpdir()));
    schema(helperDefault); exact(numeric(helperDefault),numeric(canonicalDefault));
  });
});
