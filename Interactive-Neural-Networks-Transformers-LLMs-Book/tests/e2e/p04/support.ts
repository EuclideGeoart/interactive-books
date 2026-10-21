import { expect, type Locator } from '@playwright/test';
export { allFiveExercises, uniqueOutputSelectors } from '../p02/dag-test-support';
export { openLab, output } from '../p01/support';
export { selectStep } from '../p02/vector-test-support';
export { clearedGrades, inspector, metric, number, tensorValues, traceSpeech } from '../p03/support';

export async function tableRegions(lab: Locator) {
  // Every table owns one separately labelled keyboard-focusable scroll region.
  for (const table of await lab.getByRole('table').all()) {
    const wrapper = table.locator('..');
    await expect(wrapper).toHaveClass('table-scroll'); await expect(wrapper).toHaveAttribute('role', 'region');
    await expect(wrapper).toHaveAttribute('tabindex', '0');
    expect((await wrapper.getAttribute('aria-label'))?.trim().length).toBeGreaterThan(0);
    await expect(wrapper.getByRole('table')).toHaveCount(1);
  }
}

export async function alignedPlot(lab: Locator, kind: string, plain: number[], gate: number[]) {
  const figure = lab.locator(`figure[data-plot="${kind}"]`), svg = figure.getByRole('img');
  await expect(svg).toHaveCount(1); await expect(svg.locator('desc')).toContainText('Signed linear');
  const low = Math.min(0, ...plain, ...gate), high = Math.max(0, ...plain, ...gate);
  const domainLow = low === high ? -1.16 : low - (high - low) * 0.08;
  const domainHigh = low === high ? 1.16 : high + (high - low) * 0.08;
  const label = kind === 'states' ? 'State' : 'Derivative with respect to h0';
  for (const [branch, data] of [plain, gate].entries()) {
    const series = svg.locator('polyline').nth(branch);
    const points = (await series.getAttribute('points'))!.split(' ').map(p => p.split(',').map(Number));
    expect(points).toHaveLength(data.length);
    for (const [t, value] of data.entries()) {
      expect(points[t][0]).toBeCloseTo(115 + 510 * t / (data.length - 1), 10);
      expect(points[t][1]).toBeCloseTo(200 - 155 * (value - domainLow) / (domainHigh - domainLow), 10);
      await expect(svg.locator('g > title').filter({ hasText: `${branch ? 'Fixed gate' : 'Plain'}; t=${t}; ${label}=${value}` })).toHaveCount(1);
    }
  }
  await expect(svg.locator('circle')).toHaveCount(plain.length); await expect(svg.locator('rect')).toHaveCount(gate.length);
}
