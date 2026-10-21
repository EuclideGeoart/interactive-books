import { createHash } from 'node:crypto';
import { readdir,readFile,stat } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
const sourceRoots=['src','code','oracle','fixtures','data','public','scripts','tests','documentation','package.json','package-lock.json','astro.config.mjs','tsconfig.json','vitest.config.ts','playwright.config.ts'];
export async function sourceSignature(){
  const hash=createHash('sha256');
  async function visit(path){let info;try{info=await stat(path);}catch(error){if(error.code==='ENOENT')return;throw error;}if(info.isDirectory()){for(const name of (await readdir(path)).sort())await visit(join(path,name));}else{hash.update(path);hash.update('\0');hash.update(await readFile(path));hash.update('\0');}}
  for(const path of sourceRoots)await visit(path);return hash.digest('hex');
}
export function git(...args){const run=spawnSync('git',args,{encoding:'utf8'});if(run.error)throw run.error;if(run.status!==0)throw new Error(run.stderr);return run.stdout.trim();}
export function verifyProtectedBooks(){
  const trees={
    'Interactive-C++-Data-Structures-&-Algorithms-Book':'96aaf3a70b3d21c2f736c20509af20426c01a22f',
    'Interactive-Mathematical-Foundations-Book':'0e1121b8121dfac9d41af8df45573d07ca15e87a',
    'Interactive-Machine-Learning-Book':'281faaf802e22ed5d9a90427547de21367fa1d32',
  };
  for(const [path,expected] of Object.entries(trees)){
    if(git('rev-parse',`HEAD:${path}`)!==expected)throw new Error(`Protected tree changed: ${path}`);
    if(git('diff','--name-only','HEAD','--',`:(top)${path}`))throw new Error(`Protected working files changed: ${path}`);
  }
  return trees;
}
