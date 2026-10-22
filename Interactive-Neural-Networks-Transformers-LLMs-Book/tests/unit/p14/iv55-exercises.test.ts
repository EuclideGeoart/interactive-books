// SOURCE ONLY — authored imports, producers and assertions remain UNRUN.
import { describe,expect,it } from 'vitest';
import { DEFAULT_IV55,deriveIV55 } from '../../../src/parts/p14/model/iv55';
import { exercisesIV55,iv55Controls } from '../../../src/parts/p14/IV55Lab';
import { defined } from '../p13/a_support';
const ids=['iv55-transfer-meaning','iv55-fixed-pre-shapes-loss','iv55-fixed-frozen-proposals','iv55-current-root-interpretation','iv55-fixed-memorizer-counterexample'];
const show=(value:number)=>Object.is(value,-0)?'-0':String(value);
const cases=[
  {...DEFAULT_IV55},
  {...DEFAULT_IV55,preUpdates:0},
  {...DEFAULT_IV55,updates:0},
  {...DEFAULT_IV55,preUpdates:0,updates:0},
  {...DEFAULT_IV55,eta:0},
  {...DEFAULT_IV55,eta:-0},
  {...DEFAULT_IV55,eta:Number.MIN_VALUE},
  {...DEFAULT_IV55,preUpdates:3,updates:3},
  {...DEFAULT_IV55,preUpdates:3,updates:3,eta:2},
];
describe('IV55 five actual corrective questions — SOURCE ONLY, UNRUN',()=>{
  for(const state of cases)for(const scope of [0,1])it(`whole root P${state.preUpdates}/U${state.updates}/scope${scope}/eta${show(state.eta)}`,()=>{
    const r=defined(deriveIV55({...state,scope})),o=r.outputs,q=exercisesIV55(r);
    expect(q).toHaveLength(5);expect(q.map(x=>x.id)).toEqual(ids);expect(q.map(x=>x.answer)).toEqual([1,0,1,1,2]);
    for(const item of q){expect(item.options).toHaveLength(3);expect(new Set(item.options).size).toBe(3);expect(item.prompt.length).toBeGreaterThan(40);expect(item.explanation.length).toBeGreaterThan(100);expect(item.options[item.answer].length).toBeGreaterThan(20);}
    const live=q[3];
    expect(live.prompt).toContain(`preUpdates=${o.preUpdates}, updates=${o.updates}, scope=${o.scope}, η=${show(o.eta)} (PRE η=${show(o.preEta)})`);
    expect(live.prompt).toContain(`Final ADAPT validation: prepared=${show(o.fineTunedValidationLoss)}, fresh=${show(o.freshValidationLoss)}, memorizer=${show(o.memorizerValidationLoss)}`);
    expect(live.prompt).toContain(`train: prepared=${show(o.fineTunedTrainLoss)}, fresh=${show(o.freshTrainLoss)}, memorizer=${show(o.memorizerTrainLoss)}`);
    expect(live.prompt).toContain(`Saved stages=${o.stageCount}, optimizer batches=${o.optimizerBatches}, gradient rows=${o.gradientRowContributions}, gradient products=${o.gradientProducts}`);
    expect(live.prompt).toContain('Local inspection does not change this case');
    expect(live.options[live.answer]).toContain(`The ${o.stageCount} saved stages include three final diagnostic gradients; ${o.optimizerBatches} optimizer batches use training errors`);
    expect(live.explanation).toContain(`stage counts ${o.pretrainingStages}/${o.preparedAdaptStages}/${o.freshAdaptStages}`);
    expect(live.explanation).toContain(`${o.gradientRowContributions} counts four training rows per gradient batch`);
    expect(live.explanation).toContain(`${o.gradientProducts} counts sixteen coordinate-by-row multiplications per batch`);
    expect(live.explanation).toContain(`${scope===0?4:2} enabled ADAPT weights`);
    expect(live.explanation).toContain('without assuming strict improvement');
    expect(live.explanation).toContain('do not establish a population result');
    if(state.updates===0)expect(live.explanation).toContain('diagnostic gradients and no ADAPT transition');
    else if(state.eta===0)expect(live.explanation).toContain('all requested transitions and evaluations remain counted although weight magnitudes do not move');
    else if(state.eta===Number.MIN_VALUE)expect(live.explanation).toContain('Very small positive η can round away changes');
    else expect(live.explanation).toContain('Requested transitions do not by themselves certify a strict loss decrease');
    if(state.preUpdates===0)expect(live.explanation).toContain('no pretraining occurred; prepared and fresh have the same numerical initialization');
    else expect(live.explanation).toContain(`PRE really performs ${state.preUpdates} updates at fixed η=0.5`);
    // Fixed questions stay fixed when the whole current root changes.
    expect(q[0].options[1]).toContain('actual final PRE weights are copied');expect(q[0].explanation).toContain('Only training errors drive gradients');
    expect(q[1].options[0]).toContain('[0,5/32], 729/2048, and [4,2]');expect(q[1].explanation).toContain('errors=[0,−27/32]');expect(q[1].explanation).toContain('3645/16384');
    expect(q[2].options[1]).toContain('[13085/32768,0,0,13085/32768]');expect(q[2].explanation).toContain('including its zero sign');expect(q[2].explanation).toContain('same old state');
    expect(q[4].options[2]).toContain('four missing keys retain unadapted saved PRE predictions');
    for(const fragment of ['32 comparisons, four matches and four misses','3j+1 and 3j+2','2s and 2s+1','twelve extra numeric slots','No extra neural forward or SGD step','not a population or a universal transfer benefit'])expect(q[4].explanation).toContain(fragment);
    expect(q[4].prompt).toContain('3967925/33554432');expect(q[4].prompt).toContain('2892617325/34359738368');
  });
  it('exposes exactly the four adopted controls and their actual domains',()=>{
    expect(iv55Controls.map(c=>c.key)).toEqual(['preUpdates','updates','scope','eta']);
    expect(iv55Controls.map(c=>[c.min,c.max])).toEqual([[0,3],[0,3],[0,1],[0,2]]);
    expect(iv55Controls[0].choices!.map(c=>c.value)).toEqual([0,1,2,3]);expect(iv55Controls[1].choices!.map(c=>c.value)).toEqual([0,1,2,3]);
    expect(iv55Controls[2].choices!.map(c=>c.value)).toEqual([0,1]);expect(iv55Controls[3].choices).toBeUndefined();
  });
});
