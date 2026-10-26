// V5 SOURCE ONLY — UNRUN. No tolerance, gradients, fixture generation or opaque model.
import { describe, expect, it } from 'vitest';
import { transport } from '../p13/float_support';
import { launchAsync as p13LaunchAsync } from '../p13/a_support';
import { spawnSync } from 'node:child_process';
import { entries, contract, exact, query, schema, unavailable, type State } from '../p09/a_support';

function parity(entry: typeof entries[number], state: State): void {
  const ts = entry.derive(state), python = query(entry.chapter,state,false), authority = query(entry.chapter,state);
  expect(ts.status).toBe(authority.status); expect(python.status).toBe(authority.status);
  if (authority.status === 'unavailable') {
    unavailable(ts,authority.code); unavailable(python,authority.code); unavailable(authority,authority.code); return;
  }
  if (ts.status !== 'defined') throw new Error(ts.reason);
  for (const actual of [ts,python,authority]) schema(entry.chapter,state,actual);
  exact(contract(ts),contract(authority)); exact(contract(python),contract(authority));
  // Check full root and per-step/tensor/text key order even for narrative fields.
  exact(Object.keys(python),Object.keys(ts));
  exact(python.steps.map((s:any) => Object.keys(s)),ts.steps.map(s => Object.keys(s)));
  exact(python.tensors.map((t:any) => Object.keys(t)),ts.tensors.map(t => Object.keys(t)));
  exact(Object.keys(python.texts),Object.keys(ts.texts));
}

describe('p09a exact canonical Python/TS vs independent strict-stdlib truth — UNRUN', () => {
  for (const entry of entries) {
    for (const example of entry.fixture.cases) it(`IV${entry.chapter} literal ${example.id}`, () => parity(entry,{...entry.defaults,...example.patch} as State));
    for (const example of entry.fixture.badPatches) it(`IV${entry.chapter} invalid ${JSON.stringify(example.patch)}`, () => parity(entry,{...entry.defaults,...example.patch} as State));
    for (const eos of [0,1]) for (const text of ['', '\0','\ufeffA','\uffff\u{10ffff}','é','e\u0301','👩‍💻👩‍💻0123456789','<eos>',' LOW low ']) {
      it(`IV${entry.chapter} exact raw-string metadata ${JSON.stringify(text)} eos${eos}`, () => parity(entry,{...entry.defaults,text,eos}));
    }
    it(`IV${entry.chapter} rejects nonfinite choices before invalid Unicode/size`, () => {
      for (const eos of [NaN,Infinity,-Infinity]) parity(entry,{...entry.defaults,text:'\ud800',eos});
      for (const text of [7,true,null]) parity(entry,{...entry.defaults,text,eos:NaN} as State);
    });
    it(`IV${entry.chapter} rejects missing and extra JSON fields`, () => {
      for (const key of Object.keys(entry.defaults)) {
        const state: State = {...entry.defaults}; delete state[key]; parity(entry,state);
      }
      parity(entry,{...entry.defaults,extra:0});
    });
  }
  for (let vocabLimit=0;vocabLimit<=8;vocabLimit++) for (const eos of [0,1]) {
    it(`IV38 prefix${vocabLimit} eos${eos}: longest, fallback, case, Unicode and empty`, () => {
      for (const text of ['lower low','lowest','ab','er est ing a','猫','\ufeff\0','']) parity(entries[1],{text,vocabLimit,eos});
    });
  }
});

it('canonical helper strict-codec/ID/dtype trust boundaries — source only UNRUN', () => {
  // This literal script is future test SOURCE; it is never run during authoring.
  const script = String.raw`
import importlib.util
import json
from pathlib import Path
assert __debug__, 'Run assertions enabled with Python -E and without -O.'
path = Path('code/python/p09/token_reference.py').resolve()
spec = importlib.util.spec_from_file_location('_p09_deferred_boundary', path)
ref = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ref)
f37 = json.loads(Path('fixtures/p09/iv37.json').read_text(encoding='utf-8'))
f38 = json.loads(Path('fixtures/p09/iv38.json').read_text(encoding='utf-8'))
def fails(call, code='INVALID_INPUT'):
    try:
        call()
    except ref.NumericalFault as error:
        assert error.code == code, (error.code, code)
    else:
        raise AssertionError('Invalid boundary accepted')
for values in f37['malformedBytes']:
    fails(lambda: ref.utf8_decode(values))
    if all(type(v) is int and 0 <= v <= 255 for v in values):
        try:
            bytes(values).decode('utf-8', errors='strict')
        except UnicodeDecodeError:
            pass
        else:
            raise AssertionError('Literal malformed vector accepted by native strict codec')
for case in f37['invalidByteIDs']:
    fails(lambda: ref.decode_byte_ids(case['ids'], case['eos']))
for identifier in f38['invalidCharacterIDs']:
    fails(lambda: ref.decode_character_ids([identifier], 0))
for identifier in f38['invalidSubwordIDs']:
    fails(lambda: ref.decode_subword_ids([identifier], 0, 8))
for limit in range(9):
    for entry in f38['vocabulary']:
        if entry['id'] < 384+limit:
            assert ref.decode_subword_ids([entry['id']], 0, limit)['decoded'] == entry['piece']
        else:
            fails(lambda: ref.decode_subword_ids([entry['id']], 0, limit))
for bad in [None, {}, [None], [True], [1.5], [float('nan')], [float('inf')], [-1], [256], [10**1000],
            [[65]], ref.np.array([65], dtype=object), ref.np.array([True]),
            ref.np.array([[65]], dtype=ref.np.int32), ref.np.ma.array([65], mask=[False])]:
    fails(lambda: ref.utf8_decode(bad))
for text in ['', chr(0), chr(65279)+'A', chr(65535)+chr(1114111), 'é', 'e'+chr(769), '👩'+chr(8205)+'💻']:
    actual = ref.utf8_encode(text)
    assert actual['bytes'].dtype == ref.np.dtype(ref.np.int32)
    assert actual['bytes'].tolist() == list(text.encode('utf-8', errors='strict'))
    assert ref.utf8_decode(actual['bytes']) == text
assert ref.utf8_decode([65.0]) == 'A'
assert ref.decode_character_ids([1024], 0) == chr(0)
assert ref.decode_character_ids([66559,1115135], 0) == chr(65535)+chr(1114111)
assert ref.decode_subword_ids([231,140,171], 0, 8)['decoded'] == '猫'
for decode in [lambda ids,eos: ref.decode_byte_ids(ids,eos),
               lambda ids,eos: ref.decode_character_ids(ids,eos),
               lambda ids,eos: ref.decode_subword_ids(ids,eos,8)]:
    for ids,eos in [([],1),([512],0),([512,65],1),([65,512,512],1)]:
        fails(lambda: decode(ids,eos))
    decode([],0)
    decode([512],1)
fails(lambda: ref.decode_character_ids([130442]*9,0), 'UNSUPPORTED_SIZE')
fails(lambda: ref.decode_subword_ids([386]*6,0,8), 'UNSUPPORTED_SIZE')
fails(lambda: ref.utf8_decode([65]*33), 'UNSUPPORTED_SIZE')
fails(lambda: ref.text_state({'text':'x','eos':10**1000},37), 'NONFINITE')
fails(lambda: ref.decode_subword_ids([],0,10**1000))
print('Deferred canonical helper assertions complete')
`;
  const run = spawnSync(process.env.BOOK_PYTHON || 'python3',['-E','-c',script],{encoding:'utf8',maxBuffer:4*1024*1024});
  expect(run.error).toBeUndefined(); expect(run.status,run.stderr).toBe(0);
  expect(run.stdout.trim()).toBe('Deferred canonical helper assertions complete');
});

// Source workload: 108 serial children; 120 s measurement budget, runtime UNRUN.
it('declares literal strict CLI boundaries plus valid full replacement and stdin — UNRUN',async()=>{
  for (const entry of entries) {
    const key='eos', state:State={...entry.defaults,[key]:entry.defaults.eos===0 ? 1 : 0}, wire=transport(state), field=new RegExp(`"${key}":[^,}]+`);
    const malformed=[
      '{}', '', wire.slice(0,-1)+',"extra":0}', wire.slice(0,-1)+`,"${key}":${transport(state[key])}}`,
      wire+' {}', '{',
      wire.replace(field,`"${key}":{"k":0,"k":0}`),
      wire.replace(field,`"${key}":{"k":0,"\\u006b":0}`),
      ...['NaN','Infinity','-Infinity'].map(token=>wire.replace(field,`"${key}":${token}`)),
    ];
    for (const path of [`code/python/p09/iv${entry.chapter}.py`, `oracle/p09/iv${entry.chapter}_integer.py`]) {
      const independent=path.startsWith('oracle/'), modes=independent && entry.chapter<40 ? [false] : [false,true];
      const launch=async(raw:string,stdin:boolean)=>{
        const run=await p13LaunchAsync([path,stdin ? '-' : raw],stdin ? raw : undefined,process.cwd(),undefined,16*1024*1024);
        expect(run.error).toBeUndefined(); expect(run.status,run.stderr).toBe(0); expect(run.stdinError).toBeUndefined();
        return JSON.parse(run.stdout);
      };
      const expectation=async(input:State)=>{
        const run=await p13LaunchAsync([`oracle/p09/iv${entry.chapter}_integer.py`,JSON.stringify(input)],undefined,process.cwd(),undefined,4*1024*1024);
        expect(run.error).toBeUndefined(); expect(run.status,run.stderr).toBe(0); expect(run.stdinError).toBeUndefined();
        return JSON.parse(run.stdout);
      };
      const verify=(actual:any,input:State,expected:any)=>{
        expect(actual.status).toBe('defined'); expect(expected.status).toBe('defined');
        if (independent) expect(actual).toEqual(expected);
        else { schema(entry.chapter,input,actual); exact(contract(actual),contract(expected)); }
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
      const zeroKey='eos', raw=wire.replace(new RegExp(`"${zeroKey}":[^,}]+`),`"${zeroKey}":-0`);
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
          // EOS is an integer decision: compare VALUEs against the ordinary zero control.
          exact(contract(actual),contract(await expectation({...zeroState,eos:0})));
        }
      }
    }
  }
},120_000);
