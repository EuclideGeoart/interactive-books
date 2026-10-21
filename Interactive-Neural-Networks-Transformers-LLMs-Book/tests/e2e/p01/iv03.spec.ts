import { expect,test } from '@playwright/test';
import { fiveExercises,numeric,openLab,output,selectStep,spoken } from './support';
test('IV-03 kink and saturation are visible actual computations',async({page})=>{
  const lab=await openLab(page,'IV-03','activations-derivatives-and-saturation');await fiveExercises(lab);
  await expect(output(lab,'sigmoid')).toHaveText('0.5');await expect(output(lab,'sigmoidSlope')).toHaveText('0.25');
  await expect(lab.getByRole('region',{name:'Activation values and local slopes',exact:true})).toContainText('true derivative undefined');
  await selectStep(lab,'ReLU value and selected backward slope');await expect(spoken(lab)).toContainText('undefined at zero');
  const z=lab.getByRole('spinbutton',{name:'Preactivation z',exact:true});
  await z.fill('1.0986122886681098');expect(await numeric(lab,'sigmoid')).toBeCloseTo(3/4,14);expect(await numeric(lab,'tanh')).toBeCloseTo(4/5,14);
  await z.fill('40');await expect(output(lab,'sigmoid')).toHaveText('1');await expect(output(lab,'sigmoidSlope')).toHaveText('0');
  await z.fill('-40');expect(await numeric(lab,'sigmoid')).toBeGreaterThan(0);expect(await numeric(lab,'sigmoid')).toBeLessThan(1e-17);
  await z.fill('41');await expect(lab.getByRole('alert')).toContainText('Preactivation z');await expect(output(lab,'sigmoid')).toHaveCount(0);
  await lab.getByRole('button',{name:'Reset example',exact:true}).click();await expect(output(lab,'sigmoid')).toHaveText('0.5');
});
