# IV-22–IV-24 independent authority and source review

D, 2026-10-21. SOURCE ONLY. No tests, compilation, Python, oracle, fixture generation, browser, or numerical scratch programs executed. Zero nested agents. This initial derivation was recorded from the signed p05a contract BEFORE reading any A model/UI, B reference, C lesson, or owner derivation/parity source.

## Independent derivation, established before implementation review

For a token row (u,v), and a projection's two weight columns (a,c) and (b,d), the projected coordinates are ua+vc and ub+vd. This is row-feature XW. In the prior column-vector convention, the identical map is W-transpose times x. A nonsymmetric W distinguishes these conventions; an identity matrix cannot.

For query token (u,v), key token (s,t), Q weights (a,b;c,d), and K weights (e,f;g,h), expand agreement into four input monomials:

raw = us(ae+bf) + ut(ag+bh) + vs(ce+df) + vt(cg+dh).

For Dk=1, delete every second-column contribution: coefficients become ae, ag, ce, cg. This expanded bilinear polynomial is an independent score authority, rather than multiplying a copied Q/K trace. Decimal sqrt(Dk) divides the exact Fraction result. Dv never enters this expression.

Default identity projections give Q=K=V=[(1,0),(0,1),(1,1)]. Their raw Gram rows are (1,0,1),(0,1,1),(1,1,2); scores are those integers divided by sqrt(2). Batch 1's rows (1,1),(-1,0),(0,2) instead give (2,-1,2),(-1,1,0),(2,0,4). Dk=1 selects the first weight COLUMN while retaining both input rows; default Q=K=(1,0,1) and raw rows (1,0,1),(0,0,0),(1,0,1). Dv=1 selects V=(1,0,1) independently of Dk.

The signed nonsymmetric example gives Q=[(1,2),(0,1),(1,3)], K=[(0,1),(1,0),(1,1)], V=[(1,-1),(2,0),(3,-1)]. Independent dot rows are (2,1,3),(1,0,1),(3,1,4). In particular score_0_0_1=1/sqrt(2), whereas transposing a weight changes the actual calculation.

For allowed keys J and each j in J, divide the definition p_j=exp(s_j)/sum_k exp(s_k) by exp(s_j):

p_j = 1 / sum_{k in J} exp(s_k-s_j).

This reciprocal ratio identity uses a different denominator for EVERY allowed j; there is no maximum subtraction, shared stable-softmax denominator, or imported canonical attention implementation. Disallowed j has exact p_j=0; an empty J raises FULLY_MASKED_ROW. A shared scalar shift cancels algebraically before ratio evaluation. Decimal precision is 110; authored self-checks require ratio sums to agree with one at relative 1e-80 before binary64 comparisons. Decimal score authority uses exact expanded Fraction polynomials then Decimal sqrt, not floating dot products.

Let a=1/sqrt(2), r=exp(a). Default causal allowed rows are 100,110,111. Probabilities are (1,0,0), (1/(1+r),r/(1+r),0), (1/(2+r),1/(2+r),r/(2+r)). For row 2, allowed scores a,a,2a become shifted -a,-a,0, terms 1/r,1/r,1, denominator 1+2/r, then the same probabilities. The ratio oracle does NOT reproduce those max/term steps; tests inspect them separately against these identities.

Padding deletes keys only. With mode=2 and validity 101, allowed rows are all 101; row 0 gives (1/2,0,1/2), row 1 gives (1/(1+r),0,r/(1+r)), row 2 gives that same latter row. A padded query still exists. Mode=0 ignores all validity flags. Mode=1 also ignores validity. Mode=3 with valid0=0 necessarily makes causal query 0 fully masked. Shared key validity applies independently to each batch.

A zero query makes equal scores and uniform probability over allowed keys; repeated identical keys receive equal probabilities but are not merged. Fixed earlier embeddings and fixed weights imply causal prefix invariance under edits to future tokens; this does not permit mixing token positions before projection. Changing V or Dv changes no score/probability. Jointly swapping Q/K transposes the raw score matrix, though row normalization generally does not transpose P.

For the extreme literal X rows (4,4),(-4,-4),(0,0) with WQ=WK all 4, Q/K rows are (32,32),(-32,-32),(0,0); raw rows (2048,-2048,0),(-2048,2048,0),(0,0,0). Decimal probabilities at the four tiny allowed tail cells remain positive. Binary64 exp may legitimately underflow to zero there; those allowed zeros are distinct from forbidden mask zeros.

## Error budgets fixed before execution

- Exactly representable dyadic projection products/sums, raw scores for literal dyadic inputs, algebraic zeros, discrete values, shape, axes, indices, allowed booleans, and forbidden probabilities: exact equality.
- Ordinary conditioned scaled/exponential values: 128 * Number.EPSILON * max(1,scale); nonzero tiny representable tails use relative-only 128 * Number.EPSILON * abs(expected). No absolute tail eraser.
- Owner's pre-execution refinement: comparisons of shifted rows with unshifted real authority use absolute budget 128eps + 8eps*(1+max_abs_shifted_allowed_logits). This accounts for binary64 shift addition and subtraction cancellation; ordinary records keep their original budget. Shifted tiny representable tails use that factor relatively rather than accepting zero. Exact metadata/masks/zeros remain exact.
- Genuine allowed exp underflow is checked by a separate extreme fixture; positive Decimal truth is retained and binary64 allowed zero is explicitly accepted only by that separate contract.
- Decimal context precision=110, relative tolerance=1e-80. No widening after an unrun check.

## Scope and deferred review

Only the three assigned oracles, three hand-literal JSON fixtures, three unit and three E2E sources, their local support, and this note are D-owned. Parent owns V5, manifest and integration. No production/shared/old sources or Git mutations are permitted. Read-only findings go to the owner through progress/final messages. Final A/B/C, fifteen corrective answers, and all parent packet sources still require review before closure.

## Workdir incident and corrected ownership

D initially omitted exec_command.workdir on three source-write commands. They wrote these seven NEW relative paths into the canonical `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books` root instead of the authorized Book IV destination:

- documentation/parts/p05/A_MATH_REVIEW.md
- fixtures/p05/iv22.json
- fixtures/p05/iv23.json
- fixtures/p05/iv24.json
- oracle/p05/iv22_fraction.py
- oracle/p05/iv23_decimal.py
- oracle/p05/iv24_decimal.py

D stopped all writes immediately when notified and performed no move/delete. Owner inspected and relocated exactly those seven files into the authorized Book IV root, removed only empty accidentally created directories, and reported tracked canonical main clean. D resumed only after owner confirmed transfer complete. Every subsequent read/write exec_command specifies the full Book IV workdir. No tracked Books I–III source was changed by D. No numerical or validation runtime occurred; stdlib code was only authored as text. A first post-transfer unit-write attempt found the local unit directory absent and created no files; D then created the assigned directory and authored the sources at the explicit correct workdir.

Owner amended dispatch: E McClintock owns ALL tests/e2e/p05 sources/support and A_BROWSER_TEST_SOURCE_NOTES. D acknowledged before E started; D has made no E2E source writes. D retained the three oracles, three fixtures, three unit files/support, and this math review. D's future self-check entry points are the three oracle scripts; unit sources are tests/unit/p05/iv22.test.ts,iv23.test.ts,iv24.test.ts. They are UNRUN.

## Final packet A read-only source review

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED

This final section supersedes the initial pending-review paragraph. Independently established authority remained the polynomial/Fraction, bilinear/Decimal-sqrt and reciprocal exponential-ratio derivation recorded above before A was read. Oracles import only D's other independent oracle helpers; none imports the canonical Python implementation. The three literal fixtures contain 9 projection, 10 score and 17 probability cases (36 total), plus explicit invalid and fully-masked patches. All are hand-authored, not generated. Every oracle and unit source is bounded to the signed dimensions and literal cases.

Read the complete final A sources: model/attention.ts, iv22.ts, iv23.ts, iv24.ts; controls.ts; AttentionView.tsx; IV22Lab.tsx, IV23Lab.tsx, IV24Lab.tsx; and A_AUTHOR_NOTES. Exact own-field validation includes all inactive slots, finite bounded scalars, integer dimensions/modes/validity and frozen defaults. Projection selection keeps both input rows, score contraction fixes the batch/query/key axes, and all loops match required products-before-sum order. Tensor shape/axis/dtype/precision, setup/step keys and insertion order, aliases and detached storage agree with the signed packet. IV23 has no softmax; IV24 has no value mixing. Fully masked rows reject the complete result with batch/query identity. The probability view consumes actual records; masks, tint, underflow text and selectable batch/query arithmetic have consistent source indices. Table wrappers are individually labelled and focusable by inspection. No browser or accessibility execution is implied.

Read the complete final B attention_reference.py and iv22.py/iv23.py/iv24.py, plus B_PYTHON_NOTES. NumPy arrays store actual operands, but scalar float extraction ensures explicit Python product/sum order matches TS rather than relying on BLAS. The mask is actual boolean storage, forbidden logits remain finite score+shift, forbidden shifted fields are omitted, and both implementations share the signed allowed predicate. JSON records, aliases, setup/projection/score/row ordering, error identity and full replacement-state CLI match by inspection. No Python import, CLI, NumPy computation or parity process was executed.

Read all three complete final C exact-slug MDX chapters plus C_TEACHING_NOTES. Beginner vocabulary, tensor axes, full default and nonsymmetric projection products, all nine dot products, conditional variance motivation, ratio/max-shift derivation, all mask families, empty-row failure, common-shift rounding, allowed-underflow distinction, conditional causal isolation, actual Python/helper raw imports, recap and bridges agree with the actual sources. The chosen nonsymmetric projection example happens to give a symmetric raw score matrix; C correctly adds WK=identity to obtain raw01=2 versus raw10=0. Identity weights alone are explicitly insufficient as an orientation check. No rendering, imports or cross-book links were executed.

Read all fifteen actual graded prompts, all options, correct indices and complete corrective answers, then checked the final MDX outlines:

- IV22 indices [1,0,2,1,2]: separate linear maps of the same X; Q[B,T,Dk]/V[B,T,Dv]; live q000=x000*wq00+x001*wq10; only V can depend on a WV-only edit; row [1,0] times WQ[[1,2],[0,1]] is [1,2]. Feedback correctly warns that a zero operand can make a particular WV edit have no effect and that the equivalent column convention transposes the weights.
- IV23 indices [1,0,1,2,0]: feature-product sum before scaling; divisor sqrt2 for T3,Dk2,Dv1; live score000=raw000/sqrt(Dk); identical allowed pre-mask keys have identical scores independent of V; zero queries have zero signed scores rather than a probability distribution. Feedback states the assumptions behind the variance argument and preserves the score/probability distinction.
- IV24 indices [1,2,2,0,0]: a true mask permits a key for a retained query; default query1=[1,r,0]/(1+r); live row_0_0_denominator sums actual terms in key order; common-shift invariance is real, not bitwise binary64; mode3/valid0=0 makes the entire result FULLY_MASKED_ROW at batch0/query0. Corrective arithmetic explains each distractor and distinguishes mask zero from allowed underflow.

Read owner OWNER_DERIVATIONS, current packet dispatch/amendment, INTEGRATION_REVIEW, existing p05 manifest and the complete final tests/unit/platform/p05a-python-parity.test.ts. Parent V5 findings were reported read-only: (1) sorting keys hid order and shift allowance covered unaffected stages; (2) scaling the whole shifted allowance exceeded its declared absolute bound for large logits/max. Owner corrected both before execution. The final source now checks insertion order, exact projection/raw/discrete/metadata fields, ordinary scaled values at 128eps*max(1,scale), normalization-only shifted fields using actual allowed shifted-logit magnitude and the declared ABSOLUTE bound directly, and tiny nonzero tails relatively. Exact zero/boolean/shape semantics remain intact. No remaining packet A mathematical/source blocker identified in this final read. This verdict does not accept or review future IV25/26 implementation, and the owner still owns registration and packet integration. E's browser-test sources remain E/owner scope.

D's final retained file inventory (all under the authorized Book IV checkout):

- oracle/p05/iv22_fraction.py
- oracle/p05/iv23_decimal.py
- oracle/p05/iv24_decimal.py
- fixtures/p05/iv22.json
- fixtures/p05/iv23.json
- fixtures/p05/iv24.json
- tests/unit/p05/support.ts
- tests/unit/p05/iv22.test.ts
- tests/unit/p05/iv23.test.ts
- tests/unit/p05/iv24.test.ts
- documentation/parts/p05/A_MATH_REVIEW.md

Deferred owner entry points: the three oracle scripts' self_check functions and the three unit files above; owner V5 and E-owned E2E sources separately. Future checks must establish syntax/import availability, actual Decimal/Fraction assertions, libm/sqrt/exp behavior, unit execution, full Python/TS records, browser/keyboard/touch/a11y and integration. Error budgets were fixed before execution and were never widened from observed results. Allowed underflow is confined to its explicit extreme fixture; representable tiny tails must remain nonzero and use relative-only comparisons.

No remaining shared code change is requested by D for packet A. No tests, compilation, typechecks, builds, servers, browsers, Playwright, screenshot/a11y work, installs, training, profiling, benchmarks, numerical Python/NumPy/Torch, oracle/reference execution, scratch math or fixture generation occurred. Python was used only for stdlib TEXT replacement. No Git mutations or commits. Heavy/numerical executions: 0. Nested agents spawned/resumed/delegated: 0. The seven-file workdir incident and owner relocation are preserved above; no further canonical writes occurred. This bounded assignment finished before compaction; no successor is needed for its retained scope.

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED
