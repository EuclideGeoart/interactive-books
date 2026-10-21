// Exact integer/discrete assurance source — ALL UNRUN. No fake gradient checks.
import { describe, expect, it } from 'vitest';
import { exercisesIV38 } from '../../../src/parts/p09/IV38Lab';
import fixture from '../../../fixtures/p09/iv38.json';
import { DEFAULT_IV38, deriveIV38 } from '../../../src/parts/p09/model/iv38';
import { SUBWORDS, decodeByteIDs, decodeCharacterIDs, decodeSubwordIDs, greedyIDs } from '../../../src/parts/p09/model/unicode';
import { textTrace, type DefinedTextResult } from '../../../src/parts/p09/model/text';
import { traceFrom } from '../../../src/platform/trace';
import { assure, boundaries, defined, exact, literal, unavailable, values, type State } from './a_support';

describe('IV38 fixed active-prefix longest-match and three real decoders — UNRUN', () => {
  for (const example of fixture.cases) it(`literal and independent complete record: ${example.id}`, () => {
    const state = {...DEFAULT_IV38,...example.patch} as State, result = defined(deriveIV38,state);
    literal(38,state,result,example); assure(38,state,result);
    for (const key of ['characterDecoded','byteDecoded','subwordDecoded']) expect(result.texts[key]).toBe(state.text);
  });
  for (const example of fixture.badPatches) it(`invalid ${JSON.stringify(example.patch)}`, () => {
    const state = {...DEFAULT_IV38,...example.patch} as State;
    unavailable(deriveIV38(state),example.code); assure(38,state,deriveIV38(state));
  });
  it('default decision records reveal both candidates, actual width and unchanged fallback space', () => {
    const result = defined(deriveIV38,DEFAULT_IV38);
    const decisions = result.steps.filter(s => s.id.startsWith('subword_decision_'));
    exact(decisions.map(s => ({inputs:s.inputs,outputs:s.outputs})),[
      {inputs:{byteOffset:0,remaining:9,candidateMatches:2,candidate0ID:384,candidate0Width:3,candidate1ID:385,candidate1Width:5},outputs:{id:385,byteWidth:5,nextByteOffset:5}},
      {inputs:{byteOffset:5,remaining:4,candidateMatches:0},outputs:{id:32,byteWidth:1,nextByteOffset:6}},
      {inputs:{byteOffset:6,remaining:3,candidateMatches:1,candidate0ID:384,candidate0Width:3},outputs:{id:384,byteWidth:3,nextByteOffset:9}},
    ]);
    exact([result.outputs.characterVocabularyItems,result.outputs.byteVocabularyItems,result.outputs.subwordVocabularyItems],[1112065,257,265]);
  });
  it('all 9 prefixes, overlapping low/lower/lowest and a/ab, with both EOS states', () => {
    for (let vocabLimit=0;vocabLimit<=8;vocabLimit++) for (const eos of [0,1]) {
      for (const text of ['lower low','lowest','ab','a','low','er','est','ing','LOW low','猫','é','e\u0301','\ufeff\0','👩‍💻','']) {
        const state = {text,vocabLimit,eos}, result = defined(deriveIV38,state);
        assure(38,state,result);
        expect(result.outputs.activeSubwordEntries).toBe(vocabLimit);
        expect(result.outputs.subwordVocabularyItems).toBe(257+vocabLimit);
        const suffix = eos ? [512] : [];
        if (text === 'lowest') exact(values(result,'SubwordIDs'),[...(vocabLimit === 0 ? [108,111,119,101,115,116] : vocabLimit < 3 ? [384,101,115,116] : [386]),...suffix]);
        if (text === 'ab') exact(values(result,'SubwordIDs'),[...(vocabLimit < 7 ? [97,98] : vocabLimit === 7 ? [390,98] : [391]),...suffix]);
      }
    }
  });
  it('literal vocabulary expansions and ID namespaces have no collisions', () => {
    exact(SUBWORDS.map(v => ({id:v.id,piece:v.label,bytes:[...v.bytes]})),fixture.vocabulary);
    const dictionary = SUBWORDS.map(v => v.id);
    expect(new Set(dictionary).size).toBe(8);
    for (const identifier of dictionary) expect(identifier > 259 && identifier < 512).toBe(true);
    for (let limit=0;limit<=8;limit++) for (const entry of fixture.vocabulary) {
      if (entry.id < 384+limit) expect(decodeSubwordIDs([entry.id],0,limit).decoded).toBe(entry.piece);
      else expect(() => decodeSubwordIDs([entry.id],0,limit)).toThrow();
    }
    // Equal-length competition cannot occur in this fixed dictionary; do not invent a reachable tie.
    for (const entry of fixture.vocabulary) for (const other of fixture.vocabulary) {
      if (entry.id !== other.id) expect(JSON.stringify(entry.bytes)).not.toBe(JSON.stringify(other.bytes));
    }
  });
  it('all namespaces reject wrong IDs, surrogate holes and illegal EOS positions', () => {
    for (const identifier of fixture.invalidCharacterIDs) expect(() => decodeCharacterIDs([identifier] as number[],0)).toThrow();
    for (const identifier of fixture.invalidSubwordIDs) expect(() => decodeSubwordIDs([identifier] as number[],0,8)).toThrow();
    for (const decode of [(ids:number[],eos:number) => decodeCharacterIDs(ids,eos),
                          (ids:number[],eos:number) => decodeByteIDs(ids,eos).decoded,
                          (ids:number[],eos:number) => decodeSubwordIDs(ids,eos,8).decoded]) {
      for (const [ids,eos] of [[[],1],[[512],0],[[512,65],1],[[65,512,512],1]] as [number[],number][]) expect(() => decode(ids,eos)).toThrow();
      expect(decode([],0)).toBe(''); expect(decode([512],1)).toBe('');
      for (const bad of [new Array(1),[true],[NaN],[Infinity],[-1],[1.5],new Int32Array([65])]) expect(() => decode(bad as number[],0)).toThrow();
    }
    expect(decodeCharacterIDs([66559,1115135],0)).toBe('\uffff\u{10ffff}');
    expect(() => decodeCharacterIDs(Array(9).fill(130442),0)).toThrow();
    expect(() => decodeSubwordIDs(Array(6).fill(386),0,8)).toThrow();
  });
  it('UTF8 decoding happens after concatenation: single fallback bytes may be incomplete', () => {
    expect(() => decodeByteIDs([231],0)).toThrow();
    expect(decodeSubwordIDs([231,140,171],0,8).decoded).toBe('猫');
    const result = defined(deriveIV38,{text:'猫',vocabLimit:8,eos:0});
    exact(values(result,'CharacterIDs'),[30507]); exact(values(result,'SubwordIDs'),[231,140,171]);
    exact(result.steps.filter(s => s.id.startsWith('subword_expand_')).map(s => s.outputs.byteWidth),[1,1,1]);
    expect(result.steps.filter(s => s.id.startsWith('subword_decode_'))).toHaveLength(1);
  });
  it('greedy preserves all bytes, longest one-byte dictionary choice beats fallback and invalid inputs fail', () => {
    exact(greedyIDs([97],7,textTrace()),[390]); exact(greedyIDs([97,98],8,textTrace()),[391]);
    exact(greedyIDs([65,32,0,97],8,textTrace()),[65,32,0,390]);
    for (const bad of [new Array(1),[true],[NaN],[Infinity],[-1],[256],[1.5]]) expect(() => greedyIDs(bad as number[],8,textTrace())).toThrow();
    for (const limit of [-1,9,0.5,NaN,Infinity,true]) expect(() => greedyIDs([],limit as number,textTrace())).toThrow();
  });
  it('empty input has no invented data tensors, retaining only the active fixed vocabulary', () => {
    for (const vocabLimit of [0,8]) for (const eos of [0,1]) {
      const state = {text:'',vocabLimit,eos}, result = defined(deriveIV38,state);
      expect(result.tensors.map(t => t.id)).toEqual([
        ...(eos ? ['CharacterIDs','ByteIDs','SubwordIDs'] : []),
        ...fixture.vocabulary.slice(0,vocabLimit).map(v => `Vocab${v.id}Bytes`),
      ]);
      exact([result.outputs.byteCount,result.outputs.characterTokens,result.outputs.byteTokens,result.outputs.subwordTokens],[0,eos,eos,eos]);
      expect(result.steps).toHaveLength(eos ? 8 : 2);
    }
  });
  it('maximum-size traces remain bounded and deep snapshots detach numeric arrays AND strings', () => {
    for (const text of ['a'.repeat(32),'🦊'.repeat(8),'👩‍💻👩‍💻0123456789']) for (const vocabLimit of [0,8]) {
      const state = {text,vocabLimit,eos:1}, mutable = defined(deriveIV38,state);
      const saved = traceFrom(mutable) as DefinedTextResult, json = JSON.stringify(saved);
      expect(saved.steps.length).toBeLessThanOrEqual(296);
      expect(saved).not.toBe(mutable); expect(Object.isFrozen(saved.texts)).toBe(true);
      expect(Object.isFrozen(saved.tensors[0].values)).toBe(true);
      mutable.texts.input = 'changed'; (mutable.texts.byteLabels as string[])[0] = 'changed'; mutable.tensors[0].values[0] = 999;
      expect(JSON.stringify(saved)).toBe(json); expect(saved.texts.input).toBe(text);
    }
  });
  it('all inactive fields and malformed state boundaries are validated before text semantics', () => {
    boundaries(DEFAULT_IV38,deriveIV38);
    unavailable(deriveIV38({text:'a'.repeat(33),vocabLimit:NaN,eos:0}),'NONFINITE');
    unavailable(deriveIV38({text:'\ud800',vocabLimit:0,eos:2}),'INVALID_INPUT');
    unavailable(deriveIV38({text:7,vocabLimit:NaN,eos:NaN}),'INVALID_INPUT');
    expect(defined(deriveIV38,{text:'\ufeff',vocabLimit:0,eos:0}).texts.subwordDecoded).toBe('\ufeff');
  });
});

describe('IV38 actual five authored answers and live empty/EOS branches — UNRUN', () => {
  it('checks every actual correct option, ID, fixed prompt and explanatory feedback', () => {
    const questions = exercisesIV38(defined(deriveIV38,DEFAULT_IV38));
    exact(questions.map(q => q.id),['three-streams','longest-reset','live-subword-choice','vocabulary-prefix','unicode-fallback']);
    exact(questions.map(q => q.answer),[0,2,1,0,2]);
    exact(questions.map(q => q.prompt),[
      'What is compared by the three streams in this lab?',
      'For lower low, all eight subwords active and EOS off, which greedy ID sequence is produced?',
      'Saved subword_decision_0 starts at byteOffset=0 with candidateMatches=2. Which current choice and mechanism are correct?',
      'Keep lower low fixed with EOS off. Set vocabLimit from 8 to 1. What happens?',
      'With the fixed ASCII dictionary and EOS off, how is 猫 represented by the three schemes?',
    ]);
    exact(questions.map(q => q.options[q.answer]),[
      'Three actual ID sequences for the same exact text, each decoded independently with its own declared vocabulary',
      '[385,32,384]: choose lower, preserve the space byte, then choose low',
      '385, width 5: use the longest active matching expansion (lower ID on equal length), or one-byte fallback if none matches',
      '[384,101,114,32,384], five tokens: only low remains active, so e and r fall back to bytes',
      '1/3/3 tokens: one scalar, bytes [231,140,171], and three unmatched-byte fallback IDs',
    ]);
    for (const q of questions) { expect(new Set(q.options).size).toBe(3); expect(q.explanation.length).toBeGreaterThan(80); }
  });
  it('live question follows actual longest/fallback choices, with empty and EOS branches', () => {
    const cases = [
      {text:'lower low',vocabLimit:8,matches:2,id:385,width:5},
      {text:'lowest',vocabLimit:2,matches:1,id:384,width:3},
      {text:'ab',vocabLimit:8,matches:2,id:391,width:2},
      {text:'猫',vocabLimit:8,matches:0,id:231,width:1},
      {text:'\0',vocabLimit:0,matches:0,id:0,width:1},
    ];
    for (const eos of [0,1]) {
      for (const c of cases) {
        const questions = exercisesIV38(defined(deriveIV38,{text:c.text,vocabLimit:c.vocabLimit,eos}));
        expect(questions).toHaveLength(5); exact(questions.map(q => q.answer),[0,2,1,0,2]);
        expect(questions[2].prompt).toBe(`Saved subword_decision_0 starts at byteOffset=0 with candidateMatches=${c.matches}. Which current choice and mechanism are correct?`);
        expect(questions[2].options[1]).toBe(`${c.id}, width ${c.width}: use the longest active matching expansion (lower ID on equal length), or one-byte fallback if none matches`);
      }
      const questions = exercisesIV38(defined(deriveIV38,{text:'',vocabLimit:8,eos}));
      expect(questions).toHaveLength(5); exact(questions.map(q => q.answer),[0,2,1,0,2]);
      expect(questions[2].prompt).toBe(`Current byteCount=0 and subwordTokens=${eos}. Why is there no subword_decision_0?`);
      expect(questions[2].options[1]).toBe(`There are 0 source bytes to consume; ${eos} total token(s) arise only from explicit EOS, without a greedy content decision`);
      expect(questions[2].explanation).not.toContain('undefined');
    }
  });
});
