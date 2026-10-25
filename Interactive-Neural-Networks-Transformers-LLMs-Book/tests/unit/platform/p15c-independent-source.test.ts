// SOURCE ONLY — all imports, captures, subprocesses, AST/profile probes and checks UNRUN.
import { expect, it } from 'vitest';
import { resolve } from 'node:path';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { ROOT, launchAsync as launch, pythonAsync as python } from '../p13/a_support';
import { clone, transport } from '../p13/float_support';
import { DEFAULT_IV61, deriveIV61 } from '../../../src/parts/p15/model/iv61';
import { evaluateGrouped, groupState, groupTrace } from '../../../src/parts/p15/model/grouped';
import { decoderTrace } from '../../../src/parts/p15/model/decoder';
import { NumericalFault } from '../../../src/platform/numerics';

type Packet = { state: any; record: any };
const entry = resolve(ROOT, 'oracle/p15/iv61_exact.py');
const pairs = [[1,1],[2,1],[2,2],[3,1],[3,3],[4,1],[4,2],[4,4]];
const roots: Packet[] = [];
const rootByState=new Map<string,Packet>();
function saveRoot(state:any) {
  const key=transport(state);
  if(rootByState.has(key))return;
  const packet={state,record:deriveIV61(state)};rootByState.set(key,packet);roots.push(packet);
}
// Each ACTUAL central capture is evaluated once; the oracle receives the whole saved record.
for (const [Hq,Hkv] of pairs) for (const key1 of [0,1]) for (const elementBytes of [2,4,8]) {
  const state = {...DEFAULT_IV61,Hq,Hkv,key1,elementBytes};
  saveRoot(state);
}
for (const patch of [{q0:-0},{q2:-0},{v1:-1},{q0:0},{k0:0},{v0:0},
  {Hq:1,Hkv:1,q3:-0,k3:-0,v3:-0},{q0:-1,q1:0.5,k0:-0.5,v1:-1},
  {key0:0},{Hq:3,Hkv:2}]) {
  const state = {...DEFAULT_IV61,...patch}; saveRoot(state);
}
async function admit(packet: Packet) {
  const verdict = JSON.parse(await python([entry,'--verify','-'],transport(packet)));
  const {state,record} = packet;
  const selectors:Record<string,string[]> = {groupState:['helper','value'],DEFAULT_IV61:['helper'],evaluateGrouped:['helper','value','prefix'],groupTrace:['helper','calls']};
  const fields=selectors[state?.helper];
  const helper=fields && Object.keys(state).length===fields.length && Object.keys(state).every(k=>fields.includes(k));
  const expected=helper ? record.error
    ? {status:'verified-expected-helper-fault',chapter:'IV-61',scope:'complete-captured-helper-fault',code:record.error.code}
    : {status:'verified-helper',chapter:'IV-61',scope:'complete-ordered-public-helper',helper:state.helper}
    : record.status==='unavailable'
      ? {status:'verified-expected-fault',chapter:'IV-61',scope:'complete-unavailable-record',code:record.code}
      : {status:'verified',chapter:'IV-61',scope:'complete-ordered-public-record',frames:record.steps.length,tensors:record.tensors.length,outputs:Object.keys(record.outputs).length,texts:Object.keys(record.texts).length};
  expect(Object.keys(verdict)).toEqual(Object.keys(expected)); expect(verdict).toEqual(expected);
  return verdict;
}
it('admits every complete actual head/key/byte/gain root before numerical assertions',async()=>{
  for(const packet of roots) await admit(packet);
  for(const {state,record} of roots) if(record.status==='defined') {
    const H=state.Hq,K=state.Hkv,A=H*(2+state.key1);
    expect(record.tensors).toHaveLength(28); expect(Object.keys(record.texts)).toHaveLength(20);
    expect(record.steps).toHaveLength(23*H+8*K+3);
    expect(Object.keys(record.outputs)).toHaveLength(35+(67+state.key1)*H+32*K);
    expect(record.tensors.reduce((n:number,t:any)=>n+t.values.length,0)).toBe(78+77*H+40*K+7*A);
    expect(record.outputs.logicalBytes).toBe(8*K*state.elementBytes);
  }
  expect(groupTrace).toBe(decoderTrace);
},300_000);

const gainFields=['q0','q1','q2','q3','k0','k1','k2','k3','v0','v1','v2','v3'];
for(const field of gainFields) for(const gain of [-1,-0,0,0.25,1]) {
  const state={...DEFAULT_IV61,[field]:gain}; saveRoot(state);
}
const allZero={...DEFAULT_IV61,...Object.fromEntries(gainFields.map(k=>[k,0]))};
saveRoot(allZero);
for(let Hq=1;Hq<=4;Hq++)for(let Hkv=1;Hkv<=4;Hkv++)for(const key0 of [0,1])for(const key1 of [0,1]) {
  if(key0===0||Hkv>Hq||Hq%Hkv!==0)saveRoot({...DEFAULT_IV61,Hq,Hkv,key0,key1});
}
for(const patch of [{Hq:0,v3:'bad'},{elementBytes:3},{q3:2},{key1:0.5}])saveRoot({...DEFAULT_IV61,...patch});
function captureHelper(state:any):Packet {
  const trace=groupTrace(); let record:any;
  try {
    if(state.helper==='DEFAULT_IV61') record=DEFAULT_IV61;
    else if(state.helper==='groupState') record=groupState(state.value);
    else if(state.helper==='evaluateGrouped') {
      const result=evaluateGrouped(state.value,trace,state.prefix);
      record={result,trace:{outputs:trace.outputs,steps:trace.steps}};
    } else {
      for(const c of state.calls) trace.add(c.id,c.label,c.equation,c.explanation,c.inputs,c.outputs);
      record={outputs:trace.outputs,steps:trace.steps};
    }
  } catch(error) {
    if(!(error instanceof NumericalFault)) throw error;
    record={error:{code:error.code,reason:error.message}};
    if(state.helper==='evaluateGrouped'||state.helper==='groupTrace') record.trace={outputs:trace.outputs,steps:trace.steps};
  }
  return {state,record};
}
const call=(id:string,inputs:any={},outputs:any={})=>({id,label:'Capture',equation:'y=x',explanation:'Copy actual operands.',inputs,outputs});
const helpers:Packet[]=[captureHelper({helper:'DEFAULT_IV61'})];
for(const value of [DEFAULT_IV61,{...DEFAULT_IV61,q0:-0,key1:-0},{...DEFAULT_IV61,key0:0},
  {...DEFAULT_IV61,Hq:0,v3:'bad'},{...DEFAULT_IV61,q3:2},null,{}])
  helpers.push(captureHelper({helper:'groupState',value}));
for(const {state} of roots) helpers.push(captureHelper({helper:'evaluateGrouped',value:state,prefix:'Observed_61'}));
for(const value of [DEFAULT_IV61,{...DEFAULT_IV61,key0:0},{...DEFAULT_IV61,Hq:3,Hkv:2},{}])
  helpers.push(captureHelper({helper:'evaluateGrouped',value,prefix:'1bad'}));
for(const calls of [[],[call('saved',{x:-0,count:2},{y:-0,count:2})],
  [call('OnceItems',{'10':-0,'2':2,'01':1},{y:-0})],
  [call('same'),call('same')],[call('')],
  Array.from({length:513},(_,i)=>call('Cap'+i)),
  [call('Order',{'10':-0,'2':2,beta:1,'01':3,'0':4,'4294967294':5,'4294967295':6,'-0':7,'1e0':8},{tail:-0})],
  [call('_',{}, {proto__:1,z:-0})],
  [call('a',{}, {b_c:1}),call('a_b',{}, {c:2})],
  [call('Large',{odd:9007199254740993,shortest:1000000000000000100,z:-0,max:Number.MAX_VALUE},{z:-0,n:1e300})]])
  helpers.push(captureHelper({helper:'groupTrace',calls}));
const rawExtra={...DEFAULT_IV61,helper:'groupState'};
const extra:Packet={state:rawExtra,record:deriveIV61(rawExtra)};
const baseline=roots.find(p=>p.state.Hq===4&&p.state.Hkv===2&&p.state.key1===1&&p.state.elementBytes===2)!;
const helperBaseline=helpers.find(p=>p.state.helper==='evaluateGrouped'&&p.state.value===baseline.state)!;
const suffixes=['Raw','X','WQBank','WKBank','WVBank','HeadToGroup','QProjection','KProjection','VProjection','Q','KCache','VCache','ScoreEvidence','Scores','Allowed','RowMaxima','AllowedCoordinates','Shifted','Terms','Denominators','Probabilities','WeightedProducts','WeightedPartials','HeadOutputs','Joined','CacheCounts','NativeArguments','NativeKinds'];
const tensorAt=(record:any,suffix:string)=>record.tensors.find((t:any)=>t.id==='grouped_'+suffix);
function frozen(value:any):void {
  if(value&&typeof value==='object') {expect(Object.isFrozen(value)).toBe(true);Object.values(value).forEach(frozen);}
}
it('admits complete fresh helper captures, including full known-fault partial traces',async()=>{
  for(const packet of [...helpers,extra]) await admit(packet);
  expect(groupTrace).toBe(decoderTrace); expect(groupTrace.length).toBe(0);
  expect(groupState.length).toBe(1);expect(evaluateGrouped.length).toBe(3);expect(deriveIV61.length).toBe(1);
  for(const p of helpers) if(p.state.helper==='evaluateGrouped'&&!p.record.error) {
    const {result,trace}=p.record;
    expect(Object.keys(p.record)).toEqual(['result','trace']);
    expect(Object.keys(result)).toEqual(['state','output','natives','tensors','texts']);
    expect(result.output).toBe(result.tensors[24]); frozen(result);trace.steps.forEach(frozen);
    expect(result.tensors.map((t:any)=>t.id)).toEqual(suffixes.map(s=>'Observed_61_'+s));
    expect(Object.keys(result.texts)).toHaveLength(15);
    for(const leaf of result.natives) expect(Object.keys(leaf)).toEqual(['id','kind','input','output']);
  }
},300_000);
it('binds all saved tensor schemas, output aliases and native/copy witnesses after admission',async()=>{
  for(const packet of roots) await admit(packet);
  for(const {state,record:r} of roots) if(r.status==='defined') {
    frozen(r);expect(Object.keys(r)).toEqual(['status','outputs','steps','tensors','texts']);
    expect(r.tensors.map((t:any)=>t.id)).toEqual(suffixes.map(s=>'grouped_'+s));
    for(const t of r.tensors) {
      expect(Object.keys(t)).toEqual(['id','shape','axes','dtype','values','provenance','precision']);
      expect(t.values).toHaveLength(t.shape.reduce((a:number,b:number)=>a*b,1));
      expect(t.axes).toHaveLength(t.shape.length);expect(new Set(t.axes).size).toBe(t.axes.length);
      expect(t.precision).toBe(t.dtype==='int32'?0:8);t.values.forEach((x:number)=>expect(Number.isFinite(x)).toBe(true));
    }
    expect(tensorAt(r,'KCache').shape).toEqual([1,state.Hkv,2,2]);
    expect(tensorAt(r,'VCache').values).toHaveLength(4*state.Hkv);
    expect(tensorAt(r,'Scores').axes).toEqual(['B','Hq','Tq','Tk']);
    const aliases=r.steps.flatMap((s:any)=>Object.keys(s.outputs).map(k=>s.id+'_'+k));
    expect(Object.keys(r.outputs).slice(14)).toEqual(aliases);
    for(const s of r.steps) {
      expect(Object.keys(s)).toEqual(['id','label','equation','explanation','inputs','outputs']);
      for(const [k,v] of Object.entries(s.outputs)) expect(Object.is(r.outputs[s.id+'_'+k],v)).toBe(true);
    }
    expect(r.steps.at(-1).id).toBe('finish');
    const cache=r.steps.find((s:any)=>s.id==='grouped_cache');
    expect(Object.keys(cache.inputs)).toEqual(['B','Tq','Tk','Hq','Hkv','Dk','Dv','elementBytes']);
    const args=tensorAt(r,'NativeArguments').values, kinds=tensorAt(r,'NativeKinds').values;
    expect(r.texts.nativeIds).toHaveLength(1+state.Hq*(2+state.key1));
    expect(r.texts.nativeIds[0]).toBe('grouped_sqrt');expect(args[0]).toBe(2);expect(kinds[0]).toBe(0);
    for(const s of r.steps.filter((s:any)=>s.id.startsWith('grouped_score_')))
      expect(Object.is(s.inputs.divisor,args[1])).toBe(true);
    const coords=tensorAt(r,'AllowedCoordinates').values,shift=tensorAt(r,'Shifted').values,terms=tensorAt(r,'Terms').values;
    for(let n=0;n<shift.length;n++) {
      const [h,i,j]=coords.slice(3*n,3*n+3),row=r.steps.find((s:any)=>s.id===`grouped_row_${h}_${i}`);
      expect(r.texts.nativeIds[n+1]).toBe(`grouped_exp_${h}_${i}_${j}`);
      expect(Object.is(args[2*(n+1)],shift[n])).toBe(true);
      expect(Object.is(args[2*(n+1)],row.outputs['shifted'+j])).toBe(true);
      expect(Object.is(args[2*(n+1)+1],terms[(h*2+i)*2+j])).toBe(true);
      expect(Object.is(args[2*(n+1)+1],row.outputs['term'+j])).toBe(true);
    }
    const head=tensorAt(r,'HeadOutputs').values,joined=tensorAt(r,'Joined').values;
    for(let i=0;i<2;i++)for(let h=0;h<state.Hq;h++)for(let d=0;d<2;d++)
      expect(Object.is(joined[(i*state.Hq+h)*2+d],head[(h*2+i)*2+d])).toBe(true);
  }
  expect(baseline.record.steps).toHaveLength(111);expect(Object.keys(baseline.record.outputs)).toHaveLength(371);
  expect(baseline.record.tensors.reduce((n:number,t:any)=>n+t.values.length,0)).toBe(550);
  const q0=roots.find(p=>Object.is(p.state.q0,-0)&&p.state.Hq===4)!;
  expect(Object.is(tensorAt(q0.record,'ScoreEvidence').values[2],-0)).toBe(true);
  const q2=roots.find(p=>Object.is(p.state.q2,-0))!;
  expect(tensorAt(q2.record,'Scores').values.slice(10,12).map((x:number)=>Object.is(x,-0))).toEqual([true,false]);
  const v1=roots.find(p=>p.state.v1===-1)!;
  expect(Object.is(tensorAt(v1.record,'WeightedProducts').values[19],-0)).toBe(true);
  expect(Object.is(tensorAt(v1.record,'HeadOutputs').values[9],0)).toBe(true);
},300_000);

// Future process source. Its project closure is independent-only, never canonical/NumPy.
const load=String.raw`
import importlib.util,io,json,sys,struct,types,ast,inspect
from pathlib import Path
from contextlib import redirect_stdout,redirect_stderr
from unittest.mock import patch
sys.dont_write_bytecode=True
root=Path(sys.argv[1]).resolve();ep=root/'oracle/p15/iv61_exact.py'
import_calls=[]
def importing(frame,event,arg):
    if event=='call':import_calls.append(frame.f_code)
prior=sys.getprofile();sys.setprofile(importing)
try:
    spec=importlib.util.spec_from_file_location('_iv61_i_entry',ep)
    e=importlib.util.module_from_spec(spec);sys.modules[spec.name]=e;spec.loader.exec_module(e)
    a=e._authority();d=a._GENERIC;g=d._GENERIC
finally:sys.setprofile(prior)
def need(condition,message='Harness invariant failed.'):
    if not condition:raise AssertionError(message)
def identity(marker,action):
    try:action()
    except BaseException as caught:need(caught is marker,'Exception identity changed.')
    else:raise AssertionError('Exception swallowed.')
def fault(action,code=None):
    try:action()
    except a.Fault as caught:
        if code is not None:need(caught.code==code,(caught.code,code))
        return caught
    raise AssertionError('Expected deliberate authority fault.')
def nested(code):
    result={code}
    for child in code.co_consts:
        if isinstance(child,types.CodeType):result.update(nested(child))
    return result
check_names_a=['_expect_fault','check_scalars','check_raw_guards','check_native_admission',
 'check_hand_anchors','_must_reject','check_public_mutation','_entries','_replace','check_whole_binding',
 'self_check','check_loader_identity','_frame_word','_word_role','check_public_contracts',
 '_check_loader_transactions','_reference_mechanisms']
check_names_e=['check_whole_binding','check_public_mutation','check_cli','check_loader_identity','self_check']
check_codes=set()
for m,names in ((a,check_names_a),(e,check_names_e)):
    for name in names:check_codes.update(nested(getattr(m,name).__code__))
for method in (a._ReferenceGraph.__init__,a._ReferenceGraph.native):check_codes.update(nested(method.__code__))
for module in (d,g):
    for name,value in vars(module).items():
        if isinstance(value,types.FunctionType) and (name.startswith('check_') or name=='self_check'):
            check_codes.update(nested(value.__code__))
need(not check_codes.intersection(import_calls),'Implicit import check executed.')
packets=json.loads(sys.stdin.read())
query_calls=set()
def querying(frame,event,arg):
    if event=='call':query_calls.add(frame.f_code)
sys.setprofile(querying)
try:reports=[e.verify(p['state'],p['record']) for p in packets]
finally:sys.setprofile(prior)
need(not check_codes.intersection(query_calls),'Ordinary query executed a real check.')
`;
async function independent(source:string,packets:Packet[],optimized=false,timeout=120_000) {
  const cwd=mkdtempSync(resolve(tmpdir(),'iv61-independent-'));
  try {
    for(const name of ['iv61_exact.py','grouped_authority.py','decoder_authority.py','generalization_authority.py','numpy.py'])
      writeFileSync(resolve(cwd,name),"raise RuntimeError('hostile cwd import')\n");
    const r=await launch(['-B',...(optimized?['-O']:[]),'-c',load+source,ROOT],
      transport(packets),cwd,timeout,64*1024*1024);
    expect(r.error).toBeUndefined();expect(r.status,r.stderr).toBe(0);return r.stdout.trim();
  } finally {rmSync(cwd,{recursive:true,force:true});}
}
async function rejectPayload(payload:string,code?:string) {
  const r=await launch([entry,'--verify','-'],payload);
  expect(r.error).toBeUndefined();expect(r.status,r.stderr).toBe(1);expect(r.stderr).toBe('');
  const report=JSON.parse(r.stdout);expect(Object.keys(report)).toEqual(['status','chapter','code','reason']);
  expect(report.status).toBe('verification-failed');expect(report.chapter).toBe('IV-61');
  if(code)expect(report.code).toBe(code);expect(typeof report.reason).toBe('string');
}
it('invokes actual baseline-FIRST hooks and every default cell/frame/text mutation',async()=>{
  await independent(String.raw`
for p in packets:
    # The prelude already admitted EACH complete actual baseline, separately.
    state,record=p['state'],p['record']
    def changed(value):
        value['__iv61_changed__']=1
    e.check_public_mutation(state,record,changed)
# Real whole traversal covers every default tensor/cell/frame/alias/text and helper native copy.
for p in (packets[0],packets[1]):e.check_whole_binding(p['state'],p['record'])
# Both owned declarations must enter baseline verification before clone or callback.
for module in (e,a):
    for name in ('check_whole_binding','check_public_mutation'):
        calls=[];marker=a.Fault('INVALID_WITNESS','baseline first')
        original=a.verify
        def invalid(state,record):raise marker
        def clone_forbidden(*args,**kwargs):raise AssertionError('clone before baseline')
        a.verify=invalid
        try:
            with patch('copy.deepcopy',clone_forbidden),patch.object(a,'_entries',clone_forbidden):
                args=(packets[0]['state'],{})+((lambda value:calls.append(value),) if name=='check_public_mutation' else ())
                identity(marker,lambda:getattr(module,name)(*args))
            need(not calls,'Callback ran after failed baseline.')
        finally:a.verify=original
# Tiny finite replacement is guaranteed distinct; sign probes are separate.
p=packets[0];r=p['record'];s=p['state']
def change_cell(c):
    old=c['tensors'][20]['values'][0]
    c['tensors'][20]['values'][0]=1.0 if old==0 else 0.0
    need(c['tensors'][20]['values'][0]!=old)
e.check_public_mutation(s,r,change_cell)
for index,slot in ((1,1),(18,1),(20,1),(26,0)):
    def sign(c,index=index,slot=slot):
        old=c['tensors'][index]['values'][slot]
        if old==0:c['tensors'][index]['values'][slot]=0.0 if a.word(float(old)).startswith('8') else -0.0
        else:c['tensors'][index]['values'][slot]=0.0
    e.check_public_mutation(s,r,sign)
from copy import deepcopy
for index,slot in ((0,16),(5,0),(14,1),(16,0),(27,0)):
    old=r['tensors'][index]['values'][slot]
    if old==0:
        c=deepcopy(r);c['tensors'][index]['values'][slot]=-0.0
        e.verify(s,c) # VALUE zero signs are admissible.
print('actual supplied-baseline hooks authored')
`,[baseline,helperBaseline,...roots.filter(p=>p!==baseline),...helpers.filter(p=>p!==helperBaseline),extra],false,1_200_000);
},1_260_000);

it('keeps the independent CLI strict, ordered and finite, including local309digits and -0',async()=>{
  for(const args of [[],['--unknown'],['--verify','{}','{}'],['--self-check','{}']]) {
    const r=await launch([entry,...args],'');expect(r.error).toBeUndefined();expect(r.status).toBe(2);
  }
  await admit(baseline);await admit(helperBaseline);
  for(const args of [['--verify',transport(baseline)],['--verify'],['--verify','-']]) {
    const r=await launch([entry,...args],transport(baseline));expect(r.status,r.stderr).toBe(0);
    expect(Object.keys(JSON.parse(r.stdout))).toEqual(['status','chapter','scope','frames','tensors','outputs','texts']);
  }
  for(const text of ['{}','{','{"record":{},"state":{}}',
    '{"state":{},"state":{},"record":{}}','{"state":{},"record":{"x":1,"x":2}}']) await rejectPayload(text,'INVALID_INPUT');
  for(const token of ['NaN','Infinity','-Infinity','1e999','9'.repeat(309)])
    await rejectPayload('{"state":{},"record":'+token+'}','NONFINITE');
  await rejectPayload('{"state":{},"record":'+'9'.repeat(310)+'}','INVALID_INPUT');
  await independent(String.raw`
need(e._request('{"state":{},"record":-0}')['record']==0)
need(a.word(e._request('{"state":{},"record":-0}')['record'])==a.word(-0.0))
limit=sys.get_int_max_str_digits()
value='1'+'0'*308
need(e._request('{"state":{},"record":'+value+'}')['record']==int(value))
need(sys.get_int_max_str_digits()==limit,'Global digit limit changed.')
for selector in ({'helper':'groupState'},{'helper':'evaluateGrouped','value':{}},{'helper':'unknown'},dict(a.DEFAULT_STATE,helper='groupState')):
    need(a._helper_selector(selector) is None)
for calls in ({},[{}],[dict(outputs={},inputs={},explanation='',equation='',label='',id='x')]):
    fault(lambda:a.verify(dict(helper='groupTrace',calls=calls),{}),'INVALID_REQUEST')
p=packets[0]
for marker in (RuntimeError('programmer'),MemoryError('resource'),AssertionError('assertion')):
    original=a._capture
    def fail(value,ancestors=()):raise marker
    a._capture=fail
    try:
        identity(marker,lambda:e.verify(p['state'],p['record']))
        identity(marker,lambda:e.main(['--verify','-'],io.StringIO(json.dumps(p)),io.StringIO(),io.StringIO()))
    finally:a._capture=original
# A deliberately known query failure is the ONLY normalized authority exception.
marker=a.Fault('KNOWN_PROBE','same deliberate object')
original=a._capture
seen=[]
def known(value,ancestors=()):seen.append(marker);raise marker
a._capture=known
try:
    identity(marker,lambda:e.verify(p['state'],p['record']))
    output=io.StringIO();need(e.main(['--verify','-'],io.StringIO(json.dumps(p)),output,io.StringIO())==1)
    need(json.loads(output.getvalue())==dict(status='verification-failed',chapter='IV-61',code='KNOWN_PROBE',reason=str(marker)))
    need(all(x is marker for x in seen))
finally:a._capture=original
print('strict independent protocol source')
`,[baseline,helperBaseline,extra]);
},180_000);
it('rejects partial records, schema/order/text/copy/native corruption only after full admission',async()=>{
  await admit(baseline);await admit(helperBaseline);
  for(const mutate of [
    (r:any)=>{r.tensors.pop();},(r:any)=>{r.steps.pop();},(r:any)=>{delete r.texts.mappingPolicy;},
    (r:any)=>{r.texts.nativeIds[0]='wrong';},(r:any)=>{r.texts.nativeKinds[0]='exp';},
    (r:any)=>{r.tensors[26].values[0]=1;},(r:any)=>{r.tensors[26].values[1]=0;},
    (r:any)=>{r.tensors[1].values[1]=-0;},(r:any)=>{r.tensors[18].values[1]=-0;},
    (r:any)=>{r.outputs.grouped_row_0_0_probability1=-0;},
    (r:any)=>{r.steps[0].label+='!';},(r:any)=>{r.tensors[10].axes=['B','Hq','Tk','Dk'];},
    (r:any)=>{r.texts.validationPolicy+='!';},
  ]) {const record=clone(baseline.record);mutate(record);await rejectPayload(transport({state:baseline.state,record}));}
  for(const record of [helperBaseline.record.result,{result:helperBaseline.record.result},
    {result:helperBaseline.record.result,trace:{outputs:{},steps:[]}}])
    await rejectPayload(transport({state:helperBaseline.state,record}));
},180_000);

it('captures external trace operands once with exact index order, __proto__, collision and sign words',async()=>{
  const inputs:any={},outputs:any={};let reads=0;
  Object.defineProperty(inputs,'x',{enumerable:true,get(){reads++;return -0;}});
  Object.defineProperty(outputs,'y',{enumerable:true,get(){reads++;return -0;}});
  const trace=groupTrace();trace.add('Once','Capture','y=x','Copy actual operands.',inputs,outputs);
  const p:Packet={state:{helper:'groupTrace',calls:[call('Once',{x:-0},{y:-0})]},record:{outputs:trace.outputs,steps:trace.steps}};
  await admit(p);expect(reads).toBe(2);expect(Object.is(trace.steps[0].inputs.x,-0)).toBe(true);
  expect(Object.is(trace.steps[0].outputs.y,-0)).toBe(true);frozen(trace.steps[0]);
  const proto=helpers.find(p=>p.state.helper==='groupTrace'&&p.state.calls[0]?.id==='_')!;
  await admit(proto);expect(Object.hasOwn(proto.record.outputs,'__proto__')).toBe(false);
  expect(Object.hasOwn(proto.record.steps[0].outputs,'proto__')).toBe(true);
  const collision=helpers.find(p=>p.state.helper==='groupTrace'&&p.state.calls[0]?.id==='a')!;
  await admit(collision);expect(collision.record.outputs.a_b_c).toBe(2);
  await independent(String.raw`
# Supplied actual JS capture drives comparison, never a Python-generated baseline.
p=packets[0];e.check_whole_binding(p['state'],p['record'])
from copy import deepcopy
c=deepcopy(p['record']);c['steps'][0]['inputs']['x']=0 # integer spelling is still WORD
fault(lambda:e.verify(p['state'],c),'INVALID_WITNESS')
for integer in (10**400,-10**400):
    for side in ('inputs','outputs'):
        trace=a.PublicTrace()
        bad=dict(id='Huge',label='Capture',equation='y=x',explanation='Copy actual operands.',inputs={},outputs={})
        bad[side]={'x':integer}
        fault(lambda:d._trace_calls([bad],trace),'NONFINITE')
        need(trace.snapshot()==dict(outputs={},steps=[]))
fault(lambda:g.bit_exact(9007199254740993,9007199254740992.0),'INVALID_WITNESS')
print('external trace WORD source')
`,[p,proto,collision]);
},180_000);
it('preserves raw descriptor/domain/prefix/mask precedence and collector state without observing accessors',async()=>{
  const reject=(value:any,code:string,reason:string)=>{
    try{groupState(value);throw Error('accepted invalid state');}catch(error){
      expect(error).toBeInstanceOf(NumericalFault);expect((error as NumericalFault).code).toBe(code);expect((error as Error).message).toBe(reason);
    }
  };
  let reads=0;const hostile:any={...DEFAULT_IV61,Hq:NaN};
  Object.defineProperty(hostile,'v3',{enumerable:true,get(){reads++;throw Error('must not observe');}});
  reject(hostile,'INVALID_INPUT','state.v3 must be an own data field, not an accessor.');expect(reads).toBe(0);
  const descriptors:string[]=[];
  const reflection=new Proxy({...DEFAULT_IV61},{
    get(){throw Error('raw values must come only from captured descriptors');},
    getOwnPropertyDescriptor(target,key){descriptors.push(String(key));return Object.getOwnPropertyDescriptor(target,key);},
  });
  const reflected=groupState(reflection);
  await admit({state:{helper:'groupState',value:{...DEFAULT_IV61}},record:reflected});
  expect(descriptors).toEqual(Object.keys(DEFAULT_IV61));
  for(const field of Object.keys(DEFAULT_IV61))for(const word of [NaN,Infinity,-Infinity,'1',true,null])
    reject({...DEFAULT_IV61,[field]:word},'NONFINITE',`state.${field} must be an actual finite number.`);
  for(const field of gainFields)reject({...DEFAULT_IV61,Hq:1,Hkv:1,[field]:2},'INVALID_INPUT',`${field} must be between -1 and 1.`);
  reject({...DEFAULT_IV61,Hq:0,v3:NaN},'NONFINITE','state.v3 must be an actual finite number.');
  reject({...DEFAULT_IV61,Hq:1,Hkv:1,v3:2},'INVALID_INPUT','v3 must be between -1 and 1.');
  const expectedFields='state must have exactly '+Object.keys(DEFAULT_IV61).join(', ')+' as own fields.';
  for(const value of [{...DEFAULT_IV61,[Symbol('extra')]:1},{...DEFAULT_IV61,extra:1},Object.assign(Object.create({q0:1}),DEFAULT_IV61)])
    reject(value,'INVALID_INPUT',Object.getPrototypeOf(value)===Object.prototype?expectedFields:'state must be a plain object.');
  const state=Object.assign(Object.create(null),DEFAULT_IV61),captured=groupState(state);
  await admit({state:{helper:'groupState',value:{...DEFAULT_IV61}},record:captured});
  expect(Object.keys(captured)).toEqual(Object.keys(DEFAULT_IV61));expect(captured).not.toBe(state);frozen(captured);
  state.q0=-1;expect(captured.q0).toBe(1);
  const trace=groupTrace();trace.add('seed','','','',{x:-0},{y:-0});const before=clone({outputs:trace.outputs,steps:trace.steps});
  for(const [value,prefix,code] of [[{...DEFAULT_IV61,Hq:3,Hkv:2,key0:0},'bad!','INVALID_INPUT'],
    [{...DEFAULT_IV61,key0:0},'bad!','INVALID_INPUT'],[{...DEFAULT_IV61,key0:0},'Okay','FULLY_MASKED_ROW']] as const) {
    expect(()=>evaluateGrouped(value,trace,prefix)).toThrow(NumericalFault);
    try{evaluateGrouped(value,trace,prefix);}catch(error){expect((error as NumericalFault).code).toBe(code);}
    expect(transport({outputs:trace.outputs,steps:trace.steps})).toBe(transport(before));
  }
  const marker=new Error('observer resource sentinel');
  const observer={outputs:{},steps:[],add(){throw marker;}};
  try{evaluateGrouped(DEFAULT_IV61,observer,'Observer');throw Error('swallowed observer');}catch(error){expect(error).toBe(marker);}
  const full=groupTrace();for(let n=0;n<512;n++)full.add('Full'+n,'','','',{},{});
  expect(()=>full.add('Full0','','','',{x:Infinity},{})).toThrow('Trace IDs must be nonempty and unique.');
  expect(()=>full.add('New','','','',{x:Infinity},{})).toThrow('New.inputs.x must be an actual finite number.');
  expect(()=>full.add('New','','','',{},{})).toThrow('At most 512 operations are supported.');expect(full.steps).toHaveLength(512);
},180_000);

const inventory=String.raw`
# Literal D2 final declarations, formal/required arity excluding self.
A={
 '_support':(0,0),'raw_state':(1,1),'_prefix':(1,1),'_prepare':(2,2),'admit_native':(4,4),
 'NativeGraph.native':(3,3),'_project':(6,6),'_evaluate':(4,4),'mechanisms':(3,2),
 '_ReferenceGraph.__init__':(0,0),'_ReferenceGraph.native':(3,3),'_reference_mechanisms':(1,1),
 '_expect_fault':(2,2),'check_scalars':(0,0),'check_raw_guards':(0,0),'check_native_admission':(0,0),
 'check_native_admission.failed_reference':(1,1),'check_hand_anchors':(1,1),'_must_reject':(2,2),
 'check_public_mutation':(3,3),'_entries':(2,1),'_replace':(3,3),'check_whole_binding':(2,2),
 'self_check':(1,1),'check_loader_identity':(0,0),
 'check_loader_identity.BrokenLoader.create_module':(1,1),'check_loader_identity.BrokenLoader.exec_module':(1,1),
 'check_loader_identity.broken_spec':(2,2),'_keys':(3,3),'_capture':(2,1),'_native_ids':(2,2),
 'BoundGraph.__init__':(3,3),'BoundGraph.native':(3,3),'_supplied_natives':(4,4),'_tensor':(7,6),
 '_projection':(4,4),'_root_projection':(2,2),'_helper_selector':(1,1),'_captured':(2,2),
 '_expected_public':(2,2),'verify':(2,2),'_frame_word':(3,3),'_word_role':(3,3),
 'check_public_contracts':(1,1),'_check_loader_transactions':(2,2),
 '_check_loader_transactions.ProbeLoader.create_module':(1,1),
 '_check_loader_transactions.ProbeLoader.exec_module':(1,1),'_check_loader_transactions.injected_spec':(2,2)}
E={'_authority':(0,0),'verify':(2,2),'check_whole_binding':(2,2),'check_public_mutation':(3,3),
 '_integer':(1,1),'_number':(1,1),'_constant':(1,1),'_object':(1,1),'_request':(1,1),'_failure':(2,2),
 'check_cli':(0,0),'check_cli.unknown':(2,2),'check_loader_identity':(0,0),
 'check_loader_identity.BrokenLoader.create_module':(1,1),'check_loader_identity.BrokenLoader.exec_module':(1,1),
 'check_loader_identity.broken_spec':(2,2),'self_check':(0,0),'main':(4,0)}
def declarations(tree):
    result={};classes=set()
    def visit(node,prefix=''):
        for child in ast.iter_child_nodes(node):
            if isinstance(child,(ast.FunctionDef,ast.AsyncFunctionDef,ast.ClassDef)):
                name=prefix+child.name
                if isinstance(child,ast.ClassDef):classes.add(name)
                else:result[name]=child
                visit(child,name+'.')
            else:visit(child,prefix)
    visit(tree)
    return result,classes
parsed={};runtime={};mode_codes={}
for module,expected,classes in ((a,A,{'NativeGraph','_ReferenceGraph','BoundGraph','check_loader_identity.BrokenLoader','_check_loader_transactions.ProbeLoader'}),
 (e,E,{'check_loader_identity.BrokenLoader'})):
    tree=ast.parse(Path(module.__file__).read_text(encoding='utf8'),filename=module.__file__)
    defs,actual_classes=declarations(tree);need(set(defs)==set(expected),(set(defs)^set(expected)))
    need(actual_classes==classes,actual_classes);parsed[module]=defs
    module_codes=set()
    for name,value in vars(module).items():
        if isinstance(value,types.FunctionType) and value.__module__==module.__name__:
            need(value.__globals__ is vars(module));module_codes.update(nested(value.__code__))
        if isinstance(value,type) and value.__module__==module.__name__:
            for method in vars(value).values():
                if isinstance(method,types.FunctionType):
                    need(method.__globals__ is vars(module));module_codes.update(nested(method.__code__))
    runtime[module]=module_codes
    mode_codes[module]=nested(compile(Path(module.__file__).read_bytes(),str(Path(module.__file__).resolve()),
                                      'exec',dont_inherit=True,optimize=sys.flags.optimize))
    for name,node in defs.items():
        args=node.args.posonlyargs+node.args.args
        self_count=int(bool(args) and args[0].arg=='self')
        need((len(args)-self_count,len(args)-self_count-len(node.args.defaults))==expected[name],name)
        need(not node.args.vararg and not node.args.kwarg and not node.args.kwonlyargs,name)
        matching=[c for c in module_codes if c.co_name==node.name and c.co_firstlineno==node.lineno]
        reference=[c for c in mode_codes[module] if c.co_name==node.name and c.co_firstlineno==node.lineno]
        need(len(reference)<=1 and len(matching)==len(reference),'Mode-exact source/code family '+name)
        if not reference:
            need(not __debug__,'Normal source declaration was omitted: '+name)
            continue
        code=matching[0];need(code==reference[0],'Actual compiled source code differs: '+name)
        need(Path(code.co_filename).resolve()==Path(module.__file__).resolve())
        need(code.co_consts[0]==ast.get_docstring(node),'Preserved actual docstring '+name)
        need(code.co_argcount==len(args) and code.co_kwonlyargcount==0)
        # Bind function defaults/globals/module for every directly reachable declaration.
        value=module
        for key in name.split('.'):
            if isinstance(value,types.FunctionType):value=None;break
            value=getattr(value,key)
        if value is not None:
            need(value.__module__==module.__name__ and value.__globals__ is vars(module) and value.__code__ is code)
            need(len(value.__defaults__ or ())==len(node.args.defaults),name)
need(a.NativeGraph.__bases__==(d.Graph,));need(a.BoundGraph.__bases__==(a.NativeGraph,));need(a._ReferenceGraph.__bases__==(a.NativeGraph,))
for name in ('__init__','save','op','maximum','sum','finish'):need(getattr(a.NativeGraph,name) is getattr(d.Graph,name))
for name in ('Fault','require','rn','word','bit_exact'):
    need(getattr(a,name) is getattr(g,name));need(getattr(d,name) is getattr(g,name))
for name in ('scalar','primitive','sqrt_reference','exp_reference','PublicTrace'):need(getattr(a,name) is getattr(d,name))
need(e.Fault is a.Fault and e.require is a.require and e._AUTHORITY is a)
for fun,module,formal,required in ((g.require,g,3,2),(g.rn,g,2,1),(g.word,g,1,1),(g.bit_exact,g,3,2),
 (d.scalar,d,2,1),(d.primitive,d,3,3),(d.sqrt_reference,d,1,1),(d.exp_reference,d,1,1),
 (d.Graph.__init__,d,2,2),(d.Graph.op,d,5,5),(d.Graph.save,d,5,5),(d.Graph.maximum,d,4,4),
 (d.Graph.sum,d,3,3),(d.Graph.finish,d,1,1),(d.PublicTrace.__init__,d,1,1),
 (d.PublicTrace.add,d,7,7),(d.PublicTrace.snapshot,d,1,1),(d._trace_calls,d,2,2),(d._trace_exact,d,3,2)):
    need(fun.__module__==module.__name__ and fun.__globals__ is vars(module))
    need(Path(fun.__code__.co_filename).resolve()==Path(module.__file__).resolve())
    need(fun.__code__.co_argcount==formal and len(fun.__defaults__ or ())==formal-required)
# Inspect DIRECT AST call edges, excluding nested function/class bodies.
def calls(node):
    result=[]
    def visit(n):
        if n is not node and isinstance(n,(ast.FunctionDef,ast.AsyncFunctionDef,ast.ClassDef,ast.Lambda)):return
        if isinstance(n,ast.Call):result.append(ast.unparse(n.func))
        for child in ast.iter_child_nodes(n):visit(child)
    visit(node);return result
for module,name,edges in (
 (e,'verify',['_AUTHORITY.verify']), (e,'check_whole_binding',['_AUTHORITY.check_whole_binding']),
 (e,'check_public_mutation',['_AUTHORITY.check_public_mutation']),
 (e,'main',['self_check','_request','verify','_failure']),
 (a,'verify',['_capture','_expected_public','_GENERIC._trace_exact','bit_exact']),
 (a,'_expected_public',['_helper_selector','PublicTrace','_GENERIC._trace_calls','raw_state','_prepare','_supplied_natives','BoundGraph','_evaluate','_projection','_root_projection']),
 (a,'_prepare',['raw_state','_prefix']), (a,'_evaluate',['_project','graph.native','graph.op','graph.maximum','graph.sum','graph.save','graph.finish']),
 (a,'BoundGraph.native',['super().native']), (a,'NativeGraph.native',['admit_native','self.save']),
 (a,'admit_native',['bit_exact','sqrt_reference','exp_reference','word']),
 (a,'_projection',['_tensor','trace.add']), (a,'_root_projection',['trace.add']),
 (a,'_entries',['entries.extend','_entries']),
 (a,'check_whole_binding',['verify','deepcopy','_entries','_replace','_must_reject','_word_role']),
 (a,'check_public_mutation',['verify','deepcopy','mutate','_must_reject'])):
    actual=calls(parsed[module][name]);need(all(x in actual for x in edges),(name,edges,actual))
need([x for x in calls(parsed[a]['self_check']) if x.startswith('check_')]==[
 'check_scalars','check_raw_guards','check_native_admission','check_loader_identity','check_hand_anchors','check_public_contracts'])
need([x for x in calls(parsed[e]['self_check']) if x in ('_AUTHORITY.self_check','check_cli','check_loader_identity')]==[
 '_AUTHORITY.self_check','check_cli','check_loader_identity'])
# Check refusal is a REAL first branch after the preserved docstring, including local fixture entries.
explicit_nodes=[]
for module,names in ((a,check_names_a),(e,check_names_e)):
    for name,node in parsed[module].items():
        is_explicit=name.split('.')[0] in names or name.startswith('_ReferenceGraph.')
        if not is_explicit:continue
        need(ast.get_docstring(node) is not None,'Check docstring missing: '+name)
        body=node.body[1:];need(body and isinstance(body[0],ast.If),'Refusal absent: '+name)
        test=body[0].test
        need(isinstance(test,ast.UnaryOp) and isinstance(test.op,ast.Not) and isinstance(test.operand,ast.Name) and test.operand.id=='__debug__',name)
        refusal=body[0].body
        need(len(refusal)==1 and isinstance(refusal[0],ast.Raise),name)
        error=refusal[0].exc
        need(isinstance(error,ast.Call) and isinstance(error.func,ast.Name) and error.func.id=='RuntimeError',name)
        need(not error.keywords and len(error.args)==1 and isinstance(error.args[0],ast.Constant)
             and error.args[0].value=='IV61 explicit checks require non-optimized mode.',name)
        if any(code.co_name==node.name and code.co_firstlineno==node.lineno for code in mode_codes[module]):
            explicit_nodes.append((module,name,node))
# Bind the SAVED eager declaration and its CURRENT loaded code, never predecessor bytecode.
entries_node=parsed[a]['_entries']
need(isinstance(entries_node,ast.FunctionDef))
need(not any(isinstance(node,(ast.Yield,ast.YieldFrom)) for node in ast.walk(entries_node)),
     '_entries must not defer its guard in a generator.')
need(a._entries.__defaults__==((),) and a._entries.__doc__=='Explicit mutation traversal; never an ordinary verification path.')
need(not (a._entries.__code__.co_flags & inspect.CO_GENERATOR),'_entries must be an ordinary function.')
# Executed project code must be these EXACT four files, with recursive nested code identity.
paths={Path(m.__file__).resolve() for m in (e,a,d,g)}
project={Path(c.co_filename).resolve() for c in import_calls+list(query_calls)
         if not c.co_filename.startswith('<') and Path(c.co_filename).resolve().is_relative_to(root)}
need(project==paths,project)
for key,module in (('book_iv_oracle_p15_grouped_authority',a),('book_iv_oracle_p15_decoder_authority',d),('book_iv_oracle_p13_generalization_authority',g)):
    need(sys.modules[key] is module and Path(module.__file__).resolve() in paths)
need(not any(name=='numpy' or name.startswith('numpy.') for name in sys.modules))
need(not any('grouped_reference' in name or 'variants_authority' in name for name in sys.modules))
# Task59 functions/classes are forbidden even when same-file generic support is allowed.
allowed_d={'_generic_module','scalar','fraction','negative','primitive','_isolate','sqrt_reference','exp_reference',
 '_frame','_trace_number','_entries','_plain','_trace_calls','_trace_exact'}
for name,value in vars(d).items():
    if isinstance(value,types.FunctionType) and value.__module__==d.__name__ and name not in allowed_d:
        need(not nested(value.__code__).intersection(query_calls),'Old59 task call '+name)
allowed_d_codes=set()
for name in allowed_d:allowed_d_codes.update(nested(getattr(d,name).__code__))
for cls,names in ((d.Graph,('__init__','save','op','maximum','sum','finish')),(d.PublicTrace,('__init__','add','snapshot'))):
    for name in names:allowed_d_codes.update(nested(getattr(cls,name).__code__))
for code in query_calls:
    if Path(code.co_filename).resolve()==Path(d.__file__).resolve():
        need(code in allowed_d_codes,'Unapproved generic59 code '+code.co_qualname)
allowed_g_codes=set()
for name in ('require','finite','binary64','word','fraction','power_two','nearest_even','rn','negative','primitive','bit_exact'):
    allowed_g_codes.update(nested(getattr(g,name).__code__))
for cls in (g.Fault,g.SemanticFault):allowed_g_codes.update(nested(cls.__init__.__code__))
for code in query_calls:
    if Path(code.co_filename).resolve()==Path(g.__file__).resolve():
        need(code in allowed_g_codes,'Unapproved generic54 task code '+code.co_qualname)
for name in ('SignedGraph','raw_state','evaluate','verify','self_check'):
    value=getattr(g,name,None)
    if isinstance(value,types.FunctionType):need(not nested(value.__code__).intersection(query_calls),'Old54 task call '+name)
# Actual mathematical paths must execute real declared code, not just match name strings.
for fun in (e.verify,a.verify,a._capture,a._expected_public,a._prepare,a._supplied_natives,
 a.BoundGraph.__init__,a.BoundGraph.native,a.NativeGraph.native,a.admit_native,a._evaluate,a._project,
 a._projection,a._root_projection,d.Graph.op,d.Graph.sum,d.Graph.maximum,d.Graph.save,d.Graph.finish,
 d.primitive,d.sqrt_reference,d.exp_reference,g.rn,g.bit_exact):need(fun.__code__ in query_calls,fun.__qualname__)
`;
it('binds all FOUR actual files, declarations, arities, globals, direct edges and real code profiles',async()=>{
  await independent(inventory+String.raw`
# Nonnumerical traversal fixture: root first, dict insertion order, then list indices.
leaf=object()
tree={'10':[leaf,{'inner':-0.0}],'2':[],'tail':{'label':'saved'}}
expected=[((),tree),(('10',),tree['10']),(('10',0),leaf),
          (('10',1),tree['10'][1]),(('10',1,'inner'),tree['10'][1]['inner']),
          (('2',),tree['2']),(('tail',),tree['tail']),(('tail','label'),tree['tail']['label'])]
for prefix in ((),('record',)):
    entries=a._entries(tree,prefix)
    need(type(entries) is list,'Traversal must return its complete eager list.')
    need([path for path,value in entries]==[prefix+path for path,value in expected],
         'Root/depth/dict/index/context order changed.')
    need(all(value is saved for (path,value),(old_path,saved) in zip(entries,expected)),
         'Traversal must retain the original values, including containers and signed zero.')
# Disable native math entry points; complete proof must still use RN/isqrt256/pure Decimal.
import math
marker=AssertionError('native math entered independent proof')
def no_native(*args,**kwargs):raise marker
with patch.object(math,'sqrt',no_native),patch.object(math,'exp',no_native):
    for p in packets:e.verify(p['state'],p['record'])
need(d.isqrt is math.isqrt,'Real integer-isqrt identity differs.')
need(d.decimal is sys.modules['_pydecimal'] and d.decimal.__spec__.name=='_pydecimal'
     and Path(d.decimal.__file__).name=='_pydecimal.py','Pure-Python Decimal module identity differs.')
need(a.CAP==4 and a.sqrt_reference is d.sqrt_reference and a.exp_reference is d.exp_reference)
print('actual code/closure identity source')
`,[baseline,helperBaseline,helpers.find(p=>p.state.helper==='groupTrace'&&p.state.calls[0]?.id==='Large')!]);
},180_000);

it('dispatches the REAL final aggregate in order and injects INSIDE unchanged first-check terminal',async()=>{
  await independent(inventory+String.raw`
fixture=json.loads((root/'fixtures/p15/iv61.json').read_text(encoding='utf8'))
ordered=[]
def dispatched(frame,event,arg):
    if event=='call' and frame.f_back is not None:
        if frame.f_back.f_code is a.self_check.__code__ or frame.f_back.f_code is e.self_check.__code__:
            if frame.f_code in check_codes:ordered.append(frame.f_code)
sys.setprofile(dispatched)
try:e.self_check()
finally:sys.setprofile(prior)
need(ordered==[a.self_check.__code__,a.check_scalars.__code__,a.check_raw_guards.__code__,a.check_native_admission.__code__,
 a.check_loader_identity.__code__,a.check_hand_anchors.__code__,a.check_public_contracts.__code__,e.check_cli.__code__,e.check_loader_identity.__code__],
 [c.co_name for c in ordered])
first=a.check_scalars;original_code=first.__code__
terminal=parsed[a]['check_scalars'].body[-1].lineno
for marker in (a.Fault('KNOWN_INJECTION','known same object'),RuntimeError('unknown same object'),MemoryError('resource same object'),AssertionError('assertion same object')):
    for action in (lambda:a.self_check(fixture),e.self_check,
                   lambda:e.main(['--self-check'],io.StringIO(),io.StringIO(),io.StringIO())):
        seen=[]
        def inject(frame,event,arg):
            if event=='call' and frame.f_code in check_codes:seen.append(frame.f_code)
            if event=='line' and frame.f_code is original_code and frame.f_lineno==terminal:raise marker
            return inject
        sys.settrace(inject)
        try:identity(marker,action)
        finally:sys.settrace(None)
        need(a.check_scalars is first and first.__code__ is original_code,'First real check was replaced.')
        need(original_code in seen,'Injection missed actual first check.')
        forbidden={getattr(a,n).__code__ for n in ('check_raw_guards','check_native_admission','check_loader_identity','check_hand_anchors','check_public_contracts')}
        forbidden.update((e.check_cli.__code__,e.check_loader_identity.__code__))
        need(not forbidden.intersection(seen),'Aggregate continued after actual first-check failure.')
print('real aggregate/injection source')
`,[baseline,helperBaseline],false,300_000);
},360_000);

it('refuses EVERY declared explicit entry under REAL -O while ordinary grading remains active',async()=>{
  await independent(inventory+String.raw`
need(not __debug__,'This test must launch real -O.')
def cell(value):
    return (lambda:value).__closure__[0]
for module,name,node in explicit_nodes:
    codes=[c for c in runtime[module] if c.co_name==node.name and c.co_firstlineno==node.lineno]
    need(len(codes)==1,name);code=codes[0]
    need(not (code.co_flags & inspect.CO_GENERATOR),'Explicit entry must refuse at direct call: '+name)
    closure=tuple(cell(None) for unused in code.co_freevars) if code.co_freevars else None
    fn=types.FunctionType(code,vars(module),node.name,closure=closure)
    try:
        fn(*([None]*code.co_argcount))
    except RuntimeError as error:
        need(str(error)=='IV61 explicit checks require non-optimized mode.',name)
    else:raise AssertionError('Direct optimized entry ran: '+name)
# Invoke the ACTUAL current function at both arities; no returned iterator is consumed.
traversal_calls=[]
def traversal_forbidden(*args,**kwargs):
    traversal_calls.append(args)
    raise AssertionError('Traversal started before optimized refusal.')
with patch.object(a,'type',traversal_forbidden,create=True),patch.object(a,'enumerate',traversal_forbidden,create=True):
    for args in (({'10':[None]},),([None],('record',))):
        try:a._entries(*args)
        except RuntimeError as error:
            need(str(error)=='IV61 explicit checks require non-optimized mode.')
        else:raise AssertionError('Actual optimized _entries call did not refuse immediately.')
need(not traversal_calls,'Optimized _entries observed traversal machinery.')
# Removable asserts are not trust-boundary grading.
fault(lambda:a.require(False,'ordinary require remains active'),'INVALID_WITNESS')
fault(lambda:a.primitive('/',1.0,0.0),'ZERO_DIVISOR')
fault(lambda:a.bit_exact(-0.0,0.0),'INVALID_WITNESS')
for p in packets:e.verify(p['state'],p['record'])
p=packets[0]
from copy import deepcopy
changed=deepcopy(p['record']);changed['tensors'][18]['values'][1]=-0.0
fault(lambda:e.verify(p['state'],changed),'INVALID_WITNESS')
output=io.StringIO();need(e.main(['--verify','{}'],io.StringIO(),output,io.StringIO())==1)
need(list(json.loads(output.getvalue()))==['status','chapter','code','reason'])
print('real optimized refusal source')
`,[baseline,helperBaseline],true);
},180_000);

it('uses generic exact RN/isqrt256/RN120 isolation, CAP4 and fail-closed reference paths',async()=>{
  await independent(String.raw`
from fractions import Fraction as Q
from copy import deepcopy
need(a.rn is g.rn and a.primitive is d.primitive)
a.bit_exact(a.rn(Q(1)+Q(1,1<<53)),1.0)
a.bit_exact(a.rn(Q(1)+Q(3,1<<53)),a.rn(Q(1)+Q(1,1<<51)))
a.bit_exact(a.rn(Q(1,1<<1075)),0.0);a.bit_exact(a.rn(Q(-1,1<<1075)),-0.0)
a.bit_exact(a.primitive('+',-0.0,-0.0),-0.0);a.bit_exact(a.primitive('+',0.0,-0.0),0.0)
a.bit_exact(a.primitive('*',0.0,-1.0),-0.0);a.bit_exact(a.primitive('/',-0.0,2.0),-0.0)
fault(lambda:a.primitive('/',1.0,0.0),'ZERO_DIVISOR')
for kind,arg in (('sqrt',2.0),('exp',-4.0),('exp',-1.0),('exp',-0.0),('exp',0.0)):
    bracket=a.sqrt_reference(arg) if kind=='sqrt' else a.exp_reference(arg)
    need(bracket['lower']<=bracket['upper'])
    a.bit_exact(a.rn(bracket['lower']),a.rn(bracket['upper']))
    a.bit_exact(a.rn(bracket['lower']),bracket['reference'])
    bits=int(a.word(bracket['reference']),16)
    for offset in (-5,-4,0,4,5):
        value=struct.unpack('>d',(bits+offset).to_bytes(8,'big'))[0]
        leaf=dict(id='leaf',kind=kind,input=arg,output=value)
        if abs(offset)<=4 and not(kind=='exp' and arg==0 and offset!=0):
            a.bit_exact(a.admit_native(leaf,'leaf',kind,arg),value)
        else:fault(lambda:a.admit_native(leaf,'leaf',kind,arg),'NATIVE_OUTPUT')
# Enclosure mechanism is exact integer isqrt with a 256-bit scale.
bracket=d.sqrt_reference(2.0);scale=1<<256;k=d.isqrt(2*scale*scale)
need(bracket['lower']==Q(k,scale) and bracket['upper']==Q(k+1,scale))
# Independent exp uses the PURE provider's private RN120 context and neighbors.
need(d.decimal is sys.modules['_pydecimal'] and d.decimal.__spec__.name=='_pydecimal'
     and Path(d.decimal.__file__).name=='_pydecimal.py','Pure-Python Decimal module identity differs.')
context=d.decimal.Context(prec=120,rounding=d.decimal.ROUND_HALF_EVEN,Emin=-999999,Emax=999999)
center=context.exp(d.decimal.Decimal.from_float(-1.0))
bracket=d.exp_reference(-1.0)
need(bracket['lower']==Q(*context.next_minus(center).as_integer_ratio()))
need(bracket['upper']==Q(*context.next_plus(center).as_integer_ratio()))
fault(lambda:d._isolate(Q(1),Q(2),'nonisolated'),'INCONCLUSIVE_REFERENCE')
fault(lambda:d._isolate(Q(2),Q(1),'reversed'),'INCONCLUSIVE_REFERENCE')
for kind,arg in (('sqrt',0.0),('exp',1.0),('exp',-257.0)):
    fault(lambda:a.admit_native(dict(id='leaf',kind=kind,input=arg,output=1.0),'leaf',kind,arg),'REFERENCE_DOMAIN')
# Wrong id/kind/WORD argument wins before any budget/reference call.
marker=MemoryError('reference must not be consulted before identity')
def denied(argument):raise marker
with patch.object(a,'sqrt_reference',denied),patch.object(a,'exp_reference',denied):
    fault(lambda:a.admit_native(dict(id='wrong',kind='sqrt',input=2.0,output=-1.0),'leaf','sqrt',2.0),'NATIVE_BINDING')
    fault(lambda:a.admit_native(dict(id='leaf',kind='exp',input=2.0,output=-1.0),'leaf','sqrt',2.0),'NATIVE_BINDING')
    fault(lambda:a.admit_native(dict(id='leaf',kind='exp',input=0.0,output=1.0),'leaf','exp',-0.0),'INVALID_WITNESS')
# REF failures do not masquerade as a captured known numerical-helper failure.
for marker in (a.Fault('INCONCLUSIVE_REFERENCE','unisolated leaf'),MemoryError('resource leaf'),AssertionError('provider assertion')):
    with patch.object(a,'sqrt_reference',denied):
        for p in packets:identity(marker,lambda:e.verify(p['state'],p['record']))
# The whole root rejects a coherent changed native-copy family with stale dependents.
p=packets[0];s=p['state'];r=p['record']
bits=int(a.word(a.sqrt_reference(2.0)['reference']),16)
original_bits=int(a.word(r['tensors'][26]['values'][1]),16)
changed_bits=bits+4 if original_bits!=bits+4 else bits-4
shifted=struct.unpack('>d',changed_bits.to_bytes(8,'big'))[0]
a.admit_native(dict(id='grouped_sqrt',kind='sqrt',input=2.0,output=shifted),'grouped_sqrt','sqrt',2.0)
def same_native_copies(c):
    c['tensors'][26]['values'][1]=shifted
    c['outputs']['grouped_sqrt_divisor']=shifted
    for step in c['steps']:
        if step['id']=='grouped_sqrt':step['outputs']['divisor']=shifted
        if step['id'].startswith('grouped_score_'):step['inputs']['divisor']=shifted
e.check_public_mutation(s,r,same_native_copies)
# Every actual helper native input/output and its tensor copy is separately bound.
h=packets[1]
for ordinal,leaf in enumerate(h['record']['result']['natives']):
    for key in ('id','kind','input','output'):
        def mutate(c,ordinal=ordinal,key=key):
            old=c['result']['natives'][ordinal][key]
            c['result']['natives'][ordinal][key]=old+'!' if type(old) is str else 1.0 if old==0 else 0.0
        e.check_public_mutation(h['state'],h['record'],mutate)
# Real owned loader checks exercise BOTH fixed-file transactions, not copied tests.
a.check_loader_identity();e.check_loader_identity()
print('native isolation/copies/loader source')
`,[baseline,helperBaseline],false,300_000);
},360_000);

// Capture canonical ACTUAL records in a separate process. NEVER import the oracle here.
const canonicalCapture=String.raw`
import importlib.util,json,sys,struct
from pathlib import Path
sys.dont_write_bytecode=True
root=Path(sys.argv[1]).resolve();path=root/'code/python/p15/iv61.py'
spec=importlib.util.spec_from_file_location('_iv61_i_canonical',path)
m=importlib.util.module_from_spec(spec);sys.modules[spec.name]=m;spec.loader.exec_module(m)
requests=json.loads(sys.stdin.read())
result=[]
class Items:
    def __init__(self,data):self.data=dict(data);self.calls=0
    def items(self):self.calls+=1;return list(self.data.items())
for selector in requests:
    trace=None
    try:
        if type(selector) is dict and selector.get('helper')=='DEFAULT_IV61':record=m.DEFAULT_IV61
        elif type(selector) is dict and selector.get('helper')=='groupState':record=m.group_state(selector['value'])
        elif type(selector) is dict and selector.get('helper')=='evaluateGrouped':
            trace=m.group_trace();evaluated=m.evaluate_grouped(selector['value'],trace,selector['prefix'])
            record=dict(result=evaluated,trace=dict(outputs=trace.outputs,steps=trace.steps))
        elif type(selector) is dict and selector.get('helper')=='groupTrace':
            trace=m.group_trace()
            for c in selector['calls']:
                values=Items(c['inputs']) if c['id']=='OnceItems' else c['inputs']
                trace.add(c['id'],c['label'],c['equation'],c['explanation'],values,c['outputs'])
                if type(values) is Items:
                    if values.calls!=1:raise AssertionError('Canonical trusted items observed twice.')
                    values.data.clear() # The retained actual frame must already be detached.
            record=dict(outputs=trace.outputs,steps=trace.steps)
        else:record=m.derive_iv61(selector)
    except m.NumericalFault as error:
        record=dict(error=dict(code=error.code,reason=error.reason))
        if trace is not None:record['trace']=dict(outputs=trace.outputs,steps=trace.steps)
    result.append(dict(state=selector,record=record))
if any('oracle' in str(getattr(module,'__file__','')) for module in list(sys.modules.values()) if module is not None):
    raise AssertionError('Canonical process imported independent authority.')
print(json.dumps(result,allow_nan=False))
`;
it('sends separate actual canonical captures to D, without canonical verifier or cross-native word parity',async()=>{
  const states=[...roots.map(p=>p.state),...helpers.map(p=>p.state)];
  const r=await launch(['-B','-c',canonicalCapture,ROOT],
    transport(states),ROOT,120_000,64*1024*1024);
  expect(r.error).toBeUndefined();expect(r.status,r.stderr).toBe(0);
  const captured:Packet[]=JSON.parse(r.stdout);
  // D independently admits EACH complete ACTUAL backend capture before any hook/assertion.
  await independent(String.raw`
for p in packets:
    def mutation(c):c['__actual_canonical_mutation__']=1
    e.check_public_mutation(p['state'],p['record'],mutation)
# Full canonical default/root and its complete fresh helper capture drive real whole hooks.
def is_default(p):
    return type(p['state']) is dict and p['state']==a.DEFAULT_STATE
central=next(p for p in packets if is_default(p))
helper=next(p for p in packets if p['state'].get('helper')=='evaluateGrouped' and p['state']['value']==a.DEFAULT_STATE)
e.check_whole_binding(central['state'],central['record'])
e.check_whole_binding(helper['state'],helper['record'])
print('separate actual canonical capture independently admitted')
`,captured,false,1_200_000);
},1_380_000);
