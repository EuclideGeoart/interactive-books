// SOURCE ONLY — all imports, tests and numerical operations remain UNRUN.
import { describe, expect, it } from 'vitest';
import fixture from '../../../fixtures/p12/iv49.json';
import { DEFAULT_IV49, deriveIV49 } from '../../../src/parts/p12/model/iv49';
import { exercisesIV49 } from "../../../src/parts/p12/IV49Lab";
import { cacheCompareControls } from "../../../src/parts/p12/a_controls";
import { appendCached, prefillCache } from '../../../src/parts/p12/model/cache';
import { inferencePrompt } from '../../../src/parts/p11/model/inference';
import { tinyTrace, TINY_NUMERIC_DEFAULTS } from '../../../src/parts/p10/model/tiny';
import { boundaries, copies, defined, exact, immutable, step, tsFull, unavailable, values } from './a_support';

const record=(state:any=DEFAULT_IV49)=>defined(deriveIV49(state));
describe('IV49 real cached/full append and logical EOS — SOURCE ONLY, UNRUN',()=>{
  it('keeps the exact 28-field full replacement state without unused generation controls',()=>{
    exact(DEFAULT_IV49,fixture.defaultState);exact(Object.keys(DEFAULT_IV49),['text',...Object.keys(TINY_NUMERIC_DEFAULTS),'nextID']);expect(Object.keys(DEFAULT_IV49).length).toBe(28);
    boundaries(DEFAULT_IV49,deriveIV49);
  });
  for(const c of fixture.cases)it(`handwritten case ${c.id}`,()=>{
    const state={...DEFAULT_IV49,...c.patch},r=record(state);copies(49,r);tsFull(r,state,c.promptIDs,'prefill');
    if(!c.stoppedEOS)tsFull(r,state,c.resultIDs,'uncached');
    exact(values(r,'PromptIDs'),c.promptIDs);exact(values(r,'ResultIDs'),c.resultIDs);exact(r.texts.decoded,c.decoded);exact(r.outputs.classCount,c.V);exact(r.outputs.stoppedEOS,c.stoppedEOS);
    exact(['actualHarnessRows','cachedNewQueryRows','fullNewQueryRows','cachedScoreCells','fullScoreCells','cacheEntries'].map(k=>r.outputs[k]),c.work);
    if('retokenizedIDs' in c){exact(inferencePrompt(c.decoded,state.merges).ids,c.retokenizedIDs);expect(c.resultIDs).not.toEqual(c.retokenizedIDs);}
  });
  for(const c of fixture.badPatches)it(`strict invalid case ${c.id}`,()=>unavailable(deriveIV49({...DEFAULT_IV49,...c.patch} as any),c.code));
  it('pins complete default, EOS and attainable maximum frame/tensor counts',()=>{
    for(const [state,frames,tensors] of [[DEFAULT_IV49,375,236],[{...DEFAULT_IV49,nextID:512},141,82],[{...DEFAULT_IV49,text:'ababab',merges:2,nextID:257},442,255],[{...DEFAULT_IV49,text:'ababab',merges:2,nextID:512},181,101]] as const){const r=record(state);copies(49,r);expect(r.steps.length).toBe(frames);expect(r.tensors.length).toBe(tensors);}
  });
  it('shares exactly one actual prefill and computes independent actual new-row/full paths',()=>{
    const r=record(),N=r.outputs.promptTokens;copies(49,r);
    expect(r.steps.filter(s=>s.id==='prefill_capture').length).toBe(1);expect(r.steps.filter(s=>s.id==='cached_input_0').length).toBe(1);
    exact(r.steps.filter(s=>/^uncached_input_/.test(s.id)).map(s=>s.inputs.inputID),[97,98,97]);
    exact(values(r,'cached_InputIDs'),[97]);exact(values(r,'cached_AbsoluteQueryPosition'),[2]);exact(values(r,'cached_AfterPositions'),[0,1,2]);
    exact([r.outputs.prefillQueryRows,r.outputs.cachedNewQueryRows,r.outputs.fullNewQueryRows,r.outputs.actualHarnessRows],[N,1,N+1,2*N+2]);
    expect(r.outputs.actualHarnessRows).not.toBe(r.outputs.coldCachedRows+r.outputs.coldFullRows);
    exact([r.outputs.prefillScoreCells,r.outputs.cachedScoreCells,r.outputs.fullScoreCells,r.outputs.actualHarnessScoreCells],[4,3,9,16]);
    exact(values(r,'cached_Logits'),values(r,'uncached_Logits').slice(2*r.outputs.classCount));
    exact(values(r,'cached_ChoiceP'),values(r,'uncached_P').slice(2*r.outputs.classCount));
  });
  it('outer EOS retains logical ID and decoder evidence with no append/copy/comparison work',()=>{
    for(const patch of [{nextID:512},{text:'ababab',merges:2,nextID:512}]){
      const r=record({...DEFAULT_IV49,...patch});copies(49,r);exact(values(r,'ResultIDs').at(-1),512);
      exact(values(r,'ResultBytes'),Array.from(r.texts.decoded as string,c=>c.charCodeAt(0)));
      expect(r.steps.some(s=>s.id.startsWith('cached_')||s.id.startsWith('uncached_')||s.id.startsWith('compare_'))).toBe(false);
      exact(step(r,'append_decision').outputs.stoppedEOS,1);exact(step(r,'append_decision').outputs.decodeExecuted,0);
      expect(r.tensors.every(t=>t.shape.every(n=>n>0))).toBe(true);
    }
  });
  it('numeric EOS is a genuine observed row when used through the helper',()=>{
    const p={...TINY_NUMERIC_DEFAULTS},pre=prefillCache(p,[97,98],tinyTrace()),trace=tinyTrace(),saved=appendCached(p,[97,98],pre.cache,512,trace,'numericEOS');
    exact(saved.cache.ids,[97,98,512]);exact(saved.position,2);exact(values(saved,'numericEOS_InputRows'),[2]);exact(values(saved,'numericEOS_X'),[0,0]);
    expect(trace.steps.some(s=>s.id==='numericEOS_input_0')).toBe(true);expect(trace.steps.length).toBe(57);expect(saved.tensors.length).toBe(67);
    exact(values(saved,'numericEOS_Attentionallowed'),[true,true,true]);
  });
  it('external observed ID never gets replaced by the prefill argmax or retokenization',()=>{
    const r=record({...DEFAULT_IV49,nextID:98});exact(values(r,'ResultIDs'),[97,98,98]);exact(values(r,'cached_InputIDs'),[98]);expect(r.texts.nextIDSource).toContain('External observed input');
    const merged=record({...DEFAULT_IV49,merges:2,nextID:256});exact(values(merged,'ResultIDs'),[256,256]);exact(values(merged,'uncached_InputIDs'),[256,256]);expect(merged.texts.decoded).toBe('abab');exact(inferencePrompt('abab',2).ids,[257]);
  });
  it('validates numeric fields and stopping ID before Unicode/domain semantics',()=>{
    for(const [patch,code] of [[{text:[],b4:NaN,nextID:NaN},'INVALID_INPUT'],[{text:'\ud800',e40:3,nextID:NaN},'INVALID_INPUT'],[{text:'\ud800',b4:NaN,nextID:512},'NONFINITE'],[{text:'\ud800',nextID:NaN},'NONFINITE'],[{text:'',nextID:256},'INVALID_INPUT'],[{text:'aaaaaa\ud800',nextID:512},'UNSUPPORTED_SIZE'],[{text:'\ud800',nextID:512},'INVALID_INPUT'],[{text:'éééé',nextID:512},'UNSUPPORTED_SIZE'],[{text:'ééé',nextID:512},'UNAVAILABLE'],[{text:'',nextID:512},'UNAVAILABLE']] as const)unavailable(deriveIV49({...DEFAULT_IV49,...patch} as any),code);
  });
  it('retains local-query/absolute-position, active vocabulary and tensor shape distinctions',()=>{
    const r=record();copies(49,r);exact(values(r,'cached_ChoiceClassIDs'),[97,98,512]);exact(values(r,'cached_AbsoluteQueryPosition'),[2]);exact(values(r,'cached_RoPEAngles'),[2]);
    const mask=r.tensors.find(t=>t.id==='cached_Attentionallowed')!;exact(mask.shape,[1,1,1,3]);exact(mask.axes,['B','H','Query','Key']);expect(mask.dtype).toBe('bool');
    exact(r.tensors.find(t=>t.id==='cached_Logits')!.shape,[1,3]);exact(r.tensors.find(t=>t.id==='cached_ChoiceP')!.shape,[3]);
    for(const id of ['cached_AfterKeys','cached_AfterValues'])exact(r.tensors.find(t=>t.id===id)!.shape,[1,1,3,2]);
    exact(values(r,'cached_AfterValues').slice(-2),values(r,'cached_ProjectionVHeads'));
  });
  it('keeps exact lowest compact ties without using lowest public ID',()=>{
    const r=record({...DEFAULT_IV49,merges:2,e00:0,e01:0,u00:0,u11:0,b0:-1,b1:-1,b2:1,b3:1,b4:-1});copies(49,r);
    exact(r.outputs.cachedNextRow,2);exact(r.outputs.cachedNextID,512);exact(r.outputs.fullNextID,512);
    const zero=record({...DEFAULT_IV49,text:'a',e00:0,e01:0});exact(values(zero,'prefill_Logits'),[0,0,0]);exact(zero.outputs.prefillNextID,97);
  });
  it('future observed edits leave the saved prefill and its evidence unchanged',()=>{
    const a=record(),b=record({...DEFAULT_IV49,nextID:98});
    exact(a.steps.filter(s=>s.id.startsWith('prefill_')),b.steps.filter(s=>s.id.startsWith('prefill_')));exact(a.tensors.filter(t=>t.id.startsWith('prefill_')),b.tensors.filter(t=>t.id.startsWith('prefill_')));
    expect(values(a,'ResultIDs')).not.toEqual(values(b,'ResultIDs'));
  });
  it('detaches and deeply freezes every actual branch',()=>{immutable(DEFAULT_IV49,deriveIV49);immutable({...DEFAULT_IV49,nextID:512},deriveIV49);});
});

describe('IV49 all five actual graded questions and EOS branches — SOURCE ONLY, UNRUN',()=>{
  it('binds every actual ID, complete prompt/options, answer and live feedback',()=>{
    exact(cacheCompareControls.map(c=>c.key),[...Object.keys(TINY_NUMERIC_DEFAULTS),'nextID']);
    for(const patch of [{},{nextID:512},{text:'ababab',merges:2,nextID:257},{merges:2,nextID:256}]){
      const r=record({...DEFAULT_IV49,...patch}),o=r.outputs,eos=o.stoppedEOS===1,shape=(id:string)=>JSON.stringify(r.tensors.find(t=>t.id===id)!.shape),questions=exercisesIV49(r);
      exact(questions.map(q=>q.id),['iv49-shared-prefill','iv49-live-shapes','iv49-live-work','iv49-live-evidence','iv49-transfer-policy']);exact(questions.map(q=>q.answer),[0,1,2,0,1]);
      exact(questions.map(q=>q.prompt),[
        'What does the shared prefill do before this controlled append?',
        eos?`EOS is selected at logical slot N=${o.promptTokens}. Which shapes and cache contents actually exist?`:`For N=${o.promptTokens} and V=${o.classCount}, which saved shapes describe the genuine cached append?`,
        `Current N=${o.promptTokens}, nextID=${o.nextID}, stoppedEOS=${o.stoppedEOS}. Which actual harness counts are saved?`,
        eos?`Prefill predicts ID${o.prefillNextID} with probability=${o.prefillNextProbability}; the supplied ID is EOS. Which interpretation is valid?`:`Cached/full winners are ID${o.cachedNextID}/ID${o.fullNextID}, probabilities=${o.cachedNextProbability}/${o.fullNextProbability}; YMaxError=${o.YMaxError}, PMaxError=${o.PMaxError}. Which interpretation is valid?`,
        'Transfer: change only a readout weight U, or an inactive embedding row, while requesting reuse of an old externally supplied cache. What does this helper promise?',
      ]);
      exact(questions.map(q=>q.options),[
        [`Compute the actual ${o.promptTokens}-token prompt once and capture its rotated K and unrotated V`,'Choose nextID for you using a hidden random seed','Train the cache parameters on the prompt'],
        eos?['EOS has a new one-query tensor filled with zero probabilities',`Prefill K=${shape('prefill_CacheKeys')}; cache entries=${o.cacheEntries}; no cached/full append tensors exist`,'The cache gains a neural EOS row because ResultIDs grew']:
          ['Cached Q has N+1 query rows because every old query is recomputed',`Q=${shape('cached_RotatedQHeads')}, scores=${shape('cached_Attentionscores')}, class P=${shape('cached_ChoiceP')}, Logits=${shape('cached_Logits')}`,'Class P always has five entries, including inactive readout columns'],
        ['Add coldCachedRows and coldFullRows to measure harness work, counting the shared prefill twice','Use the logical ResultIDs length as the number of new neural query rows',`Prefill rows=${o.prefillQueryRows}; cached new rows=${o.cachedNewQueryRows}; full append rows=${o.fullNewQueryRows}; harness rows=${o.actualHarnessRows}; append score cells=${o.cachedScoreCells} cached / ${o.fullScoreCells} full`],
        [eos?'The prefill prediction is real; the external stop has no append prediction or numerical comparison':'These are actual path predictions and computed error magnitudes; check all coordinate families as well as ID agreement','Equal winning IDs alone prove every cached score and probability correct','Every error is forced to zero, including on EOS'],
        ['Accept reuse automatically, because those edits can never change any layer of any decoder','Reject an actual parameter change under the conservative full-26 identity policy; shape/finite checks still do not certify arbitrary K/V','Certify any frozen finite K/V payload as coherent once its ID list matches'],
      ]);
      expect(questions[0].explanation).toContain(`nextID=${o.nextID}`);expect(questions[0].explanation).toContain(`argmax ID${o.prefillNextID}`);expect(questions[4].explanation).toContain('Signed zeros compare equal');
      if(eos){expect(questions[1].explanation).toContain('no EOS embedding gather');expect(questions[2].explanation).toContain('Both append row counts and both append score counts are zero');expect(questions[3].explanation).toContain('absent, not zero-filled');}
      else{expect(questions[1].explanation).toContain(`absolute N=${o.absoluteAppendPosition}`);expect(questions[2].explanation).toContain(`${o.coldCachedRows} and ${o.coldFullRows}`);expect(questions[3].explanation).toContain(`K=${o.KMaxError}, V=${o.VMaxError}, attention=${o.AttentionMaxError}, logits=${o.LogitsMaxError}`);}
      for(const q of questions){expect(q.explanation.length).toBeGreaterThan(80);expect(q.options.length).toBe(3);expect(q.options.every(s=>s.length>0)).toBe(true);}
    }
  });
});
