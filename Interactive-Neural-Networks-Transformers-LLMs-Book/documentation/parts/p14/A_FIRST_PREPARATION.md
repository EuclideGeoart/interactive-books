# IV55 independent FIRST mathematics preparation

2026-10-22; basis: whole-XIII local source commit `3bd6bcd202d24bc6fe3d708eed469162b0d6c482`, branch `feature/book-iv-implementation`.
Scope: this paper only; independent derivation from the complete A_SPEC_PROPOSAL and applicable authority/curriculum/tensor/authoring texts.
FIRST checkpoint: the substantive derivations below were saved BEFORE reading A_OWNER_DERIVATION.md or any IV55 producer/canonical source. No such implementation was consulted.
Status: mathematical proposal review; SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED. No implementation dispatch, acceptance, runtime approval or reference freeze.

## Curriculum and representation

IV-55 is **Pretraining, Fine-Tuning and Transfer**, slug `pretraining-fine-tuning-and-transfer`, prerequisite IV-52.
Keep the exact objective: compare which model parameters/data/objectives change in adaptation; actually fine-tune a tiny pretrained-by-us model, distinguish memorization and show held-out evaluation.
Use fixed features phi(x)=(max(0,x),max(0,-x))^T:[2,1], W:[2,2], yhat=W phi:[2,1], no bias, four stored row-major coordinates (00,01,10,11).
Rows of W index outputs; columns index positive/negative-ray features. Four products then two row sums are required even when some products are zero.
TRAIN feature rows are (0,1),(0,1/2),(1/2,0),(1,0); F:[4,2], batch predictions F W^T:[4,2]. The transpose is necessary.
PRE target matrix A=I; ADAPT target matrix A=T=((1,1/2),(-1/2,1)). Fixed hidden features are not learned; the readout really is updated.
This narrow vector readout supports IV56's nontrivial rank-1/rank-2 comparison; do not adapt the Part13 scalar helper or change foundational/protected sources.

## Independent Gram, loss and gradients

Sum TRAIN outer products = diag(1+1/4,1+1/4); H_train=F^T F/4=(5/16)I.
VALID magnitudes per ray are 3/4,1/4, so H_valid=(5/32)I=H_train/2.
For E=W-A, each sample loss is ((E phi)_0^2)/2+((E phi)_1^2)/2.
Mean over FOUR samples gives L_train=(1/2)tr(E H_train E^T)=(5/32)||E||_F^2; L_valid=(5/64)||E||_F^2.
This is not a mean over eight output coordinates: dividing by eight would halve both objective and gradient incorrectly.
Differentiate each stored coordinate: G_oi=(1/4)sum_j(error_jo phi_ji)=(5/16)(W_oi-A_oi).
Equivalently batch G=(F W^T-F A^T)^T F/4:[2,2]. Hessian in row-major coordinates is (5/16)I_4.
Four mathematical gradients must exist at every saved state, including final diagnostics and disabled coordinates.
The Gram identities are independent checks, not replacements for the actual ordered sample primitives and saved reductions.

## Actual PRE from zero

Let q=27/32. Full PRE at etaPre=1/2 gives W_next=W-(5/32)(W-I), hence W_s=p_s I, p_s=1-q^s.
Hand subtraction yields p0=0, p1=5/32, p2=(160+135)/1024=295/1024, p3=(9440+3645)/32768=13085/32768.
PRE training/held-out losses are (5/16)q^(2s), (5/32)q^(2s); PRE gradients have diagonal -(5/16)q^s and zero off-diagonal.
These are actual transitions to reproduce from zero, not hand-set pretrained weights. Evaluate stages 0 through preUpdates inclusive.
Prepared ADAPT starts with an exact detached copy of final PRE W; fresh ADAPT starts with four positive-zero words.
For preUpdates=0, prepared and fresh have the same numerical start and no pretraining has occurred; retain truthful labels.

## ADAPT initial and first fine step

Write p=p_preUpdates and d=1-p=q^preUpdates. Prepared initial E=((-d,-1/2),(1/2,-d)).
Prepared initial G=((-5d/16,-5/32),(5/32,-5d/16)); its diagonal and 01 gradients are negative, 10 is positive.
Subtracting these gradients increases both diagonals and 01, and decreases 10. These signs explain the two cross-output target changes.
Prepared initial train loss = 5d^2/16+5/64; held-out mean is half. Fresh initial train loss =25/64; held-out=25/128.
At eta=1/2, full first fine W=((1-qd,5/64),(-5/64,1-qd)); its train loss=q^2(5d^2/16+5/64).
Diagonal-only first fine W=(1-qd)I; train loss=5q^2 d^2/16+5/64. Both held-out means are half their train means.
Full beats diagonal after this first step by (5/64)(1-q^2)=1475/65536 in train mean, independently of p; held-out difference is 1475/131072.
Fresh full first fine W=((5/32,5/64),(-5/64,5/32)); train=18225/65536, held-out=18225/131072.
Fresh diagonal first fine W=(5/32)I; train=4925/16384, held-out=4925/32768.
With default preUpdates=2, prepared initial G diagonal=-3645/16384 and first-fine diagonal=13085/32768.
Default prepared initial train/held-out =3967925/16777216 and 3967925/33554432.
Default full fine1 train/held-out =2892617325/17179869184 and 2892617325/34359738368.
Default diagonal fine1 train/held-out =3279279725/17179869184 and 3279279725/34359738368.
General real-arithmetic enabled-coordinate residual factor per fine step is 1-5eta/16; disabled coordinates retain their old residuals.
These closed forms do not license arbitrary-eta binary64 equality or later-stage zero finite-difference budgets.

## Transition, frozen-word and input semantics

At each transition compute all predictions, losses and four G values from SAME old W; build all four proposals before committing any coordinate.
For each coordinate use effective=enabled?G:+0, delta=eta*effective, proposed=old-delta, committed=enabled?proposed:old.
Frozen means preserve the old binary64 WORD, including signed zero, never reset a weight to zero; mathematical G remains visible.
The proposed diagonal-only ADAPT starts happen to have zero cross weights; that does not weaken the reusable frozen-old rule.
At updates=0, evaluate both initial ADAPT states and diagnostic G without any fine transition. At eta=0, retain all requested transitions/evaluations.
Eta=-0 must survive input capture and arithmetic; enabled zero-word results need not be copied blindly, whereas disabled old words must be copied.
Require an ordinary/null-prototype record, exactly four own data descriptors, capture every descriptor before reading values; no getter invocation/default filling/coercion.
Then require all four actual finite numbers before ANY domain test. Shape/accessor defects are INVALID_INPUT; nonnumeric/nonfinite values are NONFINITE.
Only then enforce integer preUpdates/updates in 0..3, scope in {0,1}, eta in [0,2], even if updates=0.
Python bool is not numeric input here; classify arbitrarily large finite integers by domain before a lossy/overflowing float conversion.
For a domain defect in an early field and a later NaN, NONFINITE wins after valid shape; unexpected internal exceptions must propagate.

## Fixed dictionary counterexample

ADAPT train target pairs in input order are (1/2,1),(1/4,1/2),(1/2,-1/4),(1,-1/2).
Store the four exact input keys and eight target scalars. For EACH of eight x, actually compare all four keys, including after a match: 32 comparisons.
Four training matches copy those stored target vectors; four held-out misses copy the SAME-SAMPLE saved prepared network prediction, without a fresh forward.
Compute 16 component errors, squares and halves, eight sample sums, and two four-sample means from these selected outputs.
Train errors are exactly zero because copied targets equal the compared targets; train loss zero follows from those actual operations.
For a held-out magnitude t, prepared prediction is (pt,0) on the positive ray or (0,pt) on the negative ray.
The held-out sample loss is (t^2/2)(d^2+1/4): large-magnitude rows 9(d^2+1/4)/32, small rows (d^2+1/4)/32.
Thus dictionary held-out mean is 5d^2/32+5/128, precisely the UNADAPTED prepared ADAPT held-out mean, despite perfect training fit.
At the default this is 3967925/33554432; there are 12 extra numeric dictionary slots plus four existing frozen prepared weights, not a measured byte/time saving.
Neither lookup nor saved-prediction copying is a neural forward, gradient or SGD update. Retain comparisons, selections, losses and reductions in the record.
The dictionary is explicitly constructed from train labels; do not describe it as an SGD-trained network or as the only possible memorizer.

## Geometric and teaching limits

For ANY fixed W on these homogeneous tasks, L_valid=L_train/2 in exact real arithmetic. This relation need not hold for the dictionary's piecewise lookup rule.
VALID only changes magnitude along the same two ReLU feature rays; it tests neither new directions nor a new nonlinear rule nor a sampled population.
Its falling loss cannot independently establish broad generalization or rule out memorization elsewhere. The explicit dictionary shows finite train fit alone is insufficient even here.
Explain readout, fixed feature, target, loss, parameter, update, prepared/fresh, mask and held-out in plain language before notation; show the default actual trace.
Preserve full beginner lesson depth, actual canonical Python/NumPy closure, real Book II/III prerequisite links, and five corrective exercises including one live whole-root case independent of inspection.
Bridge to IV56's W+(alpha/r)BA, shapes/gradients/zero-initialized branch; disclose that a 2x2 rank-1 adapter has 4 trainable factor entries, rank-2 has 8, versus 4 full weights.
No production LLM transfer, safety, alignment or parameter-saving claim follows from this toy. The ordered bit proof and subsequent owner reconciliation below qualify the future numerical implementation.

## PRIOR V3: independent ordered binary64 proof, before any zero claim

The candidate scope can be justified ONLY conditionally on the exact primitive schedule below being adopted and later checked against the actual full producer record.
Scope: eta=+1/2, preUpdates=0..3, scope=full/diagonal, updates=0..3; select PRE stages 0..preUpdates and ADAPT prepared/fresh stages 0..min(1,updates), enabled coordinates only.
All PRE coordinates are enabled regardless of ADAPT scope. ADAPT diagonal scope checks only 00 and 11. h=2^-12; endpoints evaluate the SAME training objective and do not update W.
Binary64 round-to-nearest-even represents every dyadic used below exactly when its reduced significant numerator fits 53 bits and its exponent is in range; trailing zeros only improve the bounds.

1. Initial constants, features and targets: x have denominator at most 4; unary negation and fixed max are exact. Nonzero magnitudes are 1,1/2,3/4,1/4.
   PRE targets are copies; ADAPT's two half-scalings and two sums have denominator at most 8, magnitude at most 1, and one active feature per sample. All are exact.
2. Central-state induction: PRE stage s lies on the 2^(-5s) lattice. For a PRE transition take n=5s; for the first prepared ADAPT transition take n=max(5P,1), and for fresh ADAPT take n=1. Zero lies on these lattices. In all cases n<=15.
   ADAPT targets can have denominator 4 on TRAIN, so n=0 would miss one bit for the fresh/P=0 case. With the choices above, train products, targets and row sums lie on 2^(-n-1); there is only one nonzero feature, and all central weights have magnitude below 1/2.
   Each error is on that lattice with magnitude <2, so its integer numerator has magnitude <2^(n+2).
   Each error*feature is on 2^(-n-2), numerator <2^(n+3); each ordered gradient partial sum of up to four terms has numerator <2^(n+5).
   Dividing by 4 changes the lattice to 2^(-n-4) without increasing significant width; multiplying by eta=1/2 changes it to 2^(-n-5).
   Aligning/subtracting old W gives an updated numerator bounded by 2^(n+6), at most 21 bits when n=15. Thus every actual update primitive is exact.
   Effective-gradient selection, positive-zero constants and frozen old-word copying add no rounded arithmetic. Simultaneous commit establishes the next state on 2^(-n-5).
3. The exact recurrence therefore proves the PRE p1/p2/p3 values above without assuming them as floating-point input anchors.
   Prepared fine1 has diagonal p_(P+1), cross entries 0 or +/-5/64, on the 2^(-max(5P+5,6)) lattice. Fresh fine1 is on 2^-6, with diagonal 5/32 and cross entries 0 or +/-5/64.
   Across selected states the common parameter lattice is 2^-20 and max |W|=517135/1048576=p4<1/2. Fine1 diagnostic gradients do not entail another transition in this proof.
4. Endpoint addition/subtraction is exact: h=256*2^-20, so W_i+h and W_i-h lie on 2^-20, numerator magnitude <2^20, and differ by 2h=2^-11>0.
   Even the largest endpoint has magnitude at most 517391/1048576<1/2; zero coordinates have distinct endpoints +/-h. No kink is crossed because features, not inputs, are perturbed.
5. Uniform forward/error bound for CENTRAL AND ENDPOINT evaluations, including all eight sample losses:
   Each W*feature product is on 2^-22 with magnitude <1/2; at most one product per output is nonzero. The required two-term row sum is exact on that lattice.
   Subtracting a target of magnitude <=1 gives error on 2^-22 with |error|<2, numerator |N|<2^23 (23 bits).
   Squaring gives N^2/2^44 with numerator <2^46 (46 bits). Division by 2 is exact exponent scaling, lattice 2^-45.
   Adding the two output halves gives numerator <2^47 on 2^-45; left-to-right four-sample accumulation from +0 gives every partial numerator <2^49.
   The final /4 gives a dataset mean on 2^-47 with numerator <2^49. No overflow, subnormal result or implicit coordinate averaging occurs.
6. Gradient diagnostics, including fine1: uniformly error*feature is on 2^-24 with numerator <2^25; every four-term partial numerator <2^27.
   Its /4 is on 2^-26 with the same at-most-27-bit numerator. These bounds conservatively include held-out feature denominators although actual gradients use TRAIN only.
   Hence the actual ordered G equals the exact contraction (5/16)(W-A), rather than merely approximating an analytic expression.
7. Endpoint objective subtraction: align the two exact dataset means on 2^-47; their numerator difference has magnitude <2^50 (50 bits), so subtraction is exact even under cancellation.
   Forming 2*h and dividing that difference by 2h=2^-11 only rescales an exponent. The difference quotient is exact; significant width cannot increase.
   Nonzero quantities in this proof have denominators bounded by 2^47, far inside normal binary64 range. Every bound above is STRICTLY below 53 significant bits.
8. Exact quadratic identity with coordinate basis E_i: L(W+t E_i)=L(W)+t G_i+(5/32)t^2.
   Thus L(W+h E_i)-L(W-h E_i)=2h G_i; combined with steps 1..7, actual central FD and actual analytic G coincide exactly on the selected scope.
   This establishes zero truncation AND zero primitive-rounding budget for that scoped comparison, subject to full actual-record identity verification; it is not an executed V3 result.

Signed-zero caveat is separate from rational equality. PRE off-diagonal diagnostic G accumulates from +0, with only +/-0 contributions, and ends +0 under RN-even.
At its zero-gradient endpoints the two positive objective words are equal, their subtraction is +0, and division by positive 2h gives +0. Nonzero selected gradients have their derived signs.
Endpoint inactive products can still be -0. Copies, products, accumulators and frozen words require signed-word checking even when their rational values vanish.
No FMA, BLAS contraction, reassociation, hidden /8, validation-gradient inclusion or post-update endpoint substitution is covered by this proof.
The spec's coarse square/sum/difference bounds are sufficient. A naive five-bits-per-update extension to fresh ADAPT misses the quarter-valued target and the first-step 2^-6 cross weights; the n=max(5P,1) case above repairs it. Explicit update induction, endpoint distinctness, gradient reduction and zero-word reasoning are also required.
For arbitrary eta or ADAPT stages >=2, use complete independent primitive-RN witnesses. Do not extrapolate the zero budget, fit a tolerance, or infer it from observed differences.
If updates=2/3, later states still require whole-record RN verification; their computation must not mutate the saved stage0/1 state or gradient used by a scoped packet.
A future packet must copy actual centralData/W/gradient, verify the entire central root first, retain actual endpoint helper traces/returns/tensors, then apply the identity and scoped bounds.
This paper supplies no executable oracle or assertion and authorizes no numerical execution.

## Work inventory and provisional 512-frame feasibility

Let P=preUpdates, U=updates. Actual state evaluations N=(P+1)+2(U+1)=P+2U+3<=12; actual SGD transitions K=P+2U<=9.
Each state evaluates eight network samples: 32 forward multiplications and 16 row additions, with no sparse shortcut.
For its phase's objective, losses require 16 errors, 16 squares, 16 /2, eight sample additions, eight ordered dataset-accumulator additions and two /4.
Four TRAIN gradients require 16 error-feature multiplications, 16 ordered accumulator additions and four /4, even for disabled coordinates and final states.
Each transition computes four eta multiplications and four proposal subtractions regardless of mask, then four conditional commits; enabled-update counts are 4P+(scope=full?8U:4U).
All-coordinate proposal counts are 4K; diagnostic gradient-coordinate counts are 4N; phase-specific work must stay distinct from these counts.
Initial feature preparation: eight unary negations and sixteen max selections; PRE targets copy sixteen feature values; ADAPT targets use sixteen half multiplications and sixteen additions, once.
Dictionary work is 32 comparisons, eight index selections, sixteen selected scalar copies and the same eight-sample loss/reduction arithmetic, with zero new neural forwards/gradients/updates.
Train dictionary initialization copies four keys and eight targets. Prepared initialization copies four actual PRE weights; count copies explicitly if the public work inventory includes them.
These counts are algebraic operation inventories, not runtime measurements or finalized public field names; no Gram shortcut may replace the actual loops.

A grouped trace design could use per state: two forward groups (products, row sums), five loss/reduction groups (errors, squares, halves, sample sums, dataset partial sums/means), three gradient groups (products, partial sums, /4).
That is provisionally 10N<=120 groups; four transition groups (effective, delta, proposed, commit) give 4K<=36; allow 32..64 further groups for data, cohort copies, dictionary and final projections.
The resulting planning envelope is about 188..220 frames at maximal controls, leaving space under 512. It is NOT the final trace count and must be replaced by an inventory from the actual pure helpers before UI/serialization.
A primitive-per-frame design already costs about 150N arithmetic frames before transition/data/dictionary work and exceeds 512; grouping must retain every ordered operand and partial sum, not omit computations.
The largest simple per-state product table is [8,4]=32 cells; separate [4,4] gradient product/partial tables and [8,2] component tables fit comfortably within dimension64/cells4096.
No claim about total tensor count follows: there is no tensor-count cap. Actual root standard five fields, step six fields, tensor seven fields and detached metadata/aliases still need owner adoption.

## Focused local architecture recommendation

Adopt the spec's Part14-only 2x2 fixed-ReLU readout and exact scalar primitive schedule, with the mathematical/held-out qualifications above; preserve all curriculum goals.
Keep three actual training cohorts, immutable prepared-to-ADAPT copying, phase-specific objectives, old-word freezing and the fixed dictionary comparison visible to beginners.
Before numerical FIRST implementation dispatch, owner should adopt this independent paper, grouping policy, pure-helper signatures/responsibilities and the local representation decision. After numerical FIRST helpers exist and are adopted, require their actual ordered inventory before downstream UI/canonical/authority binding.
No shared kernel extension, Part13 adapter, external approval round, additional control, runtime gate change or new feature is needed for this recommendation.

## AFTER-FIRST owner-anchor reconciliation and explicit corrections

Only AFTER saving the independent substantive FIRST and ordered proof did I read A_OWNER_DERIVATION.md in full; no IV55 producer/canonical was read.
Agreement: Gram 5I/16, PRE p1/p2/p3, initial prepared/fresh losses, all supplied full/diagonal fine1 weights/losses, gradient signs and dictionary held-out mean match the independent derivation above.
Owner's historical 615/4096 is indeed etaPre=1/4 at stage2: 1-(59/64)^2=615/4096; it must not appear as the selected etaPre=1/2 preparation anchor.
Additional owner stage1 PRE mean 3645/16384 (held-out half) follows 5q^2/16; stage2 2657205/16777216 agrees with this paper's initial-adaptation loss minus 5/64.
At default prepared ADAPT, G00's negative-x terms are negative zero because error0<0 and phiPlus=+0; its positive-x terms are -729/4096 and -729/1024.
Their ordered sum is -3645/4096, then /4 gives -3645/16384. This agrees with the anchor and reinforces signed-word retention beyond rational equality.

Explicit correction to an initially overgeneralized induction: PRE may use n=5s, but fresh/P=0 ADAPT must not use n=0 with quarter-valued TRAIN targets.
Use first-ADAPT old n=max(5P,1), fresh n=1; the next lattice exponent is max(5P+5,6)<=20, fresh exponent 6. The proof text above now contains these cases.
For diagonal-only scope, that exponent remains a valid conservative common lattice even though the frozen cross entries are zero; full scope realizes the 5/64 cross entries.
The first independent saved core supplied the correct cross weights; the independent ordered proof was corrected before the owner-anchor read. The owner's subsequent same-gap review agrees with that repair.
This changes neither p4's maximal diagonal nor the endpoint/square/mean/difference bounds; no unjustified 2^-5 fresh ADAPT state is retained.

Explicit process correction: require architecture/grouping policy and helper responsibilities before numerical FIRST code, then the ACTUAL helper inventory after implementation/adoption and before downstream bindings.
A final inventory cannot be required before nonexistent helpers are authored. All frame figures here remain provisional planning alternatives.
Owner's 24-per-state/5-per-transition/18-dictionary/14-global grouping gives a provisional maximum 365; this paper's coarser complete-operand groups estimate 188..220. Neither is a measured or adopted final count.
Both can fit 512 if every group retains its actual ordered operands, signed words, partial sums, metadata and returns; actual source grouping decides the final count.

Owner's separate generic-RN reuse option is compatible in principle with Part14 ownership: reuse only the existing stdlib signed-rounding primitives READ-ONLY, with new Part14 data/matrix/SGD/dictionary/public bindings.
This is a recommendation conditional on owner source inspection, not an endorsement from inspecting or executing that old authority here. Do not call old54 task mechanisms, data or public checks.
If adopted, declare the real independent closure as new authority + new CLI + old generic54 authority (three files); canonical may remain two adjacent new files. Do not silently advertise a two-file independent closure.
Unknown faults propagate; all public fields/words/text/branches/faults and endpoint returns need independent bindings, not merely scalar-loss agreement. CLI/query check graphs remain later source work, UNRUN.

## Bounded handoff

Owned changed path: `documentation/parts/p14/A_FIRST_PREPARATION.md` only. No other file was written by this reviewer.
Local source/math gate recommendation: adopt the corrected narrow representation and PRIOR scope, then dispatch numerical FIRST helpers with grouping policy; count/bind their actual inventory before downstream work.
No numerical implementation, canonical, oracle, fixture, assertion, test, manifest or shared source was authored in this lane. Part14 manifest was read as empty.
Runtime/heavy execution=0; nested delegation/resuming/spawning/app-thread messaging=0; Git mutations=0. Read-only Git confirmed the stated whole-XIII HEAD and feature branch.
SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED. IV08/25 remain source-protected, not runtime-frozen; this handoff adds no runtime approval or accepted chapter.
IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED applies only to this bounded PAPER deliverable. NO-WRITE HANDOFF STOP.
