// SOURCE ONLY — all clocks below are synthetic fixtures; every test/call is UNRUN.
import { afterEach, expect, it, vi } from 'vitest';
import * as workModule from '../../../src/parts/p15/model/timing-work';
import { createToyTiming, type TimingEnvironment, type TimingState } from '../../../src/parts/p15/model/toy-timing';

function synthetic(samples = [10, 12, 20, 26, 30, 34]) {
  let index = 0, yields = 0;
  const environment: TimingEnvironment = { now: vi.fn(() => samples[index++]), yield: vi.fn(async () => { yields++; }) };
  return { environment, yields: () => yields };
}
function held() {
  const release: (() => void)[] = [];
  let sample = 0;
  const environment: TimingEnvironment = { now: () => sample++, yield: () => new Promise<void>(resolve => { release.push(resolve); }) };
  return { environment, release };
}
afterEach(() => vi.restoreAllMocks());

it('performs no construction/invalidation clock, scheduler, workload, or placeholder observation — UNRUN', () => {
  const clock = synthetic(), observer = vi.fn(), factory = vi.spyOn(workModule, 'createToyWork');
  const timing = createToyTiming(observer, clock.environment);
  expect(timing.getState()).toEqual({ status: 'NOT_MEASURED', revision: 0, reports: [] });
  expect(Object.isFrozen(timing.getState())).toBe(true);
  expect(Object.keys(timing.getState())).toEqual(['status', 'revision', 'reports']);
  expect(factory).not.toHaveBeenCalled(); expect(clock.environment.now).not.toHaveBeenCalled();
  expect(clock.environment.yield).not.toHaveBeenCalled(); expect(observer).not.toHaveBeenCalled();
  timing.invalidate(); expect(timing.getState().status).toBe('STALE');
  expect(factory).not.toHaveBeenCalled(); expect(clock.environment.now).not.toHaveBeenCalled();
});
it('runs the actual fixed kernel exactly2+3*128 times; clock intervals contain no yields or inspection — UNRUN', async () => {
  const originalFactory = workModule.createToyWork;
  let units = 0;
  const clockCounts: number[] = [], yieldCounts: number[] = [], samples = [10, 12, 20, 26, 30, 34];
  const inspect = vi.fn();
  vi.spyOn(workModule, 'createToyWork').mockImplementation(rows => {
    const actual = originalFactory(rows);
    return Object.freeze({ rows, run() { units++; return actual.run(); }, inspect() { inspect(); return actual.inspect(); } });
  });
  const environment: TimingEnvironment = {
    now() { clockCounts.push(units); return samples[clockCounts.length - 1]; },
    async yield() { yieldCounts.push(units); },
  };
  const published: Readonly<TimingState>[] = [], timing = createToyTiming(value => { published.push(value); }, environment);
  await timing.start(3);
  expect(units).toBe(386); expect(clockCounts).toEqual([2, 130, 130, 258, 258, 386]);
  expect(yieldCounts).toEqual([2, 130, 258]); expect(inspect).not.toHaveBeenCalled();
  expect(published.map(value => value.status)).toEqual(['RUNNING', 'COMPLETE']);
  const report = timing.getState().reports[0];
  expect(report.provenance).toBe('SYNTHETIC_HARNESS'); expect(report.rows).toBe(3);
  expect(report.trials.map(value => value.durationMs)).toEqual([2, 6, 4]);
  expect(report.trials.map(value => value.checksum)).toEqual([1536, 1536, 1536]);
  expect(report.medianMs).toBe(4); expect(report.unitsPerSecond).toBe(32000);
  expect(report.rowEvaluationsPerSecond).toBe(96000); expect(report.amortizedMsPerUnit).toBe(1 / 32);
  expect(report.totalUnits).toBe(386); expect(report.totalRowEvaluations).toBe(1158);
  expect(Object.isFrozen(report)).toBe(true); expect(Object.isFrozen(report.trials[0])).toBe(true);
});
it('keeps at most one complete report per fixed preset and invalidates BOTH on any settings edit — UNRUN', async () => {
  let sample = 0;
  const timing = createToyTiming(() => {}, { now: () => sample++, async yield() {} });
  await timing.start(3); await timing.start(1); await timing.start(3);
  expect(timing.getState().reports.map(report => report.rows)).toEqual([1, 3]);
  expect(timing.getState().reports[0].trials.map(trial => trial.checksum)).toEqual([384, 384, 384]);
  const old = timing.getState(); timing.invalidate();
  expect(timing.getState().status).toBe('STALE'); expect(timing.getState().revision).toBe(1);
  expect(timing.getState().reports).toEqual([]); expect(old.reports).toHaveLength(2);
});
it('refuses overlapping starts and ignores an old continuation after cancel and a new run — UNRUN', async () => {
  const clock = held(), notify = vi.fn(), timing = createToyTiming(notify, clock.environment);
  const old = timing.start(1);
  expect(await timing.start(3)).toBe(false); expect(clock.release).toHaveLength(1);
  timing.cancel(); expect(timing.getState().status).toBe('CANCELLED');
  const next = timing.start(3); expect(timing.getState().status).toBe('RUNNING');
  const count = notify.mock.calls.length;
  clock.release[0](); await old;
  expect(notify.mock.calls).toHaveLength(count); expect(timing.getState().status).toBe('RUNNING');
  clock.release[1](); await Promise.resolve();
  clock.release[2](); await Promise.resolve();
  clock.release[3](); await next;
  expect(timing.getState().reports.map(report => report.rows)).toEqual([3]);
});
it('observes edit/dispose cancellation at a yield and never publishes or clocks after disposal — UNRUN', async () => {
  const clock = held(), notify = vi.fn(), timing = createToyTiming(notify, clock.environment);
  const first = timing.start(1); timing.invalidate(); clock.release[0](); await first;
  expect(timing.getState().status).toBe('STALE'); expect(timing.getState().reports).toEqual([]);
  const second = timing.start(3), count = notify.mock.calls.length;
  timing.dispose(); clock.release[1](); await second;
  expect(timing.getState().status).toBe('CANCELLED'); expect(notify.mock.calls).toHaveLength(count);
  expect(await timing.start(1)).toBe(false); timing.invalidate(); timing.cancel();
  expect(notify.mock.calls).toHaveLength(count);
});
it('rejects equal/backwards/nonfinite/negative clocks, including backwards between trials, without numeric fallback — UNRUN', async () => {
  for (const samples of [[1, 1], [2, 1], [NaN, 2], [1, Infinity], [-1, 1], [1, 2, 1, 3]]) {
    const clock = synthetic(samples), timing = createToyTiming(() => {}, clock.environment);
    await timing.start(1);
    expect(timing.getState().status).toBe('UNAVAILABLE'); expect(timing.getState().reports).toEqual([]);
    expect(timing.getState()).not.toHaveProperty('medianMs');
  }
});
it('does not admit a finite-duration trial whose resulting rate overflows — UNRUN', async () => {
  const clock = synthetic([0, Number.MIN_VALUE, 0, Number.MIN_VALUE, 0, Number.MIN_VALUE]);
  // Use increasing values so this fixture reaches rate admission rather than backwards-clock rejection.
  const values = [0, Number.MIN_VALUE, Number.MIN_VALUE, 2 * Number.MIN_VALUE, 2 * Number.MIN_VALUE, 3 * Number.MIN_VALUE];
  let index = 0; clock.environment.now = () => values[index++];
  const timing = createToyTiming(() => {}, clock.environment); await timing.start(1);
  expect(timing.getState().status).toBe('UNAVAILABLE'); expect(timing.getState().reports).toEqual([]);
  expect(timing.getState().reason).toContain('finite positive rates');
});
it('preserves unknown clock/yield/observer object identity and does not strand RUNNING — UNRUN', async () => {
  for (const site of ['clock', 'yield', 'observer']) {
    const marker = { unexpected: site };
    const environment: TimingEnvironment = { now() { if (site === 'clock') throw marker; return 1; },
      async yield() { if (site === 'yield') throw marker; } };
    const timing = createToyTiming(() => { if (site === 'observer') throw marker; }, environment);
    await expect(timing.start(1)).rejects.toBe(marker);
    expect(timing.getState().status).toBe('UNAVAILABLE'); expect(timing.getState().reports).toEqual([]);
  }
});
it('requires actual workload checksums rather than accepting clock samples alone — UNRUN', async () => {
  const originalFactory = workModule.createToyWork;
  let calls = 0;
  vi.spyOn(workModule, 'createToyWork').mockImplementation(rows => {
    const actual = originalFactory(rows);
    return { rows, inspect: actual.inspect, run() { const checksum = actual.run(); return ++calls === 3 ? checksum + 1 : checksum; } };
  });
  const clock = synthetic(), timing = createToyTiming(() => {}, clock.environment);
  await timing.start(1);
  expect(timing.getState().status).toBe('UNAVAILABLE'); expect(timing.getState().reason).toContain('checksum');
  expect(timing.getState().reports).toEqual([]); expect(calls).toBe(130);
});
it('factory evidence is complete, detached, immutable and recomputed by subsequent actual runs — UNRUN', () => {
  for (const rows of [1, 3]) {
    const work = workModule.createToyWork(rows);
    expect(() => work.inspect()).toThrow('before a completed run');
    const checksum = work.run(), first = work.inspect();
    expect(checksum).toBe(rows === 1 ? 3 : 12); expect(first.Y).toEqual(rows === 1 ? [1, 2] : [1, 2, 0, 3, 2, 4]);
    expect(first.affine1).toHaveLength(rows * 20); expect(first.affine2).toHaveLength(rows * 20);
    expect(Object.is(first.affine2[7], -0)).toBe(true);
    expect(Object.isFrozen(first)).toBe(true); expect(Object.isFrozen(first.Y)).toBe(true);
    work.run(); const second = work.inspect();
    expect(second).toEqual(first); expect(second).not.toBe(first); expect(second.Y).not.toBe(first.Y);
  }
});

// Rejectable yields model old continuations; no real clock or alternate numerical kernel.
function rejectable() {
  const pending: { resolve(): void; reject(error: unknown): void }[] = [];
  let sample = 0;
  const environment: TimingEnvironment = { now: vi.fn(() => sample++),
    yield: vi.fn(() => new Promise<void>((resolve, reject) => { pending.push({ resolve, reject }); })) };
  return { environment, pending };
}
it('preserves a replacement active token when a RUNNING observer cancels/invalidates and then throws — UNRUN', async () => {
  for (const action of ['cancel', 'invalidate'] as const) {
    const clock = rejectable(), marker = { observer: action }, publications: string[] = [];
    let timing: ReturnType<typeof createToyTiming>, replaced = false, replacement: Promise<boolean> | undefined;
    timing = createToyTiming(state => {
      publications.push(state.status);
      if (!replaced && state.status === 'RUNNING') {
        replaced = true; timing[action](); replacement = timing.start(3); throw marker;
      }
    }, clock.environment);
    await expect(timing.start(1)).rejects.toBe(marker);
    expect(timing.getState().status).toBe('RUNNING'); expect(await timing.start(1)).toBe(false);
    expect(clock.pending).toHaveLength(1); expect(clock.environment.now).not.toHaveBeenCalled();
    const published = publications.length;
    clock.pending[0].resolve(); await Promise.resolve();
    clock.pending[1].resolve(); await Promise.resolve(); clock.pending[2].resolve(); await replacement;
    expect(publications.slice(published)).toEqual(['COMPLETE']);
    expect(timing.getState().reports.map(report => report.rows)).toEqual([3]);
    expect(timing.getState().reports[0].revision).toBe(action === 'invalidate' ? 1 : 0);
  }
});
it('keeps a genuinely admitted COMPLETE report if its observer throws, and never republishes a failing terminal notification — UNRUN', async () => {
  for (const target of ['COMPLETE', 'UNAVAILABLE']) {
    const marker = { terminal: target }, publications: string[] = [];
    const clock = synthetic(target === 'COMPLETE' ? [10,12,20,26,30,34] : [1,1]);
    const timing = createToyTiming(state => { publications.push(state.status); if (state.status === target) throw marker; }, clock.environment);
    await expect(timing.start(1)).rejects.toBe(marker);
    expect(publications).toEqual(['RUNNING', target]); expect(timing.getState().status).toBe(target);
    expect(timing.getState().reports).toHaveLength(target === 'COMPLETE' ? 1 : 0);
    if (target === 'COMPLETE') expect(timing.getState().reports[0].trials.map(trial => trial.checksum)).toEqual([384,384,384]);
  }
});
it('does not overwrite a newer revision when a terminal observer invalidates, starts a replacement and throws — UNRUN', async () => {
  for (const target of ['COMPLETE', 'UNAVAILABLE']) {
    const clock = rejectable(), marker = { terminalReplacement: target };
    let samples = 0;
    clock.environment.now = vi.fn(() => { samples++; return target === 'UNAVAILABLE' && samples <= 2 ? 1 : samples; });
    let timing: ReturnType<typeof createToyTiming>, replaced = false, replacement: Promise<boolean> | undefined;
    const publications: string[] = [];
    timing = createToyTiming(state => {
      publications.push(state.status);
      if (!replaced && state.status === target) {
        replaced = true; timing.invalidate(); replacement = timing.start(3); throw marker;
      }
    }, clock.environment);
    const old = timing.start(1), rejection = expect(old).rejects.toBe(marker);
    clock.pending[0].resolve(); await Promise.resolve();
    if (target === 'COMPLETE') {
      clock.pending[1].resolve(); await Promise.resolve(); clock.pending[2].resolve();
    }
    await rejection;
    expect(timing.getState().status).toBe('RUNNING'); expect(timing.getState().revision).toBe(1);
    expect(timing.getState().reports).toEqual([]); expect(await timing.start(1)).toBe(false);
    const firstReplacementYield = target === 'COMPLETE' ? 3 : 1, previousPublications = publications.length;
    clock.pending[firstReplacementYield].resolve(); await Promise.resolve();
    clock.pending[firstReplacementYield + 1].resolve(); await Promise.resolve();
    clock.pending[firstReplacementYield + 2].resolve(); await replacement;
    expect(publications.slice(previousPublications)).toEqual(['COMPLETE']);
    expect(timing.getState().reports.map(report => [report.rows, report.revision])).toEqual([[3,1]]);
  }
});
it('rejects an obsolete yielded promise by original identity after cancel/edit/dispose without clocks, work, publication or newer-token cleanup — UNRUN', async () => {
  const originalFactory = workModule.createToyWork;
  for (const action of ['cancel', 'invalidate', 'dispose'] as const) {
    const clock = rejectable(), marker = { oldYield: action }, observer = vi.fn(); let units = 0;
    const spy = vi.spyOn(workModule,'createToyWork').mockImplementation(rows => {
      const real = originalFactory(rows); return { rows, inspect: real.inspect, run() { units++; return real.run(); } };
    });
    try {
      const timing = createToyTiming(observer,clock.environment), old = timing.start(1), rejection = expect(old).rejects.toBe(marker);
      timing[action](); const replacement = action === 'dispose' ? undefined : timing.start(3);
      const saved = { units, clocks: vi.mocked(clock.environment.now).mock.calls.length,
        yields: vi.mocked(clock.environment.yield).mock.calls.length, published: observer.mock.calls.length };
      clock.pending[0].reject(marker); await rejection;
      expect(units).toBe(saved.units); expect(clock.environment.now).toHaveBeenCalledTimes(saved.clocks);
      expect(clock.environment.yield).toHaveBeenCalledTimes(saved.yields); expect(observer).toHaveBeenCalledTimes(saved.published);
      expect(timing.getState().reports).toEqual([]); expect(await timing.start(1)).toBe(false);
      if (replacement) {
        expect(timing.getState().status).toBe('RUNNING');
        clock.pending[1].resolve(); await Promise.resolve(); clock.pending[2].resolve(); await Promise.resolve();
        clock.pending[3].resolve(); await replacement;
        expect(timing.getState().reports.map(report => report.rows)).toEqual([3]);
      } else expect(timing.getState().status).toBe('CANCELLED');
    } finally { spy.mockRestore(); }
  }
});
it('disposes during an inter-trial hold and performs no later clock/work/scheduler/notification after resolution — UNRUN', async () => {
  const originalFactory = workModule.createToyWork, clock = rejectable(), observer = vi.fn(); let units = 0;
  vi.spyOn(workModule,'createToyWork').mockImplementation(rows => {
    const real = originalFactory(rows); return { rows, inspect: real.inspect, run() { units++; return real.run(); } };
  });
  const timing = createToyTiming(observer,clock.environment), pending = timing.start(3);
  clock.pending[0].resolve(); await Promise.resolve();
  expect(units).toBe(130); expect(clock.environment.now).toHaveBeenCalledTimes(2);
  expect(clock.environment.yield).toHaveBeenCalledTimes(2); expect(observer).toHaveBeenCalledTimes(1);
  timing.dispose(); clock.pending[1].resolve(); await pending;
  expect(units).toBe(130); expect(clock.environment.now).toHaveBeenCalledTimes(2);
  expect(clock.environment.yield).toHaveBeenCalledTimes(2); expect(observer).toHaveBeenCalledTimes(1);
  expect(timing.getState().status).toBe('CANCELLED'); expect(await timing.start(1)).toBe(false);
});
it('withholds all candidate timing on warmup, later checksum/clock failure or an actual-work exception — UNRUN', async () => {
  const originalFactory = workModule.createToyWork;
  for (const mode of ['warmup', 'secondChecksum', 'thirdClock', 'workException']) {
    let units = 0; const marker = { actualWork: mode };
    const spy = vi.spyOn(workModule,'createToyWork').mockImplementation(rows => {
      const real = originalFactory(rows);
      return { rows, inspect: real.inspect, run() {
        units++; const checksum = real.run();
        if (mode === 'workException' && units === 131) throw marker;
        if ((mode === 'warmup' && units === 1) || (mode === 'secondChecksum' && units === 131)) return checksum + 1;
        return checksum;
      } };
    });
    try {
      const clock = synthetic(mode === 'thirdClock' ? [10,12,20,26,30,30] : undefined);
      const observer = vi.fn(), timing = createToyTiming(observer,clock.environment), pending = timing.start(1);
      if (mode === 'workException') await expect(pending).rejects.toBe(marker); else await pending;
      expect(timing.getState().status).toBe('UNAVAILABLE'); expect(timing.getState().reports).toEqual([]);
      expect(observer.mock.calls.some(([state]) => state.status === 'COMPLETE')).toBe(false);
      expect(units).toBe(({warmup:1,secondChecksum:258,thirdClock:386,workException:131} as Record<string,number>)[mode]);
      expect(clock.environment.now).toHaveBeenCalledTimes(({warmup:0,secondChecksum:4,thirdClock:6,workException:3} as Record<string,number>)[mode]);
      expect(clock.environment.yield).toHaveBeenCalledTimes(({warmup:0,secondChecksum:2,thirdClock:3,workException:2} as Record<string,number>)[mode]);
    } finally { spy.mockRestore(); }
  }
});
it('labels an injected environment synthetic even when it delegates through the ordinary clock facility, with only fake samples — UNRUN', async () => {
  let sample = 0;
  const ordinary = vi.spyOn(performance,'now').mockImplementation(() => sample++);
  const timing = createToyTiming(() => {}, { now: () => performance.now(), async yield() {} });
  await timing.start(1);
  expect(ordinary).toHaveBeenCalledTimes(6); expect(timing.getState().reports[0].provenance).toBe('SYNTHETIC_HARNESS');
});
it('rejects malformed nonnumeric samples and invalid factory presets rather than coercing them — UNRUN', async () => {
  for (const value of ['2', null, undefined, true, {}]) {
    const clock = synthetic([1,value] as any), timing = createToyTiming(() => {},clock.environment);
    await timing.start(1); expect(timing.getState().status).toBe('UNAVAILABLE'); expect(timing.getState().reports).toEqual([]);
  }
  const clock = synthetic(), timing = createToyTiming(() => {},clock.environment);
  for (const rows of [0,2,4,-0,1.5,true,'1',NaN,Infinity]) await expect(timing.start(rows as any)).rejects.toBeDefined();
  expect(timing.getState().status).toBe('NOT_MEASURED'); expect(clock.environment.now).not.toHaveBeenCalled();
  expect(clock.environment.yield).not.toHaveBeenCalled();
});
it('reports absent default monotonic-clock support as unavailable without a wall-clock fallback — UNRUN', async () => {
  vi.stubGlobal('performance',undefined);
  const wallClock=vi.spyOn(Date,'now').mockImplementation(()=>{throw Error('A Date fallback is forbidden.');});
  try {
    const timing=createToyTiming(()=>{}); await timing.start(1);
    expect(timing.getState().status).toBe('UNAVAILABLE'); expect(timing.getState().reports).toEqual([]);
    expect(wallClock).not.toHaveBeenCalled();
  } finally { vi.unstubAllGlobals(); }
});
