# IV54 E independent static numerical review

2026-10-22. **SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED**, scoped only to this bounded numerical/source review. **IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED.** This is early numerical risk review, not full chapter acceptance, execution evidence or a new architecture decision. Exclusive write: this file only.

Authority read: applicable Book-root/ancestor AGENTS; primary master, authoring and tensor contracts; master execution directive; full current signed `documentation/dispatch/p13d.md`, including the E1 reconciliation appendix; exact IV54 curriculum; complete 207-line `D_FIRST_PREPARATION.md`; complete `D_OWNER_PREPARATION.md`; final/current `D_AUTHOR_NOTES.md`. The preparation's source52 baseline is historical. Current human authority and signed p13d control over old p13c gates. Human-reported source53/265 exercises/12 whole Parts and checkpoint `1e4801a6c8cefd5a49e8b5185248626b06f8e28f` are unchanged by this review; no Git verification or chapter acceptance is claimed.

Read actual `generalization.ts` and `iv54.ts`, parent helper/boundary/whole-unit/V3 packet/V3 test/V5 test sources, shared snapshot/tensor/finite and test transport helpers. No canonical Python was read for a verdict. Limited independent authority word-role, CLI and newly saved endpoint-copy binder source was inspected for interface reconciliation after the manual mathematical review; oracle answers were not used to derive the fractions below. No UI wait, delegation or parent-message workaround occurred.

## Findings and actual fix confirmation

**E1 — RESOLVED IN SOURCE.** The early saved finding identified the original `tests/unit/p13/iv54-gradient.ts:7–8`, which regenerated endpoint data from `record.outputs.corrupt` rather than copying the central `Data` tensor specified by `D_AUTHOR_NOTES.md:252`. Its original zero assertion also preceded the whole authority verdict. This was a copy/binding contract gap, not an observed incorrect loss or runtime failure.

On the parent's explicit correction request I reread the actual changed sources and signed appendix, rather than assuming the fix:

- `tests/unit/p13/iv54-gradient.ts:9` now detaches `Data.values` and makes eight five-element row slices; line13 supplies those same copied rows to both actual endpoint evaluations. `map(Number)` preserves the signs of already numeric finite saved entries. The complete central verifier remains the precondition for using that record; no extra authenticity guard is needed.
- Line10 retains the separate actual `generalizationData(...,'v3Data')` call solely for data-helper step evidence. Its returned regenerated rows are not substituted for the central-data copies. Published packet key order is unchanged.
- `tests/unit/p13/iv54-gradient.test.ts:17–18` now requires `verified-gradient` before accepting numeric zero residual.
- `documentation/dispatch/p13d.md:56–58` explicitly adopts this reconciliation without changing the schema, diagnostic scope or budget.
- Newly saved `oracle/p13/generalization_authority.py:739–777` binds the complete central root first; binds the expected whole packet, including fresh data-helper steps and endpoint returns/steps; explicitly checks theta/gradient/data copies at lines763–765; then checks endpoint helper theta copies and exact objective/gradient/central identities before issuing the zero-budget verdict. Its `bit_exact` float branch compares binary64 words, and the independently generated data rows are floating roles. Thus central Data and separate fresh helper evidence are tied to the same packet rows. This is a bounded inspection of the requested fix, not a complete authority audit.

**No remaining mathematical defect or wrong numerical expectation found in the reviewed source.** No request to change the model, widen guards, fit a tolerance, alter old kernels or add a framework follows from this review. No checks were executed.

## Independent manual arithmetic and test expectations

Let the ordered training augmented rows be `(0,1,1),(0,1/2,1),(1/2,0,1),(1,0,1)`. Direct row sums give

`H = [[5/16,0,3/8],[0,5/16,3/8],[3/8,3/8,1]]`,

`g(theta)=H*theta-r`, with `r=(5/16,5/16,3/4)` clean, or `(5/16,7/16,7/8)` observed-corrupt. Each objective is `sum(error_i^2)/8`, implemented as four separate `error*error/2` values, positive-zero ordered accumulation, then `/4`. This Hessian identity checks the derivative; it does not replace or reassociate the producer's actual primitive graph.

Initially predictions are all positive zero. Clean train squares sum to `5/2`, corrupted observed squares to `15/4`, validation squares to `5/4`; the means are respectively `5/16`, `15/32`, `5/32`. Feature-error contractions give clean `(-5/16,-5/16,-3/4)` and noisy `(-5/16,-7/16,-7/8)`.

The following fractions were rederived manually against the saved primitive order; they are not executed measurements or stored-curve inputs:

| Named case | Theta after one update | Observed train | Clean train | Clean validation |
| --- | --- | --- | --- | --- |
| Clean/full, eta1/4 | `(5/64,5/64,3/16)` | `10061/65536` | same independently computed mean | `8381/131072` |
| Clean/restricted, eta1/4 | `(5/64,0,3/16)` | `22477/131072` | same independently computed mean | `18877/262144` |
| Corrupt/full, eta1/4 | `(5/64,7/64,7/32)` | `16201/65536` | `8649/65536` | `6969/131072` |
| Clean/full, eta2 | `(5/8,5/8,3/2)` | `765/1024` | same independently computed mean | `1773/2048` |

For full clean eta1/4 the ordered train residuals in denominator128 are `(-94,-35,-35,-94)`; squared numerators sum to `20122`, so the objective is `20122/(8*16384)=10061/65536`. Validation residuals in denominator256 are `(-129,-11,-11,-129)`; squared numerators sum to `33524`, giving `8381/131072`.

For restricted clean, train residual numerators over128 are `(-104,-40,-35,-94)`; square sum `22477` gives `22477/131072`. Validation residual numerators over256 are `(-144,-16,-11,-129)`; square sum `37754` gives `18877/262144`. The frozen mathematical gradient remains nonzero initially; only its effective gradient is positive zero. Restriction does not divide by fewer samples.

For noisy full, train observed residual numerators over128 are `(-150,-29,-31,-90)`, square sum `32402`; clean residuals replace only `-150` by `-86`, square sum `17298`. Validation residual numerators over256 are `(-115,-1,-3,-121)`, square sum `27876`. This establishes all three noisy fractions and confirms the deliberately non-universal counterexample: `6969/131072 < 8381/131072`. Noise can accidentally improve this particular small validation mean after this one step.

At clean full theta1 the second gradient is `(-223/1024,-223/1024,-129/256)`, hence theta2 is `(543/4096,543/4096,321/1024)`. Train residuals are `(-2269/4096,-985/8192,-985/8192,-2269/4096)`, giving `21563669/268435456`. Validation residuals are `(-5523/16384,1583/16384,1583/16384,-5523/16384)`. Their squared numerators are `30503529,2505889,2505889,30503529`, giving `16504709/536870912`. Thus the positive inner residuals expected at `tests/unit/p13/iv54.test.ts:34` are correct.

For eta2 the ordered train residuals are `(9/8,21/16,21/16,9/8)`, giving `765/1024 > 320/1024=5/16`. Validation residuals are `(39/32,45/32,45/32,39/32)`, giving `1773/2048`. Eta2 is valid overshoot, not an invalid input. Optional least-squares ideals in the preparation are consistent with the normal equations, but are not required trajectory points.

Initial validation half-losses are `(9/32,1/32,1/32,9/32)`. Omitting in index order gives exact-real means `(11/96,19/96,19/96,11/96)`. `/3` must round; these are not word-exact dyadic constants. The source actually sums the three included saved losses, then divides by3. No total-minus-omitted shortcut, retraining or extra forward appears.

The reviewed expectations in `generalization-helpers.test.ts`, `iv54-boundaries.test.ts`, `iv54.test.ts` and the current V3 family agree with these calculations. The `.25*effective` expectation in the whole-unit loop is correct because that loop changes only capacity/updates/corrupt and retains default eta. Zero-rate assertions use numeric zero for theta while preserving the raw eta sign; no false signed-zero equality is asserted there.

## Prior zero-budget V3 proof independently checked

Adopt only the signed FIRST family: eta in `{1/4,2}`, either capacity/corruption, saved stages0..3, enabled coordinates, `h=2^-12`. The fixed-feature observed objective is quadratic, so the exact-real centered truncation term is zero. This alone would not prove floating exactness.

For eta1/4, `I-H/4` and `r/4` have common denominator64, so theta_s is on the `2^-6s` grid. The conservative recurrence `B_next <= (23/16)*B+7/32`, starting at zero, gives `B3 <= 8071/8192 < 1`. Projection keeps the restricted coordinate zero and does not worsen the bound. Before an update, ordered training errors/products/accumulations divide only by powers of two; at stages0..2 their bit widths are far below53. This establishes exact represented state induction, not just exactness of a hypothetical matrix recurrence.

For eta2, the corresponding grid is `2^-3s`. The conservative recurrence `B_next <= (9/2)*B+7/4` gives `B1<=7/4`, `B2<=77/8`, `B3<=721/16<46`. Its stage0..2 ordered gradient/update primitives likewise remain exactly representable with fewer than53 numerator bits.

Adding/subtracting h yields exact distinct endpoints with common denominators at most `2^18` and `2^12`, respectively. Including validation features with denominator4, every endpoint error has denominator at most `2^20` and magnitude<4 in the eta1/4 family, or denominator at most `2^14` and magnitude<128 in the eta2 family. Consequently:

| Family | Error numerator bound | Squared numerator bound | Four-term sum bound | Endpoint loss common denominator bound |
| --- | --- | --- | --- | --- |
| eta1/4 | `<2^22` | `<2^44` | `<2^46` | `2^43` |
| eta2 | `<2^21` | `<2^42` | `<2^44` | `2^31` |

Half-loss `/2` and mean `/4` scale exponents exactly; the intermediate numerator widths stay below53. Ordered gradient contractions also fit. Subtraction of the two exact nonnegative endpoint losses fits comfortably below53 bits at their common denominator; division by positive `2h=2^-11` is exact power-of-two scaling with safe exponents. No overflow, underflow or fusion premise is needed within this family. Thus the actual ordered objective/analytic gradient can have numeric FD residual zero under the declared binary64 rules.

The helper additionally computes `/3` omission diagnostics at each endpoint; those are generally rounded. They remain subject to independent RN word binding but do not enter the objective or exactness proof. No claim extends this V3 exactness to eta0, eta0.1, subnormal eta, arbitrary finite states/data, frozen-coordinate perturbations or ReLU-input derivatives. No fallback budget or tolerance expansion is adopted. Numeric equality of zero is separate from word equality of signed zero.

## Actual loops, guards, floating roles and complete root counts

`generalization.ts:99–149` uses the same theta for all eight forwards, computes clean and observed training losses separately, and contracts only observed training errors. Bias directly sums errors. The capacity gate is an actual selector. `generalization.ts:198–219` retains all three old/math/effective/enabled/delta/proposed/committed records, requires positive frozen theta/effective zero, and commits all coordinates from one old state. `iv54.ts:58–79` really evaluates final theta and includes final diagnostic gradients without another optimizer update. Eta0 still completes the requested transitions.

Raw guards capture all four descriptors before values, perform all actual-number/finiteness checks before domains, accept eta2/-0/subnormal eta, and propagate unknown errors. The evaluation helper is intentionally an ambient finite-data quadratic evaluator: supplied coherent features/labels/state are caller preconditions, not structural provenance guards. Restricted evaluation need not reject an arbitrary nonzero second theta; the real wrapper starts +0 and SGD preserves it. Trusted observer structural semantics are the adopted architecture, not an unclosed registry requirement. No widening is requested.

Floating WORD roles include initial/current theta, raw eta, feature/target values, products, residuals, squares, half-losses, all ordered sums/means, effective/math gradients, frozen/initial zeros, divisors, range operands/endpoints, deltas/proposals/commits and aliases/copies of those values. Count/index/mask/selector/flag slots use integer VALUE semantics, including inside mixed float64 tensors. The limited authority source inspection confirms that expected `0.0` uses words and expected integer0 uses value semantics; JSON integer spellings of small exact floating values are supported. No mathematical zero may silently replace negative-zero word evidence.

`tests/unit/p13/float_support.ts:2–8` uses structuredClone and emits negative zero as `-0.0`. Current V5 endpoint mutations at `tests/unit/platform/p13d-python-parity.test.ts:37–55` start with a verified actual whole central record and full actual TS helper endpoints; each mutation clones before editing and asserts transport changed. The initialSum +0->-0 mutation at line47 changes a genuine floating role. Other mutations target packet data/helper steps, theta, objective, prediction, tensors, endpoint step prose/order and an independently changed central root. Outside-family eta0.1 and frozen-coordinate packets are rejected without widening the domain. These are meaningful authored checks, not executed results. For a canonical central record, these endpoint records are actual TS helper calls, not a claim that Python endpoints were executed.

Independent complete source recount, with `u=updates`, `S=u+1`:

- Stage frames: `8*2 + 3 means + 3 gradients + 1 gate + 4 omissions + 3 ranges + 1 stats = 31`. Globals: `setup+8 data+initial+finish=11`. Update frames4. Total `11+31S+4u = 42+35u`.
- Tensors: three initial,13 per stage,one per update,two aggregates: `5+13S+u = 18+14u`. No global tensor cap is invented.
- Stage output aliases: forwards32 + train losses24 + validation losses12 + means15 + gradients23 + gate6 + omissions16 + ranges12 + stats7 =147. Globals contribute `5+48+6+13=72`; updates contribute12 each. Aliases=`72+147S+12u=219+159u`. Adding32 summary outputs gives `251+159u`, in actual insertion order.
- Stage scalar cells: `3+32+32+16+3+24+3+3+36+4+21+2+7=186`. Initial46, updates21u, aggregates6S: total `46+192S+21u=238+213u`.
- Texts:12 literal strings plus14 arrays=26. Defined root fields5; fields per step6; fields per tensor7. Unavailable root has exactly3 fields.

| u | Stages | Frames | Tensors | Aliases | Root outputs | Tensor cells |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 1 | 42 | 18 | 219 | 251 | 238 |
| 1 | 2 | 77 | 32 | 378 | 410 | 451 |
| 2 | 3 | 112 | 46 | 537 | 569 | 664 |
| 3 | 4 | 147 | 60 | 696 | 728 | 877 |

Maximum individual tensor cells40, maximum axis8, rank<=3 and maximum frames147 fit the signed bounds. Actual work counts are8 feature maps,8S forward samples,S gradient batches/4S rows/3S contractions,u optimizer batches/4u used rows/3u stored proposals/(2or3)u enabled coordinates,4S omission means and6S range comparisons. Frozen products/gradients/proposals remain real work; no speed/FLOP claim follows.

## Remaining bindings, risks and final stop

E1's packet construction, central/fresh-data word-copy reconciliation and assertion order are confirmed fixed in actual source. No unresolved numerical correction remains from this bounded review. The independently derived hand fractions, signed prior V3 proof and full output/count expectations agree with the reviewed source.

Parent/fresh final reviewer still owns completed authority CLI routing and strict full-public/endpoint verification, canonical parity/source closure, UI/Python/exercise/teaching bindings, whole-chapter review, registration/ledger and whole-XIII source commit before XIV. At the inspected CLI snapshot `oracle/p13/iv54_exact.py:110–115` still accepted only `--verify`, while the new tests call `--gradient`; this is a concurrent unfinished interface binding to recheck after D2 completion, not a new model bug or permission to run anything. The newly saved authority body was not audited exhaustively. Do not infer chapter acceptance or runtime success from this report or from a later completed CLI route.

All imports/discovery/assertions/tests/Python/NumPy/numerical scratch/oracle/fixture generation/TS/typecheck/compiler/build/install/server/browser/Playwright/screenshots/a11y/offline/benchmark/profile/training execution remain **UNRUN / ZERO**. No new dependencies, old-book/old-kernel/protected/shared-source writes or licensing/publication actions. IV08/25 remain source-protected, NOT runtime-frozen. Machine/compiler/parity/binder/real UI behavior remains unverified; this authored grid supports no IID/population/general LLM scaling inference.

**Changed path ONLY, in full:**

`/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/documentation/parts/p13/D_E_NUMERICAL_REVIEW.md`

Zero nested agents/delegation; zero app-message workaround; zero Git operations/mutations; zero runtime/numerical execution. All sibling writes were this authorized Book IV source-review file using require_escalated and absolute Book-root cwd. No commit produced by this role. Parent owns architecture/adoption/integration/Git.

**NO-WRITE HANDOFF STOP.** Bounded E review and requested actual E1 fix confirmation complete; no further writes by this reviewer.
