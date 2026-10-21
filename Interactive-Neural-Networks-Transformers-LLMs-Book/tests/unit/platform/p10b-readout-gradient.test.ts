// SOURCE ONLY — V3 readout derivatives at fixed Y; every evaluation is UNRUN.
import { describe, expect, it } from 'vitest';
import fixture from '../../../fixtures/p10/iv43.json';
import { DEFAULT_IV43, deriveIV43 } from '../../../src/parts/p10/model/iv43';
import { defined, enclose, exact, query, U, values, type State } from '../p10/b_support';

type Envelope={value:string;error:string};
function bound(value:Envelope):{center:number;radius:number} {
  const center=Number(value.value), raw=Number(value.error);
  // Outward conversion of Decimal center/radius, declared before any comparison.
  const radius=raw*(1+4*U)+4*U*Math.abs(center)+Number.MIN_VALUE;
  expect(Number.isFinite(center)&&Number.isFinite(radius)&&raw>=0).toBe(true);
  return {center,radius};
}

describe('IV43 V3 smooth U/bias only, independent third-derivative bound — UNRUN',()=>{
  for (const id of ['default-relative-angle','one-observed-a','constant-half-transfer','fractional-nonidentity-readout'])
    it(`fixed decoder features: ${id}`,()=>{
      const sample=fixture.cases.find(c=>c.id===id)!;
      const state={...DEFAULT_IV43,...sample.patch} as State;
      const base=defined(deriveIV43,state), truth=query(state,true,true), h=2**-12;
      const V=base.outputs.classCount;
      for (const key of Object.keys(state).filter(k=>k[0]==='u'||k[0]==='b')) {
        const c=Number(key.at(-1)); if (c>=V) continue;
        const value=Number(state[key]), limit=key[0]==='b' ? 4 : 2;
        expect(Math.abs(value)+h).toBeLessThan(limit);
        // Every selected parameter is a small dyadic with numerator magnitude <2^14
        // on this h lattice; theta +/- h and 2h are exactly representable.
        expect(Number.isSafeInteger(value/h)).toBe(true);
        expect(Math.abs(value/h)).toBeLessThan(2**14);
        const plusState={...state,[key]:value+h}, minusState={...state,[key]:value-h};
        expect((plusState[key] as number)-value).toBe(h);
        expect(value-(minusState[key] as number)).toBe(h);
        const plus=defined(deriveIV43,plusState), minus=defined(deriveIV43,minusState);
        exact(values(plus,'Y'),values(base,'Y')); exact(values(minus,'Y'),values(base,'Y'));
        const plusTruth=query(plusState,true,true), minusTruth=query(minusState,true,true);
        const a=key[0]==='b' ? truth.db[c] : truth.dU[Number(key[1])][c];
        const analytic=bound(a), fplus=bound(plusTruth.meanNLL), fminus=bound(minusTruth.meanNLL);
        enclose(plus.outputs.meanNLL,plusTruth.meanNLL); enclose(minus.outputs.meanNLL,minusTruth.meanNLL);
        const gradient=key[0]==='b' ? values(base,'db')[c] : values(base,'dU')[5*Number(key[1])+c];
        enclose(gradient,a);
        const difference=(plus.outputs.meanNLL-minus.outputs.meanNLL)/(2*h);
        // |f'''|<=8 A^3 gives central truncation <=(4/3) A^3 h^2.
        // A=4 dominates exact-real |Y|; bias has A=1. No E/ReLU/BPE derivative.
        const A=key[0]==='b' ? 1 : 4, truncation=(4/3)*A**3*h*h;
        const quotientRound=U*(Math.abs(plus.outputs.meanNLL)+Math.abs(minus.outputs.meanNLL))/(2*h)
          +U*Math.abs(difference)+Number.MIN_VALUE/h;
        // Real and computed objectives both lie in the oracle interval: use 2r
        // for evaluation error and conservatively for the analytic term as well.
        // Outward inflation also covers arithmetic constructing this positive budget.
        const budget=(truncation+2*(fplus.radius+fminus.radius)/(2*h)+2*analytic.radius+quotientRound)*(1+32*U)+Number.MIN_VALUE;
        expect(Number.isFinite(budget)).toBe(true);
        expect(Math.abs(difference-analytic.center),key).toBeLessThanOrEqual(budget);
      }
    });

  it('inactive raw U/bias have exactly zero dependency, with unchanged actual Y/objective',()=>{
    const state={...DEFAULT_IV43}, base=defined(deriveIV43,state), h=2**-12;
    for (const key of ['u03','u04','u13','u14','b3','b4']) {
      const plus=defined(deriveIV43,{...state,[key]:h}), minus=defined(deriveIV43,{...state,[key]:-h});
      for (const result of [plus,minus]) {
        for (const id of ['Y','Logits','P','NLL','dLogits','dU','db']) exact(values(result,id),values(base,id));
        expect(result.outputs.meanNLL).toBe(base.outputs.meanNLL);
      }
      expect((plus.outputs.meanNLL-minus.outputs.meanNLL)/(2*h)).toBe(0);
      const c=Number(key.at(-1));
      expect(key[0]==='b' ? values(base,'db')[c] : values(base,'dU')[5*Number(key[1])+c]).toBe(0);
    }
  });
});
