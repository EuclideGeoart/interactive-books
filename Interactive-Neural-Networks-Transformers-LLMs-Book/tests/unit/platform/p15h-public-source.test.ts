// Actual adopted public protocol SOURCE; all model imports/captures/processes/assertions UNRUN.
import {expect,it} from 'vitest';
import {resolve} from 'node:path';
import {ROOT,launchAsync,pythonAsync} from '../p13/a_support';
import {clone,transport} from '../p13/float_support';
import {NumericalFault} from '../../../src/platform/numerics';
import {DEFAULT_IV66,deriveIV66} from '../../../src/parts/p15/model/iv66';
import {CapstoneFault,capstoneState,capstoneTrace,evaluateCapstone} from '../../../src/parts/p15/model/capstone';
const oracle=resolve(ROOT,'oracle/p15/iv66_exact.py');
type Packet={state:any;record:any};
const selectors:Record<string,string[]>={DEFAULT_IV66:['helper'],capstoneState:['helper','value'],evaluateCapstone:['helper','value','prefix'],capstoneTrace:['helper','calls']};
function helper(state:any):string|undefined{const h=state?.helper;return typeof h==='string'&&Object.hasOwn(selectors,h)&&Object.keys(state).length===selectors[h].length&&selectors[h].every(k=>Object.hasOwn(state,k))?h:undefined;}
function capture(state:any):Packet{
 const tr=capstoneTrace(),h=helper(state);let record:any;
 try{
  if(!h)record=deriveIV66(state);
  else if(h==='DEFAULT_IV66')record=DEFAULT_IV66;
  else if(h==='capstoneState')record=capstoneState(state.value);
  else if(h==='evaluateCapstone'){const result=evaluateCapstone(state.value,tr,state.prefix);record={result,trace:{outputs:tr.outputs,steps:tr.steps}};}
  else{for(const c of state.calls)tr.add(c.id,c.label,c.equation,c.explanation,c.inputs,c.outputs);record={outputs:tr.outputs,steps:tr.steps};}
 }catch(error){
  const expected=h==='capstoneTrace'?NumericalFault:CapstoneFault;
  if(!(error instanceof NumericalFault)||Object.getPrototypeOf(error)!==expected.prototype)throw error;
  record={error:{code:error.code,reason:error.message}};if(h==='evaluateCapstone'||h==='capstoneTrace')record.trace={outputs:tr.outputs,steps:tr.steps};
 }
 return{state,record};
}
async function admit(packet:Packet){
 const report=JSON.parse(await pythonAsync(['-B',oracle,'--verify','-'],transport(packet)));const h=helper(packet.state),r=packet.record,code=r.error?.code??r.code;
 const expected=h?(code?{status:'verified-expected-helper-fault',chapter:'IV-66',scope:'complete-captured-helper-fault',code}:{status:'verified-helper',chapter:'IV-66',scope:'complete-ordered-public-helper',helper:h})
 :r.status==='unavailable'?{status:'verified-expected-fault',chapter:'IV-66',scope:'complete-unavailable-record',code}:{status:'verified',chapter:'IV-66',scope:'complete-ordered-public-record',frames:r.steps.length,tensors:r.tensors.length,outputs:Object.keys(r.outputs).length,texts:Object.keys(r.texts).length};
 expect(Object.keys(report)).toEqual(Object.keys(expected));expect(report).toEqual(expected);
}
async function reject(packet:Packet,code='INVALID_WITNESS'){const r=await launchAsync(['-B',oracle,'--verify','-'],transport(packet));expect(r.error).toBeUndefined();expect(r.status,r.stderr).toBe(1);expect(r.stderr).toBe('');const report=JSON.parse(r.stdout);expect(Object.keys(report)).toEqual(['status','chapter','code','reason']);expect(report.status).toBe('verification-failed');expect(report.code).toBe(code);}
const call=(id:string,inputs:any={},outputs:any={})=>({id,label:'Actual trace capture',equation:'copy actual operands',explanation:'Complete actual collector evidence.',inputs,outputs});
const calls=()=>[call('Large',{'10':1000000000000000100,'2':-0,'01':-1e300,'4294967295':Number.MAX_VALUE},{x:-0,big:1e300}),call('_',{}, {proto__:1}),call('a',{}, {b_c:1}),call('a_b',{}, {c:2})];
const zero={o1:0,f1:0,o2:0,f2:0};
it('admits complete actual roots/helpers and captured real faults before inspecting projections — UNRUN',async()=>{
 for(const state of [{...DEFAULT_IV66},{helper:'DEFAULT_IV66'},{helper:'capstoneState',value:{...DEFAULT_IV66,positionScale:-0}},{helper:'capstoneState',value:{...DEFAULT_IV66,text:''}},{helper:'capstoneState',value:{...DEFAULT_IV66,text:'é'}},{helper:'evaluateCapstone',value:{...DEFAULT_IV66,...zero},prefix:'Actual'},{helper:'evaluateCapstone',value:{...DEFAULT_IV66,text:'€'},prefix:'!'},{helper:'evaluateCapstone',value:DEFAULT_IV66,prefix:'A\n'},{helper:'capstoneState',value:{}},{helper:'capstoneTrace',calls:calls()},{helper:'capstoneTrace',calls:[call('keep',{}, {x:-0}),call('keep')]},{helper:'capstoneTrace',calls:[call('keep'),call('bad',{x:'invalid'})]},{...DEFAULT_IV66,helper:'capstoneState'},{helper:'capstoneState'}]){
  const p=capture(state);await admit(p);
  if(p.record.result)expect(Object.keys(p.record.result)).toEqual(['state','summary','natives','tensors','texts']);
  if(p.record.status==='defined')for(const step of p.record.steps)for(const[key,value]of Object.entries(step.outputs))expect(Object.is(p.record.outputs[step.id+'_'+key],value)).toBe(true);
 }
},300_000);
it('binds complete metadata, mixed numerical roles, native copies and exact trace entry semantics — UNRUN',async()=>{
 const p=capture({...DEFAULT_IV66});await admit(p);
 for(const alter of [(r:any)=>{r.steps[0].label+=' changed';},(r:any)=>{r.tensors[0].provenance+=' changed';},(r:any)=>{r.texts.nativePolicy+=' changed';},(r:any)=>{delete r.texts;},(r:any)=>{r.outputs={};},(r:any)=>{r.steps=[];},(r:any)=>{r.tensors=[];},(r:any)=>{r.tensors[0].values[2]=-0;},(r:any)=>{r.tensors.find((t:any)=>t.id==='capstone_E').values[1]=-0;},(r:any)=>{r.tensors.find((t:any)=>t.id==='capstone_ActiveMask').values[0]=1;},(r:any)=>{r.tensors.find((t:any)=>t.id==='capstone_NativeArguments0').values[0]=0;}]){const changed=clone(p);alter(changed.record);await reject(changed);}
 // Native kind codes have VALUE roles; floating coordinates remain WORD even when integer-looking.
 const value=clone(p);value.record.tensors.find((t:any)=>t.id==='capstone_NativeKinds0').values[0]=-0;await admit(value);
 const h=capture({helper:'evaluateCapstone',value:{...DEFAULT_IV66,...zero},prefix:'Actual'});await admit(h);for(const key of ['result','trace']){const changed=clone(h);delete changed.record[key];await reject(changed);}
 const t=capture({helper:'capstoneTrace',calls:calls()});await admit(t);expect(Object.keys(t.record.steps[0].inputs)).toEqual(['2','10','01','4294967295']);expect(Object.hasOwn(t.record.outputs,'__proto__')).toBe(false);expect(t.record.outputs.a_b_c).toBe(2);
 const sign=clone(t);sign.record.steps[0].inputs['2']=0;await reject(sign);
},300_000);
it('retains the full stopped 512-frame collector and rejects malformed harness requests as producer faults — UNRUN',async()=>{
 for(const malformed of [1,[{label:'',id:'bad',equation:'',explanation:'',inputs:{},outputs:{}}]])await reject({state:{helper:'capstoneTrace',calls:malformed},record:{error:{code:'INVALID_REQUEST',reason:'forged harness fault'},trace:{outputs:{},steps:[]}}},'INVALID_REQUEST');
 const many=Array.from({length:513},(_,i)=>call('s'+i,{},i===0?{x:-0}:{}));const p=capture({helper:'capstoneTrace',calls:many});await admit(p);expect(p.record.trace.steps).toHaveLength(512);
 const shorter=clone(p);shorter.record.trace.steps.pop();await reject(shorter);const changed=clone(p);changed.record.trace.outputs.s0_x=0;await reject(changed);
},300_000);
