import { test, expect } from '@playwright/test';
import { openLab } from '../p01/support';
import { tensorValues } from '../p03/support';

test('matrix disclosures preserve native editing and validate inactive slots — unexecuted',async({page})=>{
 const lab=await openLab(page,'IV-27','separating-attention-heads-and-dimensions');
 const groups=lab.locator('details.control-group');
 await expect(groups).toHaveCount(4);
 for(const group of await groups.all())expect(await group.getAttribute('open')).toBeNull();
 const inputGroup=groups.first();
 await expect(inputGroup.locator('input[name="x000"]')).toHaveCount(1);
 const summary=inputGroup.locator(':scope > summary');
 await summary.focus();await summary.press('Enter');await expect(inputGroup).toHaveAttribute('open','');
 await expect(summary).toBeFocused();
 const exercises=lab.getByRole('region',{name:'Five graded exercises',exact:true});
 await exercises.getByRole('radio').first().check();await expect(exercises.getByRole('status')).toHaveCount(1);
 await lab.getByLabel('Calculation step',{exact:true}).selectOption('1');
 await lab.locator('input[name="x000"]').fill('2');
 await expect(lab.getByLabel('Calculation step',{exact:true})).toHaveValue('0');
 await expect(exercises.getByRole('status')).toHaveCount(0);
 expect((await tensorValues(lab,'QConcat'))[0]).toBe(2);
 // Batch1 is inactive at B1; its fields still belong to complete validation.
 await lab.locator('input[name="x121"]').fill('5');
 await expect(lab.getByRole('alert')).toContainText('finite number from -4 to 4');
 await expect(lab.locator('.tensor-inspector')).toHaveCount(0);
 await lab.getByRole('button',{name:'Reset example',exact:true}).click();
 await expect(lab.getByRole('alert')).toHaveCount(0);
 await expect(lab.locator('input[name="x121"]')).toHaveValue('2');
 expect((await tensorValues(lab,'QConcat'))[0]).toBe(1);
});
