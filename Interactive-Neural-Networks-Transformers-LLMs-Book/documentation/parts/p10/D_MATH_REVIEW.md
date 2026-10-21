# D independent authority and source review — p10a

Baseline: `99694f917fc5c8fa32b125c5e4f87d50f9c4c5b4`.
Status: SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED. Independent derivations were authored before reading new A/B production. This note was D's first write; the final bounded handoff is below. Ownership is exactly the D paths in `documentation/dispatch/p10a.md`; no delegation, shared writes, Git mutation, or runtime work.

## Independent derivations (specification only)

**Conditional chain rule and restricted field.** For a fixed observed first token, the chain rule is P(x1,…,x(T−1)|x0)=∏(t=0…T−2) P(x(t+1)|x0,…,xt). The disclosed model replaces each factor's conditioning by xt alone. This is a modeling restriction, not a general independence theorem. The current input xt is observed before prediction. A later target can select a probability only after that distribution exists. Editing x2 cannot alter rows 0 or 1 logits; it can alter row 1's selected target/loss. Editing x0 cannot alter final row 2 logits when x2 is fixed. At T=1 the empty product is 1 and empty loss sum 0; neither evaluates predictive quality.

**Namespace and affine polynomial.** Prediction classes are public IDs [97,98,512] mapped to [0,1,2]. Input content has only a,b, hence E is [2,2], U [2,3], bias [3]. EOS never needs an input embedding; PAD 768 is not a class. For each independently indexed time/class pair, z(t,c)=E[row(xt),0]U[0,c]+E[row(xt),1]U[1,c]+b[c]. Exact rational multiplication gives each affine term independently; no recurrence, generated token, or previous argmax is needed. |E|,|U|≤2 and |b|≤4 imply |z|≤12.

**Teacher forcing and alignment.** Physical rows t=0,1,2 align s[t]→s[t+1]. NonPAD storage is a contiguous prefix beginning with a/b; optional EOS is its last token and appears once. A nonPAD target therefore has a/b input. PAD target rows are uncomputed: no embedding/class gather and no fictitious zero NLL. Manual mask zero on a nonPAD row is different: compute its true distribution/NLL, then give it weight zero. Effective count is the sum of these 0/1 weights, not physical length or computed-row count. If this count vanishes, the complete objective is unavailable. Default a,b,EOS,PAD computes a→b then b→EOS even though the first argmax is a; feeding that argmax would be inference, not teacher forcing.

**Stable loss.** Let m=max z, d[c]=z[c]−m≤0, S=Σexp(d[c])∈[1,3]. Then exp(z[c])/Σexp(z)=exp(d[c])/S and logΣexp(z)=m+log S. Thus −log P(y)=(m−z[y])+log S. Keeping the last factored form avoids subtracting rounded large LSE and target logits. No probability clipping is justified. For |z|≤B, 0≤NLL≤2B+ln3. The mean over positive weights has the same bound, so exp(mean) is finite for B=12 or 40. PPL is the exponential of mean NLL in natural-log units, not an arithmetic mean of inverse probabilities.

**Gradient and invariance.** Differentiating logΣexp(z)−z[y] yields p[c]−1(c=y). For fixed numeric masks, mean-loss derivative is g[t,c]=(w[t]/count)(p[t,c]−1(c=y[t])). Each row sums to zero in exact arithmetic. Mask-zero rows have exactly zero derivative. Adding a common representable shift leaves differences and true p/NLL/g unchanged; binary64 addition can round away differences, so a floating implementation cannot promise bitwise invariance under arbitrary shifts. For an affine parameter θ, dz[c]/dθ is U[k,c] for active E[row,k], E[row,k] for U[k,c], and 1 for b[c]; inactive E rows contribute zero. The chain derivative is Σ(t,c)g[t,c] dz[t,c]/dθ, with IDs/masks fixed.

**Default hand anchors.** Put e=exp(1), Z=e+2, q=1/Z, r=e/Z, S=1+2/e. IV40 a,b,a has logits [1,0,0],[0,1,0],[1,0,0], final argmax97/probability r, observed likelihood q² and NLL2lnZ. IV41 has count2,sum2lnZ,meanlnZ,PPL Z and only two computed rows. IV42 has count3,sum3lnS,meanlnS,PPL S; diagonal gradient (r−1)/3 and off-diagonal q/3. Zero logits give uniform 1/3,NLLln3,PPL3 for every target. One active row uses denominator1.

## Predeclared numerical comparison policy (before any execution)

Future authority uses Fraction.from_float on finite input numbers: exact polynomials for the actual binary64 input, followed by Decimal precision90 exp/ln and independently indexed time/class evaluation. Decimal results are truth approximations under Python Decimal's correctly rounded exp/ln specification; 90-digit arithmetic is assumed ample relative to the binary64 budgets below, and is not evidence of execution. Production arithmetic is assumed IEEE754 binary64 round-to-nearest, finite intermediates and no reassociation/flush-to-zero; exp/log are assumed within four ulps of correctly rounded results. These assumptions require owner verification on the eventual runtimes and are not platform guarantees supplied by this review.

IDs, masks, counts, names, root/step/output/tensor key order, shapes, axes, dtype, precision, provenance, tensor IDs and computed-position maps compare exactly. Finite real comparisons use u=2^-53 and a predeclared conservative factor 4096u. For ordinary sums/losses the implemented allowance is 4096u·(1+2·scale+|expected|), where scale is the largest absolute exact affine/direct logit in this bounded record. This deliberately conservative domain envelope covers cancellation and bounded affine product/sum/bias conditioning rather than asserting relative accuracy at zero. For strictly positive exponential/probability values and noncancelling gradients, use relative allowance 4096u·(1+max absolute logits) with NO unit absolute floor: a tiny nonzero reference must not be accepted as zero. Near-one target gradients and near-zero max-target NLL suffer unavoidable subtract/log-of-rounded-one conditioning; compare those with the explicit additive allowance 4096u·(1+2·scale+|expected|), and separately require tiny off-target probabilities/gradients to remain nonzero. Exact structural/masked zeros remain exact. No tolerance may be fitted to a future observed run.

For V3 centered differences, |f'''|≤1/4 for one logit follows from p(1−p)(1−2p); truncation≤h²/24. Along one affine parameter, logits are linear with |slope|≤A (A≤2 for E/U,1 for biases). The third derivative is the third centered moment of the slope distribution, bounded by 8A³; truncation≤(4/3)A³h². Set h=2^-12 for logits and 2^-13 for affine parameters, only at interior values with unchanged IDs/masks. With each loss evaluation absolute error bounded by Berr=4096u·(1+2·max|z|+ln3), the difference quotient contributes at most Berr/h; an additional 64u·(1+|analytic derivative|)/h covers subtraction/division. These conservative, predeclared bounds test smooth logits/affine chain rule only, never argmax/discrete edits or boundary crossing.

## Planned authored assurance and final review

Author no-argument assert self-checks and one-complete-JSON query entrypoints in iv40_decimal.py/iv41_decimal.py/iv42_decimal.py. Handwritten fixtures cover defaults,T1,causal/fixed-field edits,teacher-forcing versus argmax,all masks/all ignored,EOS/PAD alignment errors,zero/extreme/common-shift logits,targets and analytic gradients. Bind full ordered records including metadata/provenance after A publishes and the owner adopts its inventory. Final read must include all A/B/C sources, all fifteen actual exercise prompts/options/feedback and the lead's `scope="col"` addition to the two existing LessonLab inspector headers. That shared change has no API/math/state/schema effect and is not owned by D.

Execution ledger: tests/discovery/imports/oracles/references/scratch/fixture generation/compiler/build/install/server/browser/a11y/training/bench/profile **0**. Nested spawn/resume/delegation **0**. Git mutations **0**. No runtime-pass/freeze claim.

### Signed argmax clarification received during source authoring

Owner requires largest **actual computed binary64 logit**, ties lowest compact row, with that winner's stored probability. Rounded equal probabilities do not imply a mathematical tie: [0,Number.MIN_VALUE,0] must select b. Fraction/Decimal real truth alone cannot decide a rounded affine near-tie. D therefore separately emulates each affine product, product sum and bias addition using exact Fraction→float primitive rounding, including signed-zero rules; only the discrete winner uses that emulation. Continuous values retain independent exact polynomial/Decimal truth and the predeclared budgets. Direct IV42 raw logits order exactly. Added handwritten minimum-subnormal fixtures; arithmetic numeric equality treats +0 and −0 as equal (`===`), while structural zero remains exact.

## Actual inventory adoption and mathematical source findings

The owner explicitly adopted the full A core/inventory before D serialized records. Read all four A model files, all four A UI files, controls and the full actual fifteen-question source; read B's full maintained helper, all three final wrappers and notes; read C's three complete chapter sources and notes. The continuous authority is direct Decimal exp(z)/sum exp(z), with NLL from its high-precision target probability, whereas production uses max-shift normalization and factored NLL. Exact Fraction affine polynomials and independently indexed time/class rows remain independent; only the mandated record adapter follows the adopted insertion inventory. Public mathematics/distribution/affine_partials/expectation/self_check establish precision90 and ROUND_HALF_EVEN internally.

Binding record counts by manual source enumeration: IV40 15T steps, 28 tensors for T>1 and20 forT1; IV41 5+15K steps and31 tensors for defined K>=1 computed rows; IV42 47 steps and19 tensors. Full V5 adapters retain every numeric operand/result, summary/flat output, computed physical-position map and ALL tensor metadata including exact provenance. Oracle narrative prose is intentionally independent. Integer/structural fields and masked zeros are exact; numeric equality is arithmetic `===`, so signed zeros agree. Computed-winner Fraction rounding retains signed-zero rules independently.

The exact implemented real radius is `4096*u*(1+2*scale+abs(v))`, relative radius `4096*u*(1+scale)*abs(v)`, where scale is the largest absolute exact row logit, u=2^-53 and v is the authority value. Raw source fields have zero authority error, and structural masked values are literal0. The additive bounded-domain envelope is conservative for at most two products of bounded parameters plus bias, three class terms and at most three reductions; it is not a fitted runtime-error estimate or proof about an unspecified libm. Positive probabilities/exponentials and off-target gradients use the relative formula without a unit floor; near-one subtraction/target NLL use the additive formula. Decimal-string conversion adds at most the declared binary64 rounding allowance. The four-ulp libm and IEEE round-to-nearest premises remain UNVERIFIED. V3 bounds remain the predeclared independent evaluation/truncation bounds in the first note, not measured error bars.

Source findings resolved: rounded-probability argmax replaced by computed-logit ordering before binding; ordered raw-field finite/domain precedence matched A/B; hostile caller Decimal precision self-check now compares with a captured90-digit baseline; frozen snapshot test expects TypeError and verifies original data; IV41 fixtures' computed positions/effective masks and optional IV42 PPL3 literals are now actually asserted. Lead/A corrected IV41 child prose: changing s2 to a keeps two computed rows with PAD s3, then changing s3 to b adds a third. Final UI prose was reread; numeric schema stayed unchanged. No unsettled mathematical interpretation remains in D's owned sources.

The lead-owned LessonLab inspector now has `scope="col"` on its existing Storage index and Value header cells, while existing row headers retain `scope="row"`. Full source read confirms the change affects semantic header associations, with no numerical/state/API change. Runtime semantic/a11y and prior-reference UI regression belong to E's deferred source/owner campaign; D made no shared edit.

## Independent review of all fifteen ACTUAL questions

Read every actual prompt, all three options and the complete corrective feedback directly in IV40Lab/IV41Lab/IV42Lab. Indices below are zero-based; these refer to actual IDs, not the initial teaching outlines. Deferred unit source binds these IDs/answers and each live branch to actual saved operands.

| Chapter / actual ID | Correct index and independent reason | Distractor/feedback review |
| --- | --- | --- |
| 40 observed-current-token | 1: observed x(t) is allowed and is this field's only input | Option0 leaks later target; option2 reads future sequence. Feedback correctly distinguishes permitted prefix from the field actually used. |
| 40 compact-class-shapes | 2: E[2,2], U[2,3], content a/b rows versus three prediction classes | Option0 allocates sparse public IDs as rows; option1 adds unused EOS embedding/PAD class. Feedback explicitly names both namespaces and legal multiplication. |
| 40 live-conditional-product | 1: transition_0 multiplies saved target probability and adds saved NLL; T1 uses empty identities | Option0 swaps sum/product rules; option2 invents P(x0). T1 alternatives confuse an empty definition with empirical success or three certain classes. Live operands are transition_0, NOT the last next argmax. |
| 40 future-target-edit | 0: x2 cannot affect row0/1 logits, but selects row1 target score | Option1 confuses fixed distribution with fixed selected loss; option2 leaks target. Feedback includes possibility of equal target probabilities under ties. |
| 40 one-token-counterexample | 2: fixed x2 keeps final logits fixed under the declared field | Option0 generalizes a toy limitation to language; option1 mistakes displayed prefix for dependency. Feedback distinguishes potentially changed earlier losses and no training. |
| 41 teacher-input-not-argmax | 1: row1 receives observed s1=b | Option0 follows inference argmax; option2 shifts twice. Feedback explicitly gives a→b and b→EOS. |
| 41 shifted-default-rows | 2: two computed/countable targets; EOS→PAD uncomputed | Option0 counts storage/PAD; option1 removes legitimate EOS target. Feedback correctly gives class2, sentinel−1 and mean/PPL anchors. |
| 41 live-manual-mask | 1 in both branches: row0 has real nonPAD NLL, weight controls numerator and count | Masked distractors confuse PAD or count computed rows; active distractors divide by physical length or add argmax IDs. Feedback reads ComputedPositions and distinguishes existing loss from absent PAD loss. |
| 41 storage-topology-error | 2: [a,EOS,b,PAD] has content after EOS | [a,b,PAD,PAD] and [a,b,a,EOS] are both valid. Feedback correctly checks optional last EOS and contiguous PAD without silent repair. |
| 41 all-ignored-counterexample | 0: effective count0 is UNAVAILABLE despite requested PAD mask1 | Other options invent mean0/PPL1 or activate PAD. Feedback correctly distinguishes undefined mean from IV40's defined empty product. |
| 42 nll-and-perplexity-units | 1: target −lnP in nats, PPL exp(weighted mean NLL) | Other options substitute accuracy/raw logits/arithmetic inverse-probability mean. Feedback explains one-hot cross-entropy and tokenizer-dependent units. |
| 42 default-factored-loss | 0: maximum target gap0, meanlnS and PPLS | Option1 omits target score subtraction; option2 uses loss sum as mean. Feedback works max-shift terms and denominator explicitly. |
| 42 live-logit-gradient | 1 in both branches: weight/count times P−oneHot from gradient_0_0 | Masked options confuse no distribution with no contribution; active options subtract public ID or divide by fixed3. Feedback names actual factor/difference/result, Row/Class axes and absence of update/independent validation. |
| 42 common-shift-transfer | 2: real P/NLL/gradient invariant, subject to represented differences | Other options ignore common-factor cancellation or forget target score shifts. Feedback distinguishes shifting LSE, exact algebra, floating representability and argmax on computed logits. |
| 42 one-active-target-counterexample | 1: zero logits, count1, meanln3/PPL3, exact excluded gradients | Option0 counts computed rows; option2 treats arbitrary target choice as certainty. Feedback correctly gives middle-row factor1 and all-zero-mask unavailability. |

The chapters introduce intuition/vocabulary/shapes before derivation, give full default and changed/masked/invalid examples, display the actual wrapper AND maintained Python helper, distinguish hand-set computation from training, explain limits, and provide recaps/bridges. Actual canonical helper names and parameter controls were source-matched. C's final five-outline synchronization is reviewed separately after its closing edit; no rendered-page or external-link claim follows from this source read.

### Closing C source matching

Reread C's final closed `C_TEACHING_NOTES.md`, every revised five-check section (all15), the actual Python/helper explanations and the corrected two-stage s2/s3 teacher-forcing edit. The outlines now follow the actual IDs, option reasoning and live branches in the preceding table. Reread the floating limits: MIN_VALUE logit ordering; finite±40 dominant-target denominator can round to1; true positive off-target probabilities/derivatives remain positive; target NLL/gradient can round0; a real one-target PPL1 due rounding differs from no-target UNAVAILABLE. No remaining C mathematical/teaching source blocker identified. Actual Book II/III source maps were read: II.9 matrix-vector, VII.4 cross-entropy-nll, VII.7 stable-logsumexp, III-02 samples-features-labels-targets, III-16 softmax-regression, III-40 linear-model-artificial-neuron, III-41 composition-learned-representations. External network/link rendering remains unverified.

### D exact authored footprint and future entrypoints

Root for every actual path below:
`/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book`.

Exactly fourteen D-owned new files:

- `oracle/p10/language_authority.py`
- `oracle/p10/iv40_decimal.py`
- `oracle/p10/iv41_decimal.py`
- `oracle/p10/iv42_decimal.py`
- `fixtures/p10/iv40.json`
- `fixtures/p10/iv41.json`
- `fixtures/p10/iv42.json`
- `tests/unit/p10/a_support.ts`
- `tests/unit/p10/iv40.test.ts`
- `tests/unit/p10/iv41.test.ts`
- `tests/unit/p10/iv42.test.ts`
- `tests/unit/platform/p10a-python-parity.test.ts`
- `tests/unit/platform/p10a-language-gradient.test.ts`
- `documentation/parts/p10/D_MATH_REVIEW.md`

Handwritten literal inventory is31 valid cases (11/9/11) and28 invalid patches (8/13/7), plus future systematic mask/target/raw-boundary cases in unit source. Counts are manual source inventory, not executed test counts. No fixture generator or numerical scratch was used.

Future owner-cleared oracle entrypoints: each `iv40_decimal.py`/`iv41_decimal.py`/`iv42_decimal.py` with no arguments runs assert self-checks; one COMPLETE JSON argument or `-` for stdin returns a query record. No checks run on import or JSON query. Shared callable mathematical authorities are `mathematics`, `affine_partials`, `distribution` and `expectation`, each internally90-digit. Public-state queries validate complete replacement objects, not patches. `self_check(chapter)` checks independent default/dyadic/gradient anchors, fixture validity/counts, mixed error precedence, every raw field, nonfinite/huge ints, hostile ambient precision and primitive signed-zero rules.

Future V0/V1/V4 unit source is the three `tests/unit/p10/iv*.test.ts` entries; full ordered numeric/schema/metadata/provenance V5 and canonical hostile-type/dtype/CLI checks are in `p10a-python-parity.test.ts`; smooth logits plus affine Jacobian-chain V3 is `p10a-language-gradient.test.ts`. The V5 script calls all THREE wrapper `source_self_check()` functions and calls the separate maintained helper's FOURTH `source_self_check()` exactly once at chapter40. Those declarations are not orphaned. None of these commands/functions/tests was executed.

### E browser assurance SOURCE review (read only)

Read the actual `tests/e2e/p10/a_support.ts` and all three `iv40.spec.ts`/`iv41.spec.ts`/`iv42.spec.ts` files. Manual source inventory:9/10/11 declared scenarios, total30, not executed tests. They bind the actual numeric LessonLab markup, every tensor/provenance/axis/dtype/precision and selected trace operand/result, all15 actual option arrays/feedback and live branches, view-versus-trace/input/reset behavior, controls/invalid recovery, full raw wrapper/helper disclosures, default/masked/causal/T1/EOS/PAD cases, computed-logit MIN_VALUE order and extreme tiny nonzero probabilities/gradients. DOM/model consistency is correctly distinguished from D's independent numerical authority.

Both existing inspector header cells' scope=col is asserted, with scope=row preserved in storage rows. E authored bounded IV08/IV25 regression scenarios inside its OWNED new specs. Read the actual protected reference slugs and relevant tensor/output/projection markup: IV08 scalar[1,1] tensors, forward-network list, parameter region and exact loss anchors; IV25 default O first row[1,0] and actual ValueView output-query/value-feature labels. No protected source or old assurance path was written by D/E. Browser, keyboard/touch, responsive/theme, native-scroll behavior, semantic associations and prior-reference rendering remain future runtime checks.

One concrete E source type finding was relayed: conditional prepatch {s2:97}/{} should be explicitly `Record<string,number>` before numeric edit/state-record calls. Reread the actual corrected declaration; closed at source level. No remaining E mathematical/source-binding blocker identified in the four read test sources. E owns its separate closing `A_BROWSER_TEST_SOURCE_NOTES.md`; D does not claim that agent's closure or any runtime result.

## Final bounded D NO-WRITE handoff

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED**

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED**

All fourteen signed D files above are fully authored, including complete independent authorities, handwritten literals, unit/V3/V5/CLI/self-check declarations, full ordered numeric/tensor/provenance adapters and final mathematical/teaching/actual-answer review. Latest cheap HEAD read remains `99694f917fc5c8fa32b125c5e4f87d50f9c4c5b4`; D made no Git mutation. No remaining D mathematical blocker or shared API/schema change request. Owner still owns registration, integration and eventual validation. This is packet40–42 only; no whole Part X/IV43 or subsequent-Part completion is claimed.

Known unverified risks: Python/NumPy availability, syntax/import resolution, strict TS compilation, canonical/TS/authority ordered parity, declared binary64/libm assumptions, centered-gradient checks, UI/hydration/native behavior/layout/a11y and prior-reference regression. Neither test discovery nor a single authored module import/evaluation occurred. No runtime pass, acceptance or freeze; all check sources remain unexecuted until the human clears Book IV after FluxGeo M4 AND M5.

D counters: nested spawn/resume/delegation **0**; heavy processes **0**; tests/discovery/imports/authored-module evaluation/Python/NumPy/oracles/references/numerical scratch/fixture generation/compiler/TScheck/build/install/server/browser/Playwright/screenshots/a11y/training/bench/profile **0**; Git mutations **0**. Source reads/manual math/text edits/cheap Git reads only. No app message to an ancestor; no other Part, shared, protected IV08/25 or Books I–III write; no E2E ownership write. No automatic follow-up/runtime task is scheduled or implied.

Lead closes D before assigning these paths to a successor. **NO FURTHER WRITES.**
