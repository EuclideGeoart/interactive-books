import { afterAll,beforeAll,describe,expect,it,onTestFinished,vi } from 'vitest';
import { existsSync,mkdtempSync,rmSync,rmdirSync,realpathSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { launchAsync as neutralLaunchAsync } from '../../support/python-process';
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

it('preserves an explicit child output cap as a real failure',async()=>{
  const r=await launchAsync(['-B','-c','print("x"*200)'],undefined,ROOT,undefined,16);
  expect(r.status).not.toBe(0);expect(r.error).toBeDefined();expect((r.error as {code?:string}).code).toBe('ERR_CHILD_PROCESS_STDIO_MAXBUFFER');
});

describe('explicit native suite-hook ownership',()=>{
  const cleanups:(()=>Promise<void>)[]=[];
  const own=(cleanup:()=>Promise<void>):void=>{cleanups.push(cleanup);};
  let result:Awaited<ReturnType<typeof launchAsync>>,text:string;
  afterAll(async()=>{for(const cleanup of cleanups)await cleanup();});
  beforeAll(async()=>{
    result=await launchAsync(['-B','-c','print("hook output")'],undefined,ROOT,undefined,undefined,own);
    text=await pythonAsync(['-B','-c','print("  hook output  ")'],undefined,ROOT,own);
  });
  it('runs both transports in beforeAll without test-hook registration',()=>{
    expect(result.error).toBeUndefined();expect(result.stdinError).toBeUndefined();expect(result.status).toBe(0);
    expect(result.stdout).toBe('hook output\n');expect(text).toBe('hook output');expect(cleanups).toHaveLength(2);
  });
});

it('propagates ownership-registration failure before evaluating child arguments',()=>{
  const marker=new Error('owner finished'),args:string[]=[];
  Object.defineProperty(args,Symbol.iterator,{value(){throw new Error('child arguments reached before ownership');}});
  expect(()=>launchAsync(args,undefined,ROOT,undefined,undefined,()=>{throw marker;})).toThrow(marker);
});

it.skipIf(process.platform==='win32')('bounds cleanup of its own child that ignores SIGTERM',async()=>{
  const folder=mkdtempSync(join(tmpdir(),'book-iv-child-cleanup-')),ready=join(folder,'ready');
  let cleanup:(()=>Promise<void>)|undefined;
  try{
    const pending=launchAsync(['-B','-c','import signal,sys,time;signal.signal(signal.SIGTERM,signal.SIG_IGN);open(sys.argv[1],"w").close();time.sleep(30)',ready],undefined,ROOT,undefined,undefined,fn=>{onTestFinished(fn);cleanup=fn;});
    await vi.waitFor(()=>expect(existsSync(ready)).toBe(true));
    await cleanup!();
    const result=await pending;
    expect(result.status).toBeNull();expect(result.signal).toBe('SIGKILL');
  }finally{await cleanup?.();rmSync(folder,{recursive:true,force:true});}
});

it('runner-neutral transport retains exactly one -E, explicit cwd, stdin and awaited ownership',async()=>{
  const cleanups:(()=>Promise<void>)[]=[];
  const input='{"word":-0.0,"text":"own bytes"}';
  try{
    const result=await neutralLaunchAsync(['-B','-c','import json,os,sys;print(json.dumps([sys.flags.ignore_environment,sys.orig_argv.count("-E"),os.getcwd(),sys.stdin.read()]))'],input,ROOT,10_000,16*1024*1024,cleanup=>{onTestFinished(cleanup);cleanups.push(cleanup);});
    expect(result.error).toBeUndefined();expect(result.signal).toBeNull();expect(result.stdinError).toBeUndefined();expect(result.status).toBe(0);expect(result.stderr).toBe('');
    expect(JSON.parse(result.stdout)).toEqual([1,1,realpathSync(ROOT),input]);expect(cleanups).toHaveLength(1);
  }finally{for(const cleanup of cleanups)await cleanup();}
},15_000);
