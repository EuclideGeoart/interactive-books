// SOURCE ONLY — all imports, six-update computations and assertions remain UNRUN.
import { describe,expect,it } from 'vitest';
import { DEFAULT_IV53,deriveIV53 } from '../../../src/parts/p13/model/iv53';
import { decodeCheckpoint } from '../../../src/parts/p13/model/checkpoint';
import { tinyTrace } from '../../../src/parts/p10/model/tiny';
import type { TextState } from '../../../src/parts/p09/model/text';
import { defined,tensor,values } from './a_support';
const get=(patch:TextState={})=>defined(deriveIV53({...DEFAULT_IV53,...patch}));
const vector=(r:ReturnType<typeof get>,id:string)=>values(r,id).map(Number);
const sample=(r:ReturnType<typeof get>,branch:string,n:number)=>r.steps.find(s=>s.id===`${branch}_${n}_select`)!.outputs.docID;
describe('IV53 complete actual state/trajectory records — SOURCE ONLY, UNRUN',()=>{
  it('retains exactly496 operations/389 tensors, complete root/metadata and each alias once',()=>{
    const r=get();expect(Object.keys(r)).toEqual(['status','outputs','steps','tensors','texts']);expect(r.steps).toHaveLength(496);expect(r.tensors).toHaveLength(389);expect(Object.keys(r.texts)).toHaveLength(49);
    expect(r.outputs.frames).toBe(496);expect(r.outputs.tensorCount).toBe(389);expect(r.outputs.realUpdates).toBe(6);expect(r.outputs.fullForwardCalls).toBe(2);expect(r.outputs.readoutCalls).toBe(6);expect(r.outputs.rngDraws).toBe(3);
    const aliases:string[]=[];for(const step of r.steps){expect(Object.keys(step)).toEqual(['id','label','equation','explanation','inputs','outputs']);for(const [key,value] of Object.entries(step.outputs)){const alias=`${step.id}_${key}`;aliases.push(alias);expect(Object.is(r.outputs[alias],value)).toBe(true);}}
    expect(new Set(aliases).size).toBe(aliases.length);expect(Object.keys(r.outputs).slice(67)).toEqual(aliases);expect(new Set(r.steps.map(s=>s.id)).size).toBe(496);expect(new Set(r.tensors.map(t=>t.id)).size).toBe(389);
    for(const t of r.tensors){expect(Object.keys(t)).toEqual(['id','shape','axes','dtype','values','provenance','precision']);expect(t.axes).toHaveLength(t.shape.length);expect(t.values).toHaveLength(t.shape.reduce((a,b)=>a*b,1));expect(t.shape.every(n=>Number.isInteger(n)&&n>0&&n<=64)).toBe(true);expect(t.values.length).toBeLessThanOrEqual(4096);expect(t.provenance.length).toBeGreaterThan(0);}
    for(const id of ['CheckpointBits','DecodedBits']){expect(tensor(r,id).shape).toEqual([49,2]);expect(tensor(r,id).dtype).toBe('int32');expect(tensor(r,id).precision).toBe(0);}
    expect(values(r,'CheckpointBits')).toEqual(values(r,'DecodedBits'));expect(tensor(r,'Initial_RNG').dtype).toBe('float64');expect(tensor(r,'Initial_RNG').precision).toBe(0);
  });
  for(const optimizer of [0,1])for(const split of [1,2])it(`complete mode0 state and corresponding trajectory optimizer${optimizer}/split${split}`,()=>{
    const r=get({optimizer,split});for(const key of ['roundtripEqual','thetaEqual','mEqual','vEqual','countersEqual','rngEqual','orderEqual','cursorEqual','epochEqual','stateEqual','trajectoryEqual'])expect(r.outputs[key],key).toBe(1);
    expect(r.outputs.baselineCompleted).toBe(3);expect(r.outputs.resumedCompleted).toBe(3);expect(r.outputs.baselineTAdam).toBe(optimizer===1?3:0);expect(r.outputs.resumedTAdam).toBe(optimizer===1?3:0);
    for(const id of ['FinalCoordinatesEqual','FinalFieldsEqual','TrajectorySampleLossEqual','TrajectoryGradientEqual','TrajectoryThetaEqual','TrajectoryMEqual','TrajectoryVEqual','TrajectoryFieldsEqual'])expect(values(r,id).every(v=>v===1)).toBe(true);
    for(let n=1;n<=3;n++)expect(sample(r,'baseline',n)).toBe(sample(r,n<=split?'prefix':'resume',n));
  });
  it('uses real high-bit prefetch and shows an honest RNG-only divergence at seed0',()=>{
    const r=get({mode:2,split:1});expect([1,2,3].map(n=>sample(r,'baseline',n))).toEqual([0,1,0]);expect([sample(r,'prefix',1),sample(r,'resume',2),sample(r,'resume',3)]).toEqual([0,1,0]);
    for(const key of ['thetaEqual','mEqual','vEqual','orderEqual','cursorEqual','epochEqual','countersEqual'])expect(r.outputs[key]).toBe(1);
    expect(vector(r,'BaselineFinal_RNG')).toEqual([1196435762]);expect(vector(r,'ResumedFinal_RNG')).toEqual([1013904223]);expect(r.outputs.rngEqual).toBe(0);expect(r.outputs.stateEqual).toBe(0);expect(r.outputs.trajectoryEqual).toBe(0);
    const changed=get({seed:3,mode:2});expect([1,2,3].map(n=>sample(changed,'baseline',n))).toEqual([0,1,1]);expect([sample(changed,'prefix',1),sample(changed,'resume',2),sample(changed,'resume',3)]).toEqual([0,1,0]);
    expect(vector(changed,'TrajectorySampleLossEqual')[4]).toBe(0); // Sample identity only; no universal loss/weight divergence claim.
  });
  it('permits no-effect interventions and distinguishes zero-rate weights from Adam memory',()=>{
    for(const patch of ([{optimizer:0,mode:1},{split:2,mode:3}] as TextState[])){const r=get(patch);expect(r.outputs.stateEqual).toBe(1);expect(r.outputs.trajectoryEqual).toBe(1);}
    const r=get({eta:0,mode:1});expect(r.outputs.thetaEqual).toBe(1);expect(r.outputs.mEqual).toBe(0);expect(r.outputs.vEqual).toBe(0);expect(r.outputs.rngEqual).toBe(1);expect(r.outputs.stateEqual).toBe(0);
    expect(vector(r,'BaselineFinal_Theta')).toEqual(vector(r,'Initial_Theta'));expect(vector(r,'BaselineFinal_Counters')).toEqual([3,3]);
  });
  it('retains genuine current losses/gradients and one before/after state for every update',()=>{
    const r=get(),prefixes=['baseline_1','baseline_2','baseline_3','prefix_1','resume_2','resume_3'];
    for(const prefix of prefixes){
      const loss=vector(r,`${prefix}_Loss`);expect(Object.is(loss[4],loss[0]-loss[1])).toBe(true);expect(Object.is(loss[5],loss[4]+loss[2])).toBe(true);expect(Object.is(loss[6],1*loss[5])).toBe(true);expect(Object.is(loss[7],0+loss[6])).toBe(true);expect(Object.is(loss[8],loss[7]/1)).toBe(true);
      expect(vector(r,`${prefix}_P`)).toHaveLength(3);expect(vector(r,`${prefix}_Gradient`)).toHaveLength(15);for(const k of [3,4,8,9,13,14])expect(vector(r,`${prefix}_Gradient`)[k]===0).toBe(true);
      const before=vector(r,`${prefix}_Before_Counters`),after=vector(r,`${prefix}_After_Counters`);expect(after).toEqual([before[0]+1,before[1]+1]);
      const setup=r.steps.find(s=>s.id===`${prefix}_optimizer_setup`)!;expect(setup.outputs.power1).toBe(2**-after[0]);expect(setup.outputs.power2).toBe(2**-after[0]);
    }
    expect(r.steps.filter(s=>s.id.endsWith('_loss'))).toHaveLength(6);expect(r.outputs.baselineLossBefore3).toBe(vector(r,'baseline_3_Loss')[8]);
  });
  it('stores the actual prefix and decodes its complete state while retaining the original text',()=>{
    const r=get(),cfg={eta:.1,optimizer:1,beta1:.5,beta2:.5,epsilon:1e-8};expect(typeof r.texts.checkpointJSON).toBe('string');
    const decoded=decodeCheckpoint(r.texts.checkpointJSON,cfg,tinyTrace(),2);
    for(const [field,suffix] of [['theta','Theta'],['m','M'],['v','V']] as const){const expected=vector(r,`Prefix_${suffix}`);for(let k=0;k<15;k++)expect(Object.is(decoded.state[field][k],expected[k])).toBe(true);}
    expect(decoded.state.completedUpdates).toBe(1);expect(decoded.state.rng).toBe(1013904223);expect(decoded.state.order).toEqual([0,1]);expect(decoded.state.cursor).toBe(1);expect(decoded.state.epoch).toBe(0);
    expect(decoded.stateWords).toEqual(r.texts.checkpointWords);expect(decoded.configWords).toEqual(r.texts.checkpointConfigWords);
  });
});
