# Packet A independent authority — IV-30 / IV-31

Role D, signed 2026-10-21. HARD HOLD: source and hand algebra only. Zero nested agents; zero heavy processes. These first derivations and the two literal fixtures were recorded **before reading A/B implementation**. Curriculum: IV-30 `residual-connections-and-gradient-paths`; IV-31 `layer-normalization-and-rms-normalization`.

## Independent expanded probe, before implementation inspection

Write one token as (a,b), upstream (u,v), weights (p,q;r,s), bias (c,d), residual switch z. Expand the scalar, rather than differentiating a copied forward loop:

`ell = a*u*p + b*u*r + u*c + z*a*u + a*v*q + b*v*s + v*d + z*b*v`.

Thus `ell_a=u*p+v*q+z*u`, `ell_b=u*r+v*s+z*v`, `ell_p=a*u`, `ell_q=a*v`, `ell_r=b*u`, `ell_s=b*v`, `ell_c=u`, `ell_d=v`. Sum tokens for L and shared W/b partials; input partials stay token-local. The authority uses exact Fraction values of each supplied binary64 scalar, with this expanded eight-term polynomial. g is fixed upstream, not a label or squared loss. No optimizer exists here.

Default token contributions: 3/2, 1, 5/2, so L=5. Without skip they are 1/2,-1,-1/2, so L=-1. Branch partials=(1/2,-1), skip=(1,2), total=(3/2,1). Shared dW=(2,4;2,4), db=(3,6). W=-I with residual1 cancels dX exactly; W=I gives 2g, so stability is not guaranteed. Forward token independence is compatible with cross-token sums for shared parameter gradients.

Nonsymmetric literal: B2,T2,X=(2,-1),(-1,3);(1,-2),(-3,1/2), W=(1,1/2;-1/2,-1), bias=(1/4,-1/2), g=(1,-2),(-1/2,1);(2,1/2),(-1,-3/2). F=(11/4,3/2),(-9/4,-4);(9/4,2),(-3,-5/2). Y=(19/4,1/2),(-13/4,-1);(13/4,0),(-6,-2). Probe products=(19/4,-1,13/8,-1,13/2,0,6,3), sum159/8. dX=(1,-1/2),(-1/2,1/4);(17/4,-1),(-11/4,1/2). dW=(15/2,0;-7,13/4),db=(3/2,-2).

## Independent D=2 normalization identities, before implementation inspection

For row (a,b), mu=(a+b)/2, c=((a-b)/2,(b-a)/2). Population variance is `(a-b)^2/4`, independently of the production centered-square sum. RMS mean square is `(a^2+b^2)/2`. LN=gamma*c/sqrt(var+epsilon)+beta; RMS=gamma*x/sqrt(ms+epsilon), scale only. Validate beta even though RMS does not use it. Both denominators contain positive epsilon inside the root. Never divide variance by D-1. Never normalize across tokens or batches.

Default means=(2,2,0), variance=(1,0,1), LN radicands=(4,3,4), centered=(1,-1,0,0,-1,1), LN=(1/2,-1/2,0,0,-1/2,1/2). RMS meanSquare=(5,4,1), radicands=(8,7,4), RMS=(3/sqrt8,1/sqrt8,2/sqrt7,2/sqrt7,-1/2,1/2).

Nonsymmetric literal B2,T2,epsilon1,gamma=(2,-1/2),beta=(1/4,-1),X=(2,-2),(-1,3);(0,0),(1,-3): mu=(0,1,0,-1),var=(4,4,0,4),ms=(4,5,0,5). LN scaled numerators=(4,1,-4,-1,0,0,4,1); RMS scaled numerators=(4,1,-2,-3/2,0,0,2,3/2). The literal fixtures store exact radicands/numerators, not machine-generated decimal approximations.

LN shift invariance holds in real arithmetic within allowed inputs; RMS generally lacks it. Positive epsilon breaks exact positive-rescale invariance. Preaffine LN variance=var/(var+epsilon), generally below1. Nonzero constant rows map to beta in LN but generally survive RMS; zero rows give LN beta and RMS zero. Affine gamma/beta can change normalized mean/scale. Epsilon3 is pedagogical, not a production recommendation. No norm-backprop/training guarantee is made.

## Fixed budgets, before execution

Dyadic residual/probe/gradient/index/key/shape fixtures compare exactly. Short conditioned sqrt/division chains use `512*Number.EPSILON*max(1, absolute-contribution scale)`. Tiny nonzero expected values require nonzero actual and relative-only `512*eps*abs(expected)`. Decimal precision is110 digits; independent algebraic identities use1e-80 relative for nonzero results and conditioned absolute scale for near-zero cancellation. No empirically fitted tolerance.

Owner V3 central differences have zero real-coordinate truncation: the expanded polynomial is linear in each X/W/b coordinate separately. Required roundoff allowance: `256*eps*max(1,abs(Lplus)+abs(Lminus))/h`. Owner V5 must compare complete ordered numeric schemas, using exact dyadic algebra and the same conditioned/tiny normalization budget. Both owner sources received the final independent read-only review recorded below.

## Review state

Independent derivations and literal fixtures recorded first. A/B/C, all ten answers and owner V3/V5 final source gate are recorded below. No source claim implies runtime acceptance. Direct sameShapeAdd must require float64 dtype, dense finite storage, exact shape **and** named axes, and detached output. No shared changes requested.

## Tiny-fixture provenance clarification

`tiny-positive-nonzero` is explicitly marked `literalApproximation`. Its stored `lnRadicands`/`rmsRadicands` value1 is the rounded binary64 literal, not the exact real radicand. If q is the supplied binary64 value near1e-20, the real radicand is1+q² and includes a positive term near1e-40. The 110-digit authority converts q exactly with Decimal.from_float and **retains** this term through its root/division. It compares the approximate fixture with the predeclared512eps budget; tiny expected outputs retain relative-only tolerance and must remain nonzero. The other dyadic symbolic cases have exact real radicand/numerator provenance. No tolerance was fitted and no code was executed.

## Final independent A/B/C and owner source gate

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.** No outstanding source blocker identified in the inspected packet A implementation. This is a static mathematical/schema/pedagogical review, not runtime acceptance.

A source read in full: `src/parts/p07/model/components.ts`, `iv30.ts`, `iv31.ts`; `src/parts/p07/IV30Lab.tsx`, `IV31Lab.tsx`, `ComponentsView.tsx`, `controls.ts`. The branch uses W columns for forward values and W rows for the input VJP. Saved probe products sum the actual signed scalar in b/t/d order. Shared weight/bias gradients accumulate without averaging. Y and dX both use the actual sameShapeAdd boundary. That boundary requires float64, validates dense finite storage via platform tensor, rejects different dimensions or axis names, and detaches results. State validators enforce exact own keys, plain/null prototype, all inactive slots and finite bounds before active selection. The width-two normalization kernel validates beta even for RMS, avoids raw-input bounds on derived rows, saves every scalar statistic/affine operation, and omits beta from RMS trace/arithmetic. Tensor and alias/trace orders match the signed packet; no rank-zero tensor or step.state is introduced. UI consumes saved records; native view selectors do not choose exercise coordinates. Tables expose saved operands/results in labelled, focusable scroll regions. These accessibility claims are source structure only.

B source read in full: `code/python/p07/component_reference.py`, `iv30.py`, `iv31.py`. Real NumPy arrays are filled before reads; each numerical product/add/sqrt/division uses explicit Python float order. Named axes, dtype, scalar-statistic shape, trace field order, aliases and tensor order agree with TS on source inspection. The independent authorities import neither these references nor production code. No Python/NumPy execution, import, parity evidence or timing is claimed.

C source read in full: both exact-slug MDX chapters. Titles/objectives/prerequisites match `src/curriculum/plan.json`. Both actual raw wrappers and helper are displayed with PythonSource source props. Full hand tables, row-weight orientation, population variance, RMS no-beta choice, epsilon placement/default caveat, counterexamples, bounds, recap and bridges align with the final model/labs. Ten corrective outlines match actual exercise IDs and feedback. IV30 answer indices=[0,2,1,1,0]: identity gives residual*g; unequal named shapes reject; live residual_0_0_0 value; F/dW/db stay fixed under switch; W=-I cancels. IV31=[1,2,0,2,1]: two features only; population variance1 for(3,1); live ln_0_0_feature_0 value; beta0 changes only LN feature0; constant row gives LNzero/RMSnonzero. The live answers use saved[0,0,0] independently of selectors. Their +/-1 distractors remain distinct under the bounded outputs. The final owner teaching edit was re-read: ComponentsView introduces gradient contributions before VJP, defines vector–Jacobian product and Jacobian, and explains the upstream-g chain-rule sum; the current IV30 MDX defines the same terms immediately before the input-gradient derivation. These definitions agree with the component derivatives and change no arithmetic, record IDs or graded answers.

Owner V3 `tests/unit/platform/p07a-residual-gradient.test.ts` read in full independently. Its analytic partials agree with the expanded eight-term polynomial above. The dx/gw/gb alias mapping is correct. Both residual states, default/nonsymmetric shapes, and three dyadic h values are authored. Each coordinate is linear separately, so real central truncation is exactly0; the source uses the prescribed256eps*max(1,abs(Lplus)+abs(Lminus))/h roundoff allowance. Cancellation/amplification cases inspect the actual derivative, with no training interpretation. Source only; no finite differences executed.

Owner V5 `tests/unit/platform/p07a-python-parity.test.ts` read in full independently. It compares status first, then complete ordered numeric outputs, step IDs/inputs/outputs/optional state, and tensor IDs/shapes/axes/dtypes/values/precision. Exact algebraic paths and all IV30 dyadic records use exact comparison. Norm sqrt/division paths use a predeclared512eps budget on the authored conditioned cases, retaining nonzero relative-only comparisons for tiny results. Non-numeric narrative/provenance text is intentionally outside numeric parity. The subprocess code is only authored; **it has not run**. This V5 corpus is not a general error guarantee for arbitrary cancellation-heavy edits.

## Authored assurance and ownership handoff

Final Role D write set, relative to this Book IV root:

- `oracle/p07/iv30_fraction.py`
- `oracle/p07/iv31_decimal.py`
- `fixtures/p07/iv30.json`
- `fixtures/p07/iv31.json`
- `tests/unit/p07/a_support.ts`
- `tests/unit/p07/iv30.test.ts`
- `tests/unit/p07/iv31.test.ts`
- `documentation/parts/p07/A_MATH_REVIEW.md`

Six IV30 and five IV31 literal cases were recorded before A/B reads. Authorities include callable self_check entry points for later owner execution. Unit source covers exact own fields/all scalar boundaries/inactive validation, all six B/T choices, saved-state isolation, complete ordered tensors/aliases/trace operands, direct helper dtype/shape/axes/sparse/nonfinite rejection, true probe gradients, shared parameter accumulation, norm constants/zeros/affines/offsets/scaling and tiny nonzero values. Owner correctly identified that inactive edits must remain in setup.inputs: the final assertions compare unchanged outputs/tensors/steps.slice(1) and separately require the complete edited setup inputs. No model was changed to discard inactive state.

Lead amendment transfers both E2E specs and E2E a_support to fresh role E. Role D wrote **zero E2E files** (created the empty directory before transfer), performed no browser actions, and neither delegated nor reviewed E. Owner retains E review/integration. No manifests, shared modules, older Parts, other Books, index, commits or Git refs were modified by D.

Unexecuted: all oracle/self_check/reference programs, fixture generation, unit/V3/V5/E2E tests, imports/typecheck/compile/build, server/browser/Playwright/screenshots/a11y, installs, numerical scratch programs, benchmarks/profiling/training. Future owner validation must establish actual runtime/schema/rounding/browser correctness after the hold is lifted. Residuals can cancel/amplify; epsilon breaks scale invariance; floating cancellation limits relative accuracy; the tiny literal is approximate as tagged. Nested agents=0; heavy processes=0.

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED**
