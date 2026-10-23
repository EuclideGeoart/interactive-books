// SOURCE ONLY — actual model/quiz calls and all assertions UNRUN.
import { expect, it } from 'vitest';
import { DEFAULT_IV64, deriveIV64 } from '../../../src/parts/p15/model/iv64';
import { exercisesIV64, iv64Controls } from '../../../src/parts/p15/IV64Lab';
function questions(changes: Record<string, number> = {}) {
  const result=deriveIV64({...DEFAULT_IV64,...changes});
  if(result.status!=='defined')throw Error(result.reason);
  return {result,questions:exercisesIV64(result)};
}
it('binds five corrective questions to the manual worksheets and all eleven real controls — UNRUN',()=>{
  const {questions:quiz}=questions();
  expect(quiz.map(question=>question.id)).toEqual(['iv64-counts-versus-time','iv64-dense-allowed-shape',
    'iv64-batch-shared-weights','iv64-g3-d2-selection','iv64-current-whole-planner']);
  expect(quiz.map(question=>question.answer)).toEqual([0,1,2,0,1]);
  expect(quiz[1].options[1]).toContain('36 / 24');expect(quiz[1].options[1]).toContain('[1,2,3,3]');
  expect(quiz[2].options[2]).toContain('512 bytes');expect(quiz[2].options[2]).toContain('3136 MACs');
  expect(quiz[3].options[0]).toContain('D=2');expect(quiz[3].explanation).toContain('adding352 MACs');
  expect(iv64Controls.map(control=>control.key)).toEqual(Object.keys(DEFAULT_IV64));
  expect(iv64Controls.slice(0,9).every(control=>control.step===1&&!control.choices)).toBe(true);
  expect(iv64Controls.slice(9).map(control=>control.choices?.map(choice=>choice.value))).toEqual([[8,16,32],[8,16,32]]);
  for(const [index,question] of quiz.entries()){expect(new Set(question.options).size).toBe(3);expect(question.explanation).toContain(index===4?'complete current saved numbers':'correct');}
});
it('uses actual whole saved D0/shared/unshared cache evidence, including the one-head endpoint — UNRUN',()=>{
  for(const [changes,key] of [[{D:0},0],[{D:-0,Hkv:2},0],[{M:8,Hq:4,Hkv:2},1],[{Hkv:2},2],[{Hq:1,Hkv:1},2]] as const){
    const {result,questions:quiz}=questions(changes);
    expect(quiz[4].answer).toBe(key);
    expect(quiz[4].prompt).toContain(`finalCacheBytes=${result.outputs.finalCacheBytes}`);
    expect(quiz[4].prompt).toContain(`totalMAC=${result.outputs.totalMAC}`);
    expect(quiz[4].prompt).toContain(result.texts.appendAbsence as string);
    expect(quiz[4].explanation).toContain('not default constants or selected-frame outputs');
    expect(quiz.slice(0,4).map(question=>question.answer)).toEqual([0,1,2,0]);
  }
});
it('reports edited upper-case whole numbers rather than retaining default cache/time premises — UNRUN',()=>{
  const {questions:quiz}=questions({B:4,L:4,T:16,D:8,M:16,Hq:4,Hkv:4,F:32,V:32,weightBits:32,kvBits:32});
  expect(quiz[4].answer).toBe(2);expect(quiz[4].prompt).toContain('finalCacheBytes=49152');
  expect(quiz[4].prompt).toContain('totalMAC=1050624');expect(quiz[4].explanation).toContain('None of these branches measures latency');
  expect(quiz[0].explanation).toContain('NOT_MEASURED');
});
