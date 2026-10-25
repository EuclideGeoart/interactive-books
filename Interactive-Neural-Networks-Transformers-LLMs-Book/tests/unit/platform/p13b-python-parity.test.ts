// SOURCE ONLY — every model import, subprocess, oracle and assertion remains UNRUN.
import { describe,expect,it } from 'vitest';
import { mkdtempSync,rmSync,writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import fixture from '../../../fixtures/p13/iv52.json';
import { DEFAULT_IV52,deriveIV52 } from '../../../src/parts/p13/model/iv52';
import { finiteReadout,TRAINABLE_KEYS } from '../../../src/parts/p13/model/training';
import { tinyTrace } from '../../../src/parts/p10/model/tiny';
import type { DefinedTextResult,TextResult,TextState } from '../../../src/parts/p09/model/text';
import { ROOT,clone,defined,launch,python,values } from '../p13/a_support';
const defaults:TextState={...DEFAULT_IV52},canonicalPath=resolve(ROOT,'code/python/p13/iv52.py'),authorityPath=resolve(ROOT,'oracle/p13/iv52_decimal.py');
const canonical=(state:unknown):TextResult=>JSON.parse(python([canonicalPath,'-'],JSON.stringify(state)));
function verify(state:unknown,record:TextResult):void{
  const report=JSON.parse(python([authorityPath,'--verify','-'],JSON.stringify({state,record})));
  expect(report.status).toBe(record.status==='defined'?'verified':'verified-expected-fault');
  expect(report.scope).toBe(record.status==='defined'?'complete-ordered-public-record':'complete-unavailable-record');
  if(record.status==='defined')expect(report.conditionalPremises.length).toBeGreaterThan(0);
}
function reject(state:unknown,record:unknown):void{
  const r=launch([authorityPath,'--verify','-'],JSON.stringify({state,record}));expect(r.error).toBeUndefined();expect(r.status).not.toBe(0);expect(JSON.parse(r.stdout).status).toBe('verification-failed');
}
function actuals(state:TextState):DefinedTextResult[]{
  const records=[deriveIV52(state),canonical(state)];for(const record of records)verify(state,record);
  // Each producer has its own complete primitive/conditional elementary witness.
  // Cross-language continuous floats need not be bit-identical across libm implementations.
  const [a,b]=records.map(defined);
  expect(Object.keys(a)).toEqual(Object.keys(b));expect(Object.keys(a.outputs)).toEqual(Object.keys(b.outputs));expect(a.texts).toEqual(b.texts);
  expect(a.steps.map(s=>[s.id,s.label,s.equation,s.explanation,Object.keys(s.inputs),Object.keys(s.outputs)])).toEqual(b.steps.map(s=>[s.id,s.label,s.equation,s.explanation,Object.keys(s.inputs),Object.keys(s.outputs)]));
  expect(a.tensors.map(t=>[t.id,t.shape,t.axes,t.dtype,t.provenance,t.precision])).toEqual(b.tensors.map(t=>[t.id,t.shape,t.axes,t.dtype,t.provenance,t.precision]));
  for(const tensor of a.tensors)if(tensor.dtype!=='float64')expect(tensor.values).toEqual(b.tensors.find(t=>t.id===tensor.id)!.values);
  return [a,b];
}
describe('IV52 complete independent witnesses and strict transport — SOURCE ONLY, UNRUN',()=>{
  for(const sample of fixture.tokenCases)it(`hand-authored token/mask fixture ${sample.id}`,()=>{
    const state={...defaults,...sample.patch} as TextState;
    for(const record of actuals(state)){
      expect([values(record,'docA_SequenceIDs'),values(record,'docB_SequenceIDs')]).toEqual(sample.sequences);
      expect(record.outputs.validTargets).toBe(sample.N);expect(values(record,'RequestedMask')).toEqual(sample.realMasks);
    }
  });
  for(const sample of fixture.publicFaults)it(`complete expected fault ${sample.id}`,()=>{
    const state:unknown={...defaults,...sample.patch},expected={status:'unavailable',code:sample.code,reason:sample.reason};
    for(const record of [deriveIV52(state as TextState),canonical(state)]){verify(state,record);expect(record).toEqual(expected);}
  });
  for(const sample of fixture.sourceInventories)it(`complete manually counted inventory ${sample.id}`,()=>{
    for(const record of actuals({...defaults,...sample.patch} as TextState)){
      expect(record.steps).toHaveLength(sample.frames);expect(record.tensors).toHaveLength(sample.tensors);expect(Object.keys(record.texts)).toHaveLength(sample.textKeys);
      if('outputKeys' in sample)expect(Object.keys(record.outputs)).toHaveLength(sample.outputKeys!);
    }
  });
  const patches:TextState[]=[{docA:'ab',docB:'ba',merges:1},{docA:'ba',docB:'ab',merges:2,optimizer:1,beta1:0,beta2:0,epsilon:1},
    {docA:'aa',docB:'bb',merges:2,optimizer:1,eta:0},{docB:'aa',mB0:0,mB1:0},{batchSize:1,docB:'ba',mB0:0,mB1:0},
    {u00:2,u11:-2,b0:4,b2:-4,optimizer:1,beta1:0.5,beta2:0.5},fixture.lossIncreaseCounterexample.patch];
  for(const [i,patch] of patches.entries())it(`complete nondefault actual witness ${i}`,()=>{actuals({...defaults,...patch});});
  it('verifies complete unavailable roots for malformed inputs and own-field precedence',()=>{
    for(const state of [null,[],{},true,{...defaults,extra:0},{...defaults,docA:1},{...defaults,docA:'',docB:'aaa'},
      ...['aaa','\ud800aa','\ud800','a\udc00','é\ud800','😀','€','é',' A',''].flatMap(docA=>[{...defaults,docA},{...defaults,docB:docA}])]){
      const a=deriveIV52(state as TextState),b=canonical(state);expect(a.status).toBe('unavailable');verify(state,a);verify(state,b);expect(a).toEqual(b);
    }
  });
  it('rejects changed copies, primitive operands, old neural evidence, metadata and complete-root order',()=>{
    for(const record of actuals(defaults)){
      for(const path of fixture.publicMutationPaths){
        const bad=clone(record);let target:any=bad;for(const key of path.slice(0,-1))target=target[key];const key=path[path.length-1];target[key]=typeof target[key]==='string'?target[key]+' changed':target[key]+1;reject(defaults,bad);
      }
      const edits:Array<(r:DefinedTextResult)=>void>=[
        r=>{r.steps.find(s=>s.id==='forwardA_input_0')!.explanation+=' changed';},
        r=>{r.steps.find(s=>s.id==='gradient_row_0')!.inputs.probability0+=0.001;},
        r=>{r.steps.find(s=>s.id==='optimizer_parameter_0')!.outputs.thetaNew+=0.001;},
        r=>{r.tensors.find(t=>t.id==='forwardA_Y')!.values[0]=Number(r.tensors.find(t=>t.id==='forwardA_Y')!.values[0])+0.001;},
        r=>{r.tensors.find(t=>t.id==='dLogits')!.values[3]=0.001;},
        r=>{r.tensors.find(t=>t.id==='CountersAfter')!.values[1]=0;},
        r=>{r.tensors=r.tensors.filter(t=>t.id!=='docB_CorpusDecodedBytes');},
        r=>{r.steps=r.steps.filter(s=>s.id!=='postB_0_class_normalize');},
        r=>{r.outputs=Object.fromEntries(Object.entries(r.outputs).reverse());},
        r=>{r.texts=Object.fromEntries(Object.entries(r.texts).reverse());},
        r=>{r.steps.reverse();},r=>{r.tensors.reverse();},
      ];
      for(const edit of edits){const bad=clone(record);edit(bad);expect(JSON.stringify(bad)).not.toBe(JSON.stringify(record));reject(defaults,bad);}
      reject(defaults,{...record,extra:0});reject(defaults,{outputs:record.outputs,status:record.status,steps:record.steps,tensors:record.tensors,texts:record.texts});
    }
  });
  it('keeps the real relative closure, replacement JSON and parser errors separate from semantic errors',()=>{
    const folder=mkdtempSync(resolve(tmpdir(),'book-iv52-cli-'));
    try{
      for(const name of ['training_reference.py','packing_reference.py','tiny_reference.py','choice_reference.py','iv39.py','bpe_reference.py','token_reference.py'])writeFileSync(resolve(folder,name),'raise AssertionError("cwd shadow imported")\n');
      const a=JSON.parse(python([canonicalPath],undefined,folder)),b=canonical(defaults),c=JSON.parse(python([canonicalPath,'-'],JSON.stringify(defaults),folder));expect(a).toEqual(b);expect(b).toEqual(c);verify(defaults,a);
      const partial=JSON.parse(python([canonicalPath,'{}'],undefined,folder));expect(partial.code).toBe('INVALID_INPUT');
      for(const raw of ['NaN','Infinity','-Infinity','{','{"docA":"a","docA":"b"}','9'.repeat(5000)])expect(JSON.parse(python([canonicalPath,'-'],raw,folder)).code).toBe('INVALID_INPUT');
      const huge=JSON.stringify(defaults).replace('"merges":0','"merges":'+'9'.repeat(400));expect(JSON.parse(python([canonicalPath,'-'],huge,folder))).toEqual({status:'unavailable',code:'INVALID_INPUT',reason:'merges must be an integer from 0 to 2.'});
      for(const raw of [...fixture.invalidJSON,...fixture.additionalInvalidJSON,'9'.repeat(5000),'true','{}']){const r=launch([authorityPath,'--verify','-'],raw,folder);expect(r.error).toBeUndefined();expect(r.status).not.toBe(0);expect(JSON.parse(r.stdout).status).toBe('verification-failed');}
    }finally{rmSync(folder,{recursive:true,force:true});}
  });
});

// Complete actual helper rows, not finite-difference values manufactured from an oracle.
function endpointPacket(record:DefinedTextResult,k:number){
  const theta=values(record,'ThetaBefore').map(Number),ids=values(record,'ActiveIDs').map(Number),h=2**-12;
  function endpoint(label:'minus'|'plus',sign:number){
    const weights=theta.slice();weights[k]=theta[k]+sign*h;expect(weights[k]-theta[k]).toBe(sign*h);
    let loss=0;const rows=[0,1].map(r=>{
      const prefix=`v3_${label}_${r}`,trace=tinyTrace(),y=values(record,r===0?'forwardA_Y':'forwardB_Y').map(Number);
      const result=finiteReadout(y,weights,ids,trace,prefix);loss+=((result.max-result.logits[2])+result.logS);
      return {steps:trace.steps,tensors:result.tensors.map(t=>({...t,id:`${prefix}_${t.id}`,provenance:`Actual ${prefix} updated readout on saved initial Y, not another encoder forward. ${t.provenance}`}))};
    });return {theta:weights,loss:loss/2,rows};
  }
  return {coordinate:TRAINABLE_KEYS[k],analyticGradient:values(record,'Gradient')[k],minus:endpoint('minus',-1),plus:endpoint('plus',1)};
}
const canonicalEndpoints=String.raw`
import importlib.util,json,sys
from pathlib import Path
root=Path(sys.argv[1]).resolve()
spec=importlib.util.spec_from_file_location('_canonical_training',root/'code/python/p13/iv52.py')
c=importlib.util.module_from_spec(spec);spec.loader.exec_module(c)
request=json.loads(sys.stdin.read());state=request['state'];record=c.derive_iv52(state)
assert record['status']=='defined'
t=c._training;cells={x['id']:x['values'] for x in record['tensors']};theta=cells['ThetaBefore'];ids=cells['ActiveIDs'];h=2**-12
packets=[]
for k in request['coordinates']:
    endpoints={}
    for label,sign in (('minus',-1),('plus',1)):
        weights=theta[:];weights[k]=theta[k]+sign*h
        assert weights[k]-theta[k]==sign*h
        rows=[];loss=0.0
        for r in range(2):
            prefix=f'v3_{label}_{r}';trace=t.TrainingTrace()
            distribution=t.finite_readout(cells['forward'+'AB'[r]+'_Y'],weights,ids,trace,prefix)
            loss=loss+((distribution['max']-distribution['logits'][2])+distribution['logS'])
            tensors=[dict(item,id=prefix+'_'+item['id'],provenance=f'Actual {prefix} updated readout on saved initial Y, not another encoder forward. '+item['provenance']) for item in distribution['tensors']]
            rows.append(dict(steps=trace.steps,tensors=tensors))
        endpoints[label]=dict(theta=weights,loss=loss/2,rows=rows)
    packets.append(dict(coordinate=t.PARAMETER_KEYS[k],analyticGradient=cells['Gradient'][k],minus=endpoints['minus'],plus=endpoints['plus']))
print(json.dumps(dict(record=record,packets=packets),allow_nan=False,separators=(',',':')))
`;
const verifyEndpoints=String.raw`
import importlib.util,json,sys
from pathlib import Path
root=Path(sys.argv[1]).resolve();spec=importlib.util.spec_from_file_location('_independent_training',root/'oracle/p13/iv52_decimal.py')
d=importlib.util.module_from_spec(spec);spec.loader.exec_module(d)
request=d.strict_json(sys.stdin.read())
try:
    reports=[d.verify_v3_record(request['state'],request['record'],packet) for packet in request['packets']]
    if request.get('mutations'):
        d.check_record_mutations(request['state'],request['record'])
        d.check_v3_mutations(request['state'],request['record'],request['packets'][0])
except d.Fault as error:
    print(json.dumps(dict(status='verification-failed',code=error.code,reason=str(error))));sys.exit(1)
print(json.dumps(dict(status='verified',reports=reports),allow_nan=False))
`;
for(const [i,patch] of ([{}, {merges:2}, {u00:2,u11:-2,b0:4,b2:-4}] as TextState[]).entries())it(`IV52 actual TS/canonical all15 coordinate endpoint witnesses ${i} — SOURCE ONLY, UNRUN`,()=>{
  const state={...defaults,...patch},coordinates=Array.from({length:15},(_,k)=>k),record=defined(deriveIV52(state));verify(state,record);
  const ts={record,packets:coordinates.map(k=>endpointPacket(record,k))};
  const py=JSON.parse(python(['-c',canonicalEndpoints,ROOT],JSON.stringify({state,coordinates})));verify(state,py.record);
  for(const bundle of [ts,py]){
    const report=JSON.parse(python(['-c',verifyEndpoints,ROOT],JSON.stringify({state,...bundle,mutations:true})));
    expect(report.status).toBe('verified');expect(report.reports).toHaveLength(15);
    for(const certificate of report.reports){expect(certificate.scope).toBe('conditional-fixed-feature-V3-with-complete-central-record');expect(certificate.conditionalPremises.length).toBeGreaterThan(0);}
    const bad=clone(bundle);bad.packets[0].analyticGradient+=0.001;
    const failure=launch(['-c',verifyEndpoints,ROOT],JSON.stringify({state,...bad}));expect(failure.status).not.toBe(0);expect(JSON.parse(failure.stdout).status).toBe('verification-failed');
  }
});

const checkGraphSource=String.raw`
import contextlib,importlib.util,io,json,sys
from pathlib import Path
assert __debug__, 'Use Python -E without -O.'
root=Path(sys.argv[1]).resolve();calls=[]
check_names={'source_self_check','gradient_source_self_check','self_check','boundary_self_check','check_analytic_anchors','check_public_contract','check_record_mutations','check_v3_mutations'}
def load(name,path):
    spec=importlib.util.spec_from_file_location(name,root/path)
    module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);return module
def profile(frame,event,arg):
    if event=='call' and frame.f_code.co_name in check_names:
        calls.append((str(Path(frame.f_code.co_filename).resolve()),frame.f_code.co_name))
sys.setprofile(profile)
c=load('_canonical_iv52','code/python/p13/iv52.py');d=load('_independent_iv52','oracle/p13/iv52_decimal.py')
s=dict(c.DEFAULT_IV52);record=c.derive_iv52(s)
assert d.verify_record(s,record)['scope']=='complete-ordered-public-record'
for argv,payload in [([],''),([json.dumps(s)],''),(['-'],json.dumps(s))]:
    old_argv,old_stdin=sys.argv,sys.stdin
    try:
        sys.argv=[c.__file__,*argv];sys.stdin=io.StringIO(payload)
        with contextlib.redirect_stdout(io.StringIO()) as out:c._training._packing.run(c.derive_iv52,c.DEFAULT_IV52,c.source_self_check)
        assert json.loads(out.getvalue())['status']=='defined'
    finally:sys.argv,sys.stdin=old_argv,old_stdin
with contextlib.redirect_stdout(io.StringIO()):assert d.cli(['--verify',json.dumps(dict(state=s,record=record))])==0
assert calls==[], 'Import/default/JSON/stdin/verify queries must run zero declared checks.'
t=c._training;packing=t._packing;tiny=t._tiny
closure=[(c,'p13/iv52.py'),(t,'p13/training_reference.py'),(packing,'p13/packing_reference.py'),(packing._iv39,'p09/iv39.py'),(packing._iv39._bpe,'p09/bpe_reference.py'),(packing._token,'p09/token_reference.py'),(tiny,'p10/tiny_reference.py'),(tiny._component,'p07/component_reference.py'),(tiny._ffn,'p07/ffn_reference.py'),(tiny._head,'p06/head_reference.py'),(t._choice,'p11/choice_reference.py')]
assert len({str(Path(m.__file__).resolve()) for m,p in closure})==11
for m,p in closure:assert Path(m.__file__).resolve()==root/'code/python'/p
# Seven explicit calls plus inherited iv39->bpe visit exactly eight declarations.
c.source_self_check();c.gradient_source_self_check();t.source_self_check();packing.source_self_check();packing._iv39.source_self_check();tiny.source_self_check();t._choice.source_self_check()
expected=[('p13/iv52.py','source_self_check'),('p13/iv52.py','gradient_source_self_check'),('p13/training_reference.py','source_self_check'),('p13/packing_reference.py','source_self_check'),('p09/iv39.py','source_self_check'),('p09/bpe_reference.py','source_self_check'),('p10/tiny_reference.py','source_self_check'),('p11/choice_reference.py','source_self_check')]
assert calls==[(str(root/'code/python'/p),f) for p,f in expected],calls
calls.clear();p=d._p;a=p._a;rn=a._rn;old=rn._old;tiny=old._tiny
names=('utf8_authority','bpe_authority','_p11_independent_iv39');sentinels={name:object() for name in names};missing=object();before={name:sys.modules.get(name,missing) for name in names}
try:
    sys.modules.update(sentinels);p09,_=old.tokenizer_record(dict(text='ab',merges=0))
    for name in names:assert sys.modules[name] is sentinels[name]
finally:
    for name in names:
        if before[name] is missing:sys.modules.pop(name,None)
        else:sys.modules[name]=before[name]
bpe=p09.math_self_check.__globals__;utf8=p09.digits.__globals__
paths=[d.__file__,p.__file__,a.__file__,rn.__file__,old.__file__,tiny.__file__,p09.__file__,bpe['__file__'],utf8['__file__']]
expected_paths=['p13/iv52_decimal.py','p13/training_authority.py','p12/cache_authority.py','p11/sampling_authority.py','p11/inference_authority.py','p10/tiny_authority.py','p09/iv39_integer.py','p09/bpe_authority.py','p09/utf8_authority.py']
assert [Path(path).resolve() for path in paths]==[root/'oracle'/path for path in expected_paths]
assert len(set(paths))==9 and calls==[]
# Six explicit calls plus five nested calls: eleven functions in eight files.
# Parameterized mutation hooks are exercised separately with real public/endpoint records above.
d.source_self_check();rn.source_self_check();old.source_self_check();tiny.self_check();p09.self_check();utf8['self_check']()
expected=[('p13/iv52_decimal.py','source_self_check'),('p13/training_authority.py','source_self_check'),('p13/training_authority.py','check_analytic_anchors'),('p13/iv52_decimal.py','check_public_contract'),('p11/sampling_authority.py','source_self_check'),('p11/inference_authority.py','source_self_check'),('p10/tiny_authority.py','self_check'),('p09/iv39_integer.py','self_check'),('p09/bpe_authority.py','self_check'),('p09/bpe_authority.py','boundary_self_check'),('p09/utf8_authority.py','self_check')]
assert calls==[(str(root/'oracle'/p),f) for p,f in expected],calls
sys.setprofile(None)
def broken():raise AssertionError('IV52 explicit check sentinel')
for module in (c,d):
    previous=module.source_self_check;old_argv=sys.argv
    try:
        module.source_self_check=broken;sys.argv=[module.__file__,'--self-check']
        try:
            if module is c:c._training._packing.run(c.derive_iv52,c.DEFAULT_IV52,c.source_self_check)
            else:d.cli()
        except AssertionError as error:assert str(error)=='IV52 explicit check sentinel'
        else:raise AssertionError('Explicit check failure was swallowed')
    finally:module.source_self_check=previous;sys.argv=old_argv
print('IV52 actual closures, zero implicit checks and explicit declaring-function inventory complete')
`;
it('IV52 actual source closures and declared check graph — SOURCE ONLY, UNRUN',()=>{python(['-c',checkGraphSource,ROOT]);});
