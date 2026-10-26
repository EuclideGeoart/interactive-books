// Actual canonical NumPy references and independent stdlib authority. SOURCE ONLY — UNRUN.
import { describe, expect, it } from 'vitest';
import { clone, transport } from '../p13/float_support';
import { launchAsync as p13LaunchAsync } from '../p13/a_support';
import { spawnSync } from 'node:child_process';
import { compare, entries, numeric, schema, unavailable, authority, type State } from '../p08/support';

function canonical(chapter: number, state: State) {
  const run = spawnSync(process.env.BOOK_PYTHON || 'python3', ['-E', `code/python/p08/iv${chapter}.py`, transport(state)], { encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 });
  expect(run.error).toBeUndefined(); expect(run.status, run.stderr).toBe(0); return JSON.parse(run.stdout);
}
function parity(entry: typeof entries[number], patch: Partial<State>) {
  const state = {...entry.defaults,...(patch as State)};
  // Direct API NaN/Infinity and the historical JSON-null wire fault are distinct cases.
  const wireState = Object.values(state).some(v => typeof v === 'number' && !Number.isFinite(v)) ? JSON.parse(JSON.stringify(state)) : state;
  const ts = entry.derive(state), python = canonical(entry.chapter,wireState), expected = authority(entry.chapter,wireState);
  expect(ts.status).toBe(expected.status); expect(python.status).toBe(expected.status);
  if (ts.status === 'unavailable') {
    unavailable(ts,expected.code); unavailable(python,expected.code); unavailable(expected,expected.code); return;
  }
  expect(expected.status).toBe('defined'); schema(entry.chapter,state,ts); schema(entry.chapter,state,python);
  // Both languages must satisfy the independently predeclared enclosure at EVERY
  // ordered scalar input/output/alias and dense tensor value, with exact metadata.
  compare(numeric(ts),numeric(expected)); compare(numeric(python),numeric(expected));
  expect(python.steps.map((s: any) => Object.keys(s))).toEqual(ts.steps.map(s => Object.keys(s)));
  expect(python.tensors.map((t: any) => Object.keys(t))).toEqual(ts.tensors.map(t => Object.keys(t)));
}

describe('Part VIII V5 complete ordered canonical Python/TS records — UNRUN', () => {
  for (const entry of entries) {
    for (const example of entry.fixture.cases) it(`IV${entry.chapter} ${example.id}`, () => parity(entry,example.patch));
    for (const [i,patch] of entry.fixture.badPatches.entries()) it(`IV${entry.chapter} invalid ${i}`, () => parity(entry,patch));
  }
  for (let permutation=0;permutation<6;permutation++) for (const signal of [0,1]) it(`IV34 permutation${permutation} signal${signal}`, () => parity(entries[0],{permutation,signal}));
  for (const patch of [{kind:0,p0:4},{kind:0,p2:8},{kind:0,p0:8,l33:NaN},{l33:Infinity},{kind:0,base:0}]) it(`IV35 unavailable ${JSON.stringify(patch)}`, () => parity(entries[1],patch));
  for (const patch of [{D:3},{D:3,k3:NaN},{D:2,q3:5},{D:2,k2:Infinity}]) it(`IV36 unavailable ${JSON.stringify(patch)}`, () => parity(entries[2],patch));
  it('inactive D2 coordinates change setup only while all saved fields remain validated', () => parity(entries[2],{D:2,q2:-4,q3:4,k2:-4,k3:4}));
  it('learned unused parameters remain present and are actually stored', () => parity(entries[1],{kind:0,p0:3,p1:3,p2:3,l00:-4,l33:0.5}));
});

it('keeps actual floating input/lookup words and rejects a sign-only stored copy edit — UNRUN',()=>{
  for (const entry of entries) for (const zero of [0,-0]) {
    const patch:State=entry.chapter===34 ? {x000:zero} : entry.chapter===35 ? {kind:0,x00:zero,l00:zero} : {q0:zero};
    const state={...entry.defaults,...patch}; parity(entry,patch);
    for (const actual of [entry.derive(state),canonical(entry.chapter,state)]) {
      if (actual.status!=='defined') throw new Error(actual.reason);
      schema(entry.chapter,state,actual);
      const id=entry.chapter===34 ? 'RawX' : entry.chapter===35 ? 'X' : 'Q';
      expect(actual.tensors.find((t:any)=>t.id===id)!.values[0]).toBe(zero);
      const changed=clone(actual), tensor=changed.tensors.find((t:any)=>t.id===id)!;
      expect(tensor.values[0]).toBe(zero); tensor.values[0]=Object.is(zero,-0) ? 0 : -0;
      expect(transport(changed)).not.toBe(transport(actual)); expect(()=>schema(entry.chapter,state,changed)).toThrow();
    }
  }
});

// Source workload: 156 serial children; 120 s measurement budget, runtime UNRUN.
it('declares literal strict CLI boundaries plus valid full replacement and stdin — UNRUN',async()=>{
  for (const entry of entries) {
    const key=entry.chapter===34 ? 'x000' : 'base', state:State={...entry.defaults,[key]:key==='base' ? 1 : 0.25}, wire=transport(state), field=new RegExp(`"${key}":[^,}]+`);
    const malformed=[
      '{}', '', wire.slice(0,-1)+',"extra":0}', wire.slice(0,-1)+`,"${key}":${transport(state[key])}}`,
      wire+' {}', '{',
      wire.replace(field,`"${key}":{"k":0,"k":0}`),
      wire.replace(field,`"${key}":{"k":0,"\\u006b":0}`),
      ...['NaN','Infinity','-Infinity'].map(token=>wire.replace(field,`"${key}":${token}`)),
    ];
    for (const path of [`code/python/p08/iv${entry.chapter}.py`, `oracle/p08/iv${entry.chapter}_decimal.py`]) {
      const independent=path.startsWith('oracle/'), modes=independent && entry.chapter<40 ? [false] : [false,true];
      const launch=async(raw:string,stdin:boolean)=>{
        const run=await p13LaunchAsync([path,stdin ? '-' : raw],stdin ? raw : undefined,process.cwd(),undefined,16*1024*1024);
        expect(run.error).toBeUndefined(); expect(run.status,run.stderr).toBe(0); expect(run.stdinError).toBeUndefined();
        return JSON.parse(run.stdout);
      };
      const expectation=async(input:State)=>{
        const run=await p13LaunchAsync([`oracle/p08/iv${entry.chapter}_decimal.py`,transport(input)],undefined,process.cwd(),undefined,4*1024*1024);
        expect(run.error).toBeUndefined(); expect(run.status,run.stderr).toBe(0); expect(run.stdinError).toBeUndefined();
        return JSON.parse(run.stdout);
      };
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
      const zeroKey=entry.chapter===34 ? 'x000' : entry.chapter===35 ? 'x00' : 'q0', raw=wire.replace(new RegExp(`"${zeroKey}":[^,}]+`),`"${zeroKey}":-0`);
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
          expect(run.error).toBeUndefined(); expect(run.status,run.stderr).toBe(0); expect(run.stdinError).toBeUndefined();
          const actual=JSON.parse(run.stdout), parsedState=JSON.parse(run.stderr);
          expect(parsedState).toEqual(zeroState); expect(Object.is(parsedState[zeroKey],-0)).toBe(true);
          verify(actual,zeroState,zeroExpected);
        } else {
          const actual=await launch(raw,fromStdin); verify(actual,zeroState,zeroExpected);
          expect(Object.is(actual.steps[0].inputs[zeroKey],-0)).toBe(true);
          const id=entry.chapter===34 ? 'RawX' : entry.chapter===35 ? 'X' : 'Q'; expect(Object.is(actual.tensors.find((t:any)=>t.id===id)!.values[0],-0)).toBe(true);
        }
      }
    }
  }
},120_000);
