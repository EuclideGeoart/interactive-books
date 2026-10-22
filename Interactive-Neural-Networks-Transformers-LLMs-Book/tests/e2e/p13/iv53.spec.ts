// SOURCE ONLY — no authored import, model, browser or assertion has run.
import { test,expect,type Locator } from '@playwright/test';
import { openLab } from '../p01/support';
import { DEFAULT_IV53,deriveIV53 } from '../../../src/parts/p13/model/iv53';
import { exercisesIV53,iv53Controls } from '../../../src/parts/p13/IV53Lab';
import type { DefinedTextResult,TextState } from '../../../src/parts/p09/model/text';
const slug='checkpoints-and-reproducible-resumption',defaults:TextState={...DEFAULT_IV53};
function result(patch:TextState={}):DefinedTextResult{const r=deriveIV53({...defaults,...patch});if(r.status!=='defined')throw Error(r.reason);return r;}
const field=(lab:Locator,key:string)=>lab.locator(`[name="${key}"]`);
const values=(r:DefinedTextResult,id:string)=>r.tensors.find(t=>t.id===id)!.values;
const show=(v:number|boolean)=>Object.is(v,-0)?'-0':String(v);
const questions=(lab:Locator)=>lab.locator('.exercises > fieldset[data-question]');
async function open(details:Locator){if(await details.getAttribute('open')===null){await details.locator(':scope > summary').focus();await details.locator(':scope > summary').press('Enter');}}
async function edit(lab:Locator,patch:TextState){for(const [key,value] of Object.entries(patch)){const control=iv53Controls.find(c=>c.key===key)!;if(control.choices)await field(lab,key).selectOption(String(value));else await field(lab,key).fill(Object.is(value,-0)?'-0':String(value));}}
async function flags(lab:Locator,r:DefinedTextResult){for(const key of ['roundtripEqual','stateEqual','trajectoryEqual','thetaEqual'])await expect(lab.locator(`[data-checkpoint-flag="${key}"]`)).toHaveText(r.outputs[key]===1?'equal (1)':'different (0)');}
async function operations(lab:Locator,r:DefinedTextResult,ids:string[]){for(const id of ids){
  // A saved operation may appear in multiple legitimate disclosures.
  const node=lab.locator(`[data-checkpoint-step="${id}"]`).first(),saved=r.steps.find(s=>s.id===id)!;await open(node.locator('xpath=ancestor::details[1]'));
  await expect(node.locator('h4')).toHaveText(`${id}: ${saved.label}`);await expect(node.locator('.equation')).toHaveText(saved.equation);await expect(node.locator(':scope > p').nth(1)).toHaveText(saved.explanation);
  for(const [i,side] of (['inputs','outputs'] as const).entries()){const list=node.locator('dl').nth(i);await expect(list.locator('dt')).toHaveText(Object.keys(saved[side]));await expect(list.locator('dd')).toHaveText(Object.values(saved[side]).map(show));}
}}
async function graded(lab:Locator,r:DefinedTextResult){const items=exercisesIV53(r);expect(items.map(q=>q.answer)).toEqual([2,1,1,0,2]);expect(items.map(q=>q.id)).toEqual(['iv53-continuation-state','iv53-word-inventory','iv53-current-prefix-cursor','iv53-current-comparison','iv53-fixed-rng-transfer']);await expect(questions(lab)).toHaveCount(5);
  for(const [i,q] of items.entries()){const node=questions(lab).nth(i);expect(new Set(q.options).size).toBe(3);await expect(node.locator('legend')).toHaveText(`${i+1}. ${q.prompt}`);await expect(node.locator('label')).toHaveText(q.options);for(const wrong of [0,1,2].filter(n=>n!==q.answer)){await node.getByRole('radio').nth(wrong).check();await expect(node.getByRole('status')).toHaveText(`Try again. ${q.explanation}`);}await node.getByRole('radio').nth(q.answer).check();await expect(node.getByRole('status')).toHaveText(`Correct. ${q.explanation}`);}
}
async function words(lab:Locator,r:DefinedTextResult){const labels=r.texts.bitWordOrder as string[],hex=[...r.texts.checkpointConfigWords as string[],...r.texts.checkpointWords as string[]];await expect(lab.locator('[data-checkpoint-word]')).toHaveCount(49);
  for(let i=0;i<49;i++){const row=lab.locator(`[data-checkpoint-word="${i}"]`);await expect(row.locator('th')).toHaveText(`${i}: ${labels[i]}`);await expect(row.locator('td')).toHaveText([hex[i],`${show(values(r,'CheckpointBits')[2*i])} / ${show(values(r,'CheckpointBits')[2*i+1])}`,`${show(values(r,'DecodedBits')[2*i])} / ${show(values(r,'DecodedBits')[2*i+1])}`]);}
}
// Fourteen literal declarations. UI/model parity here is not independent numerical evidence.
test('IV53 reset uses five raw controls, six real updates and complete comparisons — UNRUN',async({page})=>{
  const lab=await openLab(page,'IV-53',slug),r=result();expect(r.steps).toHaveLength(496);expect(r.tensors).toHaveLength(389);await expect(lab.locator('textarea')).toHaveCount(0);await expect(lab.locator('input[type=number][name]')).toHaveCount(2);await expect(lab.locator('select[name]')).toHaveCount(3);
  expect(await lab.locator('input[type=number][name],select[name]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('name')))).toEqual(Object.keys(defaults));
  for(const control of iv53Controls){await expect(field(lab,control.key)).toHaveAccessibleName(control.label);await expect(field(lab,control.key)).toHaveValue(String(defaults[control.key]));}
  await expect(lab.locator('.checkpoint-inspection select')).toHaveCount(5);await expect(lab.locator('#IV-53-trace option')).toHaveCount(496);expect(await lab.locator('#IV-53-trace').getAttribute('name')).toBeNull();await expect(lab.locator('[data-checkpoint-row]')).toHaveCount(6);await flags(lab,r);
});
test('IV53 displays all49 actual words and both signed-half witnesses — UNRUN',async({page})=>{
  const lab=await openLab(page,'IV-53',slug),r=result();await words(lab,r);await expect(lab.locator('.checkpoint-json')).toHaveText(String(r.texts.checkpointJSON));await operations(lab,r,['encode_config','decode_config']);await lab.locator('#IV-53-word').selectOption('4');await operations(lab,r,['encode_parameter_0','decode_parameter_0']);
});
test('IV53 preserves typed negative-zero eta in its actual config word — UNRUN',async({page})=>{
  const lab=await openLab(page,'IV-53',slug);await edit(lab,{eta:-0});const r=result({eta:-0});expect((r.texts.checkpointConfigWords as string[])[0]).toBe('8000000000000000');await words(lab,r);await expect(lab.locator('[data-checkpoint-word="0"]')).toContainText('-2147483648 / 0');await flags(lab,r);
});
test('IV53 inspection preserves the trace cursor and graded answers — UNRUN',async({page})=>{
  const lab=await openLab(page,'IV-53',slug),r=result();await lab.locator('#IV-53-trace').selectOption('495');await graded(lab,r);await lab.locator('#IV-53-row').selectOption('5');await lab.locator('#IV-53-state').selectOption('ResumedFinal');await lab.locator('#IV-53-parameter').selectOption('14');await lab.locator('#IV-53-word').selectOption('48');await lab.locator('#IV-53-class').selectOption('4');
  await expect(lab.locator('#IV-53-trace')).toHaveValue('495');await expect(lab.locator('[data-checkpoint-selected-step="finish"]')).toBeVisible();await expect(questions(lab).locator('input:checked')).toHaveCount(5);await expect(questions(lab).getByRole('status')).toHaveCount(5);
});
test('IV53 inactive slots have structural gradients and no fabricated probability — UNRUN',async({page})=>{
  const lab=await openLab(page,'IV-53',slug);await lab.locator('#IV-53-class').selectOption('3');await expect(lab.locator('[data-checkpoint-inactive]')).toContainText('No logit, exponential, P or target indicator was computed for slot 3');await expect(lab.getByRole('table',{name:'baseline_1: selected class gradient, mask=1 and N=1',exact:true})).toContainText('Not computed');await lab.locator('#IV-53-class').selectOption('4');await expect(lab.locator('[data-checkpoint-inactive]')).toContainText('slot 4');
});
test('IV53 selected update exposes actual loss, contraction and Adam arithmetic — UNRUN',async({page})=>{
  const lab=await openLab(page,'IV-53',slug),r=result();await lab.locator('#IV-53-row').selectOption('2');await lab.locator('#IV-53-parameter').selectOption('12');await operations(lab,r,['baseline_3_loss','baseline_3_gradient_parameter_12','baseline_3_optimizer_setup','baseline_3_optimizer_parameter_12','baseline_3_advance']);await expect(lab.getByRole('table',{name:'baseline_3: all actual PRE-update loss operands and reductions',exact:true}).locator('tbody td')).toHaveText(values(r,'baseline_3_Loss').map(show));
});
test('IV53 defaultseed future-RNG reset can leave weights equal — UNRUN',async({page})=>{
  const lab=await openLab(page,'IV-53',slug);await edit(lab,{mode:2});const r=result({mode:2});expect(r.outputs.thetaEqual).toBe(1);expect(r.outputs.rngEqual).toBe(0);expect(r.outputs.stateEqual).toBe(0);await flags(lab,r);await expect(lab.locator('[data-checkpoint-row="baseline_3"]')).toContainText('A / 97 → 512');await expect(lab.locator('[data-checkpoint-row="resume_3"]')).toContainText('A / 97 → 512');await graded(lab,r);
});
test('IV53 seed3 future-RNG reset changes the third sample honestly — UNRUN',async({page})=>{
  const lab=await openLab(page,'IV-53',slug);await edit(lab,{seed:3,mode:2});const r=result({seed:3,mode:2});await flags(lab,r);await expect(lab.locator('[data-checkpoint-row="baseline_3"]')).toContainText('B / 98 → 512');await expect(lab.locator('[data-checkpoint-row="resume_3"]')).toContainText('A / 97 → 512');await graded(lab,r);
});
test('IV53 SGD moment reset is a legitimate no-effect intervention — UNRUN',async({page})=>{
  const lab=await openLab(page,'IV-53',slug);await edit(lab,{optimizer:0,mode:1});const r=result({optimizer:0,mode:1});expect(r.outputs.stateEqual).toBe(1);expect(r.outputs.trajectoryEqual).toBe(1);await flags(lab,r);await lab.locator('#IV-53-row').selectOption('4');await operations(lab,r,['resume_2_optimizer_setup','resume_2_optimizer_parameter_0']);await graded(lab,r);
});
test('IV53 split2 cursor reset retains full identity and inspection fallback — UNRUN',async({page})=>{
  const lab=await openLab(page,'IV-53',slug);await edit(lab,{split:2,mode:3});const r=result({split:2,mode:3});await lab.locator('#IV-53-state').selectOption('prefix_2_Before');expect(r.outputs.stateEqual).toBe(1);await flags(lab,r);await graded(lab,r);await edit(lab,{split:1});await expect(lab.locator('#IV-53-state')).toHaveValue('Prefix');await expect(questions(lab).locator('input:checked')).toHaveCount(0);
});
test('IV53 zero-rate Adam preserves weights while missing memories matter — UNRUN',async({page})=>{
  const lab=await openLab(page,'IV-53',slug);await edit(lab,{eta:0,mode:1});const r=result({eta:0,mode:1});expect(r.outputs.thetaEqual).toBe(1);expect(r.outputs.mEqual).toBe(0);expect(r.outputs.vEqual).toBe(0);await flags(lab,r);await lab.locator('#IV-53-state').selectOption('ResumedFinal');await expect(lab.getByRole('table',{name:'ResumedFinal: all fifteen parameter and optimizer-memory coordinates',exact:true}).locator('tbody tr')).toHaveCount(15);await graded(lab,r);
});
test('IV53 rejects fractional and out-of-range seed without stale results — UNRUN',async({page})=>{
  const lab=await openLab(page,'IV-53',slug);await field(lab,'seed').fill('0.5');await expect(lab.getByRole('alert')).toContainText('Initial seed (unsigned 32-bit integer): enter a finite integer from 0 to 4294967295.');await expect(lab.locator('.checkpoint-view')).toHaveCount(0);await expect(questions(lab)).toHaveCount(0);await field(lab,'seed').fill('4294967296');await expect(lab.getByRole('alert')).toBeVisible();await field(lab,'seed').fill('3');await expect(lab.getByRole('alert')).toHaveCount(0);await flags(lab,result({seed:3}));
});
test('IV53 all five corrective exercises clear on trace edits and reset — UNRUN',async({page})=>{
  const lab=await openLab(page,'IV-53',slug);await graded(lab,result());await lab.locator('#IV-53-trace').selectOption('1');await expect(questions(lab).locator('input:checked')).toHaveCount(0);await graded(lab,result());await edit(lab,{seed:3});await expect(questions(lab).locator('input:checked')).toHaveCount(0);await lab.getByRole('button',{name:'Reset example',exact:true}).click();await expect(field(lab,'seed')).toHaveValue('0');await expect(lab.locator('#IV-53-trace')).toHaveValue('0');await flags(lab,result());
});
test('IV53 narrow layout keeps native labels and keyboard-focusable evidence regions — UNRUN',async({page})=>{
  await page.setViewportSize({width:390,height:844});const lab=await openLab(page,'IV-53',slug);for(const control of iv53Controls)await expect(field(lab,control.key)).toHaveAccessibleName(control.label);const region=lab.getByRole('region',{name:'All 49 actual encoded/decoded words and signed int32 halves',exact:true});await region.focus();await expect(region).toBeFocused();await lab.locator('#IV-53-word').selectOption('48');await lab.locator('#IV-53-word').focus();await expect(lab.locator('#IV-53-word')).toBeFocused();await expect(lab.locator('[data-checkpoint-word="48"]')).toBeVisible();
});
