import { createToyWork } from './timing-work';

export type TimingStatus = 'NOT_MEASURED' | 'RUNNING' | 'COMPLETE' | 'CANCELLED' | 'STALE' | 'UNAVAILABLE';
export interface TimingEnvironment { now(): number; yield(): Promise<void> }
export interface TimingTrial { beginMs: number; endMs: number; durationMs: number; checksum: number }
export interface TimingObservation {
  rows: 1 | 3; revision: number; provenance: 'LOCAL_BROWSER' | 'SYNTHETIC_HARNESS';
  algorithm: 'iv64-mlp-ordered-fold-v1'; trials: readonly Readonly<TimingTrial>[];
  medianMs: number; unitsPerSecond: number; rowEvaluationsPerSecond: number; amortizedMsPerUnit: number;
  unitsPerTrial: 128; warmupUnits: 2; trialCount: 3; totalUnits: 386; totalRowEvaluations: number;
}
export interface TimingState {
  status: TimingStatus; revision: number; reports: readonly Readonly<TimingObservation>[];
  selectedRows?: 1 | 3; reason?: string;
}
export interface ToyTiming {
  getState(): Readonly<TimingState>;
  start(rows: 1 | 3): Promise<boolean>;
  cancel(): void; invalidate(): void; dispose(): void;
}

// Construction does no work: the default clock and scheduler are called only by start.
export function createToyTiming(notify: (state: Readonly<TimingState>) => void, injected?: TimingEnvironment): ToyTiming {
  const environment: TimingEnvironment = injected ?? {
    now: () => typeof globalThis.performance?.now === 'function' ? globalThis.performance.now() : NaN,
    yield: () => new Promise(resolve => setTimeout(resolve, 0)),
  };
  const provenance = injected === undefined ? 'LOCAL_BROWSER' as const : 'SYNTHETIC_HARNESS' as const;
  let revision = 0, disposed = false;
  let active: { revision: number; rows: 1 | 3 } | undefined;
  let state: Readonly<TimingState> = Object.freeze({ status: 'NOT_MEASURED', revision, reports: Object.freeze([]) });
  function publish(next: TimingState): void {
    state = Object.freeze({ ...next, reports: Object.freeze([...next.reports]) });
    notify(state);
  }
  function cancel(): void {
    if (disposed || !active) return;
    active = undefined;
    publish({ status: 'CANCELLED', revision, reports: state.reports,
      reason: 'Cancelled. A synchronous trial finishes before cancellation can be observed.' });
  }
  function invalidate(): void {
    if (disposed) return;
    active = undefined; revision++;
    publish({ status: 'STALE', revision, reports: [], reason: 'Settings changed. Previous timing values are no longer current.' });
  }
  function dispose(): void {
    disposed = true; active = undefined;
    if (state.status === 'RUNNING') state = Object.freeze({ status: 'CANCELLED', revision, reports: state.reports,
      reason: 'The timing view was disposed. Its pending continuation cannot publish.' });
  }
  async function start(rows: 1 | 3): Promise<boolean> {
    if (disposed || active) return false;
    // The real factory validates the preset before allocating; no interchangeable test kernel exists.
    const work = createToyWork(rows);
    const token = { revision, rows };
    active = token;
    const current = () => !disposed && active === token && revision === token.revision;
    const unavailable = (reason: string): boolean => {
      if (current()) {
        active = undefined;
        publish({ status: 'UNAVAILABLE', revision, selectedRows: rows, reports: state.reports, reason });
      }
      return true;
    };
    try {
      publish({ status: 'RUNNING', revision, selectedRows: rows, reports: state.reports });
      if (!current()) return true;
      const expectedUnit = rows === 1 ? 3 : 12;
      for (let warmup = 0; warmup < 2; warmup++) {
        if (work.run() !== expectedUnit) return unavailable('The real toy workload failed its untimed checksum check.');
      }
      await environment.yield();
      if (!current()) return true;
      const trials: Readonly<TimingTrial>[] = [];
      let previousEnd: number | undefined;
      for (let trial = 0; trial < 3; trial++) {
        if (!current()) return true;
        let checksum = 0;
        const beginMs = environment.now();
        for (let unit = 0; unit < 128; unit++) checksum = checksum + work.run();
        const endMs = environment.now();
        if (!current()) return true;
        if (typeof beginMs !== 'number' || typeof endMs !== 'number' || !Number.isFinite(beginMs) || !Number.isFinite(endMs) || beginMs < 0 || endMs < 0)
          return unavailable('A finite nonnegative monotonic clock is unavailable.');
        if ((previousEnd !== undefined && beginMs < previousEnd) || endMs < beginMs)
          return unavailable('The clock moved backwards. No timing aggregate is available.');
        if (endMs === beginMs) return unavailable('The fixed trial was below clock resolution. No zero-duration rate is reported.');
        if (checksum !== expectedUnit * 128) return unavailable('A measured trial failed its actual checksum check.');
        const durationMs = endMs - beginMs;
        if (!Number.isFinite(durationMs) || durationMs <= 0) return unavailable('A positive finite trial duration is unavailable.');
        trials.push(Object.freeze({ beginMs, endMs, durationMs, checksum }));
        previousEnd = endMs;
        if (trial < 2) {
          await environment.yield();
          if (!current()) return true;
        }
      }
      const durations = trials.map(trial => trial.durationMs).sort((a, b) => a - b);
      const medianMs = durations[1], unitsPerSecond = 128000 / medianMs;
      const rowEvaluationsPerSecond = unitsPerSecond * rows, amortizedMsPerUnit = medianMs / 128;
      if (![medianMs, unitsPerSecond, rowEvaluationsPerSecond, amortizedMsPerUnit].every(value => Number.isFinite(value) && value > 0))
        return unavailable('The admitted durations do not produce finite positive rates. No aggregate is reported.');
      if (!current()) return true;
      const report: Readonly<TimingObservation> = Object.freeze({ rows, revision: token.revision, provenance,
        algorithm: 'iv64-mlp-ordered-fold-v1', trials: Object.freeze(trials), medianMs,
        unitsPerSecond, rowEvaluationsPerSecond, amortizedMsPerUnit,
        unitsPerTrial: 128, warmupUnits: 2, trialCount: 3, totalUnits: 386, totalRowEvaluations: 386 * rows });
      const reports = [...state.reports.filter(prior => prior.rows !== rows), report].sort((a, b) => a.rows - b.rows);
      active = undefined;
      publish({ status: 'COMPLETE', revision, selectedRows: rows, reports });
      return true;
    } catch (error) {
      if (current()) {
        active = undefined;
        // Do not invoke a possibly throwing observer again or replace the original exception.
        state = Object.freeze({ status: 'UNAVAILABLE', revision, reports: state.reports,
          reason: 'The timing action was interrupted by an unexpected exception. No new observation was admitted.' });
      }
      throw error;
    } finally {
      if (active === token) active = undefined;
    }
  }
  return Object.freeze({ getState: () => state, start, cancel, invalidate, dispose });
}
