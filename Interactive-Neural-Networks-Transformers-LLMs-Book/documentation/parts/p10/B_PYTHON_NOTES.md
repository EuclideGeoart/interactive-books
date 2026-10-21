# B — canonical NumPy p10a source handoff

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED**

B source review only: **SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED**.
Baseline HEAD read: `99694f917fc5c8fa32b125c5e4f87d50f9c4c5b4`.
No B Git mutations. No whole-Part acceptance, runtime-pass or freeze claim.

B read AGENTS.md, the complete master assignment, CHAPTER_AUTHORING.md and
entire signed p10a before writing. Initial boundaries and signed mathematics
preceded A serialization binding. Owner explicitly adopted the complete actual
language.ts/iv40/iv41/iv42/A_AUTHOR_NOTES inventory, including computed-logit
argmax, before B authored final record adapters. No schema change requested.

## Exact owned source inventory

All five files below are new B-owned sources in this assignment; no other paths
were written by B. Root is
`/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book`.

- `code/python/p10/language_reference.py`: actual NumPy parameters, state validation,
  affine/stable calculations, ordered trace and tensor storage, reductions and
  all three chapter record builders, plus a deferred `source_self_check()`.
- `code/python/p10/iv40.py`: documented default, file-relative helper loading,
  guarded `derive_iv40`, deferred `source_self_check`, CLI.
- `code/python/p10/iv41.py`: documented shifted/PAD/default arithmetic,
  guarded `derive_iv41`, deferred `source_self_check`, CLI.
- `code/python/p10/iv42.py`: documented stable loss and analytic derivative,
  guarded `derive_iv42`, deferred `source_self_check`, CLI.
- `documentation/parts/p10/B_PYTHON_NOTES.md`: this bounded handoff.

Raw-source UI imports BOTH the actual chapter wrapper and this actual maintained
helper. The observed C chapter prose references the actual Python function names.
No pseudocode, external model, generated fixture, extra dependency or copied old
numerical kernel is needed. D owns independent authorities, fixtures and external
test files; B's checks are callable declarations inside the four permitted sources.

## Public Python boundaries and actual storage

Each wrapper resolves `language_reference.py` from its own `__file__`; process
cwd cannot redirect its sibling import. Public defaults are MappingProxyType
objects. Copy them with `dict(DEFAULT_IV40)` (or41/42) to make a raw state.
The derive boundary accepts an **exact dict** with exact string keys and actual
Python int/float scalar values; bool, strings, subclasses/custom mappings,
missing/extra/nonstring fields are rejected without invoking a user getter.
Internal tensor arithmetic also validates actual NumPy numerical scalars.
Python integers too large for float conversion become NONFINITE rather than
leaking OverflowError. Nonfinite values in inactive slots still fault.

Each CLI supports no argument (copy defaults), one COMPLETE replacement JSON
argument, or `-` (JSON stdin). Partial objects are not patches. JSON results use
`allow_nan=False`. Helper imports/CLI queries never call a self-check or derive
an unsolicited default result. No source was imported/evaluated in this task.

Actual arrays: E[2,2], U[2,3], bias[3], hidden rows, both affine product rows,
product sums, logits, shifted logits, exponential terms, P and dLogits are
np.float64. Public IDs, positions, compact indices and numeric masks are
np.int32. Calculations use explicit binary64 scalar products/additions rather
than a BLAS dot reduction; sums start at zero and advance left to right.
Each tensor requires actual NumPy dtype/shape agreement before copying values
into detached dense row-major JSON lists. No working array or input mapping
is retained by a returned record. Canonical JSON objects are detached ordinary
Python containers; TS traceFrom/snapshot supplies its own frozen records.

Prediction classes: public [97,98,512] -> compact [0,1,2]. Content embedding:
public [97,98] -> rows [0,1], E[2,2] ONLY. EOS never needs an active input
embedding here. PAD768 is storage, not a fourth class or an embedding row.
No public-ID-sized table, EOS gather or PAD class/loss is allocated.

## Complete ordered raw state and record schema

Shared suffix, with literal defaults:
`e00=1,e01=0,e10=0,e11=1,u00=1,u01=0,u02=0,u10=0,u11=1,u12=0,b0=0,b1=0,b2=0`.
All thirteen validate even when inactive; E/U bounds[-2,2], biases[-4,4].

- IV40: `T=3,x0=97,x1=98,x2=97`, then shared suffix (17 fields).
  T integer1..3; every x is97/98, including x beyond T.
- IV41: `s0=97,s1=98,s2=512,s3=768,m0=1,m1=1,m2=1`, then suffix
  (20 fields). Every s chooses97/98/512/768; m numeric0/1. All raw validation
  precedes first-input/contiguous-PAD/unique-last-EOS semantic validation.
- IV42: `z00=1,z01=0,z02=0,z10=0,z11=1,z12=0,z20=0,z21=0,z22=1,
  y0=97,y1=98,y2=512,m0=1,m1=1,m2=1` (15 fields). z bounds[-40,40];
  y97/98/512; m numeric0/1; no PAD.

Defined root order: `status,outputs,steps,tensors`. Unavailable root order:
`status,code,reason`, with no partial numeric fields. Structural/domain faults
use INVALID_INPUT, nonnumeric/nonfinite raw values use NONFINITE. Count0 uses
UNAVAILABLE with an explicit no-valid-target reason before division or PPL.

Summary aliases in order, followed by EVERY flattened `${step.id}_${key}` in
step/output insertion order:

- IV40: `contextLength,nextID,nextProbability,conditionalNLL,likelihood,receptiveField`.
- IV41/42: `validCount,lossSum,meanNLL,perplexity`.

Each StepRecord: `id,label,equation,explanation,inputs,outputs`; no state.
Every saved numeric operand/result/alias is finite. Each TensorRecord:
`id,shape,axes,dtype,values,provenance,precision`. Float64 precision8;
int32 precision0. Unique named axes; no empty/fake probability or loss tensors.
Exact provenance strings are literal in the actual helper's tensor calls and
match the owner-adopted complete table in A_AUTHOR_NOTES.md.

### Complete ordered step fields

Prefix is row_t; t and class c ascend. Inputs and outputs below are ordered.

| ID | Inputs | Outputs |
| --- | --- | --- |
| row_t_input | t,publicID | inputRow,receptiveStart,receptiveEnd,h0,h1 |
| row_t_affine_c | c,h0,h1,u0,u1,bias | product0,product1,sum,logit |
| row_t_max | z0,z1,z2 | max |
| row_t_exp_c | c,logit,max | shifted,term |
| row_t_normalize | term0,term1,term2,max | denominator,logS,lse |
| row_t_probability_c | c,term,denominator | probability |
| row_t_argmax | z0,z1,z2 | nextRow,nextID,nextProbability |
| row_t_target | targetID,targetRow,targetLogit,max,logS,probability,weight | gap,nll,contribution |
| transition_t | t,previousLikelihood,probability,previousNLL,nll | likelihood,conditionalNLL |
| conditional | transitionCount | likelihood,conditionalNLL |
| row_t_alignment | t,inputID,targetID,requestedMask | targetRow,isPadding,computed,effectiveMask |
| reduce_k | k,weight,nll,previousCount,previousLossSum | validCount,contribution,lossSum |
| reduction | validCount,lossSum | meanNLL,perplexity |
| row_t_logits | t,z0,z1,z2 | z0,z1,z2 |
| gradient_t_c | t,c,weight,validCount,probability,targetRow | indicator,factor,difference,gradient |

Setup inputs are the complete checked raw state in declared order. Setup outputs:
IV40 contextLength,transitionCount,receptiveField; IV41 physicalSlots,physicalRows,
classCount,receptiveField; IV42 rowCount,classCount.

IV40 order: setup; each row's input/three affine operations/distribution;
then target+transition for t<T-1 only; conditional. Distribution is max,
three exp steps, normalize, three probability steps, argmax. Final row has no
invented target. Total15T steps (default45; T1=15).

IV41 order: setup; each physical row's real affine+distribution+target only
if nonPAD, then alignment (including PAD); reduce_k for compact computed rows;
reduction. Total5+15K steps (default K2=35; maximum K3=50).

IV42 order: setup; each row logits+distribution+target; three reduce steps;
reduction; all nine row-major gradient steps. Total47 steps. All counts are
manual source counts, not observed measurements.

### Complete ordered tensors

F=float64/precision8; I=int32/precision0. Common base records:
ClassIDs[3]/Class/I; EmbeddingIDs[2]/Content/I; E[2,2]/Content,Feature/F;
U[2,3]/Feature,Class/F; Bias[3]/Class/F. IV42 uses only ClassIDs from this base.

Common distribution block, N computed rows and axis A:

| Ordered ID | Shape | Axes | Dtype |
| --- | --- | --- | --- |
| Logits | [N,3] | A,Class | F |
| Shifted | [N,3] | A,Class | F |
| Terms | [N,3] | A,Class | F |
| Max | [N] | A | F |
| Denominator | [N] | A | F |
| LogS | [N] | A | F |
| LSE | [N] | A | F |
| P | [N,3] | A,Class | F |
| NextRows | [N] | A | I |
| NextIDs | [N] | A | I |

Common target block: TargetLogits,TargetProbability,NLL,Weights,Contributions;
each shape[N], axes[A]. Weights I; all others F. Only observed actual targets
are stored. Manual-zero contributions are real weighted zeros; PAD has no NLL.

IV40 tensor order: common five base records; InputIDs/InputRows/ReceptiveStart/
ReceptiveEnd [T]/Position/I; H[T,2]/Position,Feature/F; distribution block
N=T/A=Position; if T>1 TargetPositions/TargetIDs/TargetRows[T-1]/Transition/I,
then target block N=T-1/A=Transition. Default28 tensors; T1=20, with entire
transition block omitted.

IV41 tensor order: common five base records; Slots[4]/PhysicalSlot/I;
InputIDs,TargetIDs,TargetRows,RequestedMask,IsPadding,Computed,EffectiveMask,
each[3]/PhysicalRow/I; ComputedPositions[K]/ComputedRow/I;
InputRows[K]/ComputedRow/I; H[K,2]/ComputedRow,Feature/F;
distribution block N=K/A=ComputedRow; target block N=K/A=ComputedRow.
Defined results have31 tensors and K>=1. TargetRows includes -1 metadata for
PAD, never used as an index; ComputedPositions explicitly maps compact rows to
physical slots. A manual-zero nonPAD row is included in K and excluded from count.

IV42 tensor order: ClassIDs; TargetIDs,TargetRows each[3]/Row/I;
distribution block N=3/A=Row; target block N=3/A=Row;
dLogits[3,3]/Row,Class/F. Total19 tensors.

## Signed arithmetic, manual findings and precision limits

Affine: `h=E[current]`, each class stores both h0*u0 and h1*u1, their sum,
bias and result. No target is an affine input. Bounds give |z|<=12.
Stable row: m=max(z), shifts=z-m, terms=exp(shifts), S accumulated from0,
logS=ln(S), LSE=m+logS, P=terms/S. Target NLL is independently computed
`(m-z_y)+logS`, not -log(P) or LSE-z_y. No epsilon/clipping/renormalization.
Class selection compares actual computed LOGITS with strict greater-than,
smallest compact exact tie; retains that class's stored P. Trace operands are
z0/z1/z2. [0,2**-1074,0] selects b despite all P possibly rounding equal.

The affine and direct bounds imply NLL<=24+ln3 and <=80+ln3 respectively;
PPL is finite. Terms remain positive (smallest exp(-80)), but S can round to1,
so a true tiny target NLL may round to0. Common shifts preserve mathematical
identities, while represented differences and cancellation condition comparisons.
Python libm/NumPy availability and TS/NumPy parity remain unverified; D owns the
independent predeclared comparison assumptions and high-precision authority.

Default hand anchors with e=exp1,Z=e+2,S=1+2/e:
IV40 aba gives conditional likelihood1/Z^2, NLL2lnZ and final a with e/Z.
T1 gives empty product1/sum0, never a first-token probability. IV41 a,b,EOS,PAD
has two real losses lnZ, count2,sum2lnZ,meanlnZ,PPLZ. Set s2=b and mask0=0:
only b->b contributes lnZ-1, with denominator1. IV42 unit diagonal logits give
three losses lnS, meanlnS/PPLS; diagonal derivatives(e/Z-1)/3 and offdiagonal
1/(3Z). Uniform logits give ln3/PPL3. Masked gradient rows explicitly store
positive zero; this analytic gradient is neither an oracle nor training.

No remaining B source-review mathematical blocker or shared change request.
This statement is manual review, not a runtime result.

## Deferred checks and bounded NO-WRITE handoff

Planned owner-only entry points (all unrun): each of the four sources declares
`source_self_check()`. The wrappers' ordinary CLIs query only their own derive
function. Self-check declarations cover literal default anchors, dtype/shapes,
exact record counts, T1 omitted transitions, inactive invalid values, huge ints,
bool/type/stage/getter rejection, causal independence under earlier/later edits,
PAD versus manual-zero metadata/losses, unequal masked denominators, all ignored,
full computed-row count, logit near ties, analytic gradients/positive masked zero,
and extreme finite80-nat NLL with nonzero tiny probability. D's external
oracle/fixture/unit/parity/gradient sources remain its responsibility.

B counters: nested spawn/resume/delegation **0**; heavy processes **0**;
tests/discovery/imports/authored-module evaluation/numerical Python/NumPy/oracles/
references/scratch/fixture generation/compiler/TScheck/build/install/server/
browser/Playwright/screenshots/a11y/training/bench/profile **0**; Git mutations
**0**. Only source reads/manual mathematics/text editing/cheap Git reads occurred.
No app message was sent to the ancestor. No other Parts, shared files, protected
IV08/25 or Books I–III were written by B.

**NO FURTHER WRITES.** B ownership is ready for lead closure and independent
source review. Lead must close B before a successor takes these paths. Runtime
validation is deferred until explicit human clearance; no automatic check is
scheduled, running or implied.
