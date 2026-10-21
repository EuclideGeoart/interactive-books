# Part IV independent mathematical assurance — B

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.
All arithmetic below was derived manually from the signed dispatch before reading A's model, Python, helpers, labs or MDX. No numerical program, oracle, generator, test, build, typecheck, browser or server has been executed. Only B's signed NEW paths are writable by B; parent owns V3/V5/shared integration and acceptance.

## Independent linear expansion (recorded before implementation inspection)

Write a=wx, r=wh, q_j for the permuted active input at time j, H=h0. Then

- h1 = a q1 + r H + b.
- h2 = a q2 + a r q1 + r² H + b + r b.
- h3 = a q3 + a r q2 + a r² q1 + r³ H + b + r b + r² b.
- hT = r^T H + a Σ(j=1..T) q_j r^(T-j) + b Σ(k=0..T-1) r^k.

These expressions expand the objective independently of reverse accumulation. Their termwise partials are

- ∂hT/∂a = Σ q_j r^(T-j).
- ∂hT/∂r = T r^(T-1) H + a Σ(j<T) (T-j)q_j r^(T-j-1) + b Σ(k=1..T-1) k r^(k-1).
- ∂hT/∂b = Σ(k=0..T-1) r^k.
- ∂hT/∂q_j = a r^(T-j); ∂hT/∂H = r^T.

No division by r is used: r=0 remains valid, including the derivative of the degree-one term at zero. For p=v hT+c, e=p-y, L=e²/2, multiply state partials by e v. Independently, ∂L/∂v=e hT, ∂L/∂c=e, ∂L/∂y=-e. Ordered input gradients map back through the permutation only if source-item derivatives are requested; dX0..2 public outputs refer to ordered ACTIVE positions. Earlier stopped active entries are exactly zero; inactive positions beyond T are omitted rather than padded.

Default a=r=1/2,b=H=0,q=(1,2,-1) gives states (0,1/2,5/4,1/8), p=1/8,e=-7/8,L=49/128. The polynomial yields ∂h3/∂a=1/4, ∂h3/∂r=3/2, ∂h3/∂b=7/4. Hence dWx=-7/32,dWh=-21/16,dB=-49/32; ordered dX=(-7/64,-7/32,-7/16), dH0=-7/64, dV=-7/64,dC=-7/8. Reverse local terms, derived as a cross-check only, are dZ=(-7/32,-7/16,-7/8). Shared dWx contributions are (-7/32,-7/8,+7/8); dWh contributions (0,-7/32,-35/32).

Simultaneous eta=1/8 updates give wx=135/256,wh=85/128,b=49/256,v=519/512,c=7/64. A fresh polynomial forward gives h1=23/32; h2=319/256+1955/4096=7059/4096; h3=-86/256+600015/524288=423887/524288. Prediction is 249357481/268435456, residual -19077975/268435456, loss (19077975/268435456)²/2. These are rational expressions, not measured digits. A smaller loss here is no universal update theorem.

At fixed default non-wh fields L(r)=(r⁴+4r³-2r²-12r+9)/8. Its centered first difference is L'(r)+(r+1)h²/2, thus at r=1/2 the bias is +3h²/4. This independently confirms the owner's proposed V3 wh probe.

All six default permutation state lists, retaining source identity, are: 012:(0,1/2,5/4,1/8); 021:(0,1/2,-1/4,7/8); 102:(0,1,1,0); 120:(0,1,0,1/2); 201:(0,-1/2,1/4,9/8); 210:(0,-1/2,3/4,7/8). Active T selects a prefix, never zero padding. With wh=0, the final state is wx q_T+b; only the last active value determines it, although intermediate outputs still differ.

## Fixed-boundary truncation surrogate

Set used=min(horizon,T), cut=T-used, C=the BASELINE saved h_cut. For differentiation, C stays constant. The suffix polynomial is

h* = r^used C + a Σ(j=cut+1..T) q_j r^(T-j) + b Σ(k=0..used-1) r^k.

Differentiate this expression termwise, including the first r^used C term, but do not differentiate C. The saved-boundary adjoint is e v r^used for linear activation; this is nonzero even though no propagation is permitted to earlier inputs or h0 when cut>0. At cut=0 it is the genuine dH0. The full forward loss remains the displayed baseline loss; the surrogate and full objective agree in VALUE at the baseline, not in all derivatives.

Default horizon1: C=h2=5/4, h*=-a+r C+b. dWx=+7/8,dWh=-35/32,dB=-7/8,boundaryAdjoint=-7/16; dX=(0,0,-7/16), dH0=0. Default horizon2: C=h1=1/2, h*= -a+2ar+r²C+b+rb. dWx=0,dWh=-21/16,dB=-21/16,boundaryAdjoint=-7/32,dX=(0,-7/32,-7/16),dH0=0. Readout dV,dC stay unchanged. Recomputing h_cut under a perturbed parameter would check a different function and is not a valid truncation check. The updated full forward always starts from unchanged original h0 and all active inputs, not the detached boundary.

## Independent nonlinear and dependency authority

For real tanh z, q=exp(-2|z|), tanh(z)=sign(z)(1-q)/(1+q), and its real derivative is 4q/(1+q)². This positive slope retains the tail even when 1-tanh² would cancel at finite precision. Decimal authority differentiates the forward path by parameter sensitivities and products, not by copying reverse loops. A second product expansion enumerates every input/parameter injection followed by its subsequent local factors. At a truncation boundary every parameter sensitivity is initialized to zero while the boundary-value sensitivity is initialized to one.

The implementation's specified STORED slope is 1-h_stored². It may be zero when the real derivative above is positive. At z=40, q=exp(-80)>0 and real slope>0; binary64 tanh(40) may store 1 and slope0. Real-tail oracle values are NEVER used as equality expectations for stored binary64 derivatives. Tests instead check the stated stored contract and separately assert positive real tail authority.

IV21 plain real state is h0 alpha^t in linear mode with sensitivity alpha^t. The fixed gate has multiplier k=f+(1-f)alpha, state h0 k^t, sensitivity k^t. At alpha=1/2,f=3/4, k=7/8; t3 gives plain1/8 and gate343/512; t8 gives plain1/256 and gate5764801/16777216. alpha=2 gives plain2^t (65536 at t16), gate(5/4)^t, so the gate can still explode. alpha=-1/2 gives alternating plain factors and gate5/8. alpha=0 produces exactzero plain sensitivity after t0 and gate(3/4)^t. f=0 makes both branches identical, f=1 preserves state h0 and sensitivity1 while still computing its candidate. State and sensitivity only coincide numerically when the starting h0 happens to be1. In nonlinear mode each branch evaluates its OWN candidate from its OWN previous state; each derivative is the product of its actual local Jacobians. A fixed gate is not LSTM/GRU or an unconditional memory guarantee.

## Budgets declared before any execution

- Integers, identities, axes, shapes, source order, inactive entries, branch endpoints, exactzero propagation, unchanged inputs and representable dyadic literals: exact equality.
- Fraction oracle: exact rational comparison, including simultaneous updates and fresh forwards. General non-dyadic binary64 projections receive 128 epsilon times max(1,|expected|); cancellation-sensitive zero authority stays exact only for expressly dyadic cases.
- Decimal oracle: 140 significant digits, relative comparison 1e-110 on nonzero retained tails, exactzero checks for algebraic zeros; no absolute tolerance may erase a tail. Short conditioned tanh browser/TS records use 256 epsilon times max(1,scale). Stored saturated derivatives are checked against stored slopes only.
- IV21 <=16-factor conditioned products: 512 epsilon relative error for nonzero sensitivities (with explicit nonzero assertions); state comparisons get 512 epsilon times max(1,scale), and declared exact dyadic cases use equality. This is a fixed engineering allowance for short libm/roundoff chains, not a proof about arbitrary libm implementations.
- Parent owns V3/V5; B reviews their complete sources after integration. No execution or budget adjustment is authorized by this document.

## Coverage and final source review


Completed full manual source reads of all four A model sources, all three labs, both views, all three complete MDX chapters, all four canonical Python files, and A's final author/provenance notes. This includes the corrected final Python versions, not only the earlier mismatching records. Also read the shared numerical types, trace/workbench behavior, Python source display, prerequisite-link component, and actual prior-book ID maps. Exact IV19/20/21 titles, slugs, prerequisites, objectives and boundaries agree with plan19–21 and the signed dispatch. No shared/old source was edited.

The reviewed implementation paths are:

- src/parts/p04/model/recurrent.ts
- src/parts/p04/model/iv19.ts
- src/parts/p04/model/iv20.ts
- src/parts/p04/model/iv21.ts
- src/parts/p04/IV19Lab.tsx
- src/parts/p04/IV20Lab.tsx
- src/parts/p04/IV21Lab.tsx
- src/parts/p04/RecurrentView.tsx
- src/parts/p04/DependencyPlot.tsx
- src/parts/p04/chapters/sequences-order-and-recurrent-state.mdx
- src/parts/p04/chapters/recurrent-networks-and-backpropagation-through-time.mdx
- src/parts/p04/chapters/long-dependencies-and-recurrent-limitations.mdx
- code/python/p04/recurrent_reference.py
- code/python/p04/iv19.py
- code/python/p04/iv20.py
- code/python/p04/iv21.py
- documentation/parts/p04/AUTHOR_NOTES.md
- tests/unit/platform/p04-bptt-gradient.test.ts (parent-owned, read only)
- tests/unit/platform/p04-python-parity.test.ts (parent-owned, read only)

All15 graded answers and corrective explanations were individually checked against their question, current-result dependence and matching MDX outline: IV19 indices (0,1,2,0,1), IV20 (0,1,0,2,1), IV21 (1,0,2,1,1). The E2E sources test both wrong and correct grading for every question. They also check actual adjacent source moves in both directions, keyboard equivalence, six native orders, active/inactive prefixes, initialization/reset, complete reverse factors/running sums, explicit full/truncated policy and boundary, simultaneous update table, fresh full loss, actual signed SVG point/data/table alignment including t0, saturation, and separate labelled focusable table wrappers. These are authored checks, not executed observations.

### Findings closed by source inspection

1. Parent's Python/TS record mismatches: the final sources align on sequence and initial records, h0..hT aliases, square/dHT/dHprev names, savedBoundary/seed/reverse/boundary key sets, one five-parameter update record, full updated sequence operands, tensor array order and candidateJacobian then weightedJacobian operation grouping. B independently read each final corrected file completely. There is no claim that V5 has run.
2. IV19/IV20 MDX exercise outlines now match their actual UI questions and corrective answers. Shape and eta-zero discussion remains useful teaching outside those numbered outlines.
3. Decimal zero-power edge: explicit initial state h0 and initial sensitivity1 replace evaluating Decimal(0)**0. This respects the empty-path product and supports alpha0 and gate-factor0 without evaluating that undefined Decimal operation.
4. Exact two-path cancellation is literal: alpha=-3,f=3/4,T3 gives plain final -27, gated final0 and zero gated Jacobians/sensitivities after t0, while first retained and weighted-candidate products are +3/4 and -3/4. Unit source checks those separate nonzero paths; parent added the parity case.
5. B's termwise polynomial unit assertion now uses exact numeric equality for algebraic zeros so a -0 from e*0 and +0 from a running sum are equivalent. No error budget was widened and no nonzero value is treated as zero.

Parent V3 was fully reviewed, including its later IV21 addition. The ten continuous canonical IV20 probes are within editor bounds; all losses are quadratic in the individually varied field except wh's quartic, whose central correction is independently +3h²/4. Truncation has separate literal surrogate checks, never full-forward finite-difference equality. The IV21 linear h0 probes are dyadic; for the tanh probes each map satisfies |g'|<=1, |g''|<=1/2 and |g'''|<=1/4, so composing up to3 steps bounds the third derivative by3 and central truncation by h²/2. The fixed 256epsilon/h allowance is an engineering roundoff allowance at these conditioned points, not a saturation-tail equivalence. Parent V5 compares the full numeric projection, key sets, step/tensor order and exact metadata/zeros; its fixed conditioned tanh allowance and relative-only tiny nonzero comparisons remain separate from independent authority.

### B exact signed NEW paths

- oracle/p04/iv19_fraction.py
- oracle/p04/iv20_fraction_decimal.py
- oracle/p04/iv21_decimal.py
- fixtures/p04/iv19.json
- fixtures/p04/iv20.json
- fixtures/p04/iv21.json
- tests/unit/p04/support.ts
- tests/unit/p04/iv19.test.ts
- tests/unit/p04/iv20.test.ts
- tests/unit/p04/iv21.test.ts
- tests/e2e/p04/support.ts
- tests/e2e/p04/iv19.spec.ts
- tests/e2e/p04/iv20.spec.ts
- tests/e2e/p04/iv21.spec.ts
- documentation/parts/p04/MATH_REVIEW.md

### Provenance and deferred risks

B spawned/resumed/delegated to ZERO additional agents: 0 nested agents, no agent IDs/scopes to list. B has not run prohibited numerical/reference/oracle/NumPy/Torch/scratchmath/generator/test/build/typecheck/browser/server/install/training/profiling/benchmark processes. B used shell source reads, cheap read-only Git and Python standard-library TEXT editing only. B made no Git mutation or commit and touched only the15 signed new paths listed above. The parent separately reported and recorded A's global agent-cap violation and closure of A/children; B did not take part in that delegation. Child-authored Python/MDX were independently read in full as final source, and their provenance is retained in A's notes rather than erased.

No unresolved static mathematical/interface finding remains from this review. All oracles, unit/E2E/V3/V5 sources remain UNEXECUTED. Parsing/typing/MDX compilation, actual reference/oracle outputs, binary64/libm parity within the fixed budgets, browser selectors/interaction/rendering, responsive/accessible/offline/root/subpath integration and the owner's complete validation campaign remain deferred. Independent real tanh derivatives are deliberately not equality claims about stored saturated slopes. Oracle/part manifests and ledger integration remain exclusively parent-owned. This is source assurance only, with no pass, freeze, acceptance or release claim.

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED
