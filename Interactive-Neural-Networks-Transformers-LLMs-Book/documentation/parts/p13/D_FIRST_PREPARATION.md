# IV-54 independent mathematical FIRST preparation

**UNSIGNED PREPARATION ONLY — NOT IMPLEMENTATION OR DISPATCH.** First substantive save: independent equations and hand arithmetic below, before reading any IV54 application, model, canonical reference, oracle or existing answer producer. None is needed for this paper. This single owned Markdown file is the entire change. Parent owns signed architecture, adoption, integration, test source, registry and Git AFTER the IV53 owner checkpoint. No IV54 application/model/CLI implementation is authorized by this paper.

Authority: current human one-paper instruction; applicable Book IV root `AGENTS.md`; full signed `documentation/dispatch/p13c.md`, including addenda; `documentation/SOL_ULTRA_MASTER_EXECUTION_ASSIGNMENT.md`; primary master/authoring/tensor contracts; original dossier master/architecture/authoring/tensor/evidence/reuse contracts; exact dossier and primary curriculum entries; preserved `C_OWNER_PREPARATION.md` and `C_FIRST_PREPARATION.md`. Ancestor file inventory found no additional ancestor AGENTS; the documentation inventory found no nested AGENTS. No old-book or old-kernel contents were required or changed. Historical freeze/two-worker/implementation permissions do not override the human hold, four-direct-worker limit or this exclusive paper ownership.

Human-reported baseline: AFTER IV52 `c619b6e649eeb35939acbfff2e575953a975e19a`, source52/260 exercises/12 whole Parts. This paper does not verify that SHA or establish an IV53 checkpoint. Those counts remain unchanged by this work. IV08/25 remain source-protected, NOT runtime-frozen. The p13c signature controls over preparation history: normal trajectory relations are not public structural authenticity guards; pure decode does not authenticate execution origin. IV54 needs no checkpoint decoder, RNG, history certificate or extension of IV53.

All runtime work is **UNRUN**. Only bounded text reads, manual mathematics and authorized writes to this paper are permitted. Zero authored imports/discovery, test/assertion execution, Python/NumPy, numerical scratch, oracle/fixture execution, TS/compiler/build/install/server/browser/Playwright/screenshots/a11y/offline/benchmark/profile/training execution. Zero Git operations, nested agents, shared writes, old-book writes or old-kernel writes. Preparation is not a runtime experiment already performed.

## 1. Exact curriculum and bounded interpretation

IV-54: **Scaling Limits and Generalization**, slug `scaling-limits-and-generalization`, Part XIII. Prerequisites exactly IV-52, III-04, III-36. Objective: “Distinguish capacity, compute, data quality and evaluation uncertainty.” Flagship: “Explore a small measured training/validation experiment, not invented scaling curves.” Boundary: “Toy curves cannot imply universal scaling laws or frontier performance.” These entries agree in `documentation/dossier/CURRICULUM_PLAN.json` and `src/curriculum/plan.json`.

Here “measured” must mean a future live computation of predictions, losses and updates from the current controls, with every stage retained. It cannot mean this preparation has executed training or that externally measured scaling data already exist. Call its provenance **authored toy data; computed training/validation experiment**. A short trajectory is not empirical support for a fitted scaling law.

The Book-IV-local external map and dossier prerequisite metadata give III-04, Training, Validation, Testing and Generalization: https://interactive-machine-learning.pages.dev/chapters/training-validation-testing/ ; III-36, Learning Curves and Model Selection: https://interactive-machine-learning.pages.dev/chapters/learning-curves-model-selection/ . These are source-inspected route records; no live network validation occurred.

## 2. FIRST model, data and objective derivation

Use only the proposed tiny fixed-feature ReLU network. For scalar x, fixed hidden features are phiPlus=max(0,x), phiMinus=max(0,-x). Let theta=(aPlus,aMinus,b), initially (0,0,0), and prediction be **(aPlus*phiPlus + aMinus*phiMinus) + b**, with that association. Single-sample feature column is [phiPlus,phiMinus,1]^T:[3,1]; theta is [3,1]; prediction is theta^T feature:[1,1]. Batched row conversion explicitly makes F:[4,3], theta:[3,1], F theta:[4,1]; adding b separately is the explicit scalar bias broadcast, not a hidden shape assumption. Do not include b twice if the augmented design row includes 1.

Training ordered x=(-1,-1/2,1/2,1), clean targets (1,1/2,1/2,1). Validation ordered x=(-3/4,-1/4,1/4,3/4), clean targets (3/4,1/4,1/4,3/4). All eight x are nonzero; training and validation inputs are disjoint. Authored grids are neither randomly sampled nor asserted IID or population-representative. No test set is present.

Quality corrupt=0 uses clean training targets. corrupt=1 changes ONLY the first observed training target from 1 to 3/2. Retain both clean and observed targets and both errors/losses; validation truth never changes. There is no sample exclusion or loss mask: all four samples have weight 1 in each reported mean. Capacity=0 freezes aMinus at positive zero and enables aPlus,b (2 enabled / 3 stored coordinates); capacity=1 enables all 3. Fixed hidden features are not trained; there is no hidden-layer backpropagation claim.

For each dataset and target type, per-point half-squared loss is ell_i=(prediction_i-target_i)^2/2; the reported half-MSE is sum_i ell_i/4 = sum_i error_i^2/8. Explicitly report observed-train, clean-train and clean-validation means, each n=4. Train ONLY against observed-train loss. Clean truth is a diagnostic, never a hidden gradient target under corruption. At corrupt=0, observed and clean losses agree; they may share an explicitly declared exact alias rather than invented duplicate work.

At every stage s=0..updates, all eight predictions and all training observed/clean and validation clean per-point losses belong to the SAME theta_s. All stage statistics and validation membership summaries come from those saved records. Between s and s+1, compute the whole observed-training gradient from theta_s before changing any coordinate:

gPlus=sum_i(phiPlus_i*observedError_i)/4,
gMinus=sum_i(phiMinus_i*observedError_i)/4,
gB=sum_i observedError_i/4.

Retain all three mathematical gradients. Effective gradient is (gPlus,0,gB) in restricted capacity and (gPlus,gMinus,gB) in full capacity. Frozen role is coordinate masking AFTER gradient calculation, not sample masking, a zero mathematical derivative, or a smaller loss denominator. New enabled theta_j=theta_j-eta*effectiveGradient_j, simultaneously from the old vector. Frozen aMinus remains +0 by explicit preservation; its zero effective update must not silently make it trainable.

Proposed raw FOUR in exact order: capacity=1 numeric integer 0/1; updates=2 numeric integer 0..3; corrupt=0 numeric integer 0/1; eta=1/4 finite in [0,2]. All fields validate even at updates=0 or eta=0. updates counts completed full-batch transitions, not epochs on random data or measured FLOPs/time. Compute exactly updates+1 evaluated stages, never pad to four or interpolate missing epochs. eta=0 still performs requested transitions with unchanged parameters; updates=0 has one evaluated stage and no transition.

## 3. FIRST hand values: initialization and first simultaneous step

At theta0 all predictions are 0. Training clean squared errors are (1,1/4,1/4,1), so LtrainClean=5/16. Under corruption, observed squared errors are (9/4,1/4,1/4,1), so LtrainObserved=15/32. Validation squared errors are (9/16,1/16,1/16,9/16), so Lval=5/32. These initial losses do not depend on capacity. Per-point validation half-losses are (9/32,1/32,1/32,9/32).

For clean training at theta0:

gPlus=((-1/2)*(1/2)+(-1)*1)/4=-5/16;
gMinus=((-1)*1+(-1/2)*(1/2))/4=-5/16;
gB=(-1-1/2-1/2-1)/4=-3/4.

With eta=1/4 the full step is theta1=(5/64,5/64,3/16); restricted theta1=(5/64,0,3/16), despite the same nonzero mathematical gMinus=-5/16. Under corrupt=1, initial full mathematical gradient is (-5/16,-7/16,-7/8), giving full theta1=(5/64,7/64,7/32), or restricted theta1=(5/64,0,7/32). The corrupt label changes b even when its matching negative feature's readout is frozen.

For clean full theta1, train errors in original order are (-47/64,-35/128,-35/128,-47/64), hence both training means are **10061/65536**. Validation errors are (-129/256,-11/256,-11/256,-129/256), hence validation half-MSE is **8381/131072**.

For clean restricted theta1, train errors are (-13/16,-5/16,-35/128,-47/64), hence both training means are **22477/131072**. Validation errors are (-9/16,-1/16,-11/256,-129/256), hence validation half-MSE is **18877/262144**. These are direct forward/loss hand calculations, not generated fixtures or a runtime result.

The FIRST derivation is now durable. Later sections in this same paper will bound the matrix dynamics, arithmetic witness, V3 and complete trace; no producer read or application code is needed.

## 4. Owner-paper reconciliation AFTER the FIRST save

Only after the substantive FIRST derivation above was saved did I read `D_OWNER_PREPARATION.md`. It is unsigned preparation, not an answer producer or implementation authority. I independently checked its listed clean/full/restricted/noisy gradients, first updates, eta=2 overshoot and optional optima by the following algebra. No IV54 producer was read at any point. The owner proposal needs no different model; the necessary clarifications are exact floating roles, finite-stage timing, separate V3 bit bounds, honest compute counting and descriptive evaluation sensitivity.

All eight fixed feature pairs are distinct: training [(0,1),(0,1/2),(1/2,0),(1,0)], validation [(0,3/4),(0,1/4),(1/4,0),(3/4,0)]. In particular validation does not reuse training feature rows under a new label. Both fixed features/products are actually evaluated even in restricted capacity. The inactive feature at an individual point is a genuine ReLU result, not a missing computation.

For the noisy full first step, theta=(5/64,7/64,7/32). Ordered train predictions are (21/64,35/128,33/128,19/64); observed errors (-75/64,-29/128,-31/128,-45/64), clean errors (-43/64,-29/128,-31/128,-45/64). Thus observed-train half-MSE is **16201/65536**, clean-train **8649/65536**. Validation errors (-115/256,-1/256,-3/256,-121/256) give **6969/131072**. Equal theta is used for every one of these records; choosing clean versus observed truth changes the measured objective, not the prediction.

At clean full theta1, the next mathematical gradient is (-223/1024,-223/1024,-129/256). Hence default theta2=(543/4096,543/4096,321/1024). Its train errors are (-2269/4096,-985/8192,-985/8192,-2269/4096) and training half-MSE is **21563669/268435456**. Validation errors are (-5523/16384,1583/16384,1583/16384,-5523/16384), and validation half-MSE is **16504709/536870912**. The two positive inner residuals are intentional; do not replace them with a negative schematic error. For a third requested clean full update the exact-real gradient is (-10061/65536,-10061/65536,-5523/16384), giving theta3=(44813/262144,44813/262144,26067/65536). A future stage3 must run its own eight forward/loss evaluations; these fractions do not supply an invented final loss.

With eta=2, clean full theta1=(5/8,5/8,3/2). Ordered train errors are (9/8,21/16,21/16,9/8), so new training half-MSE=765/1024, exceeding old 5/16=320/1024 by **445/1024**. Validation half-MSE becomes **1773/2048**, also larger than 5/32. Eta=2 is a deliberately VALID overshoot, not a domain error. Do not reuse IV52's eta<=1 helper boundary or change any older helper to accommodate IV54. This new, small regression recurrence needs its own eventual Part-local source after the checkpoint.

## 5. Independent matrix proof: capacity, dynamics and optional ideals

Augmented ordered training design F has rows (0,1,1),(0,1/2,1),(1/2,0,1),(1,0,1). With observed target vector y, set H=F^T F/4, c=F^T y/4, q=y^T y/8. Then

L(theta)=theta^T H theta/2 - c^T theta + q,
g(theta)=H theta-c,
H=[[5/16,0,3/8],[0,5/16,3/8],[3/8,3/8,1]].

Clean c=(5/16,5/16,3/4), q=5/16. Noisy c=(5/16,7/16,7/8), q=15/32. Corruption changes the linear term and constant, not H. With M=diag(1,capacity,1), exact-real updates are thetaNext=theta-eta*M*(H theta-c). This matrix derivation is independent authority; it must not replace the producer's actual ordered sample contractions or certify that rounded sample sums equal a differently associated matrix product.

Full H is positive definite: the design has independent columns. Its antisymmetric-feature eigenvalue is 5/16 and its other eigenvalues are (21 +/- sqrt(409))/32. In the restricted active coordinates (aPlus,b), H has eigenvalues (21 +/- sqrt(265))/32. For positive eta, exact-real quadratic objective decrease for every nonstationary active state is guaranteed when eta<2/lambdaMax; larger rates can overshoot. The thresholds are 64/(21+sqrt(409)) for full and 64/(21+sqrt(265)) for restricted. Both are below 2. These radicals are symbolic analysis only, not a request for sqrt code or numerical execution. At eta=0 nothing moves. Even a suitably small eta that decreases observed training loss makes no general promise about clean validation loss.

The exact identity for one projected real step is

L(theta-eta*M*g)-L(theta)=-eta*||M*g||^2+(eta^2/2)*(M*g)^T H (M*g).

It explains the rate limit without inventing monotonicity from two plotted points. Capacity here is an enabled-coordinate count (2 versus 3), not a general complexity measure, an LLM parameter-count scaling study or a claim of globally learned hidden representations. Compute here is requested batch transitions, with disclosed actual evaluation/gradient work; quality here is one known wrong training label; validation sensitivity is a distinct reporting operation.

Optional exact-real least-squares optima, verified independently and kept OUT of the finite-stage curve:

| Objective / capacity | Exact minimizer (aPlus,aMinus,b) | Observed train | Clean train | Clean validation |
| --- | --- | --- | --- | --- |
| Clean / full | (1,1,0) | 0 | 0 | 0 |
| Clean / restricted | (2/11,0,15/22) | 5/176 | 5/176 | 205/3872 |
| Noisy / full | (13/10,17/10,-1/4) | 1/320 | 9/320 | 9/640 |

For the restricted clean optimum, active normal equations are 5*aPlus+6*b=5 and 3*aPlus+8*b=6. They give aPlus=2/11,b=15/22; c^T theta=25/44, so L=5/16-(25/44)/2=5/176. Validation errors (-3/44,19/44,21/44,3/44) independently give 205/3872. Restricted output on all negative x is constant b, so it cannot fit the two different negative training targets. Full (1,1,0) exactly represents |x| for every real x; this is an algebraic fact about this target and this architecture, not generalization learned from four points.

For the noisy full optimum, normal equations are 5*aPlus+6*b=5, 5*aMinus+6*b=7, 3*aPlus+3*aMinus+8*b=7. They give (13/10,17/10,-1/4). Observed residuals (-1/20,1/10,-1/10,1/20) give 1/320; clean residuals (9/20,1/10,-1/10,1/20) give 9/320. Validation residuals (11/40,-3/40,-7/40,-1/40) give 9/640. These non-dyadic minimizers are explanatory rational values, neither represented binary64 identities nor reached/observed limits of this three-update experiment. Do not draw an asymptote from them. Optional teaching adoption can omit this table without weakening the flagship experiment.

## 6. Evaluation uncertainty without an inferential claim

For each saved stage let validation half-losses be ell0..ell3. Show all four values and their all-four mean. For each omitted index k, accumulate the other THREE existing ell values in original validation order, starting from floating +0.0, then divide by floating 3.0. Save four ordered omission means and [minimum,maximum] of those four computed means, with actual comparison evidence. No retraining, re-splitting, added forward call or extra random source occurs. Avoid computing a three-point sum as rounded(total-omitted), which would silently change the operation order.

At theta0, the four omission means are (11/96,19/96,19/96,11/96) in omitted-index order. Their mathematical range is [11/96,19/96], around the all-four mean 5/32. These /3 values are generally NOT binary64 exact even though each input half-loss is dyadic. They require actual RN division and labeled display rounding.

At default theta2, write Q=536870912. Validation half-losses are (30503529/Q,2505889/Q,2505889/Q,30503529/Q). Thus omission means are (35515307/(3Q),63512947/(3Q),63512947/(3Q),35515307/(3Q)); the all-four mean is 16504709/Q. These fractions are independent hand expectations, not precomputed curve data to feed the future UI.

Label the range **descriptive membership sensitivity on these four authored validation points**. It is not a confidence interval, standard error, bootstrap, independent sampling experiment or cross-validation estimate. The four subsets overlap heavily. A zero range would establish only equal reported subset means on this grid, not lack of population uncertainty. Do not train on validation, tune a reported universal optimum on it, or call this grid an unbiased test set. Repeated learner selection against this validation set can itself overfit that selection. This limitation is part of III-04/III-36's bridge.

## 7. Ordered floating arithmetic and independent authority plan

Future producer and canonical reference must explicitly perform separate binary64 +,-,*,/ with round-to-nearest, ties-to-even (RN), preserving scalar association; no fused multiply-add, BLAS/vector reduction, exp/log/sqrt/pow dependency or transcendental-library premise is needed. ReLU/abs act only on fixed nonzero x. Hidden features are constants with respect to theta, so there is no readout-parameter kink and no reason to differentiate x or a selector. This does not assert differentiability of ReLU at zero in general.

Each sample must retain negated x and both ReLU outputs; aPlus product, aMinus product, their sum and final bias addition; every applicable observed/clean target, error, square and division-by-two. Each mean retains all four ordered accumulator additions and division-by-four. Each feature gradient retains all four feature-error products, ordered additions and /4; bias uses ordered error additions and /4. Each parameter update retains old value, mathematical gradient, effective gradient, eta product, proposed subtraction and actual committed value. Computing a proposed frozen-coordinate subtraction is allowed only if retained and explicitly marked uncommitted; simplest is eta*effective0 followed by subtraction plus explicit frozen preservation. All coordinates use the same old state. No formatted values reenter arithmetic.

**Floating role versus integer value:** theta initializers, features, targets, masks when used as floating multipliers, effective zeros, arithmetic constants and accumulators require expected floating values, e.g. +0.0/1.0/2.0/3.0/4.0, in a future word-exact independent binder. Capacity/update/corrupt selectors, row/stage indices, counts and discrete flags use integer VALUE semantics. Do not bind an expected Python integer 0 through a floating-word role or globally demand integer objects for count slots. The raw controls remain finite numeric inputs; Python bool must not stand in for numeric input, and huge integers must be domain-checked before float conversion. Negative-zero eta is finite in [0,2]; do not accidentally exclude it or erase a reported floating sign. Frozen aMinus starts and stays +0.0.

An eventual independent Fraction authority should decode each finite binary64 input exactly as a rational plus zero sign, implement RN of each primitive by exact significand/exponent and tie-even comparison (including subnormal boundary and overflow classification), and retain zero-sign rules: sign XOR for multiplication/division; exact opposite-sign cancellation produces +0 under RN; like-signed zero addition retains its sign; subtraction is addition of the negated second operand. Exact rational zero without sign is insufficient for a word-exact verdict. Fixed-input ReLU has no ambiguous mixed-zero max tie because each x is nonzero and its inactive output is the explicit +0 operand. Derived arithmetic still needs its real signs.

A mathematical gradient is the derivative of the underlying real quadratic at the saved represented theta; it is not a derivative through a rounding discontinuity. The authority must distinguish exact-real identities, the producer's rounded primitive graph, and rounded displays. It must not translate a TS producer, import a canonical answer, trust private projections or fit tolerances to mismatches. Eventually bind the COMPLETE public root (status,outputs,steps,tensors,texts), actual ordered six-field steps, every output alias, axes/dtype/provenance/text and branch, under parent-adopted numerical FIRST inventories. This paper defines no new public identifiers or helper APIs.

General finite range is small but still needs finite/intermediate guards. In real matrix arithmetic ||H||infinity=7/4 and ||c||infinity<=7/8. For eta<=2, B_next<=(9/2)*B+7/4, B0=0, giving B1<=7/4,B2<=77/8,B3<=721/16 for B=max|theta_j|. This is an analytical bound, not rounded-graph certification. A direct scalar bound with ample RN slack, using one nonzero feature per sample and eta<=2, is B_next<5*B+4, so rounded stages can be bounded B1<4,B2<24,B3<124. Then prediction magnitude<248, error<250, square<62500, four half-loss sum<125000. Future exact-RN checks still enforce all actual finiteness; no clipping or old raw-parameter clamps are justified.

## 8. V3: quadratic truncation zero, with PRIOR bit proofs

For fixed observed data and fixed features, the exact-real central quotient in coordinate j is

[L(theta+h*e_j)-L(theta-h*e_j)]/(2h) = (H theta-c)_j.

The h-squared terms cancel exactly; third and higher derivatives are zero, so central truncation error is **0**. This holds for the observed-training objective. It says nothing by itself about floating endpoint construction, loss evaluation or cancellation. Validate only enabled coordinates for the capacity-constrained optimization problem; the frozen coordinate's mathematical gradient remains separately reported and analytically checked. Do not finite-difference capacity, corruption, updates or x; omission means are not the training objective.

Recommend h=2^-12 and only PREDECLARED dyadic cases eta=1/4 or 2, updates=0..3, corruption=0/1 and capacity=0/1. Those are a later source-diagnostic domain, not extra learner controls or runtime claims. BEFORE asserting a zero floating residual, prove these case-specific bounds independently:

| Eta | Common denominator for theta_s, s<=3 | Exact-real bound through stage3 | Perturbed endpoint theta denominator | Error denominator on all eight points | Bound on square numerators / four-term sum |
| --- | --- | --- | --- | --- | --- |
| 1/4 | 2^(6s), at most 2^18 | B3<=8071/8192<1 | divides 2^18 | divides 2^20; absolute error<4 | <2^44 / <2^46 |
| 2 | 2^(3s), at most 2^9 | B3<=721/16<46 | divides 2^12 | divides 2^14; absolute error<128 | <2^42 / <2^44 |

Derivation: entries of I-H/4 and c/4 have common denominator 64, while entries of I-2H and 2c have denominator 8, giving the denominator induction from theta0. Projection only replaces the frozen row by its unchanged zero. For eta=1/4, the magnitude recurrence is B_next<=(23/16)*B+7/32; at s=3 it gives (7/32)*(1+23/16+529/256)=8071/8192. For eta=2 use the bounds in section 7. Adding +/-2^-12 to these rational coordinates produces the indicated dyadic endpoints exactly; both are distinct and finite. For eta=1/4 endpoints have magnitude<1+2^-12 and error<4. For eta=2 endpoints have magnitude<47 and error<128. Features have denominator at most 4, so the error denominators and square-numerator bounds follow. Adding four squared/half-squared terms adds at most two numerator bits. These bounds are all STRICTLY below the 53-bit binary64 significand limit.

The induction must also cover primitives BEFORE claiming the parameter states are exact: at each transition s<=2 the observed error denominator divides 2^(6s+1) for eta=1/4 or 2^(3s+1) for eta=2; multiplying by a training feature adds at most one denominator bit. Four ordered accumulations add at most two numerator bits; /4 and the dyadic eta product are exact powers-of-two scaling. Under the magnitude bounds above these update intermediates have fewer than 53 numerator bits, including cancellation and final subtraction. Therefore the ordered RN graph equals these dyadic real states by induction, not by assuming the result to prove itself. Features, targets, forward/error/square/half/reductions and gradients at the declared endpoints likewise stay representable under the table's bounds. Nonzero magnitudes are far above subnormal range.

At endpoint losses the common denominator is at most 2^43 for eta=1/4 (error squared denominator 2^40, then /2,/4); the eta=2 bound is at most 2^31. Endpoint loss numerators are below 2^46 and 2^44 respectively. Their subtraction needs at most one extra bit, still <53, and division by 2h=2^-11 is exact scaling with safe exponent. The observed-gradient contraction has the same exact rational result. Hence **zero numeric V3 residual is justified for these declared cases**, conditional on the eventual implementation actually following this primitive order and exposing exact endpoints. Signed-zero bit equality is a separate primitive-sign question; numeric zero residual does not certify all zero words. This manual proof is not a run of a V3 check.

For arbitrary finite eta do NOT extrapolate the exact-case conclusion. At a saved represented theta, first establish that intended symmetric endpoints theta+/-h are represented exactly and distinct, or exclude that case from the zero-truncation diagnostic. If later diagnostics include other exactly represented endpoints, propagate RN budgets BEFORE seeing results. With u=2^-53 and q0=2^-1075, one rounding of a finite exact result of magnitude<=M has absolute error <=rho(M)=u*M+q0. Addition/subtraction errors sum operand error bounds plus rho; multiplication adds |a|*E_b+|b|*E_a+E_a*E_b+rho; division by fixed positive d adds E_a/d+rho. Use rational bounds, including subnormal allowance q0, not sampled discrepancies.

For clarity, if each endpoint objective error is bounded by E_plus/E_minus and saved-gradient error by E_g, then

|computedCentral-computedGradient| <= (E_plus+E_minus+rho(M_difference))/(2h) + rho(M_quotient) + E_g.

M bounds come from the analytical graph, not the observed residual. Exact-endpoint construction is a premise of this formula; asymmetric rounded endpoints need a separately bounded displacement term and are outside the proposed diagnostic. A conservative non-fitted check on the section-7 scalar domain is E_loss<=2^-29 and E_g<=2^-35: product/forward/error propagation gives E_error<2^-43; squaring error is <2^-33; four half-loss terms and their additions, followed by /4, are comfortably below E_loss. Loss-difference magnitude<62500 and central magnitude<2^28 yield rho terms which, at h=2^-12, place the combined bound below 2^-16. These deliberately loose bounds support an available fallback, not replacement of the exact dyadic proof or permission to relax a failing check. No such check is executed or authored as code here.

## 9. Complete trace budget and actual-work accounting

A source-feasible GROUPED estimate follows; it is not a final source count. Grouping records every operand/intermediate/output in an operation frame rather than discarding scalar work. A per-sample loss frame retains both independently computed observed and clean losses for training, even when they agree; validation retains its clean loss. Every ordered scalar accumulator is retained, not merely its final sum.

| Per evaluated stage | Grouped frames | Required retained evidence |
| --- | --- | --- |
| Eight fixed-feature maps | 8 | x, -x, both actual maxima |
| Eight forwards at the SAME current theta | 8 | both products, their sum, bias addition and prediction |
| Eight complete sample loss records | 8 | all applicable targets/errors/squares/half-losses |
| Three four-point means | 3 | four ordered partial sums, n=4 and division |
| Three mathematical gradient contractions | 3 | actual observed errors, all products where used, partial sums and /4 |
| Coordinate mask | 1 | three mathematical gradients, mask, all effective gradients, frozen role |
| Four validation omission means | 4 | omitted identity, three existing losses, ordered sums and /3 |
| Subset range | 1 | comparisons with operands/results, min/max of actual subset means |
| Stage statistics/state snapshot | 1 | same theta, enabled/stored counts, completed update count, actual metrics |
| **Stage subtotal** | **37** | No final-stage padding or fabricated forward |

For each requested transition add three parameter-update frames and one simultaneous-commit frame: 4 frames, with every eta product, subtraction and explicit frozen preservation. Three mathematical gradients and mask at the final stage are diagnostic contractions, NOT an extra update. This is useful at updates=0 too and should be labeled honestly. An alternative producer may compute gradients only before actual updates; that is smaller, but its adopted inventory must say so rather than fabricate final-stage gradient records. This estimate conservatively includes them at every stage.

Allow four setup frames (validated controls, authored clean/observed/validation data, enabled mask, +0.0 initial theta) and one finish frame. Maximum estimate is 4*37 + 3*4 + 5 = **165**, below 512 with substantial headroom. Actual setup/statistical/comparison operations must be inventoried after numerical FIRST; 165 is not acceptance or a claim about existing code. No old forward/tokenizer imports or duplicate training engine are needed. If source operations differ, recount them; never truncate, drop a no-op, omit intermediate arithmetic or invent a tensor-count cap.

Largest natural axes are stage<=4, sample<=8, coordinate=3, split=2, omission=4 and ordered sum<=4. Use named small tensors such as [stage,validationSample]=[4,4], [sample,feature]=[8,2], [stage,coordinate]=[4,3], or [stage,sample,operand] with declared small operand axes; no flattened axis above64. Even [4,8,16] is only512 cells and rank3; all axes<=64 and cells<=4096. Do not pack unbounded prose/metadata or flatten all trace scalars into a tensor. Full texts/provenance and actual root/step/output-alias order remain required independently of this arithmetic budget.

Report work from actual retained loops: updates=u batch transitions, 4u training sample contributions to those transitions, 8(u+1) sample forward evaluations, and (under this estimate) 3(u+1) gradient contractions including final diagnostics. Each contraction covers four training rows. There are 3u stored-coordinate update records, with only 2u enabled coordinates in capacity0 versus 3u in capacity1. Both capacities compute both hidden features/products and all mathematical gradients, so enabled-count differences are NOT a measured FLOP/speed saving. Extra evaluation/diagnostic work is disclosed separately; do not call it training throughput or pretend u alone measures total compute. No benchmarks, timers, fitted exponents or empirical speed claims.

## 10. Minimum complete teaching, public guards and owner decisions

The future UI can use the current house workbench/controls and same-record tables/inspector; no new framework is needed. Show current inputs/defaults, 2-versus-3 enabled and 3 stored coordinates, every actual stage theta and three means, all eight point predictions/targets/losses, mathematical versus effective gradient and the actual next simultaneous update. Show all four validation half-losses plus full mean and four omission means/range. Any plotted trajectory uses ONLY these actual stage records; a table suffices and no plot is mandatory. Interpolation must not be presented as additional evaluations. Editing a control starts from theta0 again, producing detached new stage records rather than warm-starting from a previously selected capacity/noise condition.

The raw validator needs own plain/null-prototype shape and descriptors before reading values, exact four keys in the published raw order, all four actual finite numbers before checking domains, then exact integer-value domains for capacity/updates/corrupt and eta in [0,2]. No coercion, getters, symbols, extra keys or malformed arrays. Use existing typed unavailable results and narrow known boundary errors; unknown programming errors propagate. Python integer magnitude must be checked before float conversion, bool excluded; all inactive controls validate. Do not turn valid eta2 or zero steps into an error. Exact helper signatures/reasons/metadata are for parent-adopted numerical FIRST, not invented here.

Five eventual exercise topics (outline only, not authored exercise/application source):

1. Capacity vocabulary: 2 versus 3 enabled, always 3 stored; fixed hidden features do not learn.
2. Initial half-MSE arithmetic: clean train 5/16 versus validation 5/32, both denominator8.
3. Actual default first update: aPlus=5/64; explain why restricted aMinus remains0 despite mathematical -5/16 gradient.
4. Interpretation of the displayed quality/step edit: observed labels drive updates while clean validation remains separate; no universal validation decrease follows.
5. Transfer/counterexample: eta2 gives actual loss increase; the four omission means/range describe this grid, not a confidence interval or frontier scaling law.

Bridge explicitly from IV52: both lessons evaluate current parameters, differentiate an explicit reduced objective and apply simultaneous updates. IV52 used cross-entropy on a frozen decoder readout; this lesson deliberately uses a SMALLER fixed-ReLU-feature scalar REGRESSION network and half-MSE so capacity/steps/known label corruption/evaluation membership are fully inspectable. No exp/log, tokenization, hidden backprop, old-NN mutation, full LLM training or actual frontier-law evidence is claimed. IV53's state/history distinction still applies conceptually: source provenance and a valid numerical record are not proof that a historical experiment already ran. Part XIV remains gated behind whole XIII; this paper authorizes neither IV54 implementation nor the next Part.

Curriculum ambiguity resolved minimally: “measured” means actual future computation on authored data, not fabricated historical measurements. “Compute” is update count with disclosed real work, not hardware scaling. “Evaluation uncertainty” is descriptive validation membership sensitivity with explicit non-inferential limits. This narrow experiment meets the four stated distinctions. If the owner wants random-sampling confidence intervals, dataset-size scaling, learned hidden capacity or natural-text generalization, that is a different scientific design, not justified by silently renaming this toy; the minimum complete current alternative is retain the exact title/objective and teach those limits honestly. No extra feature is necessary here.

## 11. Bounded recommendation, risks and stop

Recommend the proposed four-control fixed-feature experiment, with the explicit arithmetic roles, stage-after-every-update evaluation, all-gradient/effective-mask distinction, descriptive omission means and the dyadic V3 proof above. The owner paper's first-step/overshoot/optional-optimum values agree with independent manual calculations. No necessary numerical correction was found; its exactness statement needs the case-specific PRIOR denominator/numerator bounds recorded here, and its compute presentation needs actual work counts because frozen gradients are still calculated.

Parent alone must sign architecture AFTER the IV53 checkpoint; adopt actual numerical FIRST helper/guard/public inventories before canonical/UI/authority binding; author independent/public test source and exercise identities; integrate, update availability and own Git. This paper changes none of those paths and leaves source52/260/12 unchanged. No ancestor-app message route or idle wait is needed: this durable paper and final handoff are the delivery.

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED**, scoped ONLY to this paper's manual/source reasoning. Application implementation and every runtime V0–V6/production/browser/a11y/offline/visual check remain UNRUN. Unknown source/runtime defects, future exact operation inventory, canonical parity, signed-zero/public-binder details and actual UI accessibility remain owner validation risks. The authored grid cannot support IID/population uncertainty, random-data generalization or frontier/scaling claims. Analytic optima are optional theory, not computed trajectory points.

**Changed path ONLY:** `documentation/parts/p13/D_FIRST_PREPARATION.md`.

Zero nested delegation; zero Git operations/mutations; zero executable checks, authored imports/discovery or numerical execution; zero old-book/old-kernel/shared-registry writes. No application/model/CLI/oracle/fixture/test-source implementation was authored. Only bounded source/text reading and authorized one-paper writing occurred. All execution remains UNRUN.

**NO-WRITE HANDOFF STOP.** Preparation complete; no further writes or implementation by this author. Parent owns adoption and closing this slot.
