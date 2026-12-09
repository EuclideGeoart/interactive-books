import { h } from 'preact';
import { render } from 'preact-render-to-string';
import { describe, expect, it } from 'vitest';
import ChainHero from '../../src/lessons/calculus/ChainHero';
import { CHAIN_HOLDS, CHAIN_STOPS, CHAIN_TIMELINE as tl, DX_MIN, INNER_STOP, START, chainFrame, exactChain, guessFeedback } from '../../src/lessons/calculus/chain-hero';
import { rational, toNumber } from '../../src/math/quantity/rational';

describe('Chain hero', () => {
  it('holds for the prediction and provides each held case as a reduced-motion stop', () => {
    expect(tl.total).toBe(31);
    expect(CHAIN_HOLDS).toEqual([tl.end('guess')]);
    expect(chainFrame(CHAIN_HOLDS[0])).toMatchObject({ guessable: true, landed: 0 });
    expect(CHAIN_STOPS).toEqual([3, 7, INNER_STOP, 15, 19, 23.5, 28, 31]);
    for (const stop of CHAIN_STOPS) expect(chainFrame(stop).atRest).toBe(true);
  });

  it('derives both local factors and changes exactly at the original input', () => {
    expect(exactChain(START)).toMatchObject({
      u: rational(5n, 4n), y: rational(25n, 32n), inner: rational(3n), outer: rational(5n, 4n),
      product: rational(15n, 4n), du: rational(3n, 4n), dy: rational(15n, 16n), finite: rational(689n, 128n),
    });
  });

  it('transfers the nudge continuously with no exact readout until each landing', () => {
    const base = tl.start('reveal');
    expect(chainFrame(base + 1)).toMatchObject({ atRest: false, landed: 0, exact: null });
    expect(chainFrame(INNER_STOP)).toMatchObject({ atRest: true, landed: 1, transfer: null });
    const outbound = chainFrame(base + 5);
    expect(outbound).toMatchObject({ atRest: false, landed: 1, exact: null });
    expect(outbound.transfer!.lane).toBeGreaterThan(1);
    expect(outbound.transfer!.lane).toBeLessThan(2);
    expect(outbound.transfer!.length).toBeGreaterThan(.75);
    expect(outbound.transfer!.length).toBeLessThan(.9375);
    expect(chainFrame(tl.end('reveal'))).toMatchObject({ atRest: true, landed: 2, transfer: null });
  });

  it('reverses the local nudge at negative x and collapses the output at a flat outer rate', () => {
    expect(chainFrame(tl.end('reverse'))).toMatchObject({
      lengths: [.25, -.75, -.9375], exact: { inner: rational(-3n), product: rational(-15n, 4n) },
    });
    expect(chainFrame(tl.end('flat'))).toMatchObject({
      lengths: [.25, .5, 0], exact: { outer: rational(0n), product: rational(0n), actualDy: rational(81n, 512n) },
    });
  });

  it('keeps the finite ratio distinct and moves it toward the derivative with a smaller nudge', () => {
    const large = chainFrame(tl.total).exact!;
    const small = chainFrame(tl.total, { ...START, dx: DX_MIN }).exact!;
    expect(small.product).toEqual(large.product);
    expect(toNumber(small.finite)).toBeGreaterThan(toNumber(small.product));
    expect(toNumber(small.finite)).toBeLessThan(toNumber(large.finite));
    expect(chainFrame(tl.total, { x: 1.25, dx: DX_MIN })).toMatchObject({
      exact: { product: rational(45n, 32n), finite: rational(13489n, 8192n) },
    });
    expect(chainFrame(tl.total, START, true).exact).toBeNull();
  });

  it('builds the read caption and prediction gap from the model', () => {
    expect(chainFrame(tl.end('read')).caption).toContain('g′(x) = 3 and f′(u) = 5/4');
    expect(guessFeedback(1.75)).toBe(' Your guess was off by 2.');
    expect(guessFeedback(3.75)).toBe(' Your guess was exactly right.');
  });

  it('server-renders the prediction without the answer or any landed derivative intervals', () => {
    const html = render(h(ChainHero, { scope: 'unit-iii6' }));
    expect(html).toContain('data-stage="hero-chain-rule"');
    expect(html).toContain('data-beat="guess"');
    expect(html).toContain('data-part="guess-interval"');
    expect(html).not.toMatch(/data-equation|data-part="(?:du|dy)"|15\/4|local output interval/);
  });
});
