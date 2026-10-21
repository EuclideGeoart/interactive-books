// Exact integer/discrete V1/V2/V4 source — ALL UNRUN. V3 derivatives are N/A.
import { describe, expect, it } from 'vitest';
import { exercisesIV37 } from '../../../src/parts/p09/IV37Lab';
import fixture from '../../../fixtures/p09/iv37.json';
import { DEFAULT_IV37, deriveIV37 } from '../../../src/parts/p09/model/iv37';
import { decodeByteIDs, integerArray, utf8Decode, utf8Encode } from '../../../src/parts/p09/model/unicode';
import { assure, boundaries, defined, exact, literal, unavailable, values, type State } from './a_support';

const nativeDecode = (bytes: number[]) => new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(new Uint8Array(bytes));

describe('IV37 Unicode -> actual bytes -> IDs -> actual reconstruction — UNRUN', () => {
  for (const example of fixture.cases) it(`literal and independent full record: ${example.id}`, () => {
    const state = {...DEFAULT_IV37,...example.patch} as State, result = defined(deriveIV37,state);
    literal(37,state,result,example); assure(37,state,result);
    exact(values(result,'Bytes'),Array.from(new TextEncoder().encode(state.text as string)));
    expect(nativeDecode(values(result,'Bytes'))).toBe(state.text);
  });
  for (const example of fixture.badPatches) it(`invalid ${JSON.stringify(example.patch)}`, () => {
    const state = {...DEFAULT_IV37,...example.patch} as State;
    unavailable(deriveIV37(state),example.code); assure(37,state,deriveIV37(state));
  });
  it('hand anchors source and reverse groups rather than only checking roundtrip', () => {
    const result = defined(deriveIV37,DEFAULT_IV37);
    exact(result.steps.find(s => s.id === 'source_scalar_2')!.inputs,
      {scalarIndex:2,utf16Offset:2,utf16Width:2,codePoint:129418,unit0:55358,unit1:56714});
    exact(result.steps.find(s => s.id === 'source_scalar_2')!.outputs,
      {byteOffset:3,byteWidth:4,payload0:0,payload1:31,payload2:38,payload3:10,byte0:240,byte1:159,byte2:166,byte3:138});
    exact(result.steps.find(s => s.id === 'byte_decode_2')!.outputs,
      {payload0:0,accumulator0:0,payload1:31,accumulator1:31,payload2:38,accumulator2:2022,payload3:10,accumulator3:129418,codePoint:129418,utf16Width:2,unit0:55358,unit1:56714});
    exact(values(result,'DecodedBytes'),[65,195,169,240,159,166,138]);
  });
  it('all 1/2/3/4-byte transition and surrogate-gap anchors match strict native codecs', () => {
    for (const cp of [0,1,31,32,65,127,128,233,2047,2048,55295,57344,65279,65535,65536,129418,1114111]) {
      const text = String.fromCodePoint(cp), encoded = utf8Encode(text);
      exact(encoded.bytes,Array.from(new TextEncoder().encode(text)));
      expect(utf8Decode(encoded.bytes)).toBe(text); expect(nativeDecode(encoded.bytes)).toBe(text);
      for (const eos of [0,1]) { const state = {text,eos}; assure(37,state,deriveIV37(state)); }
    }
  });
  it('NFC and combining sequences remain different; BOM/NUL are retained in raw strings', () => {
    const composed = defined(deriveIV37,{text:'é',eos:0}), decomposed = defined(deriveIV37,{text:'e\u0301',eos:0});
    exact(values(composed,'Bytes'),[195,169]); exact(values(decomposed,'Bytes'),[101,204,129]);
    expect(composed.texts.decoded).not.toBe(decomposed.texts.decoded);
    const text = '\ufeff\0 A ', result = defined(deriveIV37,{text,eos:1});
    expect(result.texts.input).toBe(text); expect(result.texts.decoded).toBe(text);
    expect(nativeDecode(values(result,'Bytes'))).toBe(text);
  });
  it('empty streams have exact zero counts, no fake tensors, and optional EOS only', () => {
    for (const eos of [0,1]) {
      const result = defined(deriveIV37,{text:'',eos});
      expect(result.tensors.map(t => t.id)).toEqual(eos ? ['TokenIDs'] : []);
      exact(values(result,'TokenIDs'),eos ? [512] : []);
      expect(result.steps.map(s => s.id)).toEqual(eos ? ['setup','byte_eos','byte_strip_eos','roundtrip'] : ['setup','roundtrip']);
      expect(result.texts.decoded).toBe(''); expect(result.outputs.tokenCount).toBe(eos);
    }
  });
  it('all malformed, overlong, truncated, surrogate and excessive scalar vectors fail strictly', () => {
    for (const bytes of fixture.malformedBytes) expect(() => utf8Decode(bytes as unknown as number[])).toThrow();
    for (const bytes of fixture.malformedBytes.filter(row => row.every(v => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 255))) {
      expect(() => nativeDecode(bytes as number[])).toThrow();
    }
  });
  it('byte helpers reject nonarrays, holes, inherited slots, bools, nonfinite and out-of-range values', () => {
    const sparse = new Array(1), inherited = new Array(1); Object.setPrototypeOf(inherited,{0:65});
    for (const bad of [undefined,null,{},new Uint8Array([65]),sparse,inherited,[true],[NaN],[Infinity],[-1],[256],[1.5]]) {
      expect(() => integerArray(bad as number[],255,32,'bytes')).toThrow();
      expect(() => utf8Decode(bad as number[])).toThrow();
      expect(() => decodeByteIDs(bad as number[],0)).toThrow();
    }
    expect(() => integerArray([],255,32,'empty')).not.toThrow();
    expect(utf8Decode([])).toBe(''); expect(decodeByteIDs([],0).decoded).toBe('');
    expect(() => utf8Decode(Array(33).fill(65))).toThrow();
    expect(() => decodeByteIDs(Array(34).fill(65),0)).toThrow();
  });
  it('wrong namespace and every EOS position fail; literal <eos> never becomes the reserved ID', () => {
    for (const {ids,eos} of fixture.invalidByteIDs) expect(() => decodeByteIDs(ids as number[],eos)).toThrow();
    for (const eos of [0,1]) {
      const result = defined(deriveIV37,{text:'<eos>',eos});
      exact(values(result,'TokenIDs'),eos ? [60,101,111,115,62,512] : [60,101,111,115,62]);
      expect(result.texts.decoded).toBe('<eos>');
    }
  });
  it('every state field is own, typed and validated; text/numeric errors precede size semantics', () => {
    boundaries(DEFAULT_IV37,deriveIV37);
    unavailable(deriveIV37({text:'a'.repeat(33)+'\ud800',eos:0}),'UNSUPPORTED_SIZE');
    unavailable(deriveIV37({text:'🦊'.repeat(9)+'\ud800',eos:0}),'INVALID_INPUT');
    unavailable(deriveIV37({text:'a'.repeat(33),eos:NaN}),'NONFINITE');
    unavailable(deriveIV37({text:7,eos:NaN}),'INVALID_INPUT');
    expect(defined(deriveIV37,{text:'a'.repeat(32),eos:1}).outputs.tokenCount).toBe(33);
  });
});

describe('IV37 actual five authored answers and live empty/EOS branches — UNRUN', () => {
  it('checks all five actual correct options, IDs, fixed prompts and corrective explanations', () => {
    const questions = exercisesIV37(defined(deriveIV37,DEFAULT_IV37));
    exact(questions.map(q => q.id),['scalar-versus-grapheme','utf8-e-233','live-byte-id','explicit-eos','normalization-counterexample']);
    exact(questions.map(q => q.answer),[0,2,1,0,2]);
    exact(questions.map(q => q.prompt),[
      'What does this lab mean by a Unicode scalar?',
      'Scalar é is 233=3×64+41. Which actual UTF-8 bytes encode it?',
      'Saved byte_token_0 has byte=65. Which ID and mechanism apply to this current first source byte?',
      'Keep a valid text input fixed and switch EOS from off to on. What changes?',
      'Compare precomposed é with e followed by a combining acute accent. What does exact preservation require?',
    ]);
    exact(questions.map(q => q.options[q.answer]),[
      'A legal code point, excluding surrogates; one perceived character can contain several scalars',
      '[195,169]: combine lead prefix 192 with payload 3 and continuation prefix 128 with payload 41',
      '65: look up the declared byte vocabulary, where ID equals the byte value',
      'Token count increases by 1 because ID 512 is appended; decoded text and source bytes stay identical',
      'Keep [195,169] distinct from [101,204,129], because the lab does not normalize Unicode',
    ]);
    for (const q of questions) { expect(new Set(q.options).size).toBe(3); expect(q.explanation.length).toBeGreaterThan(80); }
  });
  it('the live question retains five meaningful questions for empty, NUL, Unicode and explicit EOS', () => {
    for (const eos of [0,1]) for (const [text,first] of [['',null],['\0',0],['é',195],['🦊',240]] as const) {
      const questions = exercisesIV37(defined(deriveIV37,{text,eos}));
      expect(questions).toHaveLength(5); exact(questions.map(q => q.answer),[0,2,1,0,2]);
      const live = questions[2];
      expect(live.prompt).toBe(first === null ? `Current input has byteCount=0 and tokenCount=${eos}. What happened to the first source-byte token?` : `Saved byte_token_0 has byte=${first}. Which ID and mechanism apply to this current first source byte?`);
      expect(live.options[1]).toBe(first === null ? `No source-byte token: byteCount is 0; the ${eos} total token(s) come only from the explicit EOS setting` : `${first}: look up the declared byte vocabulary, where ID equals the byte value`);
      expect(live.explanation).not.toContain('undefined');
    }
  });
});
