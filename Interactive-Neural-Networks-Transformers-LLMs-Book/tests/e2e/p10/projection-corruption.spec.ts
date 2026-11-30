import { test, expect, type Locator } from '@playwright/test';
import { deriveIV40 } from '../../../src/parts/p10/model/iv40';
import { exercisesIV40 } from '../../../src/parts/p10/IV40Lab';
import { admittedRecord, assertTraceProjection, boundDerive, defaults40, exercises, inspector, openLab, projection, questions, traceSpeech } from './a_support';

const derive = boundDerive(deriveIV40);
const slug = 'autoregressive-next-token-prediction';
const ids = ['observed-current-token', 'compact-class-shapes', 'live-conditional-product', 'future-target-edit', 'one-token-counterexample'];
const answers = [1, 2, 1, 0, 2];
const reasons = [/current token x\(t\).*one-token affine model/, /two content rows/, /first token|x0 is given/, /Row0 reads only x0 and row1 only x1/, /last affine gathers E from current token x2/];

async function corruptAndReject(locator: Locator, assertion: () => Promise<unknown>, corrupted: string, diagnostic: RegExp) {
  await assertion();
  const original = await locator.textContent();
  if (original === null) throw new Error('Projection target is missing');
  await locator.evaluate((element, value) => { element.textContent = value; }, corrupted);
  try {
    let failure: unknown;
    try { await assertion(); } catch (error) { failure = error; }
    expect(failure).toBeInstanceOf(Error);
    expect(String(failure)).toMatch(diagnostic);
  } finally { await locator.evaluate((element, value) => { element.textContent = value; }, original); }
}

test('IV40 admitted projection rejects stale summary, inspector, trace, announcement and exercise text', async ({ page }) => {
  test.setTimeout(120_000);
  const lab = await openLab(page, 'IV-40', slug), node = derive(defaults40);
  const record = await admittedRecord(lab, node), first = record.steps[0];
  const { T, ...rest } = defaults40;
  await admittedRecord(lab, derive({ ...rest, T }));
  await projection(lab, node, false);
  await assertTraceProjection(lab, first, record.outputs);
  const details = await inspector(lab);
  await corruptAndReject(lab.locator('output[data-output="contextLength"]'), () => projection(lab, node, false), '999', /contextLength/);
  await corruptAndReject(details.locator(':scope > dl > div > dd').first(), () => projection(lab, node, false), '999', /contextLength: actual=999/);
  const inputs = lab.locator('.trace .operation-flow').getByRole('heading', { name: 'Inputs', exact: true }).locator('..');
  await corruptAndReject(inputs.locator('dl > div > dd').first(), () => assertTraceProjection(lab, first, record.outputs), '03', /toHaveText/);
  await corruptAndReject(traceSpeech(lab), () => assertTraceProjection(lab, first, record.outputs), 'CORRUPTED', /toHaveText/);
  await corruptAndReject(questions(lab).first().locator('legend'), () => exercises(lab, exercisesIV40(record), ids, answers, reasons), 'CORRUPTED', /toHaveText/);
});
