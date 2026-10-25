// Actual adopted public protocol SOURCE. ALL model imports/captures/processes/checks UNRUN.
import {expect,it} from 'vitest';
import {resolve} from 'node:path';
import {ROOT,launchAsync as launch,pythonAsync as python} from '../p13/a_support';
import {clone,transport} from '../p13/float_support';
import {NumericalFault} from '../../../src/platform/numerics';
import {DEFAULT_IV65,deriveIV65} from '../../../src/parts/p15/model/iv65';
import {reliabilityState,reliabilityTrace,evaluateReliability} from '../../../src/parts/p15/model/evaluation';
const oracle=resolve(ROOT,'oracle/p15/iv65_exact.py');
type Packet={state:any;record:any};
const selectors:Record<string,string[]>={DEFAULT_IV65:['helper'],reliabilityState:['helper','value'],evaluateReliability:['helper','value','prefix'],reliabilityTrace:['helper','calls']};
function helper(state:any):string|undefined {const h=state?.helper;return typeof h==='string'&&Object.hasOwn(selectors,h)&&Object.keys(state).length===selectors[h].length&&selectors[h].every(k=>Object.hasOwn(state,k))?h:undefined;}
function capture(state:any):Packet {
 const tr=reliabilityTrace(),h=helper(state);let record:any;
 try {
  if(!h)record=deriveIV65(state);
  else if(h==='DEFAULT_IV65')record=DEFAULT_IV65;
  else if(h==='reliabilityState')record=reliabilityState(state.value);
  else if(h==='evaluateReliability'){const result=evaluateReliability(state.value,tr,state.prefix);record={result,trace:{outputs:tr.outputs,steps:tr.steps}};}
  else {for(const c of state.calls)tr.add(c.id,c.label,c.equation,c.explanation,c.inputs,c.outputs);record={outputs:tr.outputs,steps:tr.steps};}
 }catch(error){if(!(error instanceof NumericalFault))throw error;record={error:{code:error.code,reason:error.message}};if(h==='evaluateReliability'||h==='reliabilityTrace')record.trace={outputs:tr.outputs,steps:tr.steps};}
 return{state,record};
}
async function admitWire(wire:string) {
 const report=JSON.parse(await python(['-B',oracle,'--verify','-'],wire));
 expect(report.chapter).toBe('IV-65');
 const p:Packet=JSON.parse(wire),h=helper(p.state),code=p.record.error?.code??p.record.code;
 const expected=h?(code?{status:'verified-expected-helper-fault',chapter:'IV-65',scope:'complete-captured-helper-fault',code}:{status:'verified-helper',chapter:'IV-65',scope:'complete-ordered-public-helper',helper:h})
  :p.record.status==='unavailable'?{status:'verified-expected-fault',chapter:'IV-65',scope:'complete-unavailable-record',code}
  :{status:'verified',chapter:'IV-65',scope:'complete-ordered-public-record',frames:p.record.steps.length,tensors:p.record.tensors.length,outputs:Object.keys(p.record.outputs).length,texts:Object.keys(p.record.texts).length};
 expect(Object.keys(report)).toEqual(Object.keys(expected));expect(report).toEqual(expected);return p;
}
async function admit(p:Packet){return await admitWire(transport(p));}
async function reject(p:Packet,code='INVALID_WITNESS') {const r=await launch(['-B',oracle,'--verify','-'],transport(p));expect(r.error).toBeUndefined();expect(r.status,r.stderr).toBe(1);expect(r.stderr).toBe('');const report=JSON.parse(r.stdout);expect(Object.keys(report)).toEqual(['status','chapter','code','reason']);expect(report.status).toBe('verification-failed');expect(report.code).toBe(code);}
const call=(id:string,inputs:any={},outputs:any={})=>({id,label:'Actual capture',equation:'copy actual operands',explanation:'Complete actual collector record.',inputs,outputs});
const traceCalls=()=>[call('Large',{'10':1000000000000000100,'2':-0,'01':-1e300,'4294967295':Number.MAX_VALUE},{x:-0,big:1e300}),call('_',{}, {proto__:1}),call('a',{}, {b_c:1}),call('a_b',{}, {c:2})];
const states=()=>[
 {...DEFAULT_IV65},{...DEFAULT_IV65,m:-0,p1:-0,blend:-0},{...DEFAULT_IV65,m:1},{...DEFAULT_IV65,m:4,blend:1},{...DEFAULT_IV65,m:5},{...DEFAULT_IV65,m:6,blend:1},
 {helper:'DEFAULT_IV65'},{helper:'reliabilityState',value:{...DEFAULT_IV65,p1:-0}},{helper:'evaluateReliability',value:{...DEFAULT_IV65,m:6,blend:1},prefix:'Actual'},
 {helper:'reliabilityTrace',calls:traceCalls()},
 {helper:'reliabilityState',value:{}},{helper:'evaluateReliability',value:{...DEFAULT_IV65},prefix:'!'},
 {helper:'reliabilityTrace',calls:[call('keep',{}, {x:-0}),call('keep')]},
 {helper:'reliabilityTrace',calls:[call('keep',{}, {x:-0}),call('bad',{x:'invalid'})]},
 {...DEFAULT_IV65,helper:'reliabilityState'},{helper:'reliabilityState'},
];
const canonicalCapture=String.raw`
import importlib.util,json,sys
from pathlib import Path
sys.dont_write_bytecode=True
path=Path(sys.argv[1]).resolve()/'code/python/p15/iv65.py'
spec=importlib.util.spec_from_file_location('_iv65_public_canonical',path)
c=importlib.util.module_from_spec(spec);sys.modules[spec.name]=c;spec.loader.exec_module(c)
state=c.strict_json(sys.stdin.read())
selectors={'DEFAULT_IV65':{'helper'},'reliabilityState':{'helper','value'},'evaluateReliability':{'helper','value','prefix'},'reliabilityTrace':{'helper','calls'}}
h=state.get('helper') if type(state) is dict else None
h=h if type(h) is str and h in selectors and set(state)==selectors[h] else None
tr=c.reliability_trace()
try:
 if h is None:record=c.derive_iv65(state)
 elif h=='DEFAULT_IV65':record=c.DEFAULT_IV65
 elif h=='reliabilityState':record=c.reliability_state(state['value'])
 elif h=='evaluateReliability':
  result=c.evaluate_reliability(state['value'],tr,state['prefix']);record=dict(result=result,trace=dict(outputs=tr.outputs,steps=tr.steps))
 else:
  for call in state['calls']:tr.add(*call.values())
  record=dict(outputs=tr.outputs,steps=tr.steps)
except c.NumericalFault as error:
 if type(error) is not c.NumericalFault or type(error.code) is not str:raise
 record=dict(error=dict(code=error.code,reason=str(error)))
 if h in ('evaluateReliability','reliabilityTrace'):record['trace']=dict(outputs=tr.outputs,steps=tr.steps)
if any('/oracle/' in str(getattr(m,'__file__','')) for m in tuple(sys.modules.values()) if m is not None):raise AssertionError('Oracle loaded by canonical producer capture.')
print(json.dumps(dict(state=state,record=record),allow_nan=False))
`;
it('admits actual once-captured TS and separate canonical COMPLETE roots/helpers/faults before projections — UNRUN',async ()=>{
 for(const state of states()) {
  const p=capture(state);await admit(p);
  const wire=await python(['-B','-c',canonicalCapture,ROOT],transport(state));const reference=await admitWire(wire);
  expect(Object.keys(reference.record)).toEqual(Object.keys(p.record));
  if(!helper(state)&&p.record.status==='defined')for(const step of p.record.steps)for(const[key,value]of Object.entries(step.outputs))expect(Object.is(p.record.outputs[step.id+'_'+key],value)).toBe(true);
  if(p.record.result)expect(Object.keys(p.record.result)).toEqual(['state','summary','tensors','texts']);
 }
},300_000);
it('rejects missing/altered metadata and WORD zero copies while admitting only declared VALUE-zero equivalence — UNRUN',async ()=>{
 const p=capture({...DEFAULT_IV65});await admit(p);
 for(const change of [(r:any)=>{r.steps[0].label+=' changed';},(r:any)=>{r.tensors[0].provenance+=' changed';},(r:any)=>{r.texts.fullLooAvailability+=' changed';},(r:any)=>{delete r.texts;},(r:any)=>{r.outputs={};},(r:any)=>{r.steps=[];},(r:any)=>{r.tensors=[];},(r:any)=>{r.tensors[0].values[8]=-0;},(r:any)=>{r.tensors.find((t:any)=>t.id==='reliability_Rows').values[8]=-0;},(r:any)=>{r.tensors.find((t:any)=>t.id==='reliability_RowDecisions').values[0]=false;}]) {const changed=clone(p);change(changed.record);await reject(changed);}
 const value=clone(p);value.record.tensors[0].values[7]=-0;await admit(value);
 const h=capture({helper:'evaluateReliability',value:{...DEFAULT_IV65},prefix:'p'});await admit(h);
 for(const key of ['result','trace']){const changed=clone(h);delete changed.record[key];await reject(changed);}
 const t=capture({helper:'reliabilityTrace',calls:traceCalls()});await admit(t);expect(Object.keys(t.record.steps[0].inputs)).toEqual(['2','10','01','4294967295']);expect(Object.hasOwn(t.record.outputs,'__proto__')).toBe(false);expect(t.record.outputs.a_b_c).toBe(2);
 const sign=clone(t);sign.record.steps[0].inputs['2']=0;await reject(sign);
},300_000);
it('binds complete stopped prefixes and rejects malformed request faults as captured producer successes — UNRUN',async ()=>{
 for(const calls of [1,[{label:'',id:'bad',equation:'',explanation:'',inputs:{},outputs:{}}]])await reject({state:{helper:'reliabilityTrace',calls},record:{error:{code:'INVALID_REQUEST',reason:'forged harness failure'},trace:{outputs:{},steps:[]}}},'INVALID_REQUEST');
 const calls=Array.from({length:513},(_,i)=>call('s'+i,{},i===0?{x:-0}:{}));
 const p=capture({helper:'reliabilityTrace',calls});await admit(p);expect(p.record.trace.steps).toHaveLength(512);
 const missing=clone(p);missing.record.trace.steps.pop();await reject(missing);
 const changed=clone(p);changed.record.trace.outputs.s0_x=0;await reject(changed);
},300_000);
