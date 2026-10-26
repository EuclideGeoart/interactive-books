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
import { ROOT, defined, values } from '../p13/a_support';
import { clone,transport } from '../p13/float_support';
import { distributionCopies } from '../p11/b_support';
import { launchAsync as p13LaunchAsync } from '../p13/a_support';

// Keep the original cwd and output cap; let the worker service RPCs while Python runs.
async function launch(args:string[],input?:string,cwd=ROOT) {
  const run=await p13LaunchAsync(args,input,cwd,undefined,32*1024*1024);
  expect(run.stdinError).toBeUndefined();return run;
}
async function python(args:string[],input?:string,cwd=ROOT):Promise<string> {
  const run=await launch(args,input,cwd);expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(0);return run.stdout.trim();
}

const defaults:TextState={...DEFAULT_IV52},canonicalPath=resolve(ROOT,'code/python/p13/iv52.py'),authorityPath=resolve(ROOT,'oracle/p13/iv52_decimal.py');
const canonical=async (state:unknown):Promise<TextResult>=>JSON.parse(await python([canonicalPath,'-'],transport(state)));
async function verify(state:unknown,record:TextResult):Promise<void>{
  const report=JSON.parse(await python([authorityPath,'--verify','-'],transport({state,record})));
  expect(report.status).toBe(record.status==='defined'?'verified':'verified-expected-fault');
  expect(report.scope).toBe(record.status==='defined'?'complete-ordered-public-record':'complete-unavailable-record');
  if(record.status==='defined')expect(report.conditionalPremises.length).toBeGreaterThan(0);
}
async function reject(state:unknown,record:unknown):Promise<void>{
  const r=await launch([authorityPath,'--verify','-'],transport({state,record}));expect(r.error).toBeUndefined();expect(typeof r.status).toBe('number');expect(r.status).not.toBe(0);expect(JSON.parse(r.stdout).status).toBe('verification-failed');
}
// WORD copies within one producer; all IDs, masks and counters retain their existing VALUE checks.
function trainingCopies(record:DefinedTextResult,state:TextState):void{
  const step=(id:string)=>{const s=record.steps.find(s=>s.id===id);expect(s,id).toBeDefined();return s!;};
  const theta=values(record,'ThetaBefore').map(Number),after=values(record,'ThetaAfter').map(Number),gradient=values(record,'Gradient').map(Number);
  for(const id of ['MBefore','VBefore',...(state.optimizer===0?['MAfter','VAfter']:[])])expect(values(record,id).every(n=>Object.is(n,0)),id).toBe(true);
  expect(theta).toEqual(TRAINABLE_KEYS.map(k=>state[k]));expect(TRAINABLE_KEYS.map(k=>step('setup').inputs[k])).toEqual(theta);
  for(const key of ['eta','beta1','beta2','epsilon'])expect(Object.is(step('optimizer_setup').inputs[key],state[key]),key).toBe(true);
  for(let k=0;k<15;k++){
    const g=step('gradient_parameter_'+k),update=step('optimizer_parameter_'+k);
    if(k%5>=record.outputs.classCount)expect(Object.is(gradient[k],0)).toBe(true);
    expect(Object.is(gradient[k],g.outputs.gradient)).toBe(true);expect(Object.is(gradient[k],values(record,k<10?'dU':'db')[k<10?k:k-10])).toBe(true);
    expect([update.inputs.theta,update.inputs.gradient,update.inputs.eta,update.inputs.mOld,update.inputs.vOld]).toEqual([theta[k],gradient[k],state.eta,values(record,'MBefore')[k],values(record,'VBefore')[k]]);
    expect([update.outputs.thetaNew,update.outputs.mNew,update.outputs.vNew]).toEqual([after[k],values(record,'MAfter')[k],values(record,'VAfter')[k]]);
  }
  expect(values(record,'UAfter')).toEqual(after.slice(0,10));expect(values(record,'BiasAfter')).toEqual(after.slice(10));
  const docs=values(record,'RowDocIDs').map(Number),positions=values(record,'RowPositions').map(Number),V=record.outputs.classCount;
  for(let r=0;r<docs.length;r++){
    const forward='forward'+'AB'[docs[r]],post='post'+'AB'[docs[r]]+'_'+positions[r],y=values(record,forward+'_Y').slice(2*positions[r],2*positions[r]+2);
    expect(values(record,forward+'_U')).toEqual(theta.slice(0,10));expect(values(record,forward+'_Bias')).toEqual(theta.slice(10));
    for(let c=0;c<5;c++){expect(Object.is(values(record,'dLogits')[5*r+c],step('gradient_row_'+r).outputs['gradient'+c])).toBe(true);if(c>=V)expect(Object.is(values(record,'dLogits')[5*r+c],0)).toBe(true);}
    for(let c=0;c<V;c++){
      const read=step(post+'_readout_'+c);
      expect([read.inputs.y0,read.inputs.u0,read.inputs.y1,read.inputs.u1,read.inputs.bias]).toEqual([y[0],after[c],y[1],after[5+c],after[10+c]]);
      expect(Object.is(read.outputs.logit,values(record,post+'_Z')[c])).toBe(true);
    }
    distributionCopies(record,post+'_',post+'_class');
    for(const [phase,id] of [['Before',forward+'_loss_'+positions[r]],['After',post+'_loss']]){
      const loss=step(id);
      for(const [suffix,key] of [['Max','max'],['TargetLogits','targetLogit'],['TargetProbability','probability']])expect(Object.is(values(record,phase+suffix)[r],loss.inputs[key])).toBe(true);
      for(const [suffix,key] of [['Gap','gap'],['NLL','nll'],['WeightedNLL','weightedNLL'],['LossRunning','lossSum']])expect(Object.is(values(record,phase+suffix)[r],loss.outputs[key])).toBe(true);
    }
  }
  // Floating training aliases only: no WORD rule for tokenizer/active flags/counters.
  for(const s of record.steps)if(/^(gradient_parameter_|optimizer_parameter_|gradient_row_|before_mean$|after_mean$)/.test(s.id))
    for(const [key,value] of Object.entries(s.outputs))if(!/^active\d+$/.test(key))expect(Object.is(record.outputs[s.id+'_'+key],value)).toBe(true);
  expect([record.outputs.meanNLLBefore,record.outputs.meanNLLAfter,record.outputs.lossChange]).toEqual([step('before_mean').outputs.meanNLLBefore,step('after_mean').outputs.meanNLLAfter,step('after_mean').outputs.lossChange]);
}
async function actuals(state:TextState):Promise<DefinedTextResult[]>{
  const records=[deriveIV52(state),await canonical(state)];for(const record of records)await verify(state,record);
  // Each producer has its own complete primitive/conditional elementary witness.
  // Cross-language continuous floats need not be bit-identical across libm implementations.
  const [a,b]=records.map(defined);for(const record of [a,b])trainingCopies(record,state);
  expect(Object.keys(a)).toEqual(Object.keys(b));expect(Object.keys(a.outputs)).toEqual(Object.keys(b.outputs));expect(a.texts).toEqual(b.texts);
  expect(a.steps.map(s=>[s.id,s.label,s.equation,s.explanation,Object.keys(s.inputs),Object.keys(s.outputs)])).toEqual(b.steps.map(s=>[s.id,s.label,s.equation,s.explanation,Object.keys(s.inputs),Object.keys(s.outputs)]));
  expect(a.tensors.map(t=>[t.id,t.shape,t.axes,t.dtype,t.provenance,t.precision])).toEqual(b.tensors.map(t=>[t.id,t.shape,t.axes,t.dtype,t.provenance,t.precision]));
  for(const tensor of a.tensors)if(tensor.dtype!=='float64')expect(tensor.values).toEqual(b.tensors.find(t=>t.id===tensor.id)!.values);
  return [a,b];
}
describe('IV52 complete independent witnesses and strict transport — SOURCE ONLY, UNRUN',()=>{
  for(const sample of fixture.tokenCases)it(`hand-authored token/mask fixture ${sample.id}`,async ()=>{
    const state={...defaults,...sample.patch} as TextState;
    for(const record of await actuals(state)){
      expect([values(record,'docA_SequenceIDs'),values(record,'docB_SequenceIDs')]).toEqual(sample.sequences);
      expect(record.outputs.validTargets).toBe(sample.N);expect(values(record,'RequestedMask')).toEqual(sample.realMasks);
    }
  });
  for(const sample of fixture.publicFaults)it(`complete expected fault ${sample.id}`,async ()=>{
    const state:unknown={...defaults,...sample.patch},expected={status:'unavailable',code:sample.code,reason:sample.reason};
    for(const record of [deriveIV52(state as TextState),await canonical(state)]){await verify(state,record);expect(record).toEqual(expected);}
  });
  for(const sample of fixture.sourceInventories)it(`complete manually counted inventory ${sample.id}`,async ()=>{
    for(const record of await actuals({...defaults,...sample.patch} as TextState)){
      expect(record.steps).toHaveLength(sample.frames);expect(record.tensors).toHaveLength(sample.tensors);expect(Object.keys(record.texts)).toHaveLength(sample.textKeys);
      if('outputKeys' in sample)expect(Object.keys(record.outputs)).toHaveLength(sample.outputKeys!);
    }
  });
  const patches:TextState[]=[{docA:'ab',docB:'ba',merges:1},{docA:'ba',docB:'ab',merges:2,optimizer:1,beta1:0,beta2:0,epsilon:1},
    {docA:'aa',docB:'bb',merges:2,optimizer:1,eta:0},{docB:'aa',mB0:0,mB1:0},{batchSize:1,docB:'ba',mB0:0,mB1:0},
    {u00:2,u11:-2,b0:4,b2:-4,optimizer:1,beta1:0.5,beta2:0.5},fixture.lossIncreaseCounterexample.patch];
  for(const [i,patch] of patches.entries())it(`complete nondefault actual witness ${i}`,async ()=>{await actuals({...defaults,...patch});});
  it('verifies complete unavailable roots for malformed inputs and own-field precedence',async ()=>{
    for(const state of [null,[],{},true,{...defaults,extra:0},{...defaults,docA:1},{...defaults,docA:'',docB:'aaa'},
      ...['aaa','\ud800aa','\ud800','a\udc00','é\ud800','😀','€','é',' A',''].flatMap(docA=>[{...defaults,docA},{...defaults,docB:docA}])]){
      const a=deriveIV52(state as TextState),b=await canonical(state);expect(a.status).toBe('unavailable');await verify(state,a);await verify(state,b);expect(a).toEqual(b);
    }
  },120_000);
  it('rejects changed copies, primitive operands, old neural evidence, metadata and complete-root order',async ()=>{
    for(const record of await actuals(defaults)){
      for(const path of fixture.publicMutationPaths){
        const bad=clone(record);let target:any=bad;for(const key of path.slice(0,-1))target=target[key];const key=path[path.length-1];target[key]=typeof target[key]==='string'?target[key]+' changed':target[key]+1;await reject(defaults,bad);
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
      for(const edit of edits){const bad=clone(record);edit(bad);expect(transport(bad)).not.toBe(transport(record));await reject(defaults,bad);}
      await reject(defaults,{...record,extra:0});await reject(defaults,{outputs:record.outputs,status:record.status,steps:record.steps,tensors:record.tensors,texts:record.texts});
    }
  },120_000);
  it('keeps the real relative closure, replacement JSON and parser errors separate from semantic errors',async ()=>{
    const folder=mkdtempSync(resolve(tmpdir(),'book-iv52-cli-'));
    try{
      for(const name of ['training_reference.py','packing_reference.py','tiny_reference.py','choice_reference.py','iv39.py','bpe_reference.py','token_reference.py'])writeFileSync(resolve(folder,name),'raise AssertionError("cwd shadow imported")\n');
      const a=JSON.parse(await python([canonicalPath],undefined,folder)),b=await canonical(defaults),c=JSON.parse(await python([canonicalPath,'-'],transport(defaults),folder));expect(a).toEqual(b);expect(b).toEqual(c);await verify(defaults,a);
      const partial=JSON.parse(await python([canonicalPath,'{}'],undefined,folder));expect(partial.code).toBe('INVALID_INPUT');
      for(const raw of ['NaN','Infinity','-Infinity','{','{"docA":"a","docA":"b"}','9'.repeat(5000)])expect(JSON.parse(await python([canonicalPath,'-'],raw,folder)).code).toBe('INVALID_INPUT');
      const huge=transport(defaults).replace('"merges":0','"merges":'+'9'.repeat(400));expect(JSON.parse(await python([canonicalPath,'-'],huge,folder))).toEqual({status:'unavailable',code:'INVALID_INPUT',reason:'merges must be an integer from 0 to 2.'});
      for(const raw of [...fixture.invalidJSON,...fixture.additionalInvalidJSON,'9'.repeat(5000),'true','{}']){const r=await launch([authorityPath,'--verify','-'],raw,folder);expect(r.error).toBeUndefined();expect(typeof r.status).toBe('number');expect(r.status).not.toBe(0);expect(JSON.parse(r.stdout).status).toBe('verification-failed');}
    }finally{rmSync(folder,{recursive:true,force:true});}
  },120_000);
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
function endpointCopies(bundle:{record:DefinedTextResult;packets:ReturnType<typeof endpointPacket>[]},state:TextState):void{
  trainingCopies(bundle.record,state);
  const theta=values(bundle.record,'ThetaBefore').map(Number),gradient=values(bundle.record,'Gradient').map(Number),V=bundle.record.outputs.classCount;
  for(const [k,packet] of bundle.packets.entries()){
    expect(packet.coordinate).toBe(TRAINABLE_KEYS[k]);expect(Object.is(packet.analyticGradient,gradient[k])).toBe(true);
    for(const label of ['minus','plus'] as const){
      const endpoint=packet[label],expected=theta.slice();expected[k]=theta[k]+(label==='minus'?-1:1)*2**-12;expect(endpoint.theta).toEqual(expected);
      for(const [r,row] of endpoint.rows.entries()){
        const prefix=`v3_${label}_${r}`,y=values(bundle.record,r===0?'forwardA_Y':'forwardB_Y');
        for(let c=0;c<V;c++){
          const read=row.steps.find(s=>s.id===prefix+'_readout_'+c)!;
          expect([read.inputs.y0,read.inputs.u0,read.inputs.y1,read.inputs.u1,read.inputs.bias]).toEqual([y[0],endpoint.theta[c],y[1],endpoint.theta[5+c],endpoint.theta[10+c]]);
          expect(Object.is(read.outputs.product0,read.inputs.y0*read.inputs.u0)).toBe(true);expect(Object.is(read.outputs.product1,read.inputs.y1*read.inputs.u1)).toBe(true);
          expect(Object.is(read.outputs.logit,row.tensors.find(t=>t.id===prefix+'_Z')!.values[c])).toBe(true);
        }
        distributionCopies(row,prefix+'_',prefix+'_class');
      }
    }
  }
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
for(const [i,patch] of ([{}, {merges:2}, {u00:2,u11:-2,b0:4,b2:-4}] as TextState[]).entries())it(`IV52 actual TS/canonical all15 coordinate endpoint witnesses ${i} — SOURCE ONLY, UNRUN`,async ()=>{
  const state={...defaults,...patch},coordinates=Array.from({length:15},(_,k)=>k),record=defined(deriveIV52(state));await verify(state,record);
  const ts={record,packets:coordinates.map(k=>endpointPacket(record,k))};
  const py=JSON.parse(await python(['-c',canonicalEndpoints,ROOT],transport({state,coordinates})));await verify(state,py.record);
  for(const bundle of [ts,py]){
    const report=JSON.parse(await python(['-c',verifyEndpoints,ROOT],transport({state,...bundle,mutations:true})));
    expect(report.status).toBe('verified');expect(report.reports).toHaveLength(15);
    for(const certificate of report.reports){expect(certificate.scope).toBe('conditional-fixed-feature-V3-with-complete-central-record');expect(certificate.conditionalPremises.length).toBeGreaterThan(0);}
    endpointCopies(bundle,state);expect(transport(clone(bundle))).toBe(transport(bundle));
    // Coordinate14 leaves u10=+0: the real negative saved Y1 times +0 is -0.
    const read=bundle.packets[14].plus.rows[0].steps.find((s:any)=>s.id==='v3_plus_0_readout_0')!;
    expect(read.inputs.y1).toBeLessThan(0);expect(Object.is(read.outputs.product1,-0)).toBe(true);
    const sign=clone(bundle);sign.packets[14].plus.rows[0].steps.find((s:any)=>s.id==='v3_plus_0_readout_0')!.outputs.product1=0;
    expect(transport(sign)).not.toBe(transport(bundle));expect(()=>endpointCopies(sign,state)).toThrow();

    const bad=clone(bundle);bad.packets[0].analyticGradient+=0.001;
    const failure=await launch(['-c',verifyEndpoints,ROOT],transport({state,...bad}));expect(failure.error).toBeUndefined();expect(typeof failure.status).toBe('number');expect(failure.status).not.toBe(0);expect(JSON.parse(failure.stdout).status).toBe('verification-failed');
  }
},600_000);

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
it('IV52 actual source closures and declared check graph — SOURCE ONLY, UNRUN',async ()=>{await python(['-c',checkGraphSource,ROOT]);},600_000);

it('retains IV52 actual raw parameters, signed SGD deltas and all15 gradient WORD copies — SOURCE ONLY, UNRUN',async ()=>{
  const state={...defaults,u04:-0,b4:-0,eta:-0};
  for(const record of await actuals(state)){
    expect(Object.is(values(record,'ThetaBefore')[4],-0)).toBe(true);expect(Object.is(values(record,'ThetaBefore')[14],-0)).toBe(true);
    const update=record.steps.find(s=>s.id==='optimizer_parameter_14')!;
    expect(Object.is(update.inputs.eta,-0)).toBe(true);expect(Object.is(update.outputs.delta,-0)).toBe(true);
    expect(Object.is(record.outputs.optimizer_parameter_14_delta,-0)).toBe(true);expect(transport(clone(record))).toBe(transport(record));
    const bad=clone(record);bad.tensors.find(t=>t.id==='ThetaBefore')!.values[4]=0;expect(()=>trainingCopies(bad,state)).toThrow();
    const gradient=clone(record);expect(Object.is(values(record,'Gradient')[14],0)).toBe(true);gradient.tensors.find(t=>t.id==='Gradient')!.values[14]=-0;expect(()=>trainingCopies(gradient,state)).toThrow();
  }
  for(const eta of [NaN,Infinity,-Infinity])expect(deriveIV52({...defaults,eta})).toEqual({status:'unavailable',code:'NONFINITE',reason:'eta must be an actual finite number.'});
},5_000);

for(const chapter of [52] as const)it(`IV${chapter} empty/decoded duplicate numeric CLI boundaries — SOURCE ONLY, UNRUN`,async ()=>{
  const base=defaults,key='eta',file=canonicalPath,oracle=authorityPath;
  const wire=transport(base),field=new RegExp(`"${key}":[^,}]+`),escaped=`\\u${key.charCodeAt(0).toString(16).padStart(4,'0')}${key.slice(1)}`;
  const raws=['',wire.slice(0,-1)+`,"${escaped}":0}`,wire.replace(field,`"${key}":{"${key}":0,"${escaped}":1}`)];
  for(const raw of raws)for(const stdin of [false,true]){
    const record=JSON.parse(await python([file,stdin?'-':raw],stdin?raw:undefined));
    expect(Object.keys(record)).toEqual(['status','code','reason']);expect(record.status).toBe('unavailable');expect(record.code).toBe('INVALID_INPUT');expect(typeof record.reason).toBe('string');expect(record.reason.trim().length).toBeGreaterThan(0);
    const payload=raw===''?'':`{"state":${raw},"record":{}}`,run=await launch([oracle,'--verify',stdin?'-':payload],stdin?payload:undefined);
    expect(run.error).toBeUndefined();expect(typeof run.status).toBe('number');expect(run.status).not.toBe(0);
    const report=JSON.parse(run.stdout);
    expect(Object.keys(report)).toEqual(['status','chapter','code','reason']);expect(report.status).toBe('verification-failed');expect(report.chapter).toBe(`IV-${chapter}`);expect(report.code).toBe('INVALID_INPUT');expect(typeof report.reason).toBe('string');expect(report.reason.trim().length).toBeGreaterThan(0);
  }
},120_000);

for(const chapter of [52] as const)it(`IV${chapter} raw integer-token -0 canonical WORDs — SOURCE ONLY, UNRUN`,async ()=>{
  const base=defaults,key='eta',file=canonicalPath,oracle=authorityPath;
  const raw=transport(base).replace(new RegExp(`"${key}":[^,}]+`),`"${key}":-0`),state=JSON.parse(raw);
  expect(Object.is(state[key],-0)).toBe(true);
  const ts=deriveIV52(state);
  for(const stdin of [false,true]){
    const py=JSON.parse(await python([file,stdin?'-':raw],stdin?raw:undefined));
    for(const record of [ts,py]){
      await verify(state,record);
      expect(record.status).toBe('defined');if(record.status!=='defined')throw new Error('Expected a complete actual record.');
      trainingCopies(record,state);
      expect(Object.is(record.steps[0].inputs[key],-0),key).toBe(true);
    }
  }
},120_000);

for(const chapter of [52] as const)it(`IV${chapter} actual independent pre-conversion raw -0 capture — SOURCE ONLY, UNRUN`,async ()=>{
  const base=defaults,key='eta',file=canonicalPath,oracle=authorityPath;
  const raw=transport(base).replace(new RegExp(`"${key}":[^,}]+`),`"${key}":-0`),state=JSON.parse(raw);
  expect(Object.is(state[key],-0)).toBe(true);
  const capture=String.raw`
import math, runpy, sys
from pathlib import Path
path, key, *args = sys.argv[1:]
seen = []
def capture(frame, event, arg):
    if event == "call" and frame.f_code.co_name == "prepare" and Path(frame.f_code.co_filename).resolve() == Path(path).with_name("training_authority.py").resolve():
        value = frame.f_locals["state"][key]
        assert type(value) is float and math.copysign(1.0, value) < 0, "raw -0 lost before independent expectation"
        seen.append(True)
sys.argv = [path, *args]
sys.setprofile(capture)
try:
    runpy.run_path(path, run_name="__main__")
except SystemExit as exit:
    if exit.code not in (None, 0):
        raise
finally:
    sys.setprofile(None)
assert seen, "actual query expectation was not captured"
`;
  const record=deriveIV52(state);await verify(state,record);
  const payload=`{"state":${raw},"record":${transport(record)}}`;
  // Complete records exceed Linux's per-argument limit; keep the real query on stdin.
  const report=JSON.parse(await python(['-c',capture,oracle,key,'--verify','-'],payload));
  expect(report.status).toBe('verified');expect(report.scope).toBe('complete-ordered-public-record');
},5_000);
