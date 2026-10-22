// SOURCE ONLY — every process, fixture and assertion UNRUN under the FluxGeo hold.
import { afterEach, describe, expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from '../p13/a_support';
const temporary: string[] = [];
afterEach(() => { for (const dir of temporary.splice(0)) rmSync(dir, { recursive: true, force: true }); });
function dispatch(entries: unknown[]) {
  const cwd = mkdtempSync(join(tmpdir(), 'book-iv-oracle-dispatch-')); temporary.push(cwd);
  mkdirSync(join(cwd, 'oracle/p14'), { recursive: true });
  writeFileSync(join(cwd, 'oracle/p14/manifest.json'), JSON.stringify({ part: 'p14', entries }));
  const shim = join(cwd, 'capture.cjs'), capture = join(cwd, 'captured.jsonl');
  // The future test intercepts argv only: this executable never imports an oracle.
  writeFileSync(shim, String.raw`#!/usr/bin/env node
const fs = require('node:fs');
fs.appendFileSync(process.env.BOOK_ORACLE_CAPTURE, JSON.stringify(process.argv.slice(2))+'\n');
`, { mode: 0o755 });
  const result = spawnSync(process.execPath, [resolve(ROOT, 'scripts/run-oracles.mjs')], { cwd, encoding: 'utf8', env: { ...process.env, BOOK_PYTHON: shim, BOOK_ORACLE_CAPTURE: capture } });
  return { result, calls: () => readFileSync(capture, 'utf8').trim().split('\n').map(line => JSON.parse(line)) };
}
describe('oracle runner dispatches declared explicit-check CLI — SOURCE ONLY, UNRUN', () => {
  it('keeps legacy default dispatch and appends the IV58 required explicit self-check', () => {
    const first = 'oracle/p14/iv55_exact.py', second = 'oracle/p14/iv58_exact.py';
    const { result, calls } = dispatch([{ script: first }, { script: second, command: ['python3', '-E', second, '--self-check'] }]);
    expect(result.error).toBeUndefined(); expect(result.status, result.stderr).toBe(0);
    expect(calls()).toEqual([['-E', first], ['-E', second, '--self-check']]);
  });
  it('rejects a mismatched path or unsupported query arguments before starting that child', () => {
    const script = 'oracle/p14/iv58_exact.py';
    for (const command of [['python3', '-E', 'oracle/p14/other.py'], ['python3', '-E', script, '--gradient'], ['python3', '-E', script, '--self-check', '{}']]) {
      const { result } = dispatch([{ script, command }]); expect(result.error).toBeUndefined(); expect(result.status).not.toBe(0); expect(result.stderr).toContain('Invalid oracle check command');
    }
  });
});
