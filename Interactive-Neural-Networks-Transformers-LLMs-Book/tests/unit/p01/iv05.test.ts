import { describe,expect,test } from 'vitest';
import f from '../../../fixtures/p01/iv05.json';
import { DEFAULT_IV05,deriveIV05 } from '../../../src/parts/p01/model/iv05';
import { byId,defined,rational,recordContract,rejected,rejectMalformedScalars } from './support';
function expression(text:string){
  const q=Math.log1p(Math.exp(-2)+Math.exp(-4)),ell=Math.log1p(Math.exp(-40)),r=Math.log1p(Math.exp(-40)+Math.exp(-80));
  const known:Record<string,number>={'ln2':Math.LN2,'2*ln2':2*Math.LN2,'ln3':Math.log(3),'2*ln3':2*Math.log(3),ell,'2*ell':2*ell,'40+ell':40+ell,'80+2*ell':80+2*ell,'2+q':2+q,'4+q':4+q,'3+q':3+q,'6+2*q':6+2*q,'80+r':80+r,'160+2*r':160+2*r};
  return Object.hasOwn(known,text)?known[text]:rational(text);
}
function near(actual:number,expected:number){expect(Math.abs(actual-expected)).toBeLessThanOrEqual(3e-13+3e-15*Math.abs(expected));}
describe('IV-05 independent rational/analytic objectives — unexecuted',()=>{
  test('normative defaults and numerical record',()=>{expect(DEFAULT_IV05).toEqual(f.defaultState);recordContract(defined(deriveIV05,DEFAULT_IV05));});
  test.each(f.cases)('$id',example=>{
    const state={...f.defaultState,...example.patch},r=defined(deriveIV05,state),e=example.expected,o=r.outputs;
    const losses=byId(r,'sample_losses');expect(losses.shape).toEqual([2,1]);
    e.sampleLosses.forEach((value,i)=>near(Number(losses.values[i]),expression(value)));
    for(const [actual,expected] of [[o.sumLoss,e.sum],[o.meanLoss,e.mean],[o.objective,e.reduced]] as const) near(actual,expression(expected));
    expect(o.sumLoss).toBe(2*o.meanLoss);
    if(state.mode===2){expect(byId(r,'scores').shape).toEqual([2,3]);expect(byId(r,'scores').values).toEqual([state.a0,state.a1,state.a2,state.a2,state.a1,state.a0]);}
  });
  test('tiny correct BCE remains positive at +/-40; representable underflow at +/-1000 is disclosed',()=>{
    const tiny=defined(deriveIV05,{...DEFAULT_IV05,mode:1,z0:-40,z1:40}).outputs.objective;
    expect(tiny).toBeGreaterThan(0);expect(Math.abs(tiny-Math.exp(-40))/Math.exp(-40)).toBeLessThan(1e-14);
    const wrong=defined(deriveIV05,{...DEFAULT_IV05,mode:1,z0:1000,z1:-1000});expect(wrong.outputs.objective).toBe(1000);
    const underflow=defined(deriveIV05,{...DEFAULT_IV05,mode:1,z0:-1000,z1:1000});expect(underflow.outputs.objective).toBe(0);
    expect(underflow.steps.map(s=>s.explanation).join(' ')).toMatch(/underflow|round/);
  });
  test('multiclass underflowed probabilities do not create log(0) loss',()=>{
    const r=defined(deriveIV05,{...DEFAULT_IV05,mode:2,a0:1000,a1:0,a2:-1000,class0:2,class1:0});
    expect(r.outputs.objective).toBe(2000);expect(byId(r,'probabilities').values).toEqual([1,0,0,0,0,1]);
  });
  test('target domains, modes, classes and inactive scalar fields are validated',()=>{
    for(const patch of f.badPatches) rejected(deriveIV05,{...f.defaultState,...patch});rejectMalformedScalars(deriveIV05,f.defaultState);
  });
});
