import { test, expect, type Locator } from '@playwright/test';
import { allFiveExercises, clearedGrades, metric, number, openLab, output, selectStep, tensorValues, traceSpeech, uniqueOutputSelectors } from './support';

const slug = 'embedding-geometry-and-similarity';
const plane = (lab: Locator) => lab.getByRole('img', { name: 'Editable vectors A and B in a two dimensional plane', exact: true });
async function client(lab: Locator, x: number, y: number) {
  return plane(lab).evaluate((element, point) => {
    const svg = element as SVGSVGElement, matrix = svg.getScreenCTM();
    if (!matrix) throw new Error('SVG has no screen geometry.');
    const local = svg.createSVGPoint(); local.x = point.x; local.y = -point.y;
    const screen = local.matrixTransform(matrix); return { x: screen.x, y: screen.y };
  }, { x, y });
}
async function coordinates(lab: Locator, vector: 'a' | 'b') {
  return { x: Number(await lab.locator(`#IV-17-${vector}0`).inputValue()), y: Number(await lab.locator(`#IV-17-${vector}1`).inputValue()) };
}

test('IV-17 numeric/keyboard alternatives, zero cosine, trace/reset and all five explanations — unexecuted', async ({ page }) => {
  const lab = await openLab(page, 'IV-17', slug);
  await allFiveExercises(lab, [1, 0, 2, 0, 1], [/unit directions/, /matching coordinates/, /A−B=/, /canceling the positive scaling/, /division by zero/]);
  await selectStep(lab, 'Cosine of nonzero directions');
  await expect(traceSpeech(lab)).toHaveCount(1); await expect(traceSpeech(lab)).toContainText('cosineAvailable 1');
  const a0 = lab.getByRole('spinbutton', { name: 'Vector A feature 0', exact: true });
  await a0.focus(); await a0.press('ControlOrMeta+a'); await a0.press('2'); await a0.press('Tab');
  await expect(a0).toHaveValue('2'); await expect(output(lab, 'dot')).toHaveText('2');
  expect(await number(lab, 'cosine')).toBeCloseTo(1 / Math.sqrt(2), 12);
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0'); await clearedGrades(lab);
  await a0.fill('0'); await lab.getByLabel('Vector A feature 1', { exact: true }).fill('0');
  await expect(output(lab, 'dot')).toHaveText('0'); await expect(await metric(lab, 'cosineAvailable')).toHaveText('0');
  await expect(lab.locator('.tensor-inspector > dl').getByText('cosine', { exact: true })).toHaveCount(0);
  const geometry = lab.locator('div[aria-label="Interactive vector geometry"]');
  await expect(geometry.getByRole('status')).toContainText('Cosine unavailable');
  await selectStep(lab, 'Cosine unavailable: a zero vector has no direction'); await expect(traceSpeech(lab)).toContainText('cosineAvailable 0');
  await a0.fill('4.01'); await expect(lab.getByRole('alert')).toContainText('finite number'); await expect(plane(lab)).toHaveCount(0);
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  expect(await coordinates(lab, 'a')).toEqual({ x: 1, y: 0 }); expect(await coordinates(lab, 'b')).toEqual({ x: 1, y: 1 });
  await expect(output(lab, 'dot')).toHaveText('1'); await clearedGrades(lab); await uniqueOutputSelectors(lab);
});

test('IV-17 real pointer drag uses both coordinates atomically through a letterboxed non-square SVG — unexecuted', async ({ page }) => {
  const lab = await openLab(page, 'IV-17', slug); await tensorValues(lab, 'A');
  await plane(lab).evaluate(element => {
    const svg = element as SVGSVGElement, width = Math.min(560, svg.parentElement!.clientWidth);
    svg.style.width = `${width}px`; svg.style.height = `${width / 2}px`; svg.style.maxWidth = '100%';
  });
  await plane(lab).scrollIntoViewIfNeeded();
  const geometry = await plane(lab).evaluate(element => {
    const svg = element as SVGSVGElement, rect = svg.getBoundingClientRect(), matrix = svg.getScreenCTM();
    if (!matrix) throw new Error('Missing SVG screen transform.');
    svg.addEventListener('pointerdown', event => { svg.dataset.pointerId = String(event.pointerId); }, { once: true });
    return { width: rect.width, height: rect.height, a: matrix.a, d: matrix.d };
  });
  expect(geometry.width / geometry.height).toBeGreaterThan(1.9); expect(geometry.a).toBeCloseTo(geometry.d, 10);
  await lab.getByRole('region', { name: 'Five graded exercises', exact: true }).getByRole('radio').first().check();
  await selectStep(lab, 'Euclidean distance between endpoints');
  await lab.getByRole('region', { name: 'Five graded exercises', exact: true }).getByRole('radio').first().check();
  // Grading and trace controls can scroll the plane away before the gesture.
  await plane(lab).scrollIntoViewIfNeeded();
  const start = await client(lab, 1, 0), target = await client(lab, 2, 3);
  await page.mouse.move(start.x, start.y); await page.mouse.down();
  await lab.evaluate(element => {
    const root = element as HTMLElement, snapshots: number[][] = [];
    root.dataset.dragSnapshots = '[]';
    const observer = new MutationObserver(() => {
      snapshots.push([Number(root.querySelector<HTMLInputElement>('#IV-17-a0')!.value), Number(root.querySelector<HTMLInputElement>('#IV-17-a1')!.value), Number(root.querySelector('output[data-output="dot"]')!.textContent)]);
      root.dataset.dragSnapshots = JSON.stringify(snapshots);
    });
    observer.observe(root.querySelector('.tensor-inspector > dl')!, { subtree: true, childList: true, characterData: true });
  });
  await page.mouse.move(target.x, target.y);
  await expect.poll(async () => (await coordinates(lab, 'a')).x).toBeCloseTo(2, 1);
  const dragged = await coordinates(lab, 'a'); expect(dragged.y).toBeCloseTo(3, 1);
  expect(await number(lab, 'dot')).toBeCloseTo(5, 1);
  const pointer = await plane(lab).getAttribute('data-pointer-id'); expect(pointer).not.toBeNull();
  expect(await plane(lab).evaluate((element, id) => (element as SVGSVGElement).hasPointerCapture(Number(id)), pointer)).toBe(true);
  const snapshots = JSON.parse((await lab.getAttribute('data-drag-snapshots')) || '[]') as number[][];
  expect(snapshots.length).toBeGreaterThan(0);
  for (const [x, y, dot] of snapshots) {
    expect((x === 1 && y === 0) || (Math.abs(x - 2) < 0.05 && Math.abs(y - 3) < 0.05), 'No mixed old/new coordinate pair may be rendered').toBe(true);
    expect(dot).toBeCloseTo(x + y, 12);
  }
  await page.mouse.up();
  expect(await plane(lab).evaluate((element, id) => (element as SVGSVGElement).hasPointerCapture(Number(id)), pointer)).toBe(false);
  await expect(lab.getByLabel('Calculation step', { exact: true })).toHaveValue('0'); await clearedGrades(lab);
  const A = await tensorValues(lab, 'A'); expect(A).toEqual([dragged.x, dragged.y]);
  const coordinateTable = lab.getByRole('table', { name: 'Actual endpoint coordinates and projections onto the fixed axes', exact: true });
  expect((await coordinateTable.locator('tbody tr').first().locator('td').allTextContents()).map(Number)).toEqual(A);
  const endpoint = plane(lab).locator('[data-vector="A"]');
  expect(Number(await endpoint.getAttribute('cx'))).toBe(dragged.x); expect(Number(await endpoint.getAttribute('cy'))).toBe(-dragged.y);
  const scores = await Promise.all(['dot', 'distance', 'normA', 'cosine'].map(key => number(lab, key)));
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click();
  await lab.getByLabel('Vector A feature 0', { exact: true }).fill(String(dragged.x)); await lab.getByLabel('Vector A feature 1', { exact: true }).fill(String(dragged.y));
  expect(await Promise.all(['dot', 'distance', 'normA', 'cosine'].map(key => number(lab, key)))).toEqual(scores);
  await expect(traceSpeech(lab)).toHaveCount(1); await expect(traceSpeech(lab)).toContainText('a0'); await expect(traceSpeech(lab)).toContainText('a1');
});

test('IV-17 pointer cancellation releases capture and ends edits; outside-square drags bound both B coordinates — unexecuted', async ({ page }) => {
  const lab = await openLab(page, 'IV-17', slug); await plane(lab).scrollIntoViewIfNeeded();
  await plane(lab).evaluate(element => { const svg = element as SVGSVGElement; svg.addEventListener('pointerdown', event => { svg.dataset.pointerId = String(event.pointerId); }); });
  const start = await client(lab, 1, 1), target = await client(lab, 2, -2);
  await page.mouse.move(start.x, start.y); await page.mouse.down(); await page.mouse.move(target.x, target.y);
  const before = await coordinates(lab, 'b'); expect(before.x).toBeCloseTo(2, 1); expect(before.y).toBeCloseTo(-2, 1);
  const pointerId = Number(await plane(lab).getAttribute('data-pointer-id'));
  await plane(lab).dispatchEvent('pointercancel', { pointerId, pointerType: 'mouse', bubbles: true });
  expect(await plane(lab).evaluate((element, id) => (element as SVGSVGElement).hasPointerCapture(id), pointerId)).toBe(false);
  const afterCancel = await client(lab, -3, 1); await page.mouse.move(afterCancel.x, afterCancel.y); await page.mouse.up();
  expect(await coordinates(lab, 'b')).toEqual(before);
  const restart = await client(lab, before.x, before.y), outside = await client(lab, 4.8, 4.8);
  await page.mouse.move(restart.x, restart.y); await page.mouse.down(); await page.mouse.move(outside.x, outside.y); await page.mouse.up();
  expect(await coordinates(lab, 'b')).toEqual({ x: 4, y: 4 }); expect(await tensorValues(lab, 'B')).toEqual([4, 4]);
  await lab.getByRole('button', { name: 'Reset example', exact: true }).click(); expect(await coordinates(lab, 'b')).toEqual({ x: 1, y: 1 });
});
