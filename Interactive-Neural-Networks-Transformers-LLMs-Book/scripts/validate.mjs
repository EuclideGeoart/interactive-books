import { spawnSync } from 'node:child_process';
import { mkdir,writeFile } from 'node:fs/promises';
import { git,sourceSignature,verifyProtectedBooks } from './source-state.mjs';
const gates=[['V0/V1/V3 unit source','npm',['test']],['V2 independent oracles','npm',['run','test:oracle']],['Type and MDX checks','npm',['run','check']],['Root production','npm',['run','build']],['Subpath production','npm',['run','build:subpath']]];
if(process.argv.includes('--enumerate')){for(const [name,command,args] of gates)console.log(name,command,...args);console.log('V4 optional framework; V5 NumPy/TS parity in unit sources; V6 browser/a11y/offline/visual remain separate owner gates.');process.exit(0);}
if(process.env.BOOK_IV_VALIDATION_AUTHORIZED!=='yes')throw new Error('FluxGeo M4/M5 hold: obtain explicit human clearance before setting BOOK_IV_VALIDATION_AUTHORIZED=yes.');
if(git('status','--porcelain'))throw new Error('Commit source before an acceptance campaign.');
const signature=await sourceSignature();
const evidence={head:git('rev-parse','HEAD'),branch:git('branch','--show-current'),signature,protectedTrees:verifyProtectedBooks(),started:new Date().toISOString(),gates:[],status:'INCOMPLETE'};
await mkdir('validation-results',{recursive:true});
const reportPath=`validation-results/campaign-${evidence.started.replace(/[:.]/g,'-')}.json`;
for(const [name,command,args] of gates){
  const started=new Date().toISOString();const result=spawnSync(command,args,{stdio:'inherit'});
  evidence.gates.push({name,command:[command,...args],started,exit:result.status,error:result.error?.message ?? null});
  const unchanged=signature===await sourceSignature() && evidence.head===git('rev-parse','HEAD');
  evidence.status=!unchanged?'INVALIDATED_SOURCE_CHANGED':result.status===0?'COMMAND_GATES_IN_PROGRESS':'COMMAND_FAILED';
  await writeFile(reportPath,JSON.stringify(evidence,null,2));
  if(result.error)throw result.error;if(!unchanged)throw new Error('Source/configuration changed during campaign.');if(result.status!==0)process.exit(result.status ?? 1);
}
evidence.status='COMMAND_GATES_COMPLETE_NOT_FULL_ACCEPTANCE';
await writeFile(reportPath,JSON.stringify(evidence,null,2));
console.log('Command gates complete. Browser, signatures of browser evidence, visual review and independent final acceptance remain required.');
