import { describe, expect, it } from 'vitest';
import { h } from 'preact';
import { render } from 'preact-render-to-string';
import ActivationHero from '../../../src/parts/p01/hero/ActivationHero';
import { EXPLORE_START, INPUT, RIGHT, SIGMOID_STOP, STOPS, TL, activationFrame, activationRow } from '../../../src/parts/p01/hero/activation-hero';

const exp = Math.exp(6);
const tanh = (exp - 1) / (exp + 1);
const tanhSlope = 4 * exp / (exp + 1) ** 2;

describe('IV-03 hero: local slope scales the backward signal', () => {
  it('uses the unit origin slope and a small nonzero tail slope', () => {
    expect(activationFrame(TL.end('curve')).row).toMatchObject({ activation: 'tanh', z: 0, output: 0, slope: 1 });
    expect(RIGHT.output).toBeCloseTo(tanh, 14);
    expect(RIGHT.slope).toBeCloseTo(tanhSlope, 14);
    expect(RIGHT.slope).toBeGreaterThan(0);
    expect(activationFrame(TL.end('slide')).row).toEqual(RIGHT);
  });

  it('holds every stop and compares all three curves at the same positive input', () => {
    for (const stop of STOPS) expect(activationFrame(stop).atRest, String(stop)).toBe(true);
    expect(STOPS.at(-1)).toBe(TL.total);
    const sigmoid = activationFrame(SIGMOID_STOP).row!;
    expect(sigmoid).toMatchObject({ activation: 'sigmoid', z: 3 });
    expect(sigmoid.output).toBeCloseTo(1 / (1 + Math.exp(-3)), 14);
    expect(sigmoid.slope).toBeCloseTo(Math.exp(3) / (1 + Math.exp(3)) ** 2, 14);
    expect(activationFrame(TL.end('compare')).row).toMatchObject({ activation: 'relu', z: 3, output: 3, slope: 1 });
  });

  it('distinguishes the negative branch from the kink convention', () => {
    expect(activationFrame(TL.end('negative')).row).toMatchObject({ activation: 'relu', z: -3, output: 0, slope: 0, kink: false });
    expect(activationFrame(TL.end('kink')).row).toMatchObject({ activation: 'relu', z: 0, output: 0, slope: 0, kink: true });
    expect(activationRow('relu', -INPUT.step)).toMatchObject({ slope: 0, kink: false });
    expect(activationRow('relu', INPUT.step)).toMatchObject({ slope: 1, kink: false });
  });

  it('shrinks the signal as the dot moves into the tail', () => {
    const moving = activationFrame(TL.start('slide') + 2.5);
    expect(moving.row).toBeNull();
    expect(moving.picture.z).toBeGreaterThan(0);
    expect(moving.picture.output).toBeGreaterThan(0);
    expect(moving.picture.slope).toBeLessThan(1);
    expect(moving.picture.slope).toBeGreaterThan(RIGHT.slope);
  });

  it('starts Explore on the shoulder where either direction changes the slope', () => {
    const { z, activation } = EXPLORE_START, middle = activationFrame(TL.total).row!.slope;
    expect(middle).toBeGreaterThan(activationRow(activation, z + INPUT.step).slope);
    expect(middle).toBeLessThan(activationRow(activation, z - INPUT.step).slope);
  });

  it('starts on the prediction hold with only the origin values', () => {
    const html = render(h(ActivationHero, {}));
    expect(html).toContain('data-beat="guess"');
    expect(html).toContain('data-signal="1"');
    expect(html.match(/aria-pressed="false"/g)).toHaveLength(3);
    expect(html).not.toContain('0.995');
    expect(html).not.toContain('0.99%');
  });
});
