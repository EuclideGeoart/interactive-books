// SOURCE ONLY — no import, browser, screenshot, scan or assertion has run.
import { test,expect,type Locator } from '@playwright/test';
import { openLab } from '../p01/support';
import { DEFAULT_IV51,deriveIV51 } from '../../../src/parts/p13/model/iv51';
import { exercisesIV51,iv51Controls } from '../../../src/parts/p13/IV51Lab';
import type { DefinedTextResult,TextState } from '../../../src/parts/p09/model/text';
const slug='training-data-packing-and-causal-boundaries',defaults:TextState={...DEFAULT_IV51};
function result(patch:TextState={}):DefinedTextResult{const r=deriveIV51({...defaults,...patch});if(r.status!=='defined')throw Error(r.reason);return r;}
const field=(lab:Locator,key:string)=>lab.locator(`[name="${key}"]`);
const questions=(lab:Locator)=>lab.locator('.exercises > fieldset[data-question]');
async function open(details:Locator){if(await details.getAttribute('open')===null){await details.locator(':scope > summary').focus();await details.locator(':scope > summary').press('Enter');}}
async function edit(lab:Locator,patch:TextState){for(const [key,value] of Object.entries(patch)){const node=field(lab,key),group=node.locator('xpath=ancestor::details[contains(@class,"control-group")]');if(await group.count())await open(group);if(typeof value==='string')await node.fill(value);else await node.selectOption(String(value));}}
async function clear(lab:Locator){await expect(questions(lab).locator('input:checked')).toHaveCount(0);await expect(questions(lab).getByRole('status')).toHaveCount(0);}
async function summaries(lab:Locator,r:DefinedTextResult){for(const key of ['packedTokens','paddingSlots','allowedCells','validTargets'])await expect(lab.locator(`[data-output="${key}"]`)).toHaveText(String(r.outputs[key]));}
async function permissions(lab:Locator,r:DefinedTextResult){const S=r.outputs.blockSize,v=r.tensors.find(t=>t.id==='Allowed')!.values;for(let q=0;q<6;q++)await expect(lab.locator('[data-packing-allowed] tbody tr').nth(q).locator('td')).toHaveText(v.slice(q*S,(q+1)*S).map(String));}
async function savedRecord(lab:Locator,r:DefinedTextResult){
  const inspector=lab.locator('.tensor-inspector');await open(inspector);
  await expect(inspector.locator(':scope > summary')).toHaveText('Inspect all stored values, text metadata and tensor storage');
  await expect(inspector).toContainText('Each tensor names its axes, dtype and display precision.');
  await expect(inspector).not.toContainText('Each one-dimensional tensor');
  await expect(inspector.locator('.tensor')).toHaveCount(r.tensors.length);
  for(const [i,t] of r.tensors.entries()){
    const node=inspector.locator('.tensor').nth(i);await expect(node.locator(':scope > h3')).toHaveText(t.id);
    await expect(node.locator(':scope > p')).toHaveText(`${t.axes.map((axis,i)=>`${axis}=${t.shape[i]}`).join(' × ')} · ${t.dtype} · precision ${t.precision} · ${t.provenance}`);
    await expect(node.locator('thead th').nth(1)).toHaveText('Stored value');await expect(node.locator('tbody td')).toHaveText(t.values.map(String));
  }
  const lists=inspector.locator(':scope > dl');await expect(lists.nth(0).locator('dt')).toHaveText(Object.keys(r.outputs));await expect(lists.nth(0).locator('dd')).toHaveText(Object.values(r.outputs).map(String));
  await expect(lists.nth(1).locator('dt')).toHaveText(Object.keys(r.texts));await expect(lists.nth(1).locator('dd')).toHaveText(Object.values(r.texts).map(v=>JSON.stringify(v)));
}
async function graded(lab:Locator,r:DefinedTextResult){
  const q=exercisesIV51(r);expect(q.map(q=>q.answer)).toEqual([1,2,1,0,2]);await expect(questions(lab)).toHaveCount(5);
  for(const [i,item] of q.entries()){
    const node=questions(lab).nth(i);await expect(node).toHaveAttribute('data-question',item.id);await expect(node.locator('legend')).toHaveText(`${i+1}. ${item.prompt}`);await expect(node.locator('label')).toHaveText(item.options);
    await node.getByRole('radio').nth((item.answer+1)%3).check();await expect(node.getByRole('status')).toHaveText(`Try again. ${item.explanation}`);
    await node.getByRole('radio').nth(item.answer).check();await expect(node.getByRole('status')).toHaveText(`Correct. ${item.explanation}`);
  }
}

test('IV51 exact defaults, two text inputs, eight controls, full storage and five actual questions — UNRUN',async({page})=>{
  const lab=await openLab(page,'IV-51',slug),r=result();await expect(lab.locator('textarea')).toHaveCount(2);
  for(const key of ['docA','docB']){await expect(field(lab,key)).toHaveValue(String(defaults[key]));await expect(field(lab,key)).toHaveAttribute('aria-describedby',`IV-51-${key}-help`);}
  await open(lab.locator('details.control-group'));
  for(const control of iv51Controls){const node=field(lab,control.key);await expect(node).toHaveValue(String(defaults[control.key]));await expect(node).toHaveAccessibleName(control.label);await expect(node.locator('option')).toHaveText(control.choices!.map(c=>c.label));expect(await node.locator('option').evaluateAll(options=>options.map(o=>(o as HTMLOptionElement).value))).toEqual(control.choices!.map(c=>String(c.value)));}
  await summaries(lab,r);await permissions(lab,r);await savedRecord(lab,r);await graded(lab,r);
  await expect(lab.locator('#IV-51-trace option')).toHaveCount(62);await expect(lab.locator('[data-packing-objective-policy]')).toContainText('no neural forward');
});
test('IV51 concatenation changes actual context and target gates without removing EOS — UNRUN',async({page})=>{
  const lab=await openLab(page,'IV-51',slug);await edit(lab,{isolate:0});const r=result({isolate:0});await summaries(lab,r);await permissions(lab,r);
  await expect(lab.locator('[data-packing-cell]')).toContainText('allowed=true');await expect(lab.locator('[data-packing-context-policy]')).toContainText('chunk-local');await expect(lab.locator('[data-packing-document="docA"]')).toContainText('[97,98,512]');await graded(lab,r);
});
test('IV51 two chunks exclude the outside-chunk target in either document policy — UNRUN',async({page})=>{
  const lab=await openLab(page,'IV-51',slug);for(const isolate of [1,0]){await edit(lab,{blockSize:3,isolate});const r=result({blockSize:3,isolate});await summaries(lab,r);await permissions(lab,r);await expect(lab.locator('[data-packing-pair]')).toContainText('structuralMask=0');await expect(lab.locator('[data-packing-cell]')).toContainText('global key 3: allowed=true');}
});
test('IV51 actual learned merge moves a same-document target across the cut and preserves PAD — UNRUN',async({page})=>{
  const lab=await openLab(page,'IV-51',slug);await edit(lab,{merges:1,blockSize:3});const r=result({merges:1,blockSize:3});await summaries(lab,r);await permissions(lab,r);await savedRecord(lab,r);
  await expect(lab.locator('[data-packing-document="docA"]')).toContainText('content IDs [256]');await expect(lab.locator('[data-packing-pair]')).toContainText('effectiveMask=0');await expect(lab.locator('[data-packing-active-ids]')).toHaveText('[97,98,512,256]');await graded(lab,r);
});
test('IV51 one-byte documents preserve two PAD slots and false storage permissions — UNRUN',async({page})=>{
  const lab=await openLab(page,'IV-51',slug);await edit(lab,{docA:'a',docB:'b'});const r=result({docA:'a',docB:'b'});await summaries(lab,r);await permissions(lab,r);await lab.locator('#IV-51-query').selectOption('5');await expect(lab.locator('[data-packing-cell]')).toContainText('Query valid=0');await expect(lab.locator('[data-packing-cell]')).toContainText('allowed=false');await lab.locator('#IV-51-prediction').selectOption('4');await expect(lab.locator('[data-packing-pair]')).toContainText('target compact row=-1');
});
test('IV51 all requested masks zero is a defined packing record with no mean objective — UNRUN',async({page})=>{
  const lab=await openLab(page,'IV-51',slug),patch={m0:0,m1:0,m2:0,m3:0,m4:0};await edit(lab,patch);await summaries(lab,result(patch));await expect(lab.getByRole('alert')).toHaveCount(0);await expect(lab.locator('[data-packing-objective-policy]')).toContainText('validTargets=0');await graded(lab,result(patch));
});
test('IV51 empty, alphabet, storage-unit and actual-byte errors stay explicit — UNRUN',async({page})=>{
  const lab=await openLab(page,'IV-51',slug);for(const [text,code] of [['','UNAVAILABLE'],['é','UNAVAILABLE'],['a ','UNAVAILABLE'],['aaa','UNSUPPORTED_SIZE'],['😀','UNSUPPORTED_SIZE']]){
    await field(lab,'docA').fill(text);await expect(lab.getByRole('alert')).toContainText(code);await expect(field(lab,'docA')).toHaveValue(text);await expect(field(lab,'docA')).toHaveAttribute('aria-invalid','true');await expect(questions(lab)).toHaveCount(0);await expect(lab.locator('[data-output]')).toHaveCount(0);await expect(field(lab,'docA')).toHaveAttribute('aria-describedby','IV-51-docA-help IV-51-error');
  }await field(lab,'docA').fill('ab');await summaries(lab,result());await expect(field(lab,'docA')).toHaveAttribute('aria-invalid','false');
});
test('IV51 DOM-string lone-surrogate boundary uses the real editable-input handler — UNRUN',async({page})=>{
  const lab=await openLab(page,'IV-51',slug);await field(lab,'docB').evaluate(node=>{(node as HTMLTextAreaElement).value=String.fromCharCode(0xD800);node.dispatchEvent(new Event('input',{bubbles:true}));});await expect(lab.getByRole('alert')).toHaveText('INVALID_INPUT: docB: Unpaired high surrogate at UTF-16 offset 0.');await expect(field(lab,'docB')).toHaveAttribute('aria-invalid','true');
});
test('IV51 edits, reset and actual trace navigation clear every graded answer — UNRUN',async({page})=>{
  const lab=await openLab(page,'IV-51',slug);for(const action of ['edit','trace','reset']){
    await questions(lab).first().getByRole('radio').nth(1).check();if(action==='edit')await edit(lab,{docA:'a'});else if(action==='trace')await lab.locator('#IV-51-trace').selectOption('1');else await lab.getByRole('button',{name:'Reset example',exact:true}).click();await clear(lab);
  }for(const [key,value] of Object.entries(defaults))await expect(field(lab,key)).toHaveValue(String(value));await expect(lab.locator('#IV-51-trace')).toHaveValue('0');
});
test('IV51 inspection selectors read saved cells and pairs while preserving grades and selected trace — UNRUN',async({page})=>{
  const lab=await openLab(page,'IV-51',slug);await lab.locator('#IV-51-trace').selectOption('2');await questions(lab).first().getByRole('radio').nth(1).check();await lab.locator('#IV-51-query').selectOption('4');await lab.locator('#IV-51-key').selectOption('3');await lab.locator('#IV-51-prediction').selectOption('1');await expect(lab.locator('#IV-51-trace')).toHaveValue('2');await expect(questions(lab).first().getByRole('radio').nth(1)).toBeChecked();await expect(questions(lab).first().getByRole('status')).toContainText('Correct.');await expect(lab.locator('[data-packing-cell]')).toContainText('Saved query 4');await expect(lab.locator('[data-packing-pair]')).toContainText('Saved row 1');
});
test('IV51 native keyboard labels, boolean text, five actual Python panels and mapped links — UNRUN',async({page})=>{
  const lab=await openLab(page,'IV-51',slug);await field(lab,'docA').focus();await expect(field(lab,'docA')).toBeFocused();await field(lab,'docA').press('Tab');await expect(field(lab,'docB')).toBeFocused();
  await expect(lab.locator('#IV-51-query')).toHaveAccessibleName('Saved global query (inspection only)');await expect(lab.locator('#IV-51-key')).toHaveAccessibleName("Saved local key in this query's chunk");await expect(lab.locator('#IV-51-prediction')).toHaveAccessibleName('Saved prediction row (inspection only)');
  await expect(lab.locator('[data-packing-allowed]')).toContainText('false');await expect(lab.locator('[data-packing-allowed]')).toContainText('true');
  const sources=page.locator('.python-source');await expect(sources).toHaveCount(5);for(const source of await sources.all()){await open(source);await expect(source.locator('pre')).toHaveAttribute('tabindex','0');await expect(source.locator('code')).not.toHaveText('');}
  await expect(page.getByRole('link',{name:'I.8 — Indexed quantities and summation',exact:true})).toHaveAttribute('href',/\/chapters\/summation\/$/);
  await expect(page.getByRole('link',{name:'III-02 — Samples, Features, Labels and Targets',exact:true})).toHaveAttribute('href',/\/chapters\/samples-features-labels-targets\/$/);
});
test('IV51 narrow viewport and reduced motion retain keyboard-scrollable storage and grading — UNRUN',async({page})=>{
  await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});const lab=await openLab(page,'IV-51',slug);await edit(lab,{merges:2,blockSize:3});await summaries(lab,result({merges:2,blockSize:3}));
  const regions=lab.locator('.packing-view .table-scroll');for(const region of await regions.all()){await expect(region).toHaveAttribute('role','region');await expect(region).toHaveAttribute('tabindex','0');await expect(region).toHaveAttribute('aria-label',/\S/);}
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);await graded(lab,result({merges:2,blockSize:3}));
});
