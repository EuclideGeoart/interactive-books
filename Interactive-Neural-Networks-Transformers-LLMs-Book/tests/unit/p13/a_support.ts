// SOURCE ONLY — imports, assertions and subprocesses are UNRUN.
import { expect, onTestFinished } from 'vitest';
import { execFile, spawnSync, type ChildProcess } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import type { DefinedTextResult, TextResult } from '../../../src/parts/p09/model/text';
export const ROOT=fileURLToPath(new URL('../../../',import.meta.url));
export const clone=<T>(value:T):T=>JSON.parse(JSON.stringify(value));
export function exact(actual:any,expected:any,path='root'):void {
  if(expected===null||typeof expected!=='object'){
    expect(typeof actual,path).toBe(typeof expected);
    if(typeof expected==='number'){expect(Number.isInteger(actual),path).toBe(true);expect(actual===expected,path).toBe(true);}
    else expect(actual,path).toBe(expected);return;
  }
  expect(actual!==null&&typeof actual==='object',path).toBe(true);
  expect(Array.isArray(actual),path).toBe(Array.isArray(expected));
  expect(Reflect.ownKeys(actual),path).toEqual(Reflect.ownKeys(expected));
  for(const key of Object.keys(expected))exact(actual[key],expected[key],`${path}.${key}`);
}
export function defined(result:TextResult):DefinedTextResult {
  expect(result.status).toBe('defined');if(result.status!=='defined')throw Error(result.reason);return result;
}
export function tensor(result:DefinedTextResult,id:string){const t=result.tensors.find(t=>t.id===id);expect(t,`missing ${id}`).toBeDefined();return t!;}
export const values=(result:DefinedTextResult,id:string)=>tensor(result,id).values;
export function launch(args:string[],input?:string,cwd=ROOT){return spawnSync(process.env.BOOK_PYTHON||'python3',['-E',...args],{cwd,input,encoding:'utf8',maxBuffer:32*1024*1024});}
export function python(args:string[],input?:string,cwd=ROOT):string{const r=launch(args,input,cwd);expect(r.error).toBeUndefined();expect(r.status,r.stderr).toBe(0);return r.stdout.trim();}


// Long external checks must leave the Vitest worker free to acknowledge RPCs.
export function launchAsync(args:string[],input?:string,cwd=ROOT,timeout?:number,maxBuffer=32*1024*1024,registerCleanup:(cleanup:()=>Promise<void>)=>void=onTestFinished) {
  let child:ChildProcess|undefined,closed=false,stdinError:Error|undefined;
  registerCleanup(async()=>{
    if(child&&!closed){
      const owned=child;
      await new Promise<void>((resolve,reject)=>{
        const finish=()=>{clearTimeout(force);clearTimeout(deadline);resolve();};
        const force=setTimeout(()=>owned.kill('SIGKILL'),250);
        const deadline=setTimeout(()=>{owned.removeListener('close',finish);clearTimeout(force);reject(new Error('Owned Python child did not close after SIGKILL.'));},1000);
        owned.once('close',finish);
        owned.kill('SIGTERM');
      });
    }
  });
  return new Promise<{status:number|null;signal:NodeJS.Signals|null;stdout:string;stderr:string;error:Error|undefined;stdinError:Error|undefined}>(resolve=>{
    child=execFile(process.env.BOOK_PYTHON||'python3',['-E',...args],{cwd,encoding:'utf8',maxBuffer,timeout:timeout??0},(error,stdout,stderr)=>{
      resolve({status:error?(typeof error.code==='number'?error.code:null):0,signal:error?.signal??null,stdout,stderr,error:error&&(error.killed||(typeof error.code!=='number'&&!error.signal))?error:undefined,stdinError});
    });
    child.once('close',()=>{closed=true;});
    child.stdin?.on('error',error=>{stdinError=error;});
    child.stdin?.end(input);
  });
}
export async function pythonAsync(args:string[],input?:string,cwd=ROOT,registerCleanup:Parameters<typeof launchAsync>[5]=onTestFinished):Promise<string> {
  const r=await launchAsync(args,input,cwd,undefined,undefined,registerCleanup);expect(r.error).toBeUndefined();expect(r.status,r.stderr).toBe(0);expect(r.stdinError).toBeUndefined();return r.stdout.trim();
}
