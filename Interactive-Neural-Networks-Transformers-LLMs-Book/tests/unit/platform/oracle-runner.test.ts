import { it,expect } from 'vitest';
import { mkdtemp,mkdir,writeFile,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join,resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

it('oracle assertions remain active when optimization is requested by the environment — unexecuted',async()=>{
  const configured=process.env.BOOK_PYTHON || 'python3';
  const python=configured.includes('/') ? resolve(configured) : configured;
  const root=await mkdtemp(join(tmpdir(),'book-iv-oracle-assertions-'));
  try{
    await mkdir(join(root,'oracle/p01'),{recursive:true});
    await writeFile(join(root,'oracle/p01/manifest.json'),JSON.stringify({part:'p01',entries:[{script:'oracle/p01/failing.py'}]}));
    await writeFile(join(root,'oracle/p01/failing.py'),'assert False, "Oracle assertion must remain active"\n');
    const run=spawnSync(process.execPath,[resolve('scripts/run-oracles.mjs')],{
      cwd:root,encoding:'utf8',env:{...process.env,BOOK_PYTHON:python,PYTHONOPTIMIZE:'2'},
    });
    expect(run.error).toBeUndefined();
    expect(run.status).toBe(1);
    expect(run.stderr).toContain('AssertionError: Oracle assertion must remain active');
  }finally{await rm(root,{recursive:true,force:true});}
});
