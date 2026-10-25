// SOURCE ONLY — every import, actual capture, subprocess, mutation and assertion UNRUN.
import { expect, it } from 'vitest';
import { resolve } from 'node:path';
import { ROOT, launchAsync as launch, pythonAsync as python } from '../p13/a_support';
import { clone, transport } from '../p13/float_support';
import { NumericalFault } from '../../../src/platform/numerics';
import { DEFAULT_IV64, deriveIV64 } from '../../../src/parts/p15/model/iv64';
import { systemsState, systemsTrace, evaluateSystems } from '../../../src/parts/p15/model/systems';
import { createToyWork } from '../../../src/parts/p15/model/timing-work';

type Packet = { state: any; record: any };
const authority = resolve(ROOT, 'oracle/p15/iv64_exact.py');
const selectors: Record<string, string[]> = { DEFAULT_IV64:['helper'],systemsState:['helper','value'],
  evaluateSystems:['helper','value','prefix'],systemsTrace:['helper','calls'],createToyWork:['helper','rows'] };
function selected(state: any): string | undefined {
  if (!state || Array.isArray(state) || typeof state !== 'object') return;
  const name = state.helper;
  if (typeof name === 'string' && Object.hasOwn(selectors,name) && Reflect.ownKeys(state).length === selectors[name].length
    && selectors[name].every(key => Object.hasOwn(state,key))) return name;
}
async function admit(packet: Packet): Promise<void> {
  const run = await launch(['-B',authority,'--verify','-'],transport(packet));
  expect(run.error).toBeUndefined(); expect(run.status,run.stderr).toBe(0); expect(run.stderr).toBe('');
  const helper = selected(packet.state), actual = JSON.parse(run.stdout);
  const expected = helper ? packet.record.error
    ? {status:'verified-expected-helper-fault',chapter:'IV-64',scope:'complete-captured-helper-fault',code:packet.record.error.code}
    : {status:'verified-helper',chapter:'IV-64',scope:'complete-ordered-public-helper',helper}
    : packet.record.status === 'unavailable'
      ? {status:'verified-expected-fault',chapter:'IV-64',scope:'complete-unavailable-record',code:packet.record.code}
      : {status:'verified',chapter:'IV-64',scope:'complete-ordered-public-record',frames:packet.record.steps.length,
        tensors:packet.record.tensors.length,outputs:Object.keys(packet.record.outputs).length,texts:Object.keys(packet.record.texts).length};
  expect(Object.keys(actual)).toEqual(Object.keys(expected)); expect(actual).toEqual(expected);
}
async function reject(packet: Packet): Promise<void> {
  const run = await launch(['-B',authority,'--verify','-'],transport(packet));
  expect(run.error).toBeUndefined(); expect(run.status,run.stderr).toBe(1); expect(run.stderr).toBe('');
  const report = JSON.parse(run.stdout);
  expect(Object.keys(report)).toEqual(['status','chapter','code','reason']);
  expect(report.status).toBe('verification-failed'); expect(report.chapter).toBe('IV-64');
  expect(report.code).not.toBe('BINDING_PENDING'); expect(typeof report.reason).toBe('string');
}
async function changed(packet: Packet, mutate: (record: any) => void, accepted = false): Promise<void> {
  await admit(packet); // Entire supplied baseline BEFORE clone, traversal or callback.
  const copy = clone(packet); mutate(copy.record); if (accepted) await admit(copy); else await reject(copy);
}
async function captureTs(state: any): Promise<Packet> {
  const helper = selected(state), trace = systemsTrace(); let record: any;
  try {
    if (!helper) record = deriveIV64(state);
    else if (helper === 'DEFAULT_IV64') record = DEFAULT_IV64;
    else if (helper === 'systemsState') record = systemsState(state.value);
    else if (helper === 'evaluateSystems') {
      const result = evaluateSystems(state.value,trace,state.prefix);
      record = {result,trace:{outputs:trace.outputs,steps:trace.steps}};
    } else if (helper === 'createToyWork') {
      const work = createToyWork(state.rows), checksum = work.run(), inspection = work.inspect();
      record = {rows:work.rows,checksum,inspection}; // Capture AFTER one real run; not the callable capability.
    } else {
      for (const call of state.calls) trace.add(call.id,call.label,call.equation,call.explanation,call.inputs,call.outputs);
      record = {outputs:trace.outputs,steps:trace.steps};
    }
  } catch (error) {
    if (!(error instanceof NumericalFault)) throw error;
    record = {error:{code:error.code,reason:error.message}};
    if (helper === 'evaluateSystems' || helper === 'systemsTrace') record.trace = {outputs:trace.outputs,steps:trace.steps};
  }
  const packet = {state,record}; await admit(packet); return packet;
}
const captureCanonical = String.raw`
import importlib.util,json,sys
from pathlib import Path
sys.dont_write_bytecode=True
path=Path(sys.argv[1]).resolve()/'code/python/p15/iv64.py'
spec=importlib.util.spec_from_file_location('_iv64_public_capture',path)
c=importlib.util.module_from_spec(spec);sys.modules[spec.name]=c;spec.loader.exec_module(c)
state=c.strict_json(sys.stdin.read())
selectors={'DEFAULT_IV64':{'helper'},'systemsState':{'helper','value'},
           'evaluateSystems':{'helper','value','prefix'},'systemsTrace':{'helper','calls'},'createToyWork':{'helper','rows'}}
name=state.get('helper') if type(state) is dict else None
helper=name if type(name) is str and name in selectors and set(state)==selectors[name] else None
trace=c.systems_trace()
try:
    if helper is None:record=c.derive_iv64(state)
    elif helper=='DEFAULT_IV64':record=c.DEFAULT_IV64
    elif helper=='systemsState':record=c.systems_state(state['value'])
    elif helper=='evaluateSystems':
        result=c.evaluate_systems(state['value'],trace,state['prefix'])
        record={'result':result,'trace':{'outputs':trace.outputs,'steps':trace.steps}}
    elif helper=='createToyWork':
        inspection=c._reference.toy_inspection(state['rows'])
        record={'rows':inspection['rows'],'checksum':inspection['checksum'],'inspection':inspection}
    else:
        for call in state['calls']:
            trace.add(call['id'],call['label'],call['equation'],call['explanation'],call['inputs'],call['outputs'])
        record={'outputs':trace.outputs,'steps':trace.steps}
except c.NumericalFault as error:
    if type(error) is not c.NumericalFault or error.code not in ('INVALID_INPUT','NONFINITE','UNSUPPORTED_SIZE','UNAVAILABLE'):raise
    record={'error':{'code':error.code,'reason':error.reason}}
    if helper in ('evaluateSystems','systemsTrace'):record['trace']={'outputs':trace.outputs,'steps':trace.steps}
print(json.dumps(record,allow_nan=False))
`;
async function capturePython(state: any): Promise<Packet> {
  const record = JSON.parse(await python(['-B','-c',captureCanonical,ROOT],transport(state)));
  const packet = {state,record}; await admit(packet); return packet;
}
const call = (id: string, inputs: any = {}, outputs: any = {}) => ({id,label:'Captured label',equation:'Saved values',explanation:'Actual public trace operands.',inputs,outputs});
const numericKeys: any = {}; numericKeys['2']=-0; numericKeys['1']=1; numericKeys['4294967294']=2;
numericKeys['01']=1e100; numericKeys['4294967295']=1000000000000000100;
const queries: any[] = [DEFAULT_IV64,{...DEFAULT_IV64,D:0},{...DEFAULT_IV64,D:-0},{helper:'DEFAULT_IV64'},
  {helper:'systemsState',value:DEFAULT_IV64},{helper:'systemsState',value:{...DEFAULT_IV64,D:0.5}},
  {helper:'evaluateSystems',value:DEFAULT_IV64,prefix:'Public'},
  {helper:'evaluateSystems',value:{...DEFAULT_IV64,D:0},prefix:'NoAppend'},
  {helper:'evaluateSystems',value:DEFAULT_IV64,prefix:'!'},
  {helper:'createToyWork',rows:1},{helper:'createToyWork',rows:3},{helper:'createToyWork',rows:2},{helper:'createToyWork',rows:true},
  {helper:'systemsTrace',calls:[call('ordered',numericKeys,{out:-0}),call('_',{}, {proto__:1}),call('a',{}, {b_c:1}),call('a_b',{}, {c:2})]},
  {helper:'systemsTrace',calls:[call('large',{x:1e300,y:Number.MAX_VALUE,z:-0}, {integerSpelling:1000000000000000100})]},
  {helper:'systemsTrace',calls:[call('good',{}, {x:1}),call('bad',{x:false})]},
  {helper:'systemsTrace',calls:[call('repeat'),call('repeat')]},
  {helper:'systemsState',value:DEFAULT_IV64,extra:0},{...DEFAULT_IV64,helper:'DEFAULT_IV64'}];
it('admits each actual TS helper/root and separate canonical capture before any projection or copy claim — UNRUN', async () => {
  for (const query of queries) { await captureTs(query); await capturePython(query); }
},300_000);
it('rejects missing collector/evidence, any metadata alteration, VALUE count changes and WORD sign changes — UNRUN', async () => {
  for (const capture of [captureTs,capturePython]) {
    const packet = await capture({helper:'evaluateSystems',value:DEFAULT_IV64,prefix:'Public'});
    await changed(packet,r => { delete r.trace; }); await changed(packet,r => { delete r.result.texts.rolePolicy; });
    await changed(packet,r => { r.result.tensors[0].provenance += ' changed'; });
    await changed(packet,r => { r.result.summary.totalMAC += 1; });
    await changed(packet,r => { const tensor=r.result.tensors.find((t:any)=>t.id==='Public_toy1_Affine2');tensor.values[7]=0; });
    const work = await capture({helper:'createToyWork',rows:3});
    await changed(work,r => { r.checksum=0; }); await changed(work,r => { r.inspection.affine1[12]=0; });
    await changed(work,r => { delete r.inspection.hiddenLinear; });
    const raw = await capture({helper:'systemsState',value:{...DEFAULT_IV64,D:0}});
    await changed(raw,r => { r.D=-0; },true);
  }
},300_000);
it('binds the complete finite-before-cap collector prefix rather than admitting a truncated view — UNRUN', async () => {
  const calls=Array.from({length:512},(_,index)=>call(`row${index}`,{x:-0},{value:index}));
  calls.push(call('overflow',{x:false}));
  const packet=await captureTs({helper:'systemsTrace',calls});
  expect(packet.record.error.code).toBe('NONFINITE'); expect(packet.record.trace.steps).toHaveLength(512);
  await changed(packet,r=>{r.trace.steps.pop();});
  const full=await captureTs({helper:'systemsTrace',calls:[...calls.slice(0,512),call('overflow')]});
  expect(full.record.error.code).toBe('UNSUPPORTED_SIZE');
},300_000);
it('rejects forged expected-helper faults for malformed invocation packets instead of grading harness errors as producer returns — UNRUN',async ()=>{
  for(const state of [{helper:'systemsTrace',calls:1},{helper:'systemsTrace',calls:[{id:'missing_call_fields'}]},
    {helper:'systemsTrace',calls:[{label:'wrong order',id:'x',equation:'e',explanation:'x',inputs:{},outputs:{}}]}]){
    const forged={error:{code:'INVALID_REQUEST',reason:'Trace calls must be a list.'},trace:{outputs:{},steps:[]}};
    const run=await launch(['-B',authority,'--verify','-'],transport({state,record:forged}));
    expect(run.error).toBeUndefined();expect(run.status,run.stderr).toBe(1);expect(run.stderr).toBe('');
    const report=JSON.parse(run.stdout);
    expect(Object.keys(report)).toEqual(['status','chapter','code','reason']);
    expect(report.status).toBe('verification-failed');expect(report.code).toBe('INVALID_REQUEST');
  }
});
