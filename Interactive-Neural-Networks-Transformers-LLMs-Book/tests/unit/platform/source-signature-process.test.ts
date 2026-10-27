// SOURCE ONLY — synthetic child events/fake timers; no project or subprocess execution.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { EventEmitter } from 'node:events';
import { sourceSignatureProcess } from '../../support/source-signature-process';
const mocks = vi.hoisted(() => ({ execFile: vi.fn() }));
vi.mock('node:child_process', () => ({ execFile: mocks.execFile }));
beforeEach(() => { vi.useFakeTimers(); mocks.execFile.mockReset(); });
afterEach(() => { vi.useRealTimers(); });

function start() {
  const child = Object.assign(new EventEmitter(), { kill: vi.fn(() => true),
    stdin: { destroy: vi.fn() }, stdout: { destroy: vi.fn() }, stderr: { destroy: vi.fn() } });
  let callback!: (error: Error | null, stdout: string, stderr: string) => void;
  mocks.execFile.mockImplementation((_file, _args, _options, done) => { callback = done; return child; });
  const cleanups: (() => Promise<void>)[] = [];
  const result = sourceSignatureProcess('/frozen/book', cleanup => cleanups.push(cleanup)).then(value => value, error => error);
  return { child, result, cleanups, complete: (error: Error | null = null) => callback(error, 'actual stdout', 'actual stderr') };
}
function settled(child: ReturnType<typeof start>['child']) {
  expect(vi.getTimerCount()).toBe(0); expect(child.listenerCount('close')).toBe(0);
}

it('retains actual output and explicit cwd after confirmed close', async () => {
  const h = start(); h.complete(); h.child.emit('close', 0, null);
  expect(await h.result).toEqual({ stdout: 'actual stdout', stderr: 'actual stderr' });
  expect(mocks.execFile.mock.calls[0][2]).toEqual({ cwd: '/frozen/book', encoding: 'utf8', maxBuffer: 1024 * 1024 });
  await h.cleanups[0](); await h.cleanups[0](); expect(h.child.kill).not.toHaveBeenCalled(); settled(h.child);
});
it('preserves the SAME actual callback error when late close confirms cleanup', async () => {
  const h = start(), original = new Error('actual execFile failure'); h.complete(original);
  await vi.advanceTimersByTimeAsync(0);
  const cleanup = h.cleanups[0](); expect(h.cleanups[0]()).toBe(cleanup);
  await vi.advanceTimersByTimeAsync(250); h.child.emit('close', 1, 'SIGKILL'); await cleanup;
  expect(await h.result).toBe(original); expect(original).toMatchObject({ stdout: 'actual stdout', stderr: 'actual stderr' }); expect(h.child.kill.mock.calls).toEqual([['SIGTERM'], ['SIGKILL']]); settled(h.child);
});
it('teardown while the callback is pending shares bounded stop and handles a late callback', async () => {
  const h = start(), cleanup = h.cleanups[0](); expect(h.cleanups[0]()).toBe(cleanup);
  await vi.advanceTimersByTimeAsync(250); h.child.emit('close', null, 'SIGKILL'); await cleanup;
  expect((await h.result).message).toContain('without a settled execFile callback');
  h.complete(new Error('late actual callback')); await vi.advanceTimersByTimeAsync(0); settled(h.child);
});
it('settles a missing callback AND missing close at the operation watchdog plus close deadline', async () => {
  const h = start(); await vi.advanceTimersByTimeAsync(60_000);
  expect(h.child.kill.mock.calls).toEqual([['SIGTERM']]);
  await vi.advanceTimersByTimeAsync(1000);
  const error = await h.result; expect(error.message).toContain('termination unconfirmed');
  expect(await h.cleanups[0]().catch(error => error)).toBe(error);
  expect(h.child.kill.mock.calls).toEqual([['SIGTERM'], ['SIGKILL']]);
  for (const stream of [h.child.stdin, h.child.stdout, h.child.stderr]) expect(stream.destroy).toHaveBeenCalledOnce();
  h.child.emit('close', null, 'SIGKILL'); h.complete(new Error('late callback')); await vi.advanceTimersByTimeAsync(0); settled(h.child);
});
it('never returns a successful callback value without confirmed child close', async () => {
  const h = start(); h.complete(); await vi.advanceTimersByTimeAsync(0);
  await vi.advanceTimersByTimeAsync(1000);
  expect((await h.result).message).toContain('termination unconfirmed'); settled(h.child);
});
it('records BOTH the original failure and genuine unconfirmed termination', async () => {
  const h = start(), original = new Error('actual import failure'); h.complete(original);
  await vi.advanceTimersByTimeAsync(0); await vi.advanceTimersByTimeAsync(1000);
  const error = await h.result; expect(error).toBeInstanceOf(AggregateError); expect(error.cause).toBe(original);
  expect(error.errors[0]).toBe(original); expect(error.errors[1].message).toContain('termination unconfirmed');
  expect(await h.cleanups[0]().catch(error => error)).toBe(error.errors[1]); settled(h.child);
});
