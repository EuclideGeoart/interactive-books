import { expect,it } from 'vitest';
import { mkdtempSync,rmdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { ROOT,launchAsync,pythonAsync } from '../p13/a_support';
it('retains actual stdin bytes, stdout/stderr and successful status asynchronously',async()=>{
  const input='{"word":-0,"tiny":5e-324,"text":"\\ud83e\\udd8a"}\n';
  const r=await launchAsync(['-B','-c','import sys;sys.stdout.write(sys.stdin.read());sys.stderr.write("diagnostic")'],input);
  expect(r.error).toBeUndefined();expect(r.stdinError).toBeUndefined();expect(r.status).toBe(0);expect(r.signal).toBeNull();expect(r.stdout).toBe(input);expect(r.stderr).toBe('diagnostic');
  expect(await pythonAsync(['-B','-c','print("  actual output  ")'])).toBe('actual output');
});
it('retains a genuine nonzero exit and its complete output',async()=>{
  const r=await launchAsync(['-B','-c','import sys;print("before");sys.stderr.write("failure");sys.exit(7)']);
  expect(r.error).toBeUndefined();expect(r.status).toBe(7);expect(r.signal).toBeNull();expect(r.stdout).toBe('before\n');expect(r.stderr).toBe('failure');
});
it('keeps an executable-start failure distinct from a mathematical rejection',async()=>{
  const folder=mkdtempSync(join(tmpdir(),'book-iv-missing-python-')),saved=process.env.BOOK_PYTHON;
  try{process.env.BOOK_PYTHON=join(folder,'absent-python');const r=await launchAsync(['-B','-c','pass']);expect((r.error as NodeJS.ErrnoException)?.code).toBe('ENOENT');expect(r.status).toBeNull();expect(r.signal).toBeNull();}
  finally{if(saved===undefined)delete process.env.BOOK_PYTHON;else process.env.BOOK_PYTHON=saved;rmdirSync(folder);}
});
it('retains actual child termination instead of manufacturing an exit code',async()=>{
  const r=await launchAsync(['-B','-c','import os,signal;os.kill(os.getpid(),signal.SIGTERM)']);
  expect(r.error).toBeUndefined();if(process.platform==='win32')expect(r.status).not.toBe(0);else{expect(r.status).toBeNull();expect(r.signal).toBe('SIGTERM');}
});

it('enforces an explicit child watchdog while retaining its real failure',async()=>{
  const r=await launchAsync(['-B','-c','import time;time.sleep(5)'],undefined,ROOT,100);
  expect(r.status).not.toBe(0);expect(r.error).toBeDefined();expect((r.error as {killed?:boolean}).killed).toBe(true);
});
