import { expect, test, type Locator } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { openLab, output, selectStep, spoken } from '../p01/support';
import { allFiveExercises } from '../p02/dag-test-support';
import { clearedGrades } from '../p03/support';

// Source-authored only. Relative navigation uses the owner's root/subpath baseURL.
const earlyLessons = [
  {
    id: 'IV-01', slug: 'from-fixed-neurons-to-learning', key: 'y', edit: '1',
    step: 'Compare with the target', answers: [0, 1, 2, 0, 1],
    reasoning: [/target enters only the comparison/, /Subtract target from prediction/, /dW=error\*x/, /y is absent from w\*x\+b/, /local gradient direction does not guarantee/],
  },
  {
    id: 'IV-02', slug: 'parameters-batches-and-tensor-shapes', key: 'x00', edit: '2',
    step: 'Explicitly transpose column weights', answers: [1, 0, 2, 1, 1],
    reasoning: [/sample rows/, /Contract the matching input axes/, /bias is added once/, /W_row\[d,h\]=W_col\[h,d\]/, /feature axes must match/],
  },
  {
    id: 'IV-03', slug: 'activations-derivatives-and-saturation', key: 'z', edit: '1',
    step: 'Stable sigmoid value', answers: [0, 1, 2, 1, 1],
    reasoning: [/local derivative describes nearby change/, /separate from its backward derivative convention/, /origin this is one quarter/, /rounding, not an exactly flat analytic function/, /slopes zero on the left and one on the right/],
  },
  {
    id: 'IV-04', slug: 'a-trainable-mlp-forward-pass', key: 'c', edit: '0.5',
    step: 'Broadcast hidden biases across samples', answers: [0, 1, 2, 1, 1],
    reasoning: [/no target, loss, backward pass or optimizer/, /do not clip individual products/, /there is no output ReLU/, /parameters are shared/, /Only hidden values are rectified/],
  },
  {
    id: 'IV-05', slug: 'losses-targets-and-reduction-rules', key: 'p0', edit: '0.5',
    step: 'Half-squared error: sample 1', answers: [0, 1, 2, 1, 1],
    reasoning: [/target is task-specific/, /reduction comes afterward/, /number of samples, two/, /changes objective scale/, /logit-based NLL is still finite/],
  },
  {
    id: 'IV-08', slug: 'one-training-step-hand-derived-backpropagation', key: 'eta', edit: '0',
    step: 'Hidden ReLU', answers: [0, 1, 2, 1, 0],
    reasoning: [/gradient is a local sensitivity/, /Multiply first, then add/, /dW1=dZ1\*x/, /subtracting eta\*dB2 makes b2 increase/, /actual comparison here is lower/],
  },
];
const questions = (lab: Locator) => lab.getByRole('region', { name: 'Five graded exercises', exact: true }).getByRole('group');

async function visibleKeyboardFocus(control: Locator) {
  await expect(control).toBeFocused();
  expect(await control.evaluate(element => {
    const style = getComputedStyle(element);
    return element.matches(':focus-visible') && parseFloat(style.outlineWidth) > 0
      && style.outlineStyle !== 'none' && style.outlineColor !== 'rgba(0, 0, 0, 0)';
  })).toBe(true);
}

async function keyboardGrades(lab: Locator, answers: number[], reasoning: RegExp[], correct: boolean) {
  await expect(questions(lab)).toHaveCount(5);
  for (let i = 0; i < 5; i++) {
    const group = questions(lab).nth(i);
    const radio = group.getByRole('radio').nth(correct ? answers[i] : (answers[i] + 1) % 3);
    await radio.focus(); await radio.press('Space');
    await expect(radio).toBeChecked(); await visibleKeyboardFocus(radio);
    await expect(group.getByRole('status')).toContainText(reasoning[i]);
  }
  await expect(questions(lab).getByRole('status').locator('strong')).toHaveText(Array(5).fill(correct ? 'Correct.' : 'Try again.'));
  await expect(questions(lab).locator('input:checked')).toHaveCount(5);
}

async function cleared(lab: Locator) {
  await expect(questions(lab)).toHaveCount(5);
  await clearedGrades(lab);
  await expect(questions(lab).locator('input:checked')).toHaveCount(0);
}

for (const lesson of earlyLessons) {
  test(`${lesson.id}: all five correct/wrong grades and edit/seek/reset clearing`, async ({ page }) => {
    const lab = await openLab(page, lesson.id, lesson.slug);
    const input = lab.locator(`#${lesson.id}-${lesson.key}`);
    const original = await input.inputValue();
    // Literal default answers/reasoning above come from each existing exercise definition,
    // independently of the rendered options or whichever radio happens to be first.
    await allFiveExercises(lab, lesson.answers, lesson.reasoning);
    await expect(questions(lab).getByRole('status').locator('strong')).toHaveText(Array(5).fill('Correct.'));
    await keyboardGrades(lab, lesson.answers, lesson.reasoning, false);
    await input.fill(lesson.edit); await expect(input).toHaveValue(lesson.edit);
    await expect(lab.getByRole('alert')).toHaveCount(0); await cleared(lab);
    await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
    await expect(input).toHaveValue(original); await cleared(lab);

    await keyboardGrades(lab, lesson.answers, lesson.reasoning, true);
    const initialAnnouncement = await spoken(lab).textContent();
    await selectStep(lab, lesson.step);
    await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('1');
    await expect(spoken(lab)).toContainText(lesson.step);
    await expect(spoken(lab)).not.toHaveText(initialAnnouncement!); await cleared(lab);
    await lab.getByLabel('Calculation step', { exact: true }).selectOption('0');
    await expect(spoken(lab)).toHaveText(initialAnnouncement!); await cleared(lab);

    await keyboardGrades(lab, lesson.answers, lesson.reasoning, false);
    await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
    await expect(input).toHaveValue(original);
    await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
    await cleared(lab);
  });
}

test('IV-08: keyboard clear, described error, signed fraction recovery and neighboring focus', async ({ page }) => {
  const lab = await openLab(page, 'IV-08', 'one-training-step-hand-derived-backpropagation');
  const input = lab.getByRole('spinbutton', { name: 'Input x', exact: true });
  const target = lab.getByRole('spinbutton', { name: 'Target y', exact: true });
  await input.focus(); await input.press('ControlOrMeta+A'); await input.press('Backspace');
  await expect(input).toHaveValue(''); await visibleKeyboardFocus(input);
  const error = lab.getByRole('alert');
  await expect(error).toHaveAttribute('id', 'IV-08-error');
  await expect(error).toContainText('Input x: enter a finite number from -100 to 100.');
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await expect(input).toHaveAttribute('aria-describedby', 'IV-08-error');
  await expect(output(lab, 'loss')).toHaveCount(0); await expect(spoken(lab)).toHaveCount(0);
  for (const character of '-0.25') {
    await input.pressSequentially(character); await visibleKeyboardFocus(input);
  }
  await expect(input).toHaveValue('-0.25');
  await expect(input).toHaveAttribute('aria-invalid', 'false');
  await expect(input).not.toHaveAttribute('aria-describedby', /.+/);
  await expect(error).toHaveCount(0);
  await expect(output(lab, 'prediction')).toHaveText('0.25');
  await expect(output(lab, 'loss')).toHaveText('0.28125');
  await expect(spoken(lab)).toHaveAttribute('aria-live', 'polite');
  await expect(spoken(lab)).toHaveAttribute('aria-atomic', 'true');
  await expect(spoken(lab)).toContainText('loss 0.28125');
  await expect(spoken(lab)).toContainText('First affine layer');
  await expect(spoken(lab)).toContainText('z1 -0.25');
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
  await visibleKeyboardFocus(input);
  await input.press('Tab'); await visibleKeyboardFocus(target);
  await target.press('Shift+Tab'); await visibleKeyboardFocus(input);
});

test('shared PythonSource: real pre traversal, overflow scrolling and closed content skipped', async ({ page }) => {
  await openLab(page, 'IV-01', 'from-fixed-neurons-to-learning');
  const source = page.locator('details.python-source').first();
  const summary = source.locator(':scope > summary');
  const pre = source.locator(':scope > pre');
  const raw = await readFile(new URL('../../../code/python/p01/iv01.py', import.meta.url), 'utf8');
  await expect(source).not.toHaveAttribute('open', '');
  await summary.focus(); await summary.press('Enter');
  await expect(source).toHaveAttribute('open', ''); await visibleKeyboardFocus(summary);
  expect(await pre.locator('code').textContent()).toBe(raw);
  await expect(pre).toHaveAttribute('tabindex', '0');
  await summary.press('Tab'); await visibleKeyboardFocus(pre);
  const overflow = await pre.evaluate(element => ({ x: element.scrollWidth > element.clientWidth, y: element.scrollHeight > element.clientHeight }));
  if (overflow.x) {
    const before = await pre.evaluate(element => element.scrollLeft);
    await pre.press('ArrowRight');
    await expect.poll(() => pre.evaluate(element => element.scrollLeft)).toBeGreaterThan(before);
  } else if (overflow.y) {
    const before = await pre.evaluate(element => element.scrollTop);
    await pre.press('ArrowDown');
    await expect.poll(() => pre.evaluate(element => element.scrollTop)).toBeGreaterThan(before);
  }
  await visibleKeyboardFocus(pre);
  await pre.press('Shift+Tab'); await visibleKeyboardFocus(summary);
  await summary.press('Space'); await expect(source).not.toHaveAttribute('open', '');
  await visibleKeyboardFocus(summary); await expect(pre).not.toBeVisible();
  await summary.press('Tab');
  const helpers = page.getByText('Read the shared validation and JSON helpers', { exact: true });
  await visibleKeyboardFocus(helpers); await expect(pre).not.toBeFocused();
  await helpers.press('Shift+Tab'); await visibleKeyboardFocus(summary);
  await summary.press('Space'); await expect(source).toHaveAttribute('open', '');
  await visibleKeyboardFocus(summary); await summary.press('Tab'); await visibleKeyboardFocus(pre);
  expect(await pre.locator('code').textContent()).toBe(raw);
});

test('IV-01: target-only loss edit updates dedicated context and retains the original frame', async ({ page }) => {
  const lab = await openLab(page, 'IV-01', 'from-fixed-neurons-to-learning');
  const target = lab.getByRole('spinbutton', { name: 'Target y', exact: true });
  const originalFrame = 'Fixed forward calculation. The target is not an operand of the prediction.. product 2. prediction 2';
  await expect(spoken(lab)).toHaveText(`prediction 2. loss 4.5. nextPrediction 2. nextLoss 4.5. ${originalFrame}`);
  const trace = lab.locator('.trace');
  const selectedFrame = await trace.textContent();
  await target.focus(); await target.press('ControlOrMeta+A'); await target.press('1');
  await expect(target).toHaveValue('1'); await visibleKeyboardFocus(target);
  await expect(output(lab, 'prediction')).toHaveText('2');
  await expect(output(lab, 'loss')).toHaveText('0.5');
  await expect(spoken(lab)).toHaveAttribute('aria-live', 'polite');
  await expect(spoken(lab)).toHaveAttribute('aria-atomic', 'true');
  await expect(spoken(lab)).toHaveText(`prediction 2. loss 0.5. nextPrediction 2. nextLoss 0.5. ${originalFrame}`);
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0');
  await expect(trace).toHaveText(selectedFrame!); await visibleKeyboardFocus(target);
});
