import { expect,test } from '@playwright/test';
import { fiveExercises,openLab,output } from './support';
test('IV-02 real matrix values and illegal dimensions are not silently repaired',async({page})=>{
  const lab=await openLab(page,'IV-02','parameters-batches-and-tensor-shapes');await fiveExercises(lab);
  await expect(lab.getByRole('region',{name:'Z matrix',exact:true}).locator('tbody td')).toHaveText(['-0.5','2.5','-0.5','7.5']);
  await lab.getByRole('combobox',{name:/^Weight input width Win/}).selectOption('1');
  await expect(lab.getByRole('alert')).toContainText('D must equal Win');await expect(output(lab,'z00')).toHaveCount(0);
  await lab.getByRole('combobox',{name:/^Input feature count D/}).selectOption('1');
  await expect(lab.getByRole('alert')).toHaveCount(0);await expect(output(lab,'z00')).toHaveText('1.5');
  await expect(lab.getByRole('region',{name:'Z matrix',exact:true}).locator('tbody td')).toHaveText(['1.5','1.5','3.5','5.5']);
  await lab.getByRole('combobox',{name:/^Bias row count/}).selectOption('1');
  await expect(lab.getByRole('alert')).toContainText('biasRows must equal H');
  await lab.getByRole('combobox',{name:/^Output feature count H/}).selectOption('1');
  await expect(lab.getByRole('alert')).toHaveCount(0);
  await expect(lab.getByRole('region',{name:'Z matrix',exact:true}).locator('tbody td')).toHaveText(['1.5','3.5']);
});
