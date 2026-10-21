import { expect,test } from '@playwright/test';
import { fiveExercises,openLab,output } from './support';
test('IV-04 both sample paths use shared edited parameters without training',async({page})=>{
  const lab=await openLab(page,'IV-04','a-trainable-mlp-forward-pass');await fiveExercises(lab);
  await expect(output(lab,'prediction0')).toHaveText(String(-23/4));await expect(output(lab,'prediction1')).toHaveText(String(-7/4));
  await expect(lab.getByRole('region',{name:'Z1 matrix',exact:true}).locator('tbody td')).toHaveText(['-1','3','-2','1']);
  await lab.getByRole('spinbutton',{name:'Hidden weight w12',exact:true}).fill('1');
  await expect(lab.getByRole('region',{name:'Z1 matrix',exact:true}).locator('tbody td')).toHaveText(['3','3','0','1']);
  await expect(output(lab,'prediction0')).toHaveText(String(-11/4));await expect(output(lab,'prediction1')).toHaveText(String(-7/4));
  await lab.getByRole('spinbutton',{name:'Output bias c',exact:true}).fill('0.5');
  await expect(output(lab,'prediction0')).toHaveText('-2.5');await expect(output(lab,'prediction1')).toHaveText('-1.5');
  await expect(lab.getByRole('spinbutton',{name:'Output weight v2',exact:true})).toHaveValue('-2');
  const weight=lab.getByRole('spinbutton',{name:'Hidden weight w11',exact:true});await weight.fill('');
  await expect(lab.getByRole('alert')).toContainText('Hidden weight w11');await expect(output(lab,'prediction0')).toHaveCount(0);
});
