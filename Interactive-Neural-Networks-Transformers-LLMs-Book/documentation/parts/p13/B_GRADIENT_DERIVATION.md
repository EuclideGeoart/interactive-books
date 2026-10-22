# IV52 owner predeclared readout gradient-check budget — source only

This is an independent mathematical budget prepared BEFORE any produced gradient discrepancy, not an executed check or a tolerance fitted to results. D must independently audit its assumptions/constants against final actual scalar loops; no V3 acceptance follows from this paper. Complete primitive/full-forward public verification remains a separate requirement. Confucius's original independent FIRST and exact-real default/counterexample are preserved in B_FIRST_PREPARATION.md.

## Scope and exact finite-difference construction

Check only a/b ONE-BYTE selected documents, both masks at their actual position0 enabled, batchSize2, N2, merges0 or2 so V3 or5. The actual fixed decoder supplies Y independently of U/bias; retain its complete witness and assert/prove each stored |Y|<3 before applying this budget. Treat each implementation's actual stored Y as fixed real operands for this check, rather than substituting alpha/d/r/A real expressions for those rounded features. No feature-roundoff term is omitted because the differentiated function is explicitly conditional on these fixed operands. This does NOT validate gradients into embeddings/block or assert cross-language bit equality.

Vary one U/bias coordinate at a time, all fifteen including inactive coordinates. Default coordinates0/1 and selected raw-boundary coordinates +/-2(U),+/-4(bias) are dyadic. Choose PREDECLARED h=2^-12. At these centers both x+h and x-h are exactly representable and differ from x; 2h is exact. Other U coordinates retain their raw[-2,2] bounds, biases[-4,4]. Perturbation goes through a finite-derived helper, not the raw editor guard, so a mathematical boundary perturbation is permitted. Do not extend this budget to arbitrary non-dyadic centers without endpoint-representation accounting, longer documents/different Y, or updated weights outside these bounds.

Evaluate the actual conditional objective F(theta;fixedY) with scalar readout product0,product1,sum,bias; max; shifted exp; ascending class denominator; logS; factored gap+nll; two-row ascending mean. Compute D_h=(F(x+h)-F(x-h))/(2h). Neither argmax metadata, BPE switches, attention masks nor optimizer steps feed this objective. An inactive coordinate gives a constant objective and exact structural gradient0; do not create a fake active probability for it.

## Independent analytic truncation bound

For one active class coordinate with feature a (a=1 for bias), ell'''=a^3 P(1-P)(1-2P). This holds for all real readout perturbations, independent of the target's linear term. |P(1-P)(1-2P)|<=1/4 yields |F'''|<=sumrows(mask/N)|a|^3/4. With actual fixed |Y|<3, use M3=27/4 for a weight and1/4 for a bias; inactive coordinates use0. Therefore exact central truncation is <=M3*h*h/6. This is conservative and does not claim1/4 is attained by that product.

## Conditional binary64 arithmetic premises and coarse forward budget

Let u=2^-53. Assume each scalar +,-,*,/ uses separate RN-even binary64 with gradual underflow and no fused multiply-add, and exp/log are deterministic with absolute error<=4ULP of the exact function at their actual represented argument (the existing independent full-forward witness's explicit library premise). No claim these premises have been tested. A future oracle must state them and verify all saved operands/copies and the old-forward feature bounds independently. Elementary exact-at-zero behavior, where used, must be justified; additive subnormal rounding floors can instead be absorbed by the generous bounds below.

Because h<=2^-10, a perturbed U has magnitude<3 and bias<5. For two features |Y|<3, a uniform conservative sum of product/bias magnitudes is<23 (even allowing both U magnitudes<3 simultaneously), so exact logits have magnitude<24 and stored logits<25. Four elementary affine operations have gamma4<5u, hence absolute logit error<=120u. The maximum is 1-Lipschitz in sup norm, so its error<=120u. Exact and stored max-shifted logits are nonpositive; their absolute magnitudes are<50. Rounded subtraction adds<=50u; shifted-logit error<=290u. Exp is 1-Lipschitz on the nonpositive line; a <=4ULP exp error for values<=1 contributes<=8u (plus a negligible subnormal floor). Allocate<=300u absolute error to each exp term. exp arguments lie above-50, so no exponential approaches binary64 underflow.

At V<=5, term errors contribute<=1500u to the denominator. Ascending additions of at most five near-unit terms add<20u; take denominator error<=1520u. Exact denominator>=1 and the represented denominator is>1/2. Thus log's Lipschitz factor is<=2 between the exact/represented sums. Since |logS|<2, the <=4ULP log contribution is<=16u; allocate logS error<=3056u. The max-minus-target gap has error<=290u. The final NLL addition contributes<52u, yielding per-row error<3398u. Adding two rows and dividing by exact2 introduces<52u at the mean scale. These coarse constants leave ample margin for zero/subnormal rounding floors. PREDECLARE one endpoint objective error R=8192u (=2^-40), covering the entire conditional affine/stable-NLL/reduction evaluation under these premises.

This derivation uses bounds on every actual operation family and class count, not the observed value of a gradient or a source-generated reference float. Final source association must be checked: vectorized BLAS/FMA/reordered reductions would invalidate the stated scalar primitive premises unless separately bounded.

## Computed analytic gradient and finite-difference arithmetic

For active probabilities P=term/S, the term/denominator perturbations give |P_hat-P|<=2*300u+2*1520u plus final division rounding, bounded coarsely by3650u. Subtracting an indicator and dividing by exact N2 gives each stored logit-gradient error<1830u. Multiplying by |Y|<3, then summing two products with their rounding, gives a parameter-gradient error<11000u; bias is smaller. PREDECLARE G=32768u (=2^-38) for the computed analytic derivative, including inactive-zero handling. This bound concerns gradients of the fixed-actual-Y conditional objective, not of an exact-real substitute decoder.

Two endpoint evaluation errors contribute at most R/h to the central quotient. Subtraction/division error has a separate conservative allowance less than R/h: endpoint loss magnitudes<52 bound the subtraction/division propagated absolute error by a few hundred u/h, far below8192u/h. The exact dyadic denominator and centers exclude an unaccounted endpoint displacement. Retain the deliberately looser combined allowance2R/h. The COMPLETE predeclared comparison budget is

    |computed analytic gradient - reported central difference|
      <= M3*h*h/6 + 2*R/h + G,
    h=2^-12, R=8192*2^-53, G=32768*2^-53,
    M3=27/4 (U),1/4 (bias),0 (inactive).

No decimal tolerance or measured discrepancy is supplied. A future source test should calculate the right side from these exact constants, verify distinct/exact endpoints and fixed masks/features, and compare against an independently witnessed analytic/conditional loss graph for each actual implementation. Even if this bound is accepted by static review, its test remains UNRUN until explicit human clearance. D may tighten/correct the proof before adoption, but must never choose constants after observing a discrepancy.
