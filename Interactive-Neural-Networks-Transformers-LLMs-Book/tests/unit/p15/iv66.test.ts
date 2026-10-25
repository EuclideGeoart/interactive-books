// Actual A adoption/manual worksheets SOURCE; ALL imports/calls/assertions UNRUN.
import {expect,it,vi} from 'vitest';
import {DEFAULT_IV66,deriveIV66} from '../../../src/parts/p15/model/iv66';
import {capstoneTrace,evaluateCapstone} from '../../../src/parts/p15/model/capstone';
import type {DefinedTextResult} from '../../../src/parts/p09/model/text';
function root(patch:Record<string,string|number>={}):DefinedTextResult {const r=deriveIV66({...DEFAULT_IV66,...patch});if(r.status!=='defined')throw Error(r.reason);return r;}
function words(r:DefinedTextResult,suffix:string){const t=r.tensors.find(t=>t.id==='capstone_'+suffix);if(!t)throw Error('Missing actual tensor '+suffix);return t.values;}
const zero={o1:0,f1:0,o2:0,f2:0};
it('retains the actual nonzero-default text-to-output chain and complete manual source inventory — UNRUN',()=>{
 const r=root();expect(Object.keys(r)).toEqual(['status','outputs','steps','tensors','texts']);
 expect(r.steps).toHaveLength(317);expect(r.tensors).toHaveLength(257);expect(r.tensors.reduce((n,t)=>n+t.values.length,0)).toBe(1157);expect(Object.keys(r.outputs)).toHaveLength(1309);expect(Object.keys(r.texts)).toHaveLength(80);
 expect(r.outputs.forwardPasses).toBe(2);expect(r.outputs.observedTokens).toBe(2);expect(r.outputs.logicalTokens).toBe(3);expect(r.outputs.nativeElementaryCalls).toBe(36);expect(r.outputs.sqrtCalls).toBe(16);expect(r.outputs.expCalls).toBe(20);
 expect(words(r,'tokenizer_TargetIDs')).toEqual([256]);expect(words(r,'SelectedIds')).toEqual([256,256]);expect(words(r,'LogicalIds')).toEqual([256,256,256]);expect(words(r,'DecodedBytes')).toEqual([97,98,97,98,97,98]);expect(r.texts.decoded).toBe('ababab');
 expect(words(r,'forward0_ObservedIds')).toEqual([256]);expect(words(r,'forward1_ObservedIds')).toEqual([256,256]);expect(r.steps.some(s=>s.id.startsWith('capstone_forward2_'))).toBe(false);
 expect(words(r,'forward0_Logits')).toEqual([1,1,2,0,0]);expect(words(r,'forward1_Features')).toEqual([1,1,1,1.5]);
 expect(r.texts.nativeIds).toHaveLength(36);expect(r.texts.nativeKinds).toHaveLength(36);
});
it('computes both complete zero-output-gain blocks and every head before the two actual decisions — UNRUN',()=>{
 const r=root(zero);
 for(const d of [0,1]){const x=words(r,`forward${d}_Features`);for(const b of [1,2])expect(words(r,`forward${d}_block${b}_Output`)).toEqual(x);}
 expect(words(r,'forward1_Logits')).toEqual([1,1,2,0,0,1,1.5,2.5,.5,0]);expect(words(r,'SelectedIds')).toEqual([256,256]);expect(r.texts.decoded).toBe('ababab');expect(r.outputs.nativeElementaryCalls).toBe(36);
 expect(r.steps.some(s=>s.id.includes('_ffn_hidden_'))).toBe(true); // Zero gain retains actual hidden computation.
 const p=words(r,'forward0_Probabilities');expect(Object.is(p[3],0)).toBe(true);
 expect((r.texts.nativeIds as string[]).some(id=>id==='capstone_forward0_head_exp_0_3')).toBe(false);
});
it('distinguishes immediate EOS, inactive highest logit, active tie and equal text with different token histories — UNRUN',()=>{
 const eos=root({...zero,outputs:1,biasAB:-2,biasEOS:2});expect(words(eos,'forward0_Logits')).toEqual([1,1,0,0,2]);expect(words(eos,'LogicalIds')).toEqual([256,512]);expect(words(eos,'SelectedIds')).toEqual([512]);expect(eos.texts.decoded).toBe('ab');expect(eos.outputs.forwardPasses).toBe(1);expect(eos.outputs.eos).toBe(1);expect(eos.outputs.budgetReached).toBe(0);expect(eos.steps.some(s=>s.id.startsWith('capstone_forward1_'))).toBe(false);expect(eos.steps.some(s=>s.id==='capstone_decode_strip_eos')).toBe(true);
 const masked=root({...zero,outputs:1,biasAB:-2,biasABAB:2}),active=root({...zero,outputs:1,merges:2,biasAB:-2,biasABAB:2});
 expect(words(masked,'forward0_Logits')).toEqual([1,1,0,2,0]);expect(words(active,'forward0_Logits')).toEqual([1,1,0,2,0]);expect(words(masked,'SelectedIds')).toEqual([97]);expect(masked.texts.decoded).toBe('aba');expect(words(active,'SelectedIds')).toEqual([257]);expect(words(active,'LogicalIds')).toEqual([256,257]);expect(active.texts.decoded).toBe('ababab');expect(active.outputs.forwardPasses).toBe(1);
 expect(words(active,'LogicalIds')).not.toEqual(words(root(zero),'LogicalIds'));
});
it('keeps the earlier causal row WORD-identical when only its future observed ID changes — UNRUN',()=>{
 const ab=root({text:'ab',merges:0,outputs:1}),aa=root({text:'aa',merges:0,outputs:1});
 expect(words(ab,'forward0_ObservedIds')).toEqual([97,98]);expect(words(aa,'forward0_ObservedIds')).toEqual([97,97]);
 for(const b of [1,2])for(const i of [0,1])expect(Object.is(words(ab,`forward0_block${b}_Output`)[i],words(aa,`forward0_block${b}_Output`)[i])).toBe(true);
 expect(words(ab,'forward0_block1_attn_raw')[1]).not.toBe(words(aa,'forward0_block1_attn_raw')[1]);
 expect(words(ab,'forward0_block1_attn_probabilities').slice(0,2)).toEqual([1,0]);expect(words(aa,'forward0_block1_attn_probabilities').slice(0,2)).toEqual([1,0]);
});
it('retains all67 native occurrences across dimension-safe chunks on a forced two-forward prefix — UNRUN',()=>{
 const r=root({...zero,text:'aa',merges:2,outputs:2,positionScale:0,biasA:2,biasEOS:-2});
 expect(words(r,'SelectedIds')).toEqual([97,97]);expect(r.texts.decoded).toBe('aaaa');expect(r.outputs.forwardPasses).toBe(2);expect(r.outputs.sqrtCalls).toBe(24);expect(r.outputs.expCalls).toBe(43);expect(r.outputs.nativeElementaryCalls).toBe(67);
 expect(r.tensors).toHaveLength(267);expect(r.steps.length).toBeLessThanOrEqual(510);expect(r.tensors.reduce((n,t)=>n+t.values.length,0)).toBeLessThanOrEqual(1809);
 const a=r.tensors.find(t=>t.id==='capstone_NativeArguments0')!,b=r.tensors.find(t=>t.id==='capstone_NativeArguments1')!;expect(a.shape).toEqual([64,2]);expect(b.shape).toEqual([3,2]);expect(a.values).toHaveLength(128);expect(b.values).toHaveLength(6);expect(r.texts.nativeIds).toHaveLength(67);expect(r.texts.nativeTensorIds).toEqual(['capstone_NativeArguments0','capstone_NativeKinds0','capstone_NativeArguments1','capstone_NativeKinds1']);
 for(const t of r.tensors){expect(t.shape.every(d=>d>=1&&d<=64)).toBe(true);expect(t.values.length).toBeLessThanOrEqual(4096);}
});
it('finishes all actual native work before the first external callback and publishes detached frozen records — UNRUN',()=>{
 const sqrt=vi.spyOn(Math,'sqrt'),exp=vi.spyOn(Math,'exp'),collector=capstoneTrace();const input:Record<string,string|number>={...DEFAULT_IV66};let callbacks=0;
 try{const result=evaluateCapstone(input,{...collector,add(...args:Parameters<typeof collector.add>){expect(sqrt).toHaveBeenCalledTimes(16);expect(exp).toHaveBeenCalledTimes(20);callbacks++;input.biasAB=-2;collector.add(...args);}},'Actual');
 expect(callbacks).toBe(317);expect(result.state.biasAB).toBe(0);expect(Object.isFrozen(result)).toBe(true);expect(Object.isFrozen(result.natives)).toBe(true);expect(Object.isFrozen(collector.steps[0])).toBe(true);expect(Object.isFrozen(result.tensors[0].values)).toBe(true);expect(sqrt).toHaveBeenCalledTimes(16);expect(exp).toHaveBeenCalledTimes(20);
 }finally{vi.restoreAllMocks();}
});

it('reaches the exact 510-frame capstone boundary and preserves publication prefixes at the 512-operation limit',()=>{
 const patch={...zero,text:'aa',merges:2,outputs:2,positionScale:1,biasA:-2,biasB:-2,biasAB:-2,biasABAB:2,biasEOS:-2};
 const r=root(patch);expect(words(r,'SelectedIds')).toEqual([257,257]);expect(words(r,'LogicalIds')).toEqual([97,97,257,257]);
 expect(r.texts.decoded).toBe('aaabababab');expect(words(r,'DecodedBytes')).toHaveLength(10);expect(r.steps).toHaveLength(510);expect(r.outputs.frames).toBe(510);expect(Object.keys(r.outputs)).toHaveLength(2106);expect(r.outputs.nativeElementaryCalls).toBe(67);
 const full=capstoneTrace();for(let i=0;i<2;i++)full.add(`seed${i}`,'Existing','x=x','Preserve earlier evidence.',{},{});
 const result=evaluateCapstone({...DEFAULT_IV66,...patch},full,'Actual');expect(result.summary.frames).toBe(510);expect(full.steps).toHaveLength(512);
 const stopped=capstoneTrace();for(let i=0;i<3;i++)stopped.add(`seed${i}`,'Existing','x=x','Preserve earlier evidence.',{},{});
 expect(()=>evaluateCapstone({...DEFAULT_IV66,...patch},stopped,'Actual')).toThrow('At most 512 operations are supported.');
 expect(stopped.steps).toHaveLength(512);expect(stopped.steps.slice(0,3).map(s=>s.id)).toEqual(['seed0','seed1','seed2']);
 expect(stopped.steps.slice(3).map(s=>s.id)).toEqual(r.steps.slice(0,509).map(s=>s.id.replace(/^capstone_/,'Actual_')));
});
