// Dedicated read-only source-signature child; no runner imports or generic executor.
import { execFile, type ChildProcess } from 'node:child_process';

export async function sourceSignatureProcess(cwd: string, registerCleanup: (cleanup: () => Promise<void>) => void): Promise<{ stdout: string; stderr: string }> {
  let child: ChildProcess | undefined, closed = false, stopping: Promise<void> | undefined;
  let rejectOperation!: (error: unknown) => void;
  const markClosed = () => { closed = true; };
  const stop = (): Promise<void> => {
    if (!stopping) {
      const owned = child;
      stopping = !owned || closed ? Promise.resolve() : new Promise<void>((resolve, reject) => {
        const finish = () => { clearTimeout(force); clearTimeout(deadline); resolve(); };
        const force = setTimeout(() => owned.kill('SIGKILL'), 250);
        const deadline = setTimeout(() => {
          owned.removeListener('close', finish); clearTimeout(force);
          owned.stdin?.destroy(); owned.stdout?.destroy(); owned.stderr?.destroy();
          reject(new Error('Owned source-signature child termination unconfirmed: no close within 1000ms after stop (SIGKILL at 250ms).'));
        }, 1000);
        owned.once('close', finish);
        owned.kill('SIGTERM');
      });
      // Settle even if execFile's callback/pipes never finish; late callbacks remain handled.
      void stopping.then(() => rejectOperation(new Error('Source-signature operation ended without a settled execFile callback.')), rejectOperation);
    }
    return stopping;
  };
  const pending = new Promise<{ stdout: string; stderr: string }>((resolve, reject) => {
    rejectOperation = reject;
    child = execFile(process.execPath, ['--input-type=module', '-e',
      "import { sourceSignature } from './scripts/source-state.mjs'; process.stdout.write(await sourceSignature());",
    ], { cwd, encoding: 'utf8', maxBuffer: 1024 * 1024 }, (error, stdout, stderr) => {
      if (error) { Object.assign(error, { stdout, stderr }); reject(error); } else resolve({ stdout, stderr });
    });
    child.once('close', markClosed);
  });
  // Registration can throw before await; consume any later callback rejection as well.
  void pending.catch(() => {});
  const watchdog = setTimeout(() => { void stop(); }, 60_000);
  let failed = false, failure: unknown;
  try {
    registerCleanup(stop);
    return await pending;
  } catch (error) { failed = true; failure = error; throw error; }
  finally {
    clearTimeout(watchdog);
    try { await stop(); }
    catch (cleanupError) {
      if (failed && failure !== cleanupError) throw new AggregateError([failure, cleanupError], 'Source-signature operation and cleanup both failed.', { cause: failure });
      throw cleanupError;
    } finally { child?.removeListener('close', markClosed); }
  }
}
