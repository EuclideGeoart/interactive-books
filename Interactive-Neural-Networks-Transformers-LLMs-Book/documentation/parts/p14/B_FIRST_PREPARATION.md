# IV56 independent FIRST mathematical preparation — unsigned

Date: 2026-10-22. Author lane: fresh J, independently derived before owner anchors.
Status: PREPARATION ONLY — UNSIGNED — RUNTIME VALIDATION DEFERRED.
This paper does not sign the IV55 architecture or authorize IV56 application implementation.
Baseline: feature/book-iv-implementation, whole-XIII source commit 3bd6bcd202d24bc6fe3d708eed469162b0d6c482.
Accepted-source context remains 54/66 chapters, 270 corrective exercises, 13 whole Parts; target remains 15 Parts/66 chapters.
Exclusive write: documentation/parts/p14/B_FIRST_PREPARATION.md. No other source, ledger, index or Git write is owned.
Read before FIRST: applicable AGENTS, primary execution directive, relevant dossier contracts/exact curriculum, and full A_SPEC_PROPOSAL.md.
Not read before this first substantive save: A_OWNER_DERIVATION.md, A_FIRST_PREPARATION.md, any I review, or any producer.
The proposal says no IV55/56 producer exists. All numbers below come from its model and manual algebra, not historical weights.
Human source-only hold overrides historical wave/runtime gates; IV08/25 remain source-protected, not runtime-frozen; Books I–III remain immutable.

## 1. Curriculum and mathematical inputs

Exact IV-56 title: Low-Rank Adaptation (LoRA); slug: low-rank-adaptation-lora; Part p14, Fine-Tuning and Alignment.
Prerequisites: IV-55 and II.10. Objective: derive W+alpha/r·BA and compute gradients and trainable counts.
Flagship: adjust rank and inspect real low-rank updates/output differences; declare shapes, rank bounds and zero-branch policy.
This preparation preserves those requirements and the complete later Part XIV/XV curriculum.
For scalar authored input x, phi(x)=[max(0,x), max(0,-x)]^T:[2,1]; these two features are fixed.
TRAIN order is [-1,-1/2,1/2,1]; VALID order is [-3/4,-1/4,1/4,3/4]. No validation gradient enters training.
T=[[1,1/2],[-1/2,1]], y=T phi; output yhat=W_eff phi:[2,1]. There is no bias or classification head.
For sample i, e_i=yhat_i-y_i; l_i=(e_i0^2)/2+(e_i1^2)/2; L=(l_0+l_1+l_2+l_3)/4.
The denominator is four samples, not eight scalar outputs. Ordered scalar products/reductions must remain visible later.
H_train=(sum_i phi_i phi_i^T)/4=(5/16)I: each feature has squared magnitudes 1 and 1/4, and cross-products vanish.
H_valid=(5/32)I, hence for any fixed W, L_train=(5/32)||W-T||_F^2 and L_valid=L_train/2.
This held-out grid probes the same two homogeneous feature rays; it does not establish population generalization.

## 2. Derive the real frozen base from IV55 pretraining

Pretraining has target phi, so G_pre=(W-I)H_train=(5/16)(W-I).
Starting at positive-zero W, simultaneous etaPre=1/2 SGD gives W_(p+1)=(27/32)W_p+(5/32)I.
Thus W_p=w_p I, w_p=1-(27/32)^p; this follows by applying the recurrence to 1-w_p.
Hand anchors: w_0=0; w_1=5/32; w_2=295/1024; w_3=13085/32768.
The proposed IV56 default base is the actual prepared p=2 result, W0=(295/1024)I, copied and frozen.
Let q=1-w_2=729/1024. Then E0=W0-T=[[-q,-1/2],[1/2,-q]].
The initial adaptation loss is L0=(5/32)(2q^2+1/2)=3967925/16777216; validation loss is L0/2.
W0 has four stored coordinates, none enabled for adapter SGD. A diagnostic G_W is not an instruction to train W0.
A later implementation must obtain this W0 through actual IV55 pretraining or a faithful adopted preparation helper, with provenance.
It must not insert an opaque matrix and call it pretrained; exact fractions here are independent anchors, not a replacement execution.

## 3. LoRA shapes, differentials and commit policy

Let r be 1 or 2, A:[r,2], B:[2,r], alpha a fixed positive hyperparameter, c=alpha/r.
D=BA:[2,2]; deltaW=cD:[2,2]; W_eff=W0+deltaW:[2,2]. Batch-row outputs would be F W_eff^T:[4,2].
rank(deltaW)<=rank(BA)<=r; r=2 permits full rank in this toy, whereas r=1 restricts all updates to rank at most one.
For one state, dL=sum_i e_i^T(dW_eff)phi_i/4, so G_W=sum_i e_i phi_i^T/4=(W_eff-T)H_train.
Since dW_eff=c(dB A+B dA), the Frobenius differential gives G_A=c B^T G_W:[r,2], G_B=c G_W A^T:[2,r].
For example, (G_A)ki=c sum_o B_ok (G_W)oi and (G_B)ok=c sum_i (G_W)oi A_ki.
All contractions use the SAME old A, B, W_eff and saved errors; neither gradient may consume a partially updated factor.
Compute A_proposed=A_old-eta G_A_old and B_proposed=B_old-eta G_B_old, then commit both factors together.
Recompute W_eff and outputs from the committed factors; report pre-update diagnostic gradients separately from post-update values.
W0, alpha and rank are not learned; a rank/alpha edit creates a new declared experiment rather than a gradient update.
Deterministic initialization: A is the first r rows of I_2 (r1 [1,0]; r2 I_2); B is positive zeros, with no random seed.
Then deltaW=0 and G_A=0, while G_B=c G_W A^T is generally nonzero (and is nonzero for this actual W0/T).
If both A and B were zero, both gradients would be zero and vanilla factor SGD would stall, even with nonzero G_W.
This is a bilinear parameterization: loss is quadratic in one factor with the other fixed, not jointly quadratic in A and B.

## 4. Explicit first gradients and simultaneous step, eta=1/2

For all cases below G_W=[[-3645/16384,-5/32],[5/32,-3645/16384]].
The initial G_A is the zero matrix of the declared shape, and A stays at its initialized identity rows after this first step.
Case R1: r=1, alpha=1, c=1; G_B=[-3645/16384,5/32]^T.
B_new=[3645/32768,-5/64]^T; deltaW_new=[[3645/32768,0],[-5/64,0]].
W_eff_new=[[13085/32768,0],[-5/64,295/1024]]; only the first input-feature column moves initially.
For x=1, output becomes [13085/32768,-5/64]^T; for x=-1 it remains [0,295/1024]^T.
Case R2S1: r=2, alpha=2, c=1; G_B=G_W.
B_new=[[3645/32768,5/64],[-5/64,3645/32768]]=deltaW_new.
W_eff_new=[[13085/32768,5/64],[-5/64,13085/32768]].
Case R2S05: r=2, alpha=1, c=1/2; G_B=[[-3645/32768,-5/64],[5/64,-3645/32768]].
B_new=[[3645/65536,5/128],[-5/128,3645/65536]].
deltaW_new=[[3645/131072,5/256],[-5/256,3645/131072]].
W_eff_new=[[41405/131072,5/256],[-5/256,41405/131072]].
Generally deltaW_first=-eta c^2 G_W A_init^T A_init, since A_new=A_init and B_old=0.
Therefore fixing alpha=1 while changing r from 1 to 2 changes both the available column directions and effective step scale.
Guided alpha=r holds c=1, making initial scale comparable; r1's identity row still selects a privileged feature direction.
Here the two initial column-error norms are equal: S=q^2+1/4=793585/1048576.
The first losses are L_R1=L0*(1753/2048), L_R2S1=L0*(729/1024), L_R2S05=L0*(15129/16384).
These exact toy outcomes are not a universal rank/quality ordering; later nonlinear factor steps and initial directions matter.
Changing rank also changes parameterization and feasible updates; a fair guided comparison must disclose its controlled scale.

## 5. Honest parameter counts

For W:[m,n], full adaptation trains mn coordinates; the factors train r(m+n), with mn frozen base coordinates still stored.
At m=n=2, r1 trains 4, EQUAL to full fine-tuning's 4; r2 trains 8, MORE than 4. There is no toy trainable saving.
The separately stored base plus factors contain 8 or 12 coordinates; materialized W_eff/gradients/trace are additional storage.
Analytical large example only: m=n=4096, r=8 gives mn=16777216 and r(m+n)=65536, a 256-fold trainable-count ratio.
The difference is 16711680 trainable coordinates; storing base plus factors is 16842752 coordinates before any other arrays.
These are exact scalar counts, not bytes, optimizer-state memory, measured timing, throughput, training quality or benchmark results.

## 6. Independence checkpoint and remaining preparation

The preceding derivation is the FIRST substantive saved paper, before reading any owner hand anchors or I review.
Remaining bounded work in this same file: prior V3 endpoint/rounding proof, honest frame feasibility and later teaching obligations.
Only after this save may IV55 owner anchors be read to cross-check the independently derived prepared base and record corrections.
No implementation, fixture, oracle, test source, Python calculation, assertion, numerical scratch or runtime has been authored/executed here.
Runtime/heavy execution: 0. Nested delegation/resuming/spawning/app-thread messages: 0. Git mutations: 0.

## 7. PRIOR exact V3 proposal — initial factors only

This is a proposed proof domain, not an adopted producer contract or a runtime gradient-check result.
Use only the prepared p=2 W0 above, initial identity-row A and positive-zero B, r in {1,2}, alpha in {1,r}, and h=2^-12.
The hand cohort uses eta=1/2; no post-SGD state is included. There are three distinct rank/scale cases, since r1 has alpha=1 either way.
Check every A and B coordinate: r1 has 2+2=4; r2 has 4+4=8. Do not skip initially zero A gradients.
For each coordinate theta, clone the actual complete central data/state twice, changing only theta to RN(theta+h) or RN(theta-h).
Re-evaluate the full same loss/gradient helper on both copies. It must not silently reinitialize the perturbed factor.
Use D_theta=(L_plus-L_minus)/(2h) for the TRAIN objective; validation is a separate fully computed diagnostic, never training data.
Only one coordinate varies. W_eff is affine in that coordinate with the other factor fixed, making loss univariate quadratic.
Thus real central truncation is exactly zero; that observation alone does not establish binary64 error zero.
For an A perturbation B remains zero, so every forward output/loss is unchanged even though the saved A endpoint differs.
For a B perturbation, A's selected row is e_j^T (j=0 in r1; j=k in r2), so W_eff differs in exactly entry (o,j) by ±c h.
Then L_plus-L_minus=2h c (G_W)oj, and D_theta=c (G_W)oj=(G_B)ok.
For A, both endpoint losses equal the central loss and D_theta=0=(G_A)ki. This tests the declared flat branch, not a missing gradient.

### Endpoint words and ordered distinctness

All numbers in this paragraph are explicit binary64 words, derived from exponent/significand fields without executing a calculator.
A zero coordinate and every B coordinate have central word 0x0000000000000000.
Their plus endpoint +2^-12 has word 0x3f30000000000000; minus endpoint -2^-12 has word 0xbf30000000000000.
An A identity entry has central word 0x3ff0000000000000; endpoints 4097/4096 and 4095/4096 have words 0x3ff0010000000000 and 0x3feffe0000000000.
For monotone ordered-word keys K(w), complement negative words and toggle the sign bit on nonnegative words.
For the zero case K(minus)=0x40cfffffffffffff < K(center)=0x8000000000000000 < K(plus)=0xbf30000000000000.
For the one case all signs are positive and the listed minus < center < plus words retain that ordering after toggling the sign bit.
Both intervals have exact width 2h=2^-11, even though ulp spacing differs across 1. Neither endpoint rounds back to its center.
For B, |c G_Woj| is at least 5/64 in the three cases, so |L_plus-L_minus|>=5/131072>0; their objective words are distinct too.
For A, objective words intentionally coincide while parameter words differ; a blanket distinct-loss requirement would be wrong.

### Primitive exactness and analytic-gradient bounds before any zero budget

Require separate RN-even binary64 operations +,-,*,/ with recorded operands/results; every dot/reduction starts at floating +0.
Record each scalar product, ordered partial sum, half-loss, dataset mean and c scaling. No FMA, BLAS contraction reorder or hidden algebraic shortcut belongs to this proof.
Base weights at p=0,1,2 lie on grids through 2^-10. The actual second update has G_diag=-135/512, eta*G_diag=-135/1024 and 5/32+135/1024=295/1024.
Across those base evaluations, error grid 2^-12 gives square numerators <=2^24; eight ordered halves give numerator <=2^27, and gradient/eta/proposal grids through 2^-17 need at most 18 bits. All are exactly representable.
At every permitted central/A endpoint, B=0, so BA is exactly zero; signed zero products still require their own recorded IEEE words.
At every B endpoint, only one B entry is ±2^-12 and A is an identity row selection; BA has exactly one nonzero ±2^-12 entry.
Hence c BA lies on grid 2^-13, W_eff lies on grid 2^-13, and every |W_eff entry|<1/2, including the perturbed diagonal.
All features lie on grid 2^-2, with one active feature per sample; targets lie on grid 2^-3 with magnitudes <=1.
Predictions and errors lie on grid 2^-15, and |error|<2; their integer numerators have magnitude <2^16.
Each square lies on grid 2^-30 with numerator <2^32; dividing by 2 changes its grid to 2^-31 without enlarging its numerator.
Summing two halves yields numerator <2^33; summing four sample losses yields numerator <2^35 on the same grid.
Division by 4 produces the mean on grid 2^-33 with numerator <2^35. Every ordered partial obeys the same envelope.
The endpoint subtraction has numerator magnitude <2^36 on grid 2^-33; dividing by 2h is exact power-of-two scaling by 2^11.
All these grids and magnitudes are normal or exact zero, far from overflow/underflow; integer significands need at most 36 bits, below 53.
For actual analytic G_W, each error*feature is on grid 2^-17 with numerator <2^18; four ordered additions give numerator <2^20.
Division by 4 puts G_W on grid 2^-19, still with numerator <2^20 and entry magnitude <2.
In the full endpoint helper, |A|<2 on grid 2^-12, while B is zero or has one entry ±2^-12.
Products B^T G_W and G_W A^T lie on grid 2^-31; two-term partial sums have numerator magnitude <2^34.
Multiplication by c=1 or 1/2 yields gradients on grid 2^-32 without increasing that numerator bound.
Thus the actual analytic matrix contractions are exact too, including endpoint diagnostics, rather than merely an exact substituted Gram formula.
These strict <2^36/<2^34 envelopes establish representability of each primitive result; exact operands and rounding induction establish exact evaluation.
For the initial A gradient, signed-zero products accumulated from +0 produce +0; equal positive losses subtract to +0, and division by positive 2h preserves +0.
For every initial B coordinate the nonzero derivative above is exactly representable and agrees with the sample-contraction G_B.
Only AFTER these primitive/word/source-order and record-copy obligations are established may this scoped V3 witness claim zero numerical/truncation budget.

### Whole-record binding required before reporting that zero

First independently verify the full actual central return: raw controls, base-preparation provenance, W0/A/B, data/features/targets, loss, G_W/G_A/G_B and state identifiers.
Bind every root field, every ordered step's operation/operands/results/equation/text, tensor IDs/axes/shapes/dtypes/provenance/values, saved states and public aliases.
Floating data and copies require signed-word identity; abstract indices, counts and masks require exact value/domain identity. Text/schema/alias checks cannot be waived by a numeric match.
Construct endpoints only from those checked central copies; verify all unperturbed factor/base/data/control words are unchanged, the requested word changed, and endpoints are detached.
Then independently check each full endpoint helper return, including its forward/loss/gradient operations, tensors, saved metadata and actual returned objective.
Bind the FD numerator, denominator, result and analytic coordinate to those already checked endpoint/central returns, with actual ordered-word endpoint checks.
A bare supplied loss, a fabricated small packet, re-running a different objective, or self-consistency against an unchecked central gradient cannot certify zero.
The later independent authority needs its own matrix/data/branch/public-record derivation; generic RN primitives may be reused read-only only after owner adoption.
No V3 query should execute implicit checks on import; strict CLI/query/check boundaries and full replacement-input validation remain future source obligations.
For arbitrary later factor states, edited initialization, other alpha or other raw domains, retain the complete primitive RN witness and claim NO zero FD budget.
Even though coordinate-wise real quadratics remain, later binary64 products can round; factorized algebraic rank<=r does not promise an exactly zero determinant of a rounded materialized matrix.

## 8. Honest 512-frame feasibility estimate, not a final source inventory

Possible grouping per adapter evaluation: 4 matrix-construction frames (BA products, partial sums, c scale, base addition); 3 frames per each of 8 samples (24).
Each sample's three groups retain products/prediction sums, errors/squares, then halves/sample sum; grouping never discards a primitive or its ordered operands.
Add 2 dataset reductions, 2 G_W groups, 2 G_A groups, 2 G_B groups, and at most 4 state/summary groups: provisional ceiling 40 frames/evaluation.
Factor contraction product/partial tensors have at most 8 entries; training e-phi contributions have 16. Use multiple small tensors, not giant flattened histories.
If the later owner adopts IV55's bound of at most 3 adapter updates, an envelope is: 3 base evaluations*32 + 2 base commits*6 + 4 adapter evaluations*40 + 3 adapter commits*6 + 24 global groups = 310.
Base evaluations are actual p0,p1,p2; adapter evaluations include the final diagnostic; commits record eta products/proposals and simultaneous old-state factor commits.
This envelope includes real base preparation and leaves margin below 512, but it is neither a signed loop/control choice nor a measured/final frame count.
Every actual scalar operation still needs inventory and retained intermediates; author recounts from adopted helpers before final UI, canonical reference or authority serialization.
Each independent V3 endpoint return has its own complete bounded record; do not concatenate every endpoint's steps into the app's single 512-frame timeline.
Platform bounds remain each axis<=64, each tensor<=4096 cells, trace<=512 frames; there is no global tensor-count cap to invent.

## 9. Later teaching/source obligations and concrete corrective questions

No IV56 app source precedes the actual IV55 source checkpoint and separately reviewed/adopted architecture; this document signs neither.
A later small lesson must explain frozen base versus trainable factors, every symbol/axis/transpose, the loss denominator, c scaling, zero initialization and simultaneous SGD.
Rank/scale controls must rebuild actual shapes/gradients/updates and reset the experiment explicitly; cosmetic rank labels or fictitious trajectories do not satisfy IV56.
Expose saved W0, A, B, BA, deltaW, W_eff, predictions, errors, both losses, both gradients, old/proposed/committed factors and truthful coordinate/work counts.
Inspection selects immutable stored operands; equations/tables/announcements and one live whole-root exercise consume that same current result.
Later display the complete actual canonical Python closure with explicit scalar arithmetic and comments; NumPy/scalar files and any independent generic dependency must be honestly inventoried.
No Python/reference/oracle/test/fixture source is authored in this preparation-only lane; no unexecuted check may be labeled passing.
Five later corrective questions, with the last two consuming actual current-root values where appropriate:
1. Which objects learn? A and B; W0 and alpha/r remain fixed. Feedback distinguishes stored base parameters from enabled trainables.
2. At r1, what are the shapes? A:[1,2], B:[2,1], BA:[2,2]; reversing BA is a different [1,1] object.
3. Does toy r1 save trainables? No: 1*(2+2)=4 versus 2*2=4; r2 has 8. Feedback keeps frozen-base storage visible.
4. At the initial live state, why does A stay still while B can move? G_A contains zero B; G_B contains nonzero identity-row A and current G_W.
5. Predict a live rank/alpha edit, or both-zero counterexample: alpha=r controls initial c, alpha=1 at r2 quarters the effective step relative to alpha=2; both factors zero stall.
Feedback must show the selected live operands and correct reasoning, including cases where no optimizer update is requested; do not hard-code default-only exercise answers.
Limits: tiny fixed ReLU rays, narrow regression rather than an LLM, no toy trainable saving, initialization-direction bias, finite-step scale confounding and no universal rank/quality or generalization claim.
Large analytical coordinate counts demonstrate possible dimensional savings only; no bytes, latency, quality, benchmark, alignment or safety inference follows.
Preserve actual prerequisite links and the next-chapter bridge; do not shrink the 15-Part/66-chapter task or replace five corrective exercises with prose.

## 10. Post-FIRST cross-check and bounded handoff

After the substantive FIRST save, read only A_OWNER_DERIVATION.md for the permitted IV55-anchor cross-check; no I paper, producer or A_FIRST_PREPARATION was read.
Agreement: H_train=5/16 I, recurrence 27/32, w1=5/32, w2=295/1024, w3=13085/32768, initial prepared loss and G_W all match.
R2S1 also agrees with IV55's full first fine-tuning matrix, as expected from A=I, B=0, c=1. No independent numerical anchor required correction.
Clarification to the early real-arithmetic identity: L_valid=L_train/2 is a mathematical grid identity; arbitrary RN runs must compute both means, not manufacture one by halving the other.
This is an independent preparation paper, not a completed static producer review, runtime acceptance, signed dispatch or permission to lift the hold.
Changed path (only): documentation/parts/p14/B_FIRST_PREPARATION.md.
No callers/tests/fixtures/config/exports are changed; no shared/protected source change is requested; IV55 architecture review remains separately in progress.
Skipped/deferred: all implementation, executable verification and final source-derived operation/frame counts; prospective exactness still requires adoption and actual whole-record binding.
Execution counts: runtime/heavy/validation 0; nested delegation/resuming/spawning/app-thread messaging 0; Git mutations 0.
NO-WRITE HANDOFF — STOP. This owned preparation is complete; all subsequent source changes belong to a separately dispatched owner lane.
