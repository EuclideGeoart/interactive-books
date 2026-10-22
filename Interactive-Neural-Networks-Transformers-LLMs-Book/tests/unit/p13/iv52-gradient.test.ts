// SOURCE ONLY — conditional V3 source; no derivation/check/import has run.
// Predeclared proof/assumptions: documentation/parts/p13/B_GRADIENT_DERIVATION.md.
import { describe,expect,it } from 'vitest';
import { DEFAULT_IV52,deriveIV52 } from '../../../src/parts/p13/model/iv52';
import { finiteReadout } from '../../../src/parts/p13/model/training';
import { tinyTrace } from '../../../src/parts/p10/model/tiny';
import type { TextState } from '../../../src/parts/p09/model/text';
import { defined } from './a_support';
const u=2**-53,h=2**-12,R=8192*u,G=32768*u;
const cases:TextState[]=[{},{merges:2},{u00:2,u11:-2,b0:4,b2:-4}];
describe('IV52 fixed-actual-feature readout derivatives — SOURCE ONLY, UNRUN',()=>{
  for(const [caseIndex,patch] of cases.entries())it(`predeclared conditional finite differences, case${caseIndex}`,()=>{
    const r=defined(deriveIV52({...DEFAULT_IV52,...patch}));
    const tensor=(id:string)=>r.tensors.find(t=>t.id===id)!.values as number[];
    const features=[tensor('forwardA_Y'),tensor('forwardB_Y')],theta=tensor('ThetaBefore'),ids=tensor('ActiveIDs'),gradient=tensor('Gradient');
    expect(r.outputs.validTargets).toBe(2);expect(features.every(y=>y.length===2&&y.every(v=>Number.isFinite(v)&&Math.abs(v)<3))).toBe(true);expect(gradient).toHaveLength(15);
    // The first piece of each ONE-BYTE document is given; both independent targets are EOS512.
    const targetRow=ids.indexOf(512);expect(targetRow).toBe(2);
    function objective(weights:number[]):number{
      let sum=0;
      for(const [d,y] of features.entries()){
        const p=finiteReadout(y,weights,ids,tinyTrace(),`fd${d}`),gap=p.max-p.logits[targetRow],nll=gap+p.logS;
        expect(Number.isFinite(nll)).toBe(true);sum=sum+nll;
      }
      return sum/2;
    }
    expect(objective([...theta])===r.outputs.meanNLLBefore).toBe(true); // Exact within one implementation, not cross-language equality.
    for(let k=0;k<15;k++){
      const plus=[...theta],minus=[...theta];plus[k]=theta[k]+h;minus[k]=theta[k]-h;
      expect(plus[k]!==theta[k]&&minus[k]!==theta[k]).toBe(true);expect(plus[k]-theta[k]).toBe(h);expect(theta[k]-minus[k]).toBe(h);expect(plus[k]-minus[k]).toBe(2*h);
      const fd=(objective(plus)-objective(minus))/(2*h),active=k%5<ids.length,M3=active?(k<10?27/4:1/4):0;
      const budget=M3*h*h/6+2*R/h+G;
      expect(Number.isFinite(fd)).toBe(true);expect(Math.abs(gradient[k]-fd)).toBeLessThanOrEqual(budget);
      if(!active){expect(gradient[k]===0).toBe(true);expect(fd===0).toBe(true);}
    }
    // This check conditions on actual saved Y and independent RN/4ULP library premises.
    // It does not differentiate the tokenizer/argmax/optimizer or validate those premises.
  });
});
