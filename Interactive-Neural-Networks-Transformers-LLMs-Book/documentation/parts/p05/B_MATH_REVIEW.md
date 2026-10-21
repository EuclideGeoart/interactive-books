# Packet B independent mathematics and source review

Status: **SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED**. No numerical program, oracle, test, compiler, browser or generator has executed. No reference freeze or runtime acceptance is claimed. Role D owns only the new iv25/26 oracles, fixtures, unit/E2E sources, optional new b_support.ts files and this note. Nested agents: 0.

## Independent derivation recorded BEFORE reading packet B implementation

For x_i=(u_i,v_i), project a value coordinate as the exact Fraction polynomial V_jf=u_j WV_0f+v_j WV_1f. For scores first contract weights C_de=sum_f WQ_df WK_ef, then R_ij=sum_de X_id X_je C_de. This expands the bilinear polynomial without forming implementation Q/K arrays. Set a=1/sqrt(Dk) and z_ij=a R_ij. For a nonempty permitted set A_i, p_ij=1/sum_{k in A_i} exp(z_ik-z_ij) for j in A_i, otherwise exactly zero. Independent O uses the separate direct quotient sum_{j in A_i} exp(z_ij)(u_j WV_0f+v_j WV_1f) / sum_{j in A_i} exp(z_ij). Neither expression uses maximum subtraction or canonical attention/value helpers. A common shift cancels symbolically. Empty A_i is unavailable, with no invented output.

Default identity X rows (1,0),(0,1),(1,1) give raw rows (1,0,1),(0,1,1),(1,1,2). Let r=exp(1/sqrt2). Causal rows of P are (1,0,0),(1,r,0)/(1+r),(1,1,r)/(2+r). Each coordinate is a weighted SUM over keys: O0=(1*1+0*0+0*1,1*0+0*1+0*1)=(1,0); O1=(1/(1+r),r/(1+r)); O2=((1+r)/(2+r),(1+r)/(2+r)). No division by T or Dv follows. Masked products remain actual zero times signed values.

Nonsymmetric WQ=[[1,2],[0,1]], WK=[[0,1],[1,0]], WV=[[1,-1],[2,0]] give Q=(1,2),(0,1),(1,3), K=(0,1),(1,0),(1,1), V=(1,-1),(2,0),(3,-1). Expanded raw rows (2,1,3),(1,0,1),(3,1,4). Causal O0=(1,-1); O1=((r+2)/(r+1),-r/(r+1)); O2=((r^2+2+3r^3)/(1+r^2+r^3),-(r^2+r^3)/(1+r^2+r^3)). These signed coordinates are not probabilities. Each coordinate lies between the smallest and largest permitted value coordinates in real arithmetic.

For the same default projections, bidirectional row0 has weights (r,1,r)/(1+2r) and O0=(2r/(1+2r),(1+r)/(1+2r)). Row1 gives O1=((1+r)/(1+2r),2r/(1+2r)); row2 is unchanged. Padding-only valid2=0 retains all three queries: O rows (r,1)/(1+r),(1,r)/(1+r),(1,1)/2. Combined causal+padding changes the first row to (1,0), retaining the last query. Combined valid0=0 makes query0 unavailable even if later keys are valid. Zero-valued valid keys still consume normalized mass. Validity is shared across batches and applies to keys only.

For batch1 identity values (1,1),(-1,0),(0,2), raw rows (2,-1,2),(-1,1,0),(2,0,4). Causal outputs: (1,1); ((1-r^2)/(1+r^2),1/(1+r^2)); ((r^2-1)/(1+r^2+r^4),(r^2+2r^4)/(1+r^2+r^4)). T1 always returns its sole V, for each batch and output feature. Changing WV leaves Q/K/raw/P unchanged. Changing later X cannot change an earlier causal O when earlier X and all W stay fixed; masked future scores may change. Batch isolation follows from holding b fixed.

## Predetermined numerical policy (before execution)

Fraction products, exact dyadic fixtures, active indices, tensor shapes/axes/order, metadata and masked zeros are strict. Unshifted conditioned nonzero comparisons use 128 epsilon * max(1,scale); tiny representable nonzero tails use relative-only 128 epsilon, explicitly requiring nonzero. Decimal precision110, relative1e-80; signed weighted cancellation uses 1e-80 * max(1,sum absolute contributions). Allowed underflow is a separate literal case, never mistaken for a forbidden key.

For nonzero shift, probability absolute budget is 128epsilon+8epsilon*(1+maximum absolute actual allowed shifted logit). Products, partial sums and O propagate ONLY this probability budget through sum_j |V[b,j,f]| (triangle inequality), plus the unchanged conditioned arithmetic allowance. A global maximum over active b/f is a conservative alternative. This is predeclared, has not been fitted to observed output and is not a universal libm proof. Owner V3 uses the independent linear WV sensitivity identity; owner V5 final source review remains required.

## Bounded final independent source gate: IV-25 and IV-26 only

Completed the final full read of actual attention.ts and attention_reference.py, weighted.ts/value_reference.py, both TS models, both canonical Python programs, both labs, ValueView, owner-modified AttentionView, both complete MDX lessons and their corrective outlines. Read actual LessonLab, numerical stableSoftmax, prior independently authored support, all new role D records, and both complete owner V3/V5 test sources. This review found no remaining blocking source discrepancy in the bounded packet. It does not claim runtime acceptance, a reference freeze or completion of Part VI.

Verified by source: exactly 33 validated input scalars, including inactive slots; fixed D=2; leading output-column selection with both input rows preserved; row-feature orientation; sequential scalar projection and feature products; key-axis-only normalization; shared batch key validity; queries retained; empty allowed rows reject the whole result. Actual Python helpers are stage-local: project returns7 tensors, score2, normalize3, mix1. Both programs correctly concatenate 7+2+3+1=13, with O last. Summary outputs precede projection/score/p/o aliases, followed by all flattened step outputs in exact step order. No mixed step contains a resumable state. Both value implementations multiply every probability by its real signed V operand, including forbidden zero probabilities, and finite-check each product and immediate running addition in increasing j order.

The independent authorities import only earlier independent oracle helpers, never production TS, canonical Python or attention/value implementations. Fraction expands projections and bilinear scores before Decimal exponentiation. Decimal O uses a direct exponential numerator/denominator quotient, independently checked against reciprocal-ratio mixtures and literal polynomial coefficients. Polynomial fixture maps are exact rational expressions in r=exp(1/sqrt(Dk)), not measured decimal expectations. There are **13 IV25 + 6 IV26 = 19** literal weighted cases, plus separate invalid/full-mask patches and metamorphic source checks. The final added tiny weighted case has X rows(4,4),(4,0), Dk1, Q=K=(8,4), raw rows(64,32),(32,16), V=(0,0),(4,0). Thus O0=(4/(1+exp32),0), O1=(4/(1+exp16),0); O0's first coordinate is required nonzero with relative-only comparison. This is separate from the explicit allowed binary64-underflow fixture.

Unit source checks the full13-tensor shapes/dtypes/axes/order, full alias order, setup/score/row/mix operands, products, per-key running sums and flattened outputs. It retains packet A assertions without editing old support. Source cases cover the protected default, nonsymmetric/signed orientation, B2, T1/T2/T3, Dk!=Dv, zeros/repetition, WV-only changes, causal prefix/short-prefix/batch isolation, permutation equivariance with no positional mixing, every mask family, padding renormalization, ignored-but-validated flags, valid zero vectors, convex-hull coordinate bounds, tiny representable tails/outputs, underflow and full-mask rejection. Shift comparisons use the predetermined probability budget propagated through value L1 sums; no measured-value fitting occurred.

Browser sources consume actual inspector/trace/table/heatmap DOM records. They link every selected p,V,product,running sum and O coordinate to the same stored output, assert masks and allowed-underflow text, separate output versus probability selectors, independent trace highlighting, keyboard selectors, shape clamping, full/invalid result removal and recovery, all33 scalar edits resetting trace/grades, actual nonsymmetric and changed-mask recomputation, and focusable scroll-region behavior. No browser was opened, DOM evaluated, screenshot captured or accessibility scan run during authoring. The source was aligned to actual rendering: invalid editor input reports the control's finite-range message, whereas a fully masked numerical result includes its code and batch/query identity.

## All ten actual answers and corrective outlines

| Chapter | Exercise IDs in order | Zero-based correct options |
| --- | --- | --- |
| IV25 | weighted-sum; output-shape; live-weighted-output; value-only-edit; signed-values | [2,1,1,0,0] |
| IV26 | causal-rule; bidirectional-output; live-allowed-count; prefix-isolation; empty-intersection | [0,2,2,1,1] |

IV25's live arithmetic reads saved mix_0_0_0 products/running sums and stays tied to batch/query/feature0 independently of view selection. Its transfer example is (3/4)(-2)+(1/4)4=-1/2, not another normalization. The shape answer fixes B1,T3,Dk2,Dv1 and gives[1,3,1]. IV26's live question counts saved Boolean allowed flags, including an allowed probability rounded to zero; its reset bidirectional expression is (2r/(1+2r),(1+r)/(1+2r)). Both full-mask and conditional future-isolation answers match the real implementation. All distractors and corrective explanations were independently read; both MDX outlines match the actual lab question order and scenarios. Both lessons display all THREE actual raw Python sources and explain their respective complete and changed-mask hand traces.

## Owner V3 and V5 final full read

Read tests/unit/platform/p05b-value-sensitivity.test.ts in full after authoring. Its identity dO/dWV[d,g]=delta(f,g)sum_j P_ij X_jd follows by differentiating the independent value polynomial with P held fixed. Dyadic perturbations2^-8/2^-10 remain in bounds for its default matrices; inactive value-feature derivatives are exactly zero. The stated256epsilon/h allowance is a predeclared binary64 engineering allowance with zero real central-difference truncation error for this affine path. This diagnostic is complementary to the independent ratio authority, not its replacement.

Read tests/unit/platform/p05b-python-parity.test.ts in full at final review. Both canonical CLI paths and full numerical record assembly match actual source. It compares ordered output keys, every step ID/input/output, all tensor IDs/shapes/axes/dtypes/values/precision, exact projection/raw/discrete records and structural zeros, with no omitted weighted stages. Only shifted weighted product/running/value/O paths receive the active value L1 factor; normalization paths retain the probability conditioning and unshifted comparisons retain the original128epsilon rule. Tiny nonzero comparisons require nonzero with relative-only error. A global max(1,max_b,f sum_j|V_bjf|) is conservative as authorized. No static blocker found in either owner source. Neither suite was executed.

## Precise handoff and write manifest

Absolute destination root for ALL following paths:

`/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book`

Only these ELEVEN NEW paths were written by role D:

- oracle/p05/iv25_decimal.py
- oracle/p05/iv26_decimal.py
- fixtures/p05/iv25.json
- fixtures/p05/iv26.json
- tests/unit/p05/b_support.ts
- tests/unit/p05/iv25.test.ts
- tests/unit/p05/iv26.test.ts
- tests/e2e/p05/b_support.ts
- tests/e2e/p05/iv25.spec.ts
- tests/e2e/p05/iv26.spec.ts
- documentation/parts/p05/B_MATH_REVIEW.md

Deferred owner entry points are the two new oracle self_check/main programs, the two new unit files and two new E2E files, together with the owner's V3 and V5 suites. Owner exclusively owns source-footprint/reference metadata/manifests/ledger integration and the subsequent bounded source checkpoint before Part VI. No shared, production, old support, old oracle, old chapter, other Book or Git index/commit writes were performed by D. Every exec_command explicitly supplied the full absolute Book IV workdir; every sibling-checkout write used require_escalated and absolute paths. Python use during this session was pathlib/string TEXT editing only.

Remaining limitations: all authored syntax, types, numerical/libm behavior, NumPy environment/CLI behavior, MDX imports/rendering, browser selectors/interactions and accessibility behavior remain unexecuted. Predetermined tolerances are engineering bounds, not a universal proof of libm accuracy. Existing tests and immutable snapshots require owner-run validation only after the hold is explicitly lifted. No blocking shared-code correction is requested by D.

Nested agents: **0**. Heavy operations: **0**. Numerical/reference/oracle/fixture-generation executions: **0**. No tests, compilation, typecheck, build, devserver, browser, Playwright, screenshots, a11y scans, install, benchmark, profile or training ran.

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED
