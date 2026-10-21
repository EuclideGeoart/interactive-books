// SOURCE ONLY — V3 smooth P partials; no evaluation/import/assertion has run.
import { describe, expect, it } from 'vitest';
import fixture from '../../../fixtures/p11/iv45.json';
import { DEFAULT_IV45, deriveIV45 } from '../../../src/parts/p11/model/iv45';
import { decimalZero, defined, enclose, exact, query, U, values, type Envelope } from '../p11/a_support';

function converted(value:Envelope):{center:number;radius:number} {
  const center=Number(value.value), raw=Number(value.error);
  // Outward conversion, with exact Decimal zero spelling inspected first.
  const radius=decimalZero(value.error) ? 0 : raw*(1+4*U)+4*U*Math.abs(center)+Number.MIN_VALUE;
  expect(Number.isFinite(center)&&Number.isFinite(radius)&&raw>=0).toBe(true);
  return {center,radius};
}
describe('p11a V3 smooth probabilities only, h²/24 real-curve budget — SOURCE ONLY, UNRUN',()=>{
  for (const id of fixture.smoothCaseIDs) it(`every active P_i/z_j at exact dyadic interior ${id}`,()=>{
    const sample=fixture.cases.find(item=>item.id===id)!, state={...DEFAULT_IV45,...sample.patch};
    const base=defined(deriveIV45(state)), truth=query(45,state,true,true), V=base.outputs.classCount, h=2**-12;
    for (let j=0;j<V;j++) {
      const key=`z${j}`, theta=(state as Record<string,number>)[key];
      expect(Number.isSafeInteger(theta/h)).toBe(true); expect(Math.abs(theta/h)).toBeLessThan(2**14);
      expect(Math.abs(theta)+h).toBeLessThan(40);
      const plusState={...state,[key]:theta+h}, minusState={...state,[key]:theta-h};
      exact(plusState[key]-theta,h); exact(theta-minusState[key],h); exact(plusState[key]-minusState[key],2*h);
      const plusTruth=query(45,plusState,true,true), minusTruth=query(45,minusState,true,true);
      // Check BOTH actual implementations against the same independent curve.
      for (const [plus,minus] of [[defined(deriveIV45(plusState)),defined(deriveIV45(minusState))],[defined(query(45,plusState,false)),defined(query(45,minusState,false))]]) {
        exact(values(plus,'ClassIDs'),values(base,'ClassIDs')); exact(values(minus,'ClassIDs'),values(base,'ClassIDs'));
        const pplus=values(plus,'P'), pminus=values(minus,'P');
        for (let i=0;i<V;i++) {
          const analytic=converted(truth.jacobian[i][j]), fp=converted(plusTruth.distribution.probabilities[i]), fm=converted(minusTruth.distribution.probabilities[i]);
          enclose(pplus[i],plusTruth.distribution.probabilities[i]); enclose(pminus[i],minusTruth.distribution.probabilities[i]);
          const difference=(pplus[i]-pminus[i])/(2*h);
          // Fixed other logits: P_j is logistic, P_i=C(1-P_j), 0<=C<=1.
          // |P_i'''|<=1/4, hence central first-partial truncation <=h²/24.
          const truncation=h*h/24;
          const quotientRound=U*(Math.abs(pplus[i])+Math.abs(pminus[i]))/(2*h)+U*Math.abs(difference)+Number.MIN_VALUE/h;
          // Both real curve and finite graph lie in the interval: endpoint
          // error uses DIAMETER 2R, never just center-to-graph radius R.
          const budget=(truncation+2*(fp.radius+fm.radius)/(2*h)+2*analytic.radius+quotientRound)*(1+32*U)+Number.MIN_VALUE;
          expect(Number.isFinite(budget)&&budget>0).toBe(true);
          expect(Math.abs(difference-analytic.center),`${id}: dP${i}/dz${j}`).toBeLessThanOrEqual(budget);
        }
      }
    }
  });
  it('inactive raw fields have exactly zero dependency on active P',()=>{
    const h=2**-12;
    for (const key of ['z3','z4']) for (const canonical of [false,true]) {
      const base=defined(canonical ? query(45,DEFAULT_IV45,false) : deriveIV45(DEFAULT_IV45));
      const plusState={...DEFAULT_IV45,[key]:h}, minusState={...DEFAULT_IV45,[key]:-h};
      const plus=defined(canonical ? query(45,plusState,false) : deriveIV45(plusState)), minus=defined(canonical ? query(45,minusState,false) : deriveIV45(minusState));
      exact(values(plus,'P'),values(base,'P')); exact(values(minus,'P'),values(base,'P'));
      for (let i=0;i<3;i++) exact((values(plus,'P')[i]-values(minus,'P')[i])/(2*h),0);
    }
  });
});
