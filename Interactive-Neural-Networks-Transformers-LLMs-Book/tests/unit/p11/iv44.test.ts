// SOURCE ONLY — no test/import/oracle/runtime validation has been executed.
import { describe, expect, it } from 'vitest';
import fixture from '../../../fixtures/p11/iv44.json';
import { DEFAULT_IV44, deriveIV44 } from '../../../src/parts/p11/model/iv44';
import { inferencePrompt, inferenceState } from '../../../src/parts/p11/model/inference';
import { inferenceControls } from '../../../src/parts/p11/a_controls';
import { exercisesIV44 } from '../../../src/parts/p11/IV44Lab';
import type { DefinedTextResult } from '../../../src/parts/p09/model/text';
import { boundaries, defined, exact, immutable, schema, step, unavailable, values, type State } from './a_support';

const record=(state:State)=>defined(deriveIV44(state)) as DefinedTextResult;
function promptFault(text:unknown,merges:unknown,code:string):void {
  try { inferencePrompt(text as string,merges as number); throw new Error('Invalid prompt accepted'); }
  catch(error) { expect(error).toHaveProperty('code',code); }
}
describe('IV44 uncached prefill/one observed ID — SOURCE ONLY, UNRUN',()=>{
  it('keeps the complete 28-field state and controls in validation order',()=>{
    exact(DEFAULT_IV44,fixture.defaultState);
    exact(Object.keys(DEFAULT_IV44),['text',...inferenceControls.map(control=>control.key)]);
    expect(Object.keys(DEFAULT_IV44).length).toBe(28);
    exact(inferenceControls.at(-1)!.choices!.map(choice=>choice.value),[97,98,512,256,257]);
    expect(inferenceControls.at(-1)!.choices![3].label).toContain('requires merges1 or2');
    expect(inferenceControls.at(-1)!.choices![4].label).toContain('requires merges2');
    const checked=inferenceState(DEFAULT_IV44); checked.numeric.e00=-2;
    expect(DEFAULT_IV44.e00).toBe(1); expect(record(DEFAULT_IV44).texts.decoded).toBe('aba');
  });
  for (const sample of fixture.cases) it(`literal case ${sample.id}`,()=>{
    const state={...DEFAULT_IV44,...sample.patch} as State, result=record(state), o=result.outputs;
    schema(44,result); exact(values(result,'PromptIDs'),sample.promptIDs); exact(values(result,'ResultIDs'),sample.resultIDs);
    expect(result.texts.decoded).toBe(sample.decoded); exact(values(result,'ResultBytes'),[...sample.decoded].map(character=>character.charCodeAt(0)));
    exact([o.promptTokens,o.classCount,o.stoppedEOS],[sample.N,sample.V,sample.stoppedEOS]);
    exact([o.newTokensConsumed,o.prefillWorkTokens,o.decodeWorkTokens],[1-sample.stoppedEOS,sample.N,sample.stoppedEOS ? 0 : sample.N+1]);
    exact([o.prefillScoreCells,o.decodeScoreCells],[sample.N**2,sample.stoppedEOS ? 0 : (sample.N+1)**2]);
    exact([o.cacheUsed,o.cacheEntries,o.newPosition,o.logicalResultTokenCount],[0,0,sample.N,sample.N+1]);
    exact(values(result,'PrefillPositions'),Array.from({length:sample.N},(_,i)=>i));
    if (!sample.stoppedEOS) exact(values(result,'DecodePositions'),Array.from({length:sample.N+1},(_,i)=>i));
    if ('stepCount' in sample) { expect(result.steps.length).toBe(sample.stepCount); expect(result.tensors.length).toBe(sample.tensorCount); }
    if ('decodeY' in sample) exact(values(result,'DecodeY'),sample.decodeY);
    if ('decodeLogits' in sample) exact(values(result,'DecodeLogits'),sample.decodeLogits);
    if ('prefillNextID' in sample) expect(o.prefillNextID).toBe(sample.prefillNextID);
    if ('decodeNextID' in sample) expect(o.decodeNextID).toBe(sample.decodeNextID);
    if ('resultByteCount' in sample) expect(o.resultByteCount).toBe(sample.resultByteCount);
  });
  for (const sample of fixture.badPatches) it(`rejects ${sample.id}`,()=>unavailable(deriveIV44({...DEFAULT_IV44,...sample.patch} as State),sample.code));
  it('checks every raw field, descriptor and inactive parameter before EOS/text semantics',()=>{
    boundaries(DEFAULT_IV44,deriveIV44);
    for (const key of Object.keys(DEFAULT_IV44).filter(key=>/^[eub]/.test(key))) {
      const limit=key[0]==='b' ? 4 : 2;
      for (const value of [-limit-0.25,limit+0.25]) unavailable(deriveIV44({...DEFAULT_IV44,[key]:value,nextID:512}),'INVALID_INPUT');
      for (const value of [-limit,limit]) expect(deriveIV44({...DEFAULT_IV44,[key]:value,nextID:512}).status).toBe('defined');
    }
    unavailable(deriveIV44({...DEFAULT_IV44,text:'\ud800',b4:NaN,nextID:512}),'NONFINITE');
    unavailable(deriveIV44({...DEFAULT_IV44,text:'',e00:3,nextID:NaN}),'INVALID_INPUT');
    unavailable(deriveIV44({...DEFAULT_IV44,text:'aaaaaa\ud800',nextID:NaN}),'NONFINITE');
  });
  for (const sample of fixture.directPromptBadCases) it(`direct prompt boundary ${sample.text}/${sample.merges}`,()=>promptFault(sample.text,sample.merges,sample.code));
  it('direct prompt validates text type, numeric budget, Unicode, bytes, alphabet, empty and actual context in order',()=>{
    for (const [text,merges,code] of [[null,NaN,'INVALID_INPUT'],['\ud800',NaN,'NONFINITE'],['a'.repeat(7),NaN,'NONFINITE'],['',0,'UNAVAILABLE'],['ab',true,'NONFINITE'],['🦊🦊',0,'UNSUPPORTED_SIZE'],['aba',0,'UNSUPPORTED_SIZE']] as const) promptFault(text,merges,code);
    const compressed=inferencePrompt('ababab',2);
    exact(compressed.ids,[257,256]); expect(compressed.result.outputs.byteBound).toBe(24);
    expect(compressed.result.steps.find(item=>item.id==='setup')!.inputs.requestedMerges).toBe(2);
    expect(compressed.result.steps.find(item=>item.id==='setup')!.outputs.mergeBound).toBe(4);
    expect(Object.isFrozen(compressed.ids)).toBe(true); expect(Object.isFrozen(compressed.rules[0].bytes)).toBe(true);
  });
  it('retains fixed IDs rather than re-tokenizing their decoded characters',()=>{
    const result=record({...DEFAULT_IV44,merges:2,nextID:256});
    exact(values(result,'ResultIDs'),[256,256]); exact(inferencePrompt(result.texts.decoded as string,2).ids,[257]);
    exact(values(result,'DecodeInputIDs'),[256,256]); exact(values(result,'DecodeInputRows'),[3,3]);
    expect(result.texts.decoded).toBe('abab');
  });
  it('keeps unused and future edits out of prior dependent values, while retaining raw metadata',()=>{
    const base=record(DEFAULT_IV44);
    for (const patch of [{e20:2,e21:-2},{e30:-1,e31:1,e40:-2,e41:2},{u03:2,u04:-2,u13:-1,u14:1,b3:4,b4:-4}]) {
      const edited=record({...DEFAULT_IV44,...patch});
      for (const phase of ['Prefill','Decode']) for (const id of ['InputIDs','InputRows','X','LN1','AttentionOutput','R1','LN2','F','Y','Logits','P','NextIDs']) exact(values(edited,phase+id),values(base,phase+id));
      expect(JSON.stringify(step(edited,'setup').inputs)).not.toBe(JSON.stringify(step(base,'setup').inputs));
    }
    const future=record({...DEFAULT_IV44,nextID:98});
    for (const id of ['InputIDs','X','Y','Logits','P','RoPEAngles']) exact(values(future,'Prefill'+id),values(base,'Prefill'+id));
    expect(values(future,'DecodeInputIDs').at(-1)).toBe(98);
  });
  it('deep-detaches and freezes all snapshots without array aliases',()=>immutable(DEFAULT_IV44,deriveIV44));
  it('binds all five actual exercises and both live EOS branches',()=>{
    const ids=['prefill-meaning','live-novel-versus-work','live-position-and-score-cells','external-choice-and-causality','fixed-token-boundary-transfer'];
    for (const patch of [{},{nextID:512},{merges:2,nextID:256}]) {
      const result=record({...DEFAULT_IV44,...patch}), questions=exercisesIV44(result);
      exact(questions.map(question=>question.id),ids); exact(questions.map(question=>question.answer),[0,2,1,0,1]);
      for (const question of questions) { expect(question.options.length).toBe(3); expect(question.prompt.length).toBeGreaterThan(20); expect(question.explanation.length).toBeGreaterThan(50); expect(question.options.every(option=>option.length>0)).toBe(true); }
      expect(questions[1].options[2]).toContain(`decodeWorkTokens=${result.outputs.decodeWorkTokens}`);
      expect(questions[2].options[1]).toContain(`0..${result.outputs.promptTokens-1}`);
      expect(questions[3].prompt).toContain(`public ID${result.outputs.prefillNextID}`);
      if (result.outputs.stoppedEOS) {
        expect(questions[1].options[2]).toContain('without a second call'); expect(questions[2].options[1]).toContain('no decode positions'); expect(questions[3].options[0]).toContain('no decode prediction');
      } else {
        expect(questions[1].options[2]).toContain('full extended-prefix'); expect(questions[2].options[1]).toContain(`decode positions0..${result.outputs.newPosition}`); expect(questions[3].options[0]).toContain(`maxima ${result.outputs.prefixYMaxDiff}, ${result.outputs.prefixLogitsMaxDiff}, ${result.outputs.prefixPMaxDiff}`);
      }
      expect(questions[4].options[1]).toContain('[256,256]');
    }
  });
});
