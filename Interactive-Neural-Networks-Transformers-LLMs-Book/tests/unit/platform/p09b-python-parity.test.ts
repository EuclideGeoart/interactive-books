// Deferred V5 source only — no import, Python or test execution during authoring.
import { describe, expect, it } from 'vitest';
import { spawnSync } from "node:child_process";
import { DEFAULT_IV39, deriveIV39 } from '../../../src/parts/p09/model/iv39';
import fixture from '../../../fixtures/p09/iv39.json';
import { contract, exact, query, schema, unavailable, type State } from '../p09/b_support';

function parity(state: State): void {
  const ts = deriveIV39(state), canonical = query(state,false), independent = query(state);
  if (independent.status === 'unavailable') {
    for (const actual of [ts,canonical,independent]) unavailable(actual,independent.code);
    return;
  }
  if (ts.status !== 'defined') throw new Error(`${ts.code}: ${ts.reason}`);
  for (const actual of [ts,canonical,independent]) schema(state,actual);
  exact(contract(ts),contract(independent)); exact(contract(canonical),contract(independent));
  exact(Object.keys(canonical),Object.keys(ts));
  exact(canonical.steps.map((s:any) => Object.keys(s)),ts.steps.map(s => Object.keys(s)));
  exact(canonical.tensors.map((t:any) => Object.keys(t)),ts.tensors.map(t => Object.keys(t)));
  exact(Object.keys(canonical.texts),Object.keys(ts.texts));
}

describe('IV39 complete exact canonical/TS/independent records — UNRUN', () => {
  for (const example of fixture.cases) it(`literal ${example.id}`, () => parity({...DEFAULT_IV39,...example.patch} as State));
  for (const example of fixture.badPatches) it(`invalid ${JSON.stringify(example.patch)}`, () => parity({...DEFAULT_IV39,...example.patch} as State));
  for (let merges=0;merges<=4;merges++) for (const eos of [0,1]) {
    for (const corpus of ['', 'a','abab','aaaa','abba','bbaa','bc bc ab','猫猫','abcdefghijklmnopqrstuvwx']) {
      it(`budget${merges} eos${eos} corpus${JSON.stringify(corpus)}`, () => {
        for (const text of ['', 'ababab','abc','\0','\ufeffA','é','e\u0301','猫',' LOW low ','<eos>','🦊'.repeat(6)])
          parity({corpus,text,merges,eos});
      });
    }
  }
  it('raw type and all numeric domains precede ordered corpus/target Unicode semantics', () => {
    for (const key of ['merges','eos']) for (const value of [NaN,Infinity,-Infinity])
      parity({...DEFAULT_IV39,corpus:'\ud800',[key]:value});
    for (const key of ['corpus','text']) for (const value of [null,true,7])
      parity({...DEFAULT_IV39,[key]:value,eos:NaN} as State);
    for (const key of Object.keys(DEFAULT_IV39)) {
      const state: State = {...DEFAULT_IV39}; delete state[key]; parity(state);
    }
    parity({...DEFAULT_IV39,extra:0});
  });
});

it('signed zero is the same exact integer through JSON and Python — UNRUN', () => {
  for (const state of [
    {...DEFAULT_IV39,merges:-0}, {...DEFAULT_IV39,eos:-0},
    {...DEFAULT_IV39,merges:-0,eos:-0},
  ]) parity(state);
});

it('canonical helper raw storage/nativeUTF8/huge-integer boundaries — deferred source UNRUN', () => {
  const script = String.raw`
import importlib.util
from pathlib import Path
assert __debug__, 'Use Python -E without -O.'
path = Path('code/python/p09/iv39.py').resolve()
spec = importlib.util.spec_from_file_location('_p09b_deferred', path)
chapter = importlib.util.module_from_spec(spec)
spec.loader.exec_module(chapter)
ref = chapter._bpe
trace = ref._token.TokenTrace

def fails(call, code='INVALID_INPUT'):
    try:
        call()
    except ref.NumericalFault as error:
        assert error.code == code, (error.code,code)
    else:
        raise AssertionError('Invalid boundary accepted')

def decode(ids,rules=None,eos=0):
    return ref.decode_bpe_ids(ids,[] if rules is None else rules,eos,'test',trace())

chapter.source_self_check()
rule = dict(id=256,left=97,right=98,bytes=[97,98])
for bad in [None,{},[None],[True],[1.5],[float('nan')],[float('inf')],[-1],[10**1000],
            [[65]],ref.np.array([65],dtype=object),ref.np.array([True]),
            ref.np.array([[65]],dtype=ref.np.int32),ref.np.ma.array([65],mask=[False])]:
    fails(lambda: decode(bad))
for key in ['id','left','right','bytes']:
    for bad in ([10**1000] if key == 'bytes' else 10**1000, True):
        fails(lambda: decode([],[dict(rule,**{key:bad})]))
for bad in [[dict(rule,id=257)],[dict(rule,left=256)],[dict(rule,right=257)],
            [dict(rule,bytes=[98,97])],[dict(rule,extra=0)],
            [rule,dict(id=257,left=97,right=98,bytes=[97,98])]]:
    fails(lambda: decode([],bad))
fails(lambda: decode([256]*13,[rule]),'UNSUPPORTED_SIZE')
fails(lambda: decode([65]*26),'UNSUPPORTED_SIZE')
for ids,eos in [([],1),([512],0),([512,65],1),([65,512,512],1)]:
    fails(lambda: decode(ids,[],eos))
for eos in [True,-1,2,10**1000]:
    fails(lambda: decode([],[],eos))
for key in ['merges','eos']:
    fails(lambda: ref.bpe_state(dict(chapter.DEFAULT_IV39,**{key:10**1000})),'NONFINITE')
for values in [[128],[192,128],[193,191],[224,128,128],[237,160,128],
               [244,144,128,128],[245,128,128,128],[255],[195],[226,130],[195,65]]:
    fails(lambda: decode(values))
    try:
        bytes(values).decode('utf-8',errors='strict')
    except UnicodeDecodeError:
        pass
    else:
        raise AssertionError('Malformed literal accepted by native strict codec')
partial = dict(id=256,left=140,right=171,bytes=[140,171])
fails(lambda: decode([256],[partial]))
assert decode([231,256],[partial])['decoded'] == '猫'
assert decode([65.0])['decoded'] == 'A'
for text in ['',chr(0),chr(65279)+'A','é','e'+chr(769),'猫','👩'+chr(8205)+'💻',chr(65535)+chr(1114111)]:
    encoded = ref.encode_bounded(text,'text','source',trace())
    assert encoded['bytes'].dtype == ref.np.dtype(ref.np.int32)
    assert encoded['bytes'].tolist() == list(text.encode('utf-8',errors='strict'))
    assert decode(encoded['bytes'])['decoded'] == text
for merges in range(5):
    for eos in [0,1]:
        result = chapter.derive_iv39(dict(corpus='é',text='é',merges=merges,eos=eos))
        assert result['status'] == 'defined'
        assert result['outputs']['actualMerges'] == (0 if merges == 0 else 1)
        assert result['texts']['decoded'] == 'é'
for key in ['merges','eos']:
    state = dict(chapter.DEFAULT_IV39,**{key:-0.0})
    assert chapter.derive_iv39(state)['status'] == 'defined'
class TrappedList(list):
    def __getitem__(self,key):
        raise AssertionError('Getter-like index must never run')
class TrappedDict(dict):
    def __getitem__(self,key):
        raise AssertionError('Getter-like field must never run')
fails(lambda: decode(TrappedList([65])))
fails(lambda: decode([],[TrappedDict(rule)]))
fails(lambda: ref.bpe_state(TrappedDict(chapter.DEFAULT_IV39)))
print('Deferred p09b canonical helper assertions complete')
`;
  const run = spawnSync(process.env.BOOK_PYTHON || 'python3',['-E','-c',script],{encoding:'utf8',maxBuffer:8*1024*1024});
  expect(run.error).toBeUndefined(); expect(run.status,run.stderr).toBe(0);
  expect(run.stdout.trim()).toBe('Deferred p09b canonical helper assertions complete');
});
