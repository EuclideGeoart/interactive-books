// Runner-neutral, test-only Python transport; the owner must register and await cleanup.
import { execFile, type ChildProcess } from 'node:child_process';

export function launchAsync(args:string[],input:string|undefined,cwd:string,timeout:number|undefined,maxBuffer=32*1024*1024,registerCleanup:(cleanup:()=>Promise<void>)=>void) {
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
