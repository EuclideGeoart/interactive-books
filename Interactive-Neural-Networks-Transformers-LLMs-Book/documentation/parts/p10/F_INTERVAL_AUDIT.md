# IV43 independent interval audit — F

Status: **SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED**.

This is a bounded mathematical source audit against the complete signed `documentation/dispatch/p10b.md`, with the final E[5,2], 27-field architecture. It is not a runtime acceptance, a full curriculum/UI review, or a schema change. Only this new note was written. All existing source, including D's authority and tests, was read only. No executable/import/test/discovery/numerical scratch/fixture generation/build/browser activity occurred; no Git mutation, nested agent or other-thread message occurred.

The source anchors below refer to the version read for this audit. In particular, `oracle/p10/tiny_authority.py:140` already uses `copy_abs`, and lines 184–190 already use exact float initialization/directed Fraction division. D's staged note says its two platform test files and V3 implementation are still pending. Lead must reconcile later D/D2 changes by invariant rather than assuming these line numbers freeze evolving source.

## Result and actionable finding

**No remaining counterexample was found to the authority's computed-graph enclosure rules under its stated arithmetic/library premises.** The exact-input correction and the subsequent `copy_abs` correction close the specific initial-point/local-magnitude concerns. The conditional proof below applies to produced enclosures with the declared Decimal context and satisfied domain assertions. It does not assert that every supported state has been executed or that every interval-domain assertion has been exercised.

**F-1 — test assurance gap: an exact zero Scalar enclosure is widened to permit a nonzero subnormal.** `tests/unit/p10/b_support.ts:45–54` always adds `Number.MIN_VALUE` to the converted radius. By hand, with expected `{value:'0', error:'0'}` and actual `Number.MIN_VALUE`, `center=raw=0`, `radius=Number.MIN_VALUE`, the relative branch is skipped, and the absolute comparison succeeds. Both conversions were exact; the extra accepted value is outside the supplied singleton interval. Similarly `{value:'1',error:'0'}` accepts actual `1+2u` because its radius is `2u`, where `u=2^-53`.

This is a comparison weakness, not an unsoundness in `Interval.operation`. It matters when an exact copied/zero mathematical value is encoded as a Scalar envelope: for example the authority's zero-feature active `dU` contractions (`oracle/p10/tiny_authority.py:377–379`) produce exact zero intervals. Structural masks and inactive gradient entries encoded as plain numeric zero still use exact comparison (`b_support.ts:9–10,67–70`) and are unaffected.

Owner/D action: retain exact checks for semantically exact singleton zero/copy cases before applying a generic conversion allowance, or add the corresponding exact dependent assertions outside this helper. At minimum, require every active `dU` entry to equal zero when `Y` is all zero, and preserve exact source-copy identities. Recognize a truly zero Decimal radius before converting tiny nonzero radii to Number: an underflowed positive radius must not be mistaken for an exact singleton. Add a deferred helper-level assertion that the exact-zero case rejects either signed nonzero minimum subnormal. No D-owned file was changed here.

No critical production-mathematics finding required interrupting the lead. F-1 is the concrete assurance finding to relay to D/D2; the finite-difference qualifications below are obligations for still-unwritten source, not a claim of an existing V3 defect.

## Conditional premises and the object being enclosed

The existing premises remain **UNVERIFIED by design**, not reported as bugs: finite binary64 basic operations use separate round-to-nearest/ties-to-even operations, gradual underflow, no FMA/reassociation; each sqrt/sin/cos/exp/log call is within four ulps of its exact real function at that call's computed input. The authority uses its private 120-digit Decimal context, with correctly rounded Decimal sqrt/exp/ln, and exact Python integer/Fraction arithmetic for rational derivations.

There are three distinct objects:

1. The exact-real mathematical chain defined by the signed contract.
2. `Scalar.value`, an independently derived rational/120-digit center, not an exact transcendental certificate by itself.
3. `Scalar.interval`, an outward enclosure propagated along the actual computed graph. Replacing a center with `truth(...)` does not replace this interval.

The basic inductive obligation is: if operand intervals contain the represented TS operands, a node interval contains the represented TS result. Intervals may forget correlations and become wider. This affects sharpness, not containment. The analogous exact-real graph also stays inside the intervals: the outward steps include the unrounded function values, and the independent identities used below agree with that real graph. Domain assertions fail closed rather than producing an invalid enclosure. Global availability/sharpness across all input states is a separate, unexecuted validation obligation.

## Exact binary64 initialization and directed arithmetic

`tiny_authority.py:46–70,175–192` validates and converts allowed raw numbers to their binary64 values before constructing Scalars. For a float, `Fraction.from_float` recovers the exact rational, while `Decimal.from_float` supplies an exact Decimal point interval even for a denominator of 2^1074. The ideal center may round at 120 digits; the initial interval does not. No later tolerance is used to repair a missing input point. For a supplied Fraction, separately rounded floor/ceiling numerator/denominator divisions bracket the rational. Small integer constants are exact. Signed zero is numerically equivalent under the record contract.

At `tiny_authority.py:125–161`, directed addition/subtraction use the correct endpoint combinations. Products use the minimum/maximum of four directed corner products. Division likewise uses corners and requires a denominator interval wholly on one side of zero. These formulas enclose the exact operation on the entire operand rectangle, including cancellation and sign changes.

For an unrounded result interval [l,h], put M=max(|l|,|h|). The local binary64 error bound `u*M+ETA` encloses nearest-rounding error; the positive `ETA=5e-324` is an upper bound on the least binary64 subnormal, not an assertion that the decimal literal equals 2^-1074. `copy_abs` at line 140 takes the exact Decimal magnitude. The error expression is rounded upward and the expanded endpoints downward/upward. The zero-result shortcut applies only when the entire unrounded result interval is [0,0]; a zero real result rounds to a numerical zero exactly. It does not skip a subnormal nonzero result or a cancellation interval crossing zero.

`Scalar.envelope` at lines 225–227 takes the maximum distance from its stored center to either interval endpoint. A rounded Decimal distance is inflated by `next_plus`; thus the serialized center/radius covers that interval even when the independently chosen center lies outside it. This statement is about the Decimal envelope, before the separate Number comparison policy discussed in F-1.

## Every elementary-library call, including zero

`Interval.library` at `tiny_authority.py:163–172` uses monotonicity of sqrt, exp and ln on their asserted domains. Correctly rounded Decimal endpoint evaluations followed by `next_minus`/`next_plus` bracket exact endpoint functions; a subsequent `round(16)` supplies the binary64 library allowance. Four ulps of a normal nonzero exact function value are bounded by 8u times its magnitude; `16u*M+4*ETA` is conservative, including a binade boundary. The additive term also covers subnormal/zero outputs. The allowance is retained for sqrt(1), exp(0), ln(1), and trig identities; no representable ideal identity silently removes it.

Actual calls covered by this graph are LN1 and LN2 square roots (`components.ts:85–86`), the attention sqrt(2) (`heads.ts:128`), every allowed-key attention exponential, every active-class exponential and log (`tiny.ts:91–103`), RoPE sin/cos at positions 0,1,2 (`tiny.ts:154–158`), and the final exponential of mean loss (`iv43.ts:89`). `distribution` also computes a log for attention truth, although production attention does not consume that log; this extra authority calculation does not replace a required production operation or its uncertainty.

Library positivity is not obtained by assuming an ideal denominator equals its computed counterpart. Positive-domain assertions and propagated endpoint intervals are needed. In this signed graph LN receives variance-plus-one and class/attention normalization uses positive exponential sums; no clipping or invented finite value repairs a bad interval assertion. No assertion execution is claimed.

### Rational trigonometric remainder

At `tiny_authority.py:230–252`, the sine series retains powers through 191 and cosine through 190. The next omitted magnitudes are respectively |a|^193/193! and |a|^192/192!, with integer a in [-2,2]. The exact Fraction recurrence gives these terms without floating evaluation. The remaining tails alternate and their magnitudes decrease, so the next omitted magnitude bounds the tail. At |a|=2 the first cosine terms need not decrease; only the omitted tail needs that property, and its successive ratio is at most 4/(193*194)<1. Negative sine angles reverse signs without changing this bound; at zero the remainder is exactly zero.

The floor/ceiling conversion of total±remainder brackets the real sine/cosine. The additional absolute `16u+4*ETA` covers every four-ulp library result since |sin| and |cos| are at most one. The independent center is the rounded partial sum; the interval includes its rational tail and the library allowance. Relative-angle calls at -2,-1,0,1,2 are therefore within the same certified source domain as physical calls at 0,1,2.

## Actual LN, rotations and fixed exact-copy stages

The LN physical graph in `components.ts:76–111` is sum, mean, two centered values, their two squares, square sum, division by two, epsilon addition, sqrt, two divisions, gamma products and beta sums. `norm` at `tiny_authority.py:259–276` retains that order in its interval graph. The independent identity is delta=(x-y)/2, variance=delta^2, h=delta/sqrt(1+delta^2), yielding (h,-h). The `truth` replacements at lines 268 and 273 affect centers only. Thus a near-constant pair does not substitute a cancellation-free real identity for the physical centered-square error propagation. A generic interval square can have a negative lower endpoint when it forgets that both operands are the same; that is over-enclosure, not a claim of negative physical variance.

`tiny.ts:151–167` actually rotates Q and K separately with four products and two sums. `tiny_authority.py:320–338` propagates precisely those rotations and both dot products before replacing the dot center with its independent identity. With q_i=(h_i,-h_i) and k_j=(h_j,-h_j),

    (R_i q_i) dot (R_j k_j)
      = q_i dot R_(j-i) k_j
      = 2*h_i*h_j*cos(j-i).

Division by sqrt(2) is separately enclosed. In particular i=j does not imply a zero-radius physical score: the actual two rotations, products, sum and library calls remain in the envelope. Reusing the same trig interval for Q/K only drops correlation information; it still contains their actual deterministic values.

The collapsed operations at `tiny_authority.py:319,349–352,525–597` are valid for this exact fixed architecture. Actual source supplies identity Q/K/V and identity WO (`tiny.ts:139–145`, `heads.ts:100–105,206–218`), and the fixed M3 weights (`tiny.ts:187–189`, `ffn.ts:48–74`). On finite represented values, multiplication by one, multiplication by zero, addition of zero, reshape/permutation/copy, and a sole nonzero term in a running sum are exact numerically. They can change a zero sign, which the existing equality contract identifies. The FFN is exactly two copied preactivations plus a third zero, ReLU, then copies of the first two activations; no arbitrary-weight matrix product has been collapsed. ReLU endpoint mapping `max(0,l),max(0,h)` is monotone and includes its cusp without claiming a derivative there. Exact numeric copies must still have their full adopted serialized intermediate evidence and the exact assurance checks described in F-1.

## Allowed softmax, cancellation, tiny P and readout gradients

`heads.ts:148–180` selects allowed j<=i before maximum/exp, inserts exact zero future terms, and accumulates weighted values in ascending j. `numerics.ts:59–71` sums the full term row including those trailing zeros. `tiny_authority.py:341–348` evaluates only the allowed prefix and appends exact zeros. Omitting trailing denominator additions of zero is exact. `score+shift` with the signed fixed shift zero is also an exact numeric copy. Every future weighted product remains zero times its actual finite V; no forbidden score affects the allowed maximum.

`maximum` at `tiny_authority.py:255–256` is sound because maximum is coordinatewise monotone: the maximum of lower endpoints and maximum of upper endpoints bracket every joint maximum. It need not guess which class actually wins. The discrete winner predicate at lines 466–470 and `b_support.ts:56–65,76–90` resolves the first maximum of each implementation's actual stored logits and asserts a real winner only when intervals separate. This correctly handles a subnormal bias winner with equal stored probabilities.

Class `distribution` at lines 279–298 propagates max, shifts, exp, each left-to-right sum, log, divisions, LSE and the factored NLL. Its independent direct partition is used for centers only. `tiny.ts:76–113` and `iv43.ts:76–99` use that same physical operation order for readout, loss and dLogits. Loss does not use -log of a rounded target probability or subtract rounded LSE from the target.

For real logits bounded by 20 in magnitude, every active class has P>=exp(-40)/5>0. The interval method tracks each positive exponential before normalization; its local error scales with that term, not with one. For logit perturbation norm delta, |delta log(P_c)|<=2*delta, by integrating the gradient e_c-P, whose one-norm is at most two. This explains why a tiny P can retain a small relative enclosure. It is not a substitute for propagated operation intervals.

Off-target dLogits=P/T has the same positive relative conditioning. Target dLogits=(P-1)/T can be tiny or round to zero; `Scalar.operation` propagates it additively. Mixed-sign dU/db contractions likewise use product/running-sum intervals in actual position order (`tiny_authority.py:375–380`; `iv43.ts:94–118`). A relative test must not be imposed on a cancellation. Structural inactive entries remain exact numeric zero. Active zero-feature dU is an additional exact-zero case for F-1.

The helper's narrow-radius branch (`b_support.ts:45–54`) uses a radius proportional to |center| plus the converted oracle radius, requires matching nonzero sign, and has no unit absolute floor. Consequently it does not turn a normal tiny positive probability into an acceptable zero. Its additive branch is appropriate for near-one target-gradient subtraction and signed contractions. Its Number conversions and arithmetic form a widened tolerance policy, not exact Decimal endpoint membership; F-1 identifies the concrete singleton consequence. Do not describe a successful helper comparison as proof of membership in the uninflated original interval.

## Exponentiating the mean and the pending finite-difference budget

`tiny_authority.py:372–383` encloses the actual loss sum, division by T and then exp of the entire mean interval, matching `iv43.ts:83–92`. For an exact mean mu and additive uncertainty e, the exact exponential lies in [exp(mu-e),exp(mu+e)] before the final library allowance. Therefore PPL uncertainty is multiplicative exp(±e); it is not the loss's additive radius reused as a PPL tolerance. The signed exact-real bound 5*exp(40) is not itself a proved computed binary64 envelope. Current source does not replace the propagated interval with that bound.

No `finiteDifferenceBudget` implementation or platform gradient-test file was present at the final source read. D's staged note explicitly leaves it to its successor. The following is the mathematical obligation, not an unrun function described as reviewed:

Fix tokenization, T and decoder features. Perturb one interior U entry or bias by h=2^-12. For each row the varying logit has direction a_t=Y[t,d] or one for bias. Its third loss derivative is a_t^3*p*(1-p)*(1-2p). The target term is affine and has zero third derivative. Thus |f'''|<=8*A^3 is conservative for A=max_t|a_t|, and the centered quotient truncation is at most (4/3)*A^3*h^2. A=4 for the ideal U feature bound, or A=1 for bias, matches the stated signed domain. The sharper third-derivative identity is not needed to weaken the existing conservative budget.

If E_plus/E_minus are certified absolute errors of the two computed objectives relative to the same exact-real curve, E_g is the analogous analytic-gradient error, and E_q covers quotient arithmetic, then a valid comparison budget is

    (4/3)*A^3*h^2 + (E_plus+E_minus)/(2*h) + E_g + E_q.

A returned Scalar radius bounds distance to its stored 120-digit center. Do not silently treat that center as an exact transcendental. Either account separately for center-to-real error, or conservatively use interval diameter / twice the outward radius for E_plus/E_minus/E_g: both the real and computed graph values are enclosed, so their separation is at most the diameter. This matters to a formal proof even when the extra Decimal center error is much smaller than binary64 roundoff. Include Number conversion, subtraction and division errors in E_q and preserve outward budget construction.

Also require the actual constructed perturbed parameters to equal theta±h, or include their displacement from those exact points in the budget. Default and the supplied fractional interior fixture use small dyadic values, so this equality follows by hand for those choices; it is not automatic for arbitrary future inputs. Verify both perturbed states remain interior and actual saved Y is unchanged. This budget checks a smooth conditional readout derivative; it cannot certify embeddings, a ReLU derivative at zero, BPE, mask changes, argmax, optimization or training. An excessively large finite-difference budget can be sound but uninformative; it must never be fitted to an observed discrepancy.

## Final bounded handoff — NO-WRITE

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED** applies only to this bounded audit note. **SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.**

Changed path: `documentation/parts/p10/F_INTERVAL_AUDIT.md` only. Existing authority/tests/models/helpers remained read only. No source schema/public architecture was changed. No nested agents; no Git mutations; zero runtime/import/test/discovery/numerical evaluation/build/browser campaigns.

Lead action: relay F-1 to D/D2, preserve the corrected exact initialization and `copy_abs`, and require the future V3 budget to distinguish radius-to-center from error-to-real-curve as above. Reconcile any subsequent authority/helper edits against these invariants and the adopted A metadata; lead retains integration/ledger/Git ownership. Runtime/library premises, whole-domain assertion availability, executable parity, actual gradient tests and browser behavior remain unverified.

**NO-WRITE HANDOFF: F has stopped all writes. Close this contributor before transferring its slot or write ownership.**

## Owner-authorized bounded follow-up — source closure

Status: **SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED**. The owner explicitly authorized this one follow-up and an append to this note after D2's fixes were physically ready. This section supersedes the earlier open F-1 action and the statement that V3 source was absent. The original findings and derivations remain above as the review history. Only this note was written; D2 remained the sole assurance-source writer.

The following four files were read in full, solely for F-1 and the previously stated V3 obligations:

- `tests/unit/p10/b_support.ts` (178 lines).
- `tests/unit/p10/iv43.test.ts` (164 lines).
- `tests/unit/platform/p10b-readout-gradient.test.ts` (70 lines).
- `tests/unit/platform/p10b-python-parity.test.ts` (163 lines).

No broader curriculum, UI, canonical implementation, loader or public-architecture review was reopened. Reading the complete files is not a claim that their unrelated checks were independently certified.

### F-1 CLOSED IN SOURCE — exact singletons and dependent identities

`b_support.ts:48–61` now recognizes true Decimal zero-radius spellings with a regex before applying any Number conversion allowance. Its singleton branch requires `actual === center`. This preserves numerical signed-zero equivalence while rejecting either nonzero minimum subnormal against exact zero and rejecting `1+Number.EPSILON` against the exact copied value one. A positive Decimal radius such as `1E-400` does not match that zero regex, even when converting it to Number underflows to zero; it takes the explicitly widened non-singleton branch instead. This closes the actual F-1 counterexamples without conflating underflowed positive uncertainty with a singleton.

`iv43.test.ts:148–155` authors the corresponding deferred regressions: accepted zero and signed zero/zero-exponent spelling, rejected positive and negative minimum subnormals, rejected perturbed nonzero singleton, and a positive-underflow-radius case. These assertions were inspected, not executed.

The assurance also checks the mathematical copies directly rather than relying on conversion-inflated envelopes. `b_support.ts:132–145` requires all ten projection feature arrays to equal LN1, all three projection matrices and WO to equal identity2, both AttentionC and AttentionOutput to equal AttentionOHeads, Z to equal the two LN2 coordinates plus exact zero, Hidden to equal their ReLUs plus exact zero, F to copy the first two hidden coordinates, and each LN affine scaled/value pair to equal its saved normalized value. These identities are precisely the finite fixed-weight operations justified in the original audit; numerical signed-zero equality remains intentional.

`iv43.test.ts:157–164` additionally requires exact zero Y and every dU entry for all-zero embeddings at merge settings 0,1,2, covering active as well as inactive columns. The V5 loop applies `schema` to each actual TS/canonical defined record before comparing it to the independent envelope (`p10b-python-parity.test.ts:11–23`); default/helper CLI records also receive those dependent schema checks at lines 158–161. Thus the new exact-copy guards reach both implementations' record checks. No original Decimal-interval-membership claim is inferred from the remaining widened non-singleton tolerance.

### V3 qualification CLOSED IN SOURCE — real-curve error and exact perturbations

`p10b-readout-gradient.test.ts:8–13` converts each independent center/radius with the declared 4u inflation and a minimum-subnormal allowance. The selected fixtures use small dyadic readout parameters. Lines 25–33 require strict interior points, a safe integer numerator on the h=2^-12 lattice with magnitude below 2^14, and actual plus/minus parameter deltas equal to h. Since the lattice numerator and its two neighboring integers are far below binary64's exact-integer limit, both constructed endpoints are exactly theta±h; this is a mathematical justification in addition to the deferred equality assertions. Lines 34–35 require the actual decoder features to remain unchanged.

The independent analytic derivative and both objective envelopes are read at lines 36–41. Lines 43–51 retain the independently derived centered-difference truncation `(4/3)*A^3*h^2`, with A=4 for U and A=1 for bias, and now use **2R for each objective and for the analytic term**. This satisfies the original distinction between distance to a rounded Decimal center and error relative to the exact-real curve: the real and computed values share the enclosing interval, so their separation is bounded by its diameter, at most twice the outward radius. The final comparison to the converted analytic center is also conservatively covered by that analytic term. It does not silently regard the 120-digit center as an exact transcendental.

Lines 46–47 include subtraction/quotient roundoff and subnormal allowance. For these bounded objectives, the sum of operand magnitudes bounds the subtraction's exact-result magnitude. The divisor 2h is an exact power of two; the additional quotient term is conservative. The budget is a sum of nonnegative terms with a normal positive truncation term. The final factor `1+32u`, followed by the subnormal allowance at line 51, supplies more rounding slack than the short positive arithmetic paths constructing this budget, including the initial rounded 4/3 and the final comparison subtraction. The arithmetic is not susceptible to cancellation while forming the budget. This is a source derivation of its conservative direction, not a measured tolerance.

Lines 57–68 separately check exact inactive-parameter independence and zero derivative. The scope remains smooth conditional readout differentiation with tokenization and decoder features fixed. No embedding, ReLU-cusp, discrete tokenizer/mask/argmax, optimizer or training derivative is certified. Neither h nor the budget is fitted to an observed result, and no result has been observed by execution.

**Bounded follow-up conclusion:** F-1 and the stated V3 real-curve/perturbation/outward-budget obligations are closed in source. No additional actionable finding remains within this authorized follow-up. The original conditional library/arithmetic premises and runtime-deferred status are unchanged; the non-singleton comparison continues to be an intentionally widened conversion policy.

### FINAL NO-WRITE HANDOFF

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED**, for the bounded F audit and this closure only. **SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.**

Only changed path: `documentation/parts/p10/F_INTERVAL_AUDIT.md`. All four assurance files were read only. Zero executable/module/import/test/discovery/numerical-scratch/fixture-generation/build/browser/a11y/training/benchmark runs; zero nested agents; zero Git mutations; zero other-thread messages. Runtime behavior, actual assertion outcomes, library premises and whole-domain interval availability remain unverified.

**NO-WRITE: F has stopped all writes. Lead may close this contributor; D2 retains assurance-source ownership, and lead retains final review/integration/ledger/Git ownership.**
