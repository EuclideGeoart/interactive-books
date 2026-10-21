import { expect,test } from '@playwright/test';
import { fiveExercises,numeric,openLab,output } from './support';
test('IV-05 reductions preserve sample losses and targets keep their task domains',async({page})=>{
  const lab=await openLab(page,'IV-05','losses-targets-and-reduction-rules');await fiveExercises(lab);
  await expect(output(lab,'objective')).toHaveText(String(25/32));
  await lab.getByRole('combobox',{name:/^Sample reduction/}).selectOption('1');await expect(output(lab,'objective')).toHaveText(String(25/16));
  await expect(output(lab,'sampleLoss0')).toHaveText(String(1/32));await expect(output(lab,'sampleLoss1')).toHaveText(String(49/32));
  const family=lab.getByRole('combobox',{name:/^Loss family/});await family.selectOption('1');expect(await numeric(lab,'objective')).toBeCloseTo(2*Math.LN2,13);
  await lab.getByRole('spinbutton',{name:'Real target or binary label y0',exact:true}).fill('0.25');
  await expect(lab.getByRole('alert')).toContainText('y0');await expect(output(lab,'objective')).toHaveCount(0);
  await family.selectOption('0');await expect(lab.getByRole('alert')).toHaveCount(0);await expect(output(lab,'objective')).toHaveText(String(49/32));
});
test('IV-05 extreme logits retain finite NLL even when target probability underflows',async({page})=>{
  const lab=await openLab(page,'IV-05','losses-targets-and-reduction-rules');await lab.getByRole('combobox',{name:/^Loss family/}).selectOption('2');
  expect(await numeric(lab,'objective')).toBeCloseTo(Math.log(3),13);
  await lab.getByRole('spinbutton',{name:'Multiclass logit a0',exact:true}).fill('1000');
  await lab.getByRole('spinbutton',{name:'Multiclass logit a2',exact:true}).fill('-1000');
  await lab.getByRole('combobox',{name:/^Sample 0 target class/}).selectOption('2');await lab.getByRole('combobox',{name:/^Sample 1 target class/}).selectOption('0');
  await expect(output(lab,'objective')).toHaveText('2000');
  await expect(lab.getByRole('region',{name:'probabilities matrix',exact:true}).locator('tbody td')).toHaveText(['1','0','0','0','0','1']);
});
