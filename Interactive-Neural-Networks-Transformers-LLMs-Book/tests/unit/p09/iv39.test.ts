// Discrete exact-integer/native-codec/metamorphic source — ALL UNRUN. V3 N/A.
import { describe, expect, it } from 'vitest';
import fixture from '../../../fixtures/p09/iv39.json';
import { DEFAULT_IV39, deriveIV39 } from '../../../src/parts/p09/model/iv39';
import { exercisesIV39 } from '../../../src/parts/p09/IV39Lab';
import { traceFrom } from '../../../src/platform/trace';
import type { DefinedTextResult } from '../../../src/parts/p09/model/text';
import { assure, defined, exact, literal, rawBoundaries, schema, unavailable, values, type State } from './b_support';

const saved = (patch: State = {}) => defined(deriveIV39,{...DEFAULT_IV39,...patch});

describe('IV39 independent literals, full records and trust boundaries — UNRUN', () => {
  for (const example of fixture.cases) it(`literal ${example.id}`, () => {
    const state = {...DEFAULT_IV39,...example.patch} as State, result = defined(deriveIV39,state);
    literal(state,result,example); assure(state,result);
  });
  for (const example of fixture.badPatches) it(`invalid ${JSON.stringify(example.patch)}`, () => {
    const state = {...DEFAULT_IV39,...example.patch} as State, result = deriveIV39(state);
    unavailable(result,example.code); assure(state,result);
  });
  it('all raw fields and domains validate, including inactive controls and signed zero', () => {
    rawBoundaries(DEFAULT_IV39,deriveIV39);
    for (const key of ['merges','eos']) {
      const state = {...DEFAULT_IV39,[key]:-0};
      exact(deriveIV39(state),deriveIV39({...state,[key]:0}));
      schema(state,defined(deriveIV39,state)); assure(state,deriveIV39(state));
    }
    const state = {...DEFAULT_IV39,merges:-0,eos:-0};
    exact(deriveIV39(state),deriveIV39({...DEFAULT_IV39,merges:0,eos:0}));
    assure(state,deriveIV39(state));
  });
  it('complete conditional cap applies to every actual k, never a fixed92 decoder bound', () => {
    for (let merges=0;merges<=4;merges++) for (const eos of [0,1]) {
      for (const corpus of ['', 'a','abab','aaaa','bc bc ab','abcdefghijklmnopqrstuvwx','a'.repeat(24)]) {
        const state = {corpus,text:'abcdefghijklmnopqrstuvwx',merges,eos}, result = defined(deriveIV39,state);
        const k = result.outputs.actualMerges, cap = 149+94*k-3*k*(k-1)/2;
        expect(k >= 0 && k <= merges).toBe(true);
        expect(cap).toBe(fixture.allKStepCaps[k]);
        expect(result.steps.length).toBeLessThanOrEqual(cap);
        expect(result.steps.length).toBeLessThanOrEqual(507);
        expect(result.steps.filter(s => s.id === 'train_stop').length).toBeLessThanOrEqual(1);
        expect(result.steps.filter(s => /^train_select_/.test(s.id))).toHaveLength(k);
        expect(result.steps.filter(s => /^train_rule_/.test(s.id))).toHaveLength(k);
        if (merges === 0) expect(result.steps.some(s => /^(train_|encode_replace_)/.test(s.id))).toBe(false);
        schema(state,result);
      }
    }
  });
  it('immutable snapshots detach all numeric and text arrays from later edits', () => {
    const mutable = saved(), frozen = traceFrom(mutable) as DefinedTextResult, before = JSON.stringify(frozen);
    expect(frozen).not.toBe(mutable); expect(Object.isFrozen(frozen)).toBe(true);
    for (const tensor of frozen.tensors) expect(Object.isFrozen(tensor.values)).toBe(true);
    for (const value of Object.values(frozen.texts)) if (Array.isArray(value)) expect(Object.isFrozen(value)).toBe(true);
    mutable.tensors[0].values[0] = 999;
    mutable.steps[0].outputs.byteBound = 999;
    for (const key of Object.keys(mutable.texts)) {
      const value = mutable.texts[key];
      if (Array.isArray(value) && value.length) value[0] = 'changed';
      else if (typeof value === 'string') mutable.texts[key] = 'changed';
    }
    deriveIV39({...DEFAULT_IV39,corpus:'',text:'changed'});
    expect(JSON.stringify(frozen)).toBe(before);
  });
});

import { decodeBPEIDs, encodeBPE, encodeBounded, trainBPE, type BPERule } from '../../../src/parts/p09/model/bpe';
import { textTrace } from '../../../src/parts/p09/model/text';

const decode = (ids: number[], rules: BPERule[] = [], eos = 0) => decodeBPEIDs(ids,rules,eos,'test',textTrace());
const baseRule = (): BPERule => ({id:256,left:97,right:98,bytes:[97,98]});

describe('IV39 private BPE helpers and native V4 truth — UNRUN', () => {
  it('IDs/rules reject holes, inherited indices and accessors before any getter read', () => {
    let reads = 0;
    const getterIDs = [65]; Object.defineProperty(getterIDs,'0',{get(){reads++; return 65;}});
    const getterRules = [baseRule()]; Object.defineProperty(getterRules,'0',{get(){reads++; return baseRule();}});
    const getterBytes = [97,98]; Object.defineProperty(getterBytes,'1',{get(){reads++; return 98;}});
    const inherited = new Array(1); Object.setPrototypeOf(inherited,Object.assign(Object.create(Array.prototype),{0:65}));
    for (const ids of [new Array(1),inherited,getterIDs,new Int32Array([65]),[true],[NaN],[Infinity],[-1],[1.5],[Number.MAX_VALUE]])
      expect(() => decode(ids as number[])).toThrow();
    for (const rules of [new Array(1),getterRules,[{...baseRule(),bytes:getterBytes}]])
      expect(() => decode([],rules)).toThrow();
    for (const key of ['id','left','right','bytes']) {
      const rule = baseRule(); Object.defineProperty(rule,key,{get(){reads++; return key === 'bytes' ? [97,98] : 97;},enumerable:true});
      expect(() => decode([],[rule])).toThrow();
    }
    expect(reads).toBe(0);
    expect(() => trainBPE(getterIDs,1,textTrace(),[])).toThrow();
    expect(() => encodeBPE(getterIDs,[],0,textTrace(),[])).toThrow();
    expect(reads).toBe(0);
  });
  it('rule IDs, operands, literal bytes and duplicate pairs validate before decoding', () => {
    const rule = baseRule();
    const badRules = [
      [{...rule,id:257}], [{...rule,id:384}], [{...rule,left:256}], [{...rule,right:257}],
      [{...rule,left:512}], [{...rule,right:384}], [{...rule,left:true}], [{...rule,left:1.5}],
      [{...rule,bytes:[97]}], [{...rule,bytes:[98,97]}], [{...rule,bytes:[97,256]}],
      [{...rule,extra:0}], [rule,{id:257,left:97,right:98,bytes:[97,98]}],
      [{id:256,left:257,right:97,bytes:[97,98]},{id:257,left:256,right:98,bytes:[97,98]}],
    ];
    for (const rules of badRules) expect(() => decode([],rules as BPERule[])).toThrow();
    expect(() => decode([],Array(5).fill(rule))).toThrow();
    for (const identifier of fixture.invalidIDs) expect(() => decode([identifier] as number[])).toThrow();
    expect(() => decode([257],[rule])).toThrow();
    expect(decode([256],[rule]).decoded).toBe('ab');
    expect(decode([65.0]).decoded).toBe('A');
    expect(() => decode(Array(26).fill(65))).toThrow();
    expect(() => decode(Array(13).fill(256),[rule])).toThrow();
  });
  it('EOS is only a required unique target tail and never a corpus rule operand', () => {
    for (const example of fixture.badEOS) expect(() => decode(example.ids,[],example.eos)).toThrow();
    for (const eos of [true,-1,2,NaN,Infinity]) expect(() => decode([],[],eos as number)).toThrow();
    expect(decode([],[],0).decoded).toBe(''); expect(decode([512],[],1).decoded).toBe('');
    exact(decode([60,101,111,115,62,512],[],1).bytes,[60,101,111,115,62]);
  });
  it('strict decoding follows full concatenation; an individual learned piece may be malformed', () => {
    const partial = {id:256,left:140,right:171,bytes:[140,171]};
    expect(() => decode([256],[partial])).toThrow();
    exact(decode([231,256],[partial]),{bytes:[231,140,171],decoded:'猫'});
    for (const bytes of [[128],[192,128],[193,191],[224,128,128],[240,128,128,128],
      [237,160,128],[244,144,128,128],[245,128,128,128],[255],[195],[226,130],[195,65]])
      expect(() => decode(bytes)).toThrow();
    expect(decode([239,187,191,0]).decoded).toBe('\ufeff\0');
  });
  it('native strict codecs agree on all stored source/decoded bytes with BOM preserved', () => {
    const encoder = new TextEncoder(), decoder = new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
    for (const corpus of ['', '猫猫','bbaa','bc bc ab','\ufeff\0']) for (const text of ['', '\0','\ufeffA','é','e\u0301','\uffff\u{10ffff}','👩‍💻',' LOW low ']) {
      const result = saved({corpus,text,merges:4,eos:1});
      exact(values(result,'CorpusBytes'),Array.from(encoder.encode(corpus)));
      exact(values(result,'SourceBytes'),Array.from(encoder.encode(text)));
      exact(values(result,'CorpusDecodedBytes'),Array.from(encoder.encode(corpus)));
      exact(values(result,'TargetDecodedBytes'),Array.from(encoder.encode(text)));
      expect(decoder.decode(new Uint8Array(values(result,'CorpusDecodedBytes')))).toBe(corpus);
      expect(decoder.decode(new Uint8Array(values(result,'TargetDecodedBytes')))).toBe(text);
      expect(result.texts.corpusDecoded).toBe(corpus); expect(result.texts.decoded).toBe(text);
    }
  });
  it('all budgets and EOS toggles preserve corpus/rules/content and distinguish requested/actual', () => {
    for (let merges=0;merges<=4;merges++) for (const corpus of ['', 'a','abab','aaaa','bbaa','bc bc ab']) {
      const off = saved({corpus,text:'abc',merges,eos:0}), on = saved({corpus,text:'abc',merges,eos:1});
      for (const id of ['CorpusIDs','RuleIDs','RuleLeft','RuleRight','CorpusDecodedBytes','TargetDecodedBytes']) exact(values(on,id),values(off,id));
      exact(values(on,'TargetIDs'),[...values(off,'TargetIDs'),512]);
      expect(on.outputs.tokenCount).toBe(off.outputs.tokenCount+1);
      expect(off.outputs.requestedMerges).toBe(merges);
      expect(off.outputs.actualMerges <= merges).toBe(true);
      expect(off.texts.decoded).toBe('abc'); expect(on.texts.decoded).toBe('abc');
      if (!corpus || corpus === 'a') expect(off.outputs.actualMerges).toBe(0);
      if (merges === 0) exact(values(off,'TargetIDs'),[97,98,99]);
    }
    expect(saved({corpus:'',merges:4}).steps.filter(s => s.id === 'train_stop')).toHaveLength(1);
    expect(saved({merges:0}).steps.some(s => s.id === 'train_stop')).toBe(false);
  });
  it('public helpers do not mutate caller arrays and wrapper errors retain the24-byte contract', () => {
    const corpus = [97,98,97,98], target = [97,98,97,98,97,98], original = JSON.stringify([corpus,target]);
    const trained = trainBPE(corpus,2,textTrace(),[]), ruleJSON = JSON.stringify(trained.rules);
    exact(trained.ids,[257]);
    exact(encodeBPE(target,trained.rules,0,textTrace(),[]),[257,256]);
    expect(decode([257,256],trained.rules).decoded).toBe('ababab');
    expect(JSON.stringify([corpus,target])).toBe(original); expect(JSON.stringify(trained.rules)).toBe(ruleJSON);
    for (const text of ['🦊'.repeat(7),'🦊'.repeat(9)]) for (const field of ['corpus','text'] as const) {
      try { encodeBounded(text,field,field,textTrace()); throw new Error('Expected size error'); }
      catch (error) { expect((error as Error).message).toContain('24'); expect((error as Error).message).not.toContain('32'); }
    }
    for (const budget of [-1,5,0.5,NaN,Infinity,true]) expect(() => trainBPE([],budget as number,textTrace(),[])).toThrow();
    for (const bytes of [new Array(1),[true],[-1],[256],[1.5],Array(25).fill(65)]) {
      expect(() => trainBPE(bytes as number[],1,textTrace(),[])).toThrow();
      expect(() => encodeBPE(bytes as number[],[],0,textTrace(),[])).toThrow();
    }
  });
});

it('hand-recounts default44 operations,37 tensors; EOS adds2 and a requested extra round stops once — UNRUN', () => {
  for (const merges of [2,3,4]) for (const eos of [0,1]) {
    const actual = saved({merges,eos});
    expect(actual.steps.length).toBe(44+2*eos+(merges>2 ? 1 : 0));
    expect(actual.tensors).toHaveLength(37);
  }
  const actual = saved();
  exact(actual.steps.find(s => s.id === 'train_rule_1')!.inputs,
    {id:257,left:256,right:256,leftWidth:2,rightWidth:2,leftByte0:97,leftByte1:98,rightByte0:97,rightByte1:98});
  exact(actual.steps.find(s => s.id === 'encode_replace_1_2')!.inputs,
    {rank:1,position:2,inputLength:3,left:256,right:256,newID:257,currentID:256,nextID:-1,outputLength:1});
  exact(actual.steps.find(s => s.id === 'encode_replace_1_2')!.outputs,
    {matched:0,id:256,consumed:1,nextPosition:3,outputLength:2});
});

describe('IV39 all five actual graded answers and live branches — UNRUN', () => {
  it('binds actual IDs, answer indices, prompts, options and meaningful feedback', () => {
    const questions = exercisesIV39(saved());
    exact(questions.map(q => q.id),['learned-byte-pair','default-ranked-encoding','live-first-merge','overlap-count-versus-replace','rank-versus-longest']);
    exact(questions.map(q => q.answer),[1,2,1,0,2]);
    exact(questions.map(q => q.prompt),[
      'What does one learned BPE rule mean in this lab?',
      'At reset (corpus abab, target ababab, two merges, EOS off), which target IDs and reconstruction are correct?',
      'Current train_select_0 saves pair (97,98), frequency 2. Which value and mechanism describe the first learned rule?',
      'Set corpus to aaaa and request one merge. How do the aa frequency and replacement result differ?',
      'Train on bc bc ab for three merges, then encode abc with EOS off. Which numeric tie rule and target result are correct?',
    ]);
    exact(questions.map(q => q.options[q.answer]),[
      'A selected adjacent pair of current token IDs gets a new ID whose bytes are the left expansion followed by the right expansion',
      '[257,256]: rank0 creates three 256s; rank1 merges the first two; expand four bytes then two bytes to recover ababab',
      'ID 256 from (97,98), frequency 2: choose the greatest overlapping-pair count, with numeric tuple tie-breaking, then replace only disjoint matches',
      'Frequency3; two disjoint replacements give [256,256], because counting visits positions0/1/2 but replacement consumes pairs at0/2',
      'Use numeric tuple order so (97,98) wins round2 over (257,97)/(257,257); encode [97,256] because rank0 merges bc before the later ab rule can apply',
    ]);
    for (const question of questions) {
      expect(question.options).toHaveLength(3); expect(new Set(question.options).size).toBe(3);
      expect(question.explanation.length).toBeGreaterThan(80); expect(question.explanation).not.toContain('undefined');
    }
  });
  it('live first selection uses actual bytes/counts; one Unicode scalar can learn a rule', () => {
    for (const eos of [0,1]) for (const [corpus,left,right,frequency] of [
      ['abab',97,98,2],['aaaa',97,97,3],['bbaa',97,97,1],['bc bc ab',98,99,2],['é',195,169,1],['猫猫',140,171,2],
    ] as [string,number,number,number][]) {
      const result = saved({corpus,text:corpus,merges:4,eos}), questions = exercisesIV39(result);
      exact(questions.map(q => q.answer),[1,2,1,0,2]);
      expect(questions[2].prompt).toBe(`Current train_select_0 saves pair (${left},${right}), frequency ${frequency}. Which value and mechanism describe the first learned rule?`);
      expect(questions[2].options[1]).toBe(`ID 256 from (${left},${right}), frequency ${frequency}: choose the greatest overlapping-pair count, with numeric tuple tie-breaking, then replace only disjoint matches`);
      if (corpus === 'é') {
        expect(result.outputs.actualMerges).toBe(1); exact(values(result,'CorpusIDs'),[256]);
        exact(values(result,'TargetIDs'),eos ? [256,512] : [256]);
        expect(result.steps.filter(s => s.id === 'train_stop')).toHaveLength(1);
      }
    }
  });
  it('zero request and positive budget with no pair are distinct valid no-rule answers', () => {
    for (const eos of [0,1]) {
      for (const corpus of ['', 'a','abab']) {
        const result = saved({corpus,text:'',merges:0,eos}), questions = exercisesIV39(result);
        expect(questions[2].prompt).toBe(`Current requestedMerges=0, corpusBytes=${corpus.length}. Why is there no first selection?`);
        expect(questions[2].options[1]).toBe('The requested budget is 0, so training never enters a round, even if the corpus has adjacent byte pairs; the target keeps byte IDs plus only explicitly requested EOS');
        expect(questions[2].explanation).toContain(`target tokenCount=${eos}`);
      }
      for (const corpus of ['', 'a']) {
        const questions = exercisesIV39(saved({corpus,text:'',merges:4,eos}));
        expect(questions[2].prompt).toBe(`Current requestedMerges=4, corpusBytes=${corpus.length}, actualMerges=0. Why is there no first selection?`);
        expect(questions[2].options[1]).toBe(`The valid corpus has ${corpus.length} initial byte token(s), fewer than two; no adjacent pair exists, so the positive budget stops early without inventing a rule`);
        expect(questions[2].explanation).toContain('é is one scalar but bytes[195,169]');
        expect(questions[2].explanation).not.toContain('undefined');
      }
    }
  });
});

import { DEFAULT_IV37, deriveIV37 } from '../../../src/parts/p09/model/iv37';
import { DEFAULT_IV38, deriveIV38 } from '../../../src/parts/p09/model/iv38';
import { iv37Controls, iv38Controls } from '../../../src/parts/p09/controls';
import { bpeTextControls, iv39Controls } from '../../../src/parts/p09/bpeControls';

it('IV37/38 default state order and control labels remain intact beside new39 — UNRUN', () => {
  exact(Object.keys(DEFAULT_IV37),['text','eos']); exact(Object.keys(DEFAULT_IV38),['text','vocabLimit','eos']);
  exact(DEFAULT_IV37,{text:'Aé🦊',eos:0}); exact(DEFAULT_IV38,{text:'lower low',vocabLimit:8,eos:0});
  exact(iv37Controls.map(c => [c.key,c.label]),[['eos','Append explicit end-of-sequence (EOS)']]);
  exact(iv38Controls.map(c => [c.key,c.label]),[['vocabLimit','Active prefix of the fixed subword dictionary'],['eos','Append explicit end-of-sequence (EOS)']]);
  exact(Object.values(defined(deriveIV37,DEFAULT_IV37).outputs).slice(0,4),[4,3,7,7]);
  exact(Object.values(defined(deriveIV38,DEFAULT_IV38).outputs).slice(0,4),[9,9,9,3]);
  exact(Object.keys(DEFAULT_IV39),['corpus','text','merges','eos']);
  exact(bpeTextControls,[{key:'corpus',label:'Training corpus'},{key:'text',label:'Input text'}]);
  exact(iv39Controls.map(c => c.key),['merges','eos']);
});
