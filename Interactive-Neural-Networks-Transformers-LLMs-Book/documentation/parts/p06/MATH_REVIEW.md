# Part VI independent mathematical authority — D

2026-10-21. Independent derivation recorded BEFORE reading A's Part VI sources.
Source-only work; no numerical program, fixture generator or validation executed.
Signed authority: documentation/dispatch/p06.md. D owns only the three independent
oracles, three hand-literal fixtures, local unit/E2E sources/support and this note.
No production or canonical-reference imports are permitted in these oracles.
No manifests, shared code, old Parts or other books are edited. Zero nested agents.

## Exact projection and inverse index proof

For each role and head, A_h[d,f] is the named w{role}{d}{h}{f}.
Projection J[b,t,hF+f] = X[b,t,0] A_h[0,f] + X[b,t,1] A_h[1,f].
Fraction arithmetic proves this polynomial exactly for dyadic test operands.
Reshaping J to R[B,T,H,F] preserves every flat position. Only the subsequent
permutation (0,2,1,3) moves positions into U[B,H,T,F]. For destination n:
f=n mod F; t=floor(n/F) mod T; h=floor(n/(FT)) mod H;
b=floor(n/(FTH)). Its unique source is ((bT+t)H+h)F+f.
Conversely, source m gives f=m mod F, h=floor(m/F) mod H,
t=floor(m/(FH)) mod T, b=floor(m/(FHT)); destination ((bH+h)T+t)F+f.
Both maps are inverses by Euclidean division, so neither drops nor averages values.
B=2,T=3,H=2,F=2 sentinels 1..24 yield heads
[1,2,5,6,9,10,3,4,7,8,11,12,13,14,17,18,21,22,15,16,19,20,23,24].
Default QConcat [1,0,0,1,1,1] yields QHeads [1,0,1,0,1,1]; its repeated
values alone cannot catch an incorrect permutation, hence distinct sentinels.
A direct features!=H*F helper case must reject SHAPE_MISMATCH before traversing
values. Invalid dimensions precede mismatch, and storage faults precede traversal.

## Independent bilinear per-head authority

Eliminating projected intermediates gives raw[b,h,i,j] =
sum_{d,e} X[b,i,d] M_h[d,e] X[b,j,e], M_h=A_Q,h A_K,h^T.
This is a separate exact Fraction bilinear calculation, not the production dot loop.
With X=[[1,0],[0,1],[1,1]], the nonsymmetric two-feature fixture is:
head0 WQ=[[1,2],[0,1]], WK=[[0,1],[1,0]], WV=[[1,-1],[2,0]];
head1 WQ=[[1,-1],[2,0]], WK=[[1,0],[-1,1]], WV=[[0,2],[-1,1]].
Then M0=[[2,1],[1,0]], M1=[[1,-2],[2,-2]].
Q0=[[1,2],[0,1],[1,3]], K0=[[0,1],[1,0],[1,1]], V0=[[1,-1],[2,0],[3,-1]].
Q1=[[1,-1],[2,0],[3,-1]], K1=[[1,0],[-1,1],[0,1]], V1=[[0,2],[-1,1],[-1,3]].
raw0=[[2,1,3],[1,0,1],[3,1,4]], raw1=[[1,-2,-1],[2,-2,0],[3,-4,-1]].
These distinguish head identity, input-row orientation, feature order and signed V.

## Independent probability, value and output quotients

For allowed key set A_i, s_j=raw_j/sqrt(Dk). Direct reciprocal-ratio identity:
p_j=1/sum_{k in A_i} exp(s_k-s_j) when j allowed, otherwise exactly zero.
Decimal precision is 110 digits with predeclared relative comparison 1e-80.
No maximum-subtraction canonical algorithm is used as the probability authority.
Common shift cancels algebraically BEFORE any Decimal exponential.
O_h,f = sum_{j allowed} exp(s_j) V_h,j,f / sum_{j allowed} exp(s_j).
This direct weighted quotient does not reuse rounded probabilities.
Concatenation C[b,t,hDv+f]=O[b,h,t,f] uses the inverse permutation above.
Y_d=sum_{h,f} O_h,f WO[h,f,d]; equivalently its numerator is
sum_h N_h,d product_{g!=h} Z_g over product_h Z_h,
N_h,d=sum_f WO[h,f,d] sum_j exp(s_h,j) V_h,j,f.
This common-denominator polynomial independently verifies final mixing.

Default e=exp(1), causal outputs head0=[1,1/2,2e/(1+2e)],
head1=[0,e/(1+e),2e/(1+2e)]. Default active WO rows [[1,1],[1,-1]]
give Y=[(1,1),(1/2+e/(1+e),1/2-e/(1+e)),(4e/(1+2e),0)].
For the nonsymmetric fixture r=exp(1/sqrt(2)), head0 row1 has powers [1,0],
Z0=1+r, numerators [r+2,-r]; head1 row1 has powers [4,0],
Z1=1+r^4, numerators [-1,2r^4+1]. Row2 head0 has powers [2,0,3],
Z0=1+r^2+r^3, numerators [r^2+2+3r^3,-r^2-r^3];
head1 has powers [7,0,3], Z1=1+r^7+r^3,
numerators [-1-r^3,2r^7+1+3r^3]. Row0 concatenation [1,-1,0,2]
and default full WO yield Y=(1/2,2). These are literal symbolic expectations.

## Budgets fixed before execution

Exact: integer index maps, masks, forbidden zeros, dyadic projections/products/sums,
reshape/permute/concat copies, record keys/order and direct machine-operation replay.
Transcendental chains <=2 heads, <=3 keys, <=4 output terms: absolute bound
512*binary64-epsilon*max(1,scale), with scale based on absolute contributions for
signed cancellation. Tiny representable positive probabilities and unsigned quotient
outputs use relative-only 512eps*abs(expected), explicitly require nonzero, and must
never be erased by a generic absolute tolerance. Allowed exponential underflow is a
separately declared extreme fixture; it is not masking. Decimal checks use 1e-80
relative for nonzero probabilities; signed sums use absolute-contribution conditioning.
Large shifts inherit Part V's bound 128eps+8eps*(1+max_allowed_abs_logit).
Propagate only via actual value L1 gain, then actual WO absolute coefficients;
add a declared 512eps*max(1,absolute-contribution scale) arithmetic allowance.
Never fit tolerances to execution. Future runtime differences remain owner work.

## Required source-review gates

Review scope after independent authority: A TS/UI, B Python, C three exact chapters and
15 exercise answers; owner softmax V3 proof, native grouped-control regression,
LessonLab grouping, and forthcoming V5 full-record parity sources. All reviews are
SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED only when actually inspected.
H=1,Dk=Dv=2 against protected IV25 is critical; compare actual projection, scores,
masks, probabilities, values and output after removing the singleton H axis, with
matched inputs/weights/masks/shift. No edits to protected IV25.

## Final independent source gate

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED

No blocking mathematical or source-contract finding remains in the scope below.
This is a manual source gate only; no runtime or numerical acceptance is asserted.

### Read-only implementation and teaching review

Read the complete A kernel (`heads.ts`, all three derive wrappers), all three labs,
`controls.ts` and `HeadView.tsx`; complete B `head_reference.py` and three wrappers;
complete C three plan-exact MDX chapters; owner `OWNER_DERIVATIONS.md`,
`tests/unit/platform/softmax-gradient.test.ts`,
`tests/unit/platform/p06-python-parity.test.ts`,
`tests/e2e/platform/control-groups.spec.ts`, and `src/ui/LessonLab.tsx` including
complete edit validation and the grouped-control renderer. E's live Part VI E2E
files are outside this gate and are reviewed directly by the owner.

Concrete findings:

- A/B preserve named d/h/f weights while packing active widths, then perform an
  explicit checked storage-preserving reshape and separate (0,2,1,3) permutation.
  The exported helper validates dimensions, feature equality and dense storage
  before numerical traversal. Distinct sentinels exercise real moving indices.
- A/B stage objects have local 13/6/3 tensors; derive wrappers compose 13/19/22
  tensors in signed order. Local aliases do not repeat earlier stages. Scalar
  product/sum order, setup and flattened output schemas match the dispatch.
- Each real per-head P is used by its own OHeads mixture, with shared key-only
  validity and retained queries. A fully masked row invalidates the whole result.
  Concatenation copies actual outputs, and WO multiplies the actual joined row.
  No head average, cross-batch mixture or output normalization is hidden.
- The runtime-invalid-stage boundary reported by the owner is now guarded before
  state selection in A's headState; B already rejects it. D asserts bad stages
  using a VALID 54-field OUTPUT_HEAD_DEFAULTS object: a 41-field input would have
  failed field validation even with the former silent stage-29 fallback, making
  that regression assertion ineffective. No A/B edits were made by D.
- The protected IV25 equivalence is tested through OHeads after H=1 squeezing,
  with matched inputs, nonsymmetric projections, modes, validity and shifts.
  Final IV29 Y is compared to old O only with explicit head-zero identity WO
  (wo000=1,wo001=0,wo010=0,wo011=1). Default WO is nonidentity. Protected p05
  is imported read-only by the NEW unit source and is never edited.
- All three MDX identities, objectives and frontmatter prerequisites match plan27–29.
  Full product/index/softmax/value/output derivations agree with independent hand
  authority. Actual chapter/helper Python is imported raw. Beginner vocabulary,
  meaningful edit predictions, bounds, counterexamples and recaps are present.
  Existing Book II/III registry entries substantiate the prerequisite IDs; no
  external link/network claim was made. Independent heads mean separate paths,
  neither statistical independence nor necessarily different probabilities.
- HeadView consumes result tensors and saved steps for actual head maps, layout,
  selected products, C, WO and Y. Its table wrappers are labelled focusable regions.
  This source inspection does not establish rendering or accessibility behavior.

### All fifteen graded answers checked against their MDX outlines

Zero-based option indices; each explanation and dynamic named coordinate was read.

| Chapter | Exercise IDs in order | Correct options | Independent reason |
| --- | --- | --- | --- |
| IV27 | head-axis; split-shape; live-projection; head-edit; layout-counterexample | 0,1,2,1,2 | H counts paths; [1,3,4] splits [1,3,2,2] then permutes [1,2,3,2]; current saved two products sum to Q; wq010 belongs only to active head1 Q; reshape preserves order but permutation moves storage. |
| IV28 | independent-path; head-output-shape; live-head-mix; value-head-edit; equal-or-masked | 1,0,1,2,0 | Same-head P times V; output [1,2,3,2]; saved products accumulate from zero (reset gives1); wv010 changes only head1 V/O when contributing; equal maps are legal but an empty allowed row is unavailable. |
| IV29 | concatenation; output-shape; live-output; wo-only-edit; signed-output | 1,0,2,0,1 | Copy c=hDv+f; C[B,T,4] WO[4,2] gives Y[B,T,2]; saved output products sum from zero (reset gives1); WO only affects downstream Y; (1/2,3/4) times rows(1,1),(1,-1) gives(5/4,-1/4). |

Live questions fix saved coordinates independent of view selectors. Static claims
use “may change” where inactive fields, zero inputs or cancellation can suppress a
change. The signed-output exercise's 3/4 is supplied data, not a false decimal for
e/(1+e). All fifteen question IDs, chosen indices and corrective outlines agree.

### Owner V3, V5 and group-rendering reviews

For fixed allowed logits, put q=p_j. Differentiation gives
p_i'''=p_i(1-p_i)(1-6p_i+6p_i²) when i=j, and
p_i'''=-p_i q(1-6q+6q²) otherwise. On [0,1],
1-6q+6q²=6(q-1/2)²-1/2 lies in [-1/2,1]. Also
p_i(1-p_i)<=1/4; for i!=j, p_i+q<=1 implies p_i*q<=1/4.
Thus |p_i'''|<=1/4, including along the finite-difference interval. The central
first-difference truncation is <=h²*sup|p_i'''|/6=h²/24. Masked i or j, and a
single permitted key, have identically zero partials. The source's dyadic h values
and allowed masks stay inside a smooth fixed-mask region. The fixed 128eps/h
roundoff allowance is an engineering budget awaiting real libm execution, not a
certified directed-rounding theorem. No derivative test was executed.

V5 now compares complete ordered numeric schemas (summary, every step input/output,
all tensors/axes/dtypes/precision/values) rather than only final arrays. Projection,
layout, masks and dyadic raw records remain exact. Stage-local object composition
matches B's wrappers. For a row probability bound delta and a fixed value feature,
|Delta O_hf| <= delta * sum_j |V_hjf| plus the separately declared arithmetic error.
Then |Delta Y_d| <= sum_hf |WO_hf,d| |Delta O_hf| plus output arithmetic error.
Taking the maximum gain across active batches/features is conservative. Owner
conditioning() computes these actual V and WO absolute-sum gains and the absolute
allowed-logit magnitude. The current compare branch uses 512eps*gain for an
unshifted head/output chain, and (512eps+inherited delta)*gain when translated;
it does not double the unshifted allowance. Tiny nonzero conditioned comparisons
retain relative-only assertions. Signed sums require contribution conditioning;
these deliberately bounded samples and budgets are not a universal error theorem.
Neither the parity subprocess nor any canonical Python program was executed.

LessonLab retains the old ungrouped label/select/input renderer, placing only named
groups inside initially closed native details. Group order follows first occurrence
in controls; IV27 supplies exactly X,WQ,WK,WV. editMany still visits EVERY control,
including inactive and closed-group slots; valid edits reset trace/answers. The
owner's group regression opens the first summary by native keyboard, edits x000,
checks actual QConcat[0], then rejects inactive x121=5 and checks reset restoration.
Its label, selectors and error text match the sources. No wrapper needs to expose
closed controls for filling because the tested X disclosure is opened first.
Old ungrouped controls and native keyboard/focus behavior remain future V6 concerns.

## Exact D-owned file inventory and handoff

- oracle/p06/iv27_fraction.py
- oracle/p06/iv28_decimal.py
- oracle/p06/iv29_decimal.py
- fixtures/p06/iv27.json
- fixtures/p06/iv28.json
- fixtures/p06/iv29.json
- tests/unit/p06/support.ts
- tests/unit/p06/iv27.test.ts
- tests/unit/p06/iv28.test.ts
- tests/unit/p06/iv29.test.ts
- documentation/parts/p06/MATH_REVIEW.md

Three oracles, sixteen hand-literal cases plus 1..24 sentinels, three unit modules
and one local support file are authored. Entry points for later clearance are the
three oracle __main__ self-checks, tests/unit/p06/iv27.test.ts, iv28.test.ts and
iv29.test.ts, then the owner V3/V5/group sources. These are intentions, not results.
D tightened its signed quotient scales to sum absolute per-key contributions before
cancellation. D made no production/shared/manifest/old-Part/other-book edits and no
Git mutations. Every shell invocation explicitly selected the absolute Book IV cwd;
all sibling writes requested the authorized escalation. Python was used only for
stdlib text replacement of owned files, never numerical work or source imports.

Per signed bounded-context amendment, no tests/e2e/p06 file was ever written by D.
All three specs/support/notes belong to fresh lead-dispatched E; owner reviews those
files directly. D did not read E's changing helper and did not delegate any work.

Not executed: tests, typecheck, compilation, builds, dev servers, browsers,
Playwright, screenshots, accessibility scans, installs, numerical Python/NumPy/Torch,
oracles/references, scratch computation, fixture generation, training, profiling,
benchmarks. Imports/MDX parsing, actual binary64/Decimal behavior, rendering and
native interaction still need owner validation after explicit human clearance.
No runtime acceptance or release readiness is implied. No source blocker remains
in D's completed independent gate before Part VII; owner retains integration and
E source review.

0 nested agents. 0 heavy processes.

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED
