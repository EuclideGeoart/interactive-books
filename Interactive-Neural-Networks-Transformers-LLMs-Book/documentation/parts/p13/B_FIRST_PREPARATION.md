# IV52 independent mathematical paper — UNSIGNED PREPARATION

Status: pre-implementation independent derivation, not validation, acceptance, a signed specification, an oracle, or a fixture. IV52 source implementation remains gated on the IV51 local source checkpoint. No IV52 producer has been inspected or adopted. Baseline HEAD read: `6dcac29130260e377f862f606f2b326e8d4d1fa6`.

Exclusive write: this file. Old sources and Books I–III are read-only. No implementation, imports, discovery code, schema/model adoption, registration, tests, executable mathematics, numerical scratch, generated decimal results, fitted tolerances, browser work, Git mutation, or nested delegation is authorized here.

## Concrete corrections and risks first

- The denominator is the number of included, selected target rows, not the number of documents. A mean of per-document means is generally a different objective. An unselected document contributes neither rows nor denominator, although its raw inputs/masks still require validation under the proposed owner contract.
- A first Adam update is not SGD: after bias correction it divides each gradient by its absolute value plus epsilon. Eta zero preserves weights but does not generally preserve moments or counters. Unavailable all-masked input must not advance training state.
- Derived finite readout weights/logits must not pass back through old raw editor bounds. Inactive vocabulary columns must have literal zero gradients and zero moments, not silently disappear from the fifteen-coordinate record.
- Reusing fixed Y for the updated readout is valid only because Y does not depend on U/bias. This is a readout-only experiment. A real per-document isolated old forward is not an arbitrary packed-mask decoder, and changed weights invalidate a cache of readout-dependent evidence.
- Subsequent old-source inspection supports the owner alpha/d/r/A anchor: no correction to that formula. Correct the shorthand mechanism: the real FFN is [2,3] then [3,2] with a computed zero third unit, and position zero makes Q/K RoPE the identity; there is no additive position embedding. The FIRST section below remains the preserved conditional derivation.
- A feasible frame budget is not an actual loop bound. The future producer and exact grouping/reductions are absent; the below-512 claim must remain pending.
- The central-difference truncation constant can be bounded independently. Its evaluation-roundoff allowance R cannot be inferred from the observed discrepancy or from agreement between shared helpers.

## Authority and scope read before old source

Read the Book IV `AGENTS.md`, its required `documentation/SOL_ULTRA_MASTER_EXECUTION_ASSIGNMENT.md`, exact `documentation/dossier/CURRICULUM_PLAN.json` IV-52 entry, and owner `documentation/parts/p13/TRAINING_PREPARATION.md`. No additional AGENTS file was found on the documentation ancestry.

Exact curriculum: **IV-52 — Language-Model Training Steps and Batches**, Part p13, slug `language-model-training-steps-and-batches`; prerequisites IV-43, IV-51, IV-13. Objective: “Calculate token losses, reduced gradients and one optimizer update.” Flagship: “Trace a tiny model over a batch from logits to new parameters.” Boundary: “Loss masking/reduction and optimizer-state determinism explicit.” This note proposes mathematical obligations only; it does not adopt the owner's proposed raw28 API or future schema.

Affected scope is this paper alone. Future callers, fixtures, configuration, exports, registration and implementations are neither edited nor adopted. Human resource hold overrides general authoring/validation workflows. All calculations below are hand algebra with exact expressions.

## FIRST manual derivation — saved before old actual source inspection

This section is the preserved first derivation. Any subsequent source reconciliation is appended separately; conditional assumptions here are not retroactively presented as source observations.

### Fixed features and explicit shapes

Use feature-last row convention: for document j, X_j and Y_j have shape [T_j,2]; U has shape [2,5]; b has shape [5], broadcast across rows. There are ten U coordinates and five biases. The five vocabulary slots are not five active classes by default: the conditional anchor uses active ordered IDs (a,b,EOS), with slots 3 and 4 inactive. A full five-column representation must distinguish inactive padding from a competing softmax class.

One-byte documents a and b each become [content,EOS] and therefore have one input row, one EOS target, and position zero. Reconstruct the claimed frozen computation as follows, pending actual source confirmation: embeddings e_a=(1,0), e_b=(0,1); position-zero addition is zero; layer normalization uses population variance and epsilon one; a single causal row with identity value/output projections has attention weight one; the positionwise FFN is identity -> ReLU -> identity with zero biases.

Let alpha=1/sqrt(5). Normalizing (1,0) subtracts mean 1/2 and divides by sqrt(1+1/4), giving (alpha,-alpha). A singleton attention residual therefore gives H_a=(1+alpha,-alpha). Its mean is 1/2 and centered coordinates are (d,-d), where d=1/2+alpha. The second normalization gives (r,-r), with r=d/sqrt(1+d^2). ReLU retains (r,0); the FFN residual gives Y_a=(A,-alpha), A=1+alpha+r. Swapping coordinates throughout gives Y_b=(-alpha,A). This derivation needs the actual stated projections, FFN, normalization and position convention; epsilon one alone is insufficient.

Conditional default readout U=[[1,0,0,0,0],[0,1,0,0,0]], b=(0,0,0,0,0) gives active logits (A,-alpha,0) and (-alpha,A,0). The tensor product uses feature index 0 before 1, then adds bias: z_jtc=(Y_jt0 U_0c + Y_jt1 U_1c)+b_c. This arithmetic association matters for a future binary64 trace.

Put Z=exp(A)+exp(-alpha)+1, p=exp(A)/Z, q=exp(-alpha)/Z, s=1/Z. Active probabilities are (p,q,s) and (q,p,s). Both target EOS, so each exact-real NLL and their masked mean (if included) is ln Z. These formulas are not claimed IEEE outputs. Stable implementation NLL must be derived from logsumexp/log probabilities, not from a probability floor that changes the objective.

### Masked objective, rows and reduction order

Let J={A} for selected batch size one and J={A,B} for size two. For real positions t=0..T_j-1 and binary loss masks m_jt, N=sum over selected j then ascending t of m_jt. Mask slots outside a document's real positions are validated input slots, not additional target rows. N=0 is unavailable before neural work; no mean zero or perplexity one is defined. A fully loss-masked selected document with N>0 elsewhere still must retain its promised row evidence; it contributes zero gradient.

For N>0, L=(sum selected j then ascending t of m_jt ell_jt)/N, ell_jt=logsumexp(active z_jt)-z_jt,target. The mask is a loss mask, not an attention permission mask. For active c,

  delta_jtc = m_jt (P_jtc - 1[c=target_jt]) / N.

Inactive c has delta_jtc=0 exactly. Mask-zero rows have delta=0 exactly for every class. Explicit proposed scalar reduction order: count N first; form each masked loss in A position order then B position order and left-add from zero; divide the final loss sum once by N. Form each delta as subtraction, mask multiplication, then division by N. For each parameter start at zero and left-add row contributions in the same document/position order. This is a proposed reviewable operation order, not an adopted unseen implementation.

The shape identities are delta_j:[T_j,5], grad U=sum_j Y_j^T delta_j:[2,5], grad b=sum_j 1^T delta_j:[5]. Scalar entries are grad U_dc=sum selected rows Y_jtd delta_jtc and grad b_c=sum selected rows delta_jtc. Multiplications use saved old features and old probabilities. Update all fifteen coordinates from these same old gradients, simultaneously. No backward path into Y, embeddings, attention or FFN is claimed.

For default batch two, all actual masks one, N=2, the complete fifteen-coordinate gradient is:

| Coordinate | Exact-real gradient |
| --- | --- |
| U00 | (A p - alpha q)/2 |
| U01 | (A q - alpha p)/2 |
| U02 | (A-alpha)(s-1)/2 |
| U03 | 0 |
| U04 | 0 |
| U10 | (A q - alpha p)/2 |
| U11 | (A p - alpha q)/2 |
| U12 | (A-alpha)(s-1)/2 |
| U13 | 0 |
| U14 | 0 |
| b0 | (p+q)/2 |
| b1 | (p+q)/2 |
| b2 | s-1 |
| b3 | 0 |
| b4 | 0 |

For selected batch one (A only, m_A0=1), N=1: grad U row0 is (A p,A q,A(s-1),0,0); row1 is (-alpha p,-alpha q,-alpha(s-1),0,0); grad b=(p,q,s-1,0,0). Including B with its actual mask zero yields exactly this objective/gradient in exact arithmetic, while retaining B's promised evidence. Selecting A with A fully masked is unavailable even if inactive B has an enabled mask.

For unequal row counts take A="a" and B="ab", all real target masks one. Let document mean losses be mu_A=ell_A0, mu_B=(ell_B0+ell_B1)/2. Batch two has L=(mu_A+2 mu_B)/3, not (mu_A+mu_B)/2; their difference is (mu_B-mu_A)/6. Batch one has L=mu_A. The gradients have the same token weighting. Equal default lengths conceal this bug, so the default anchor alone cannot establish reduction correctness. A selected document with zero included rows has no per-document mean to average.

### True first optimizer step and state

Use theta in row-major U order U00..U04,U10..U14, then b0..b4; let the above full vector be G. At the proposed default eta=1/10, true SGD is theta_new=theta-G/10; in particular U00_new=1-(A p-alpha q)/20, U01_new=-(A q-alpha p)/20, U02_new=-(A-alpha)(s-1)/20, and b2_new=(1-s)/10. Apply the identical vector formula to every table entry; all inactive coordinates retain their old values. Unused Adam m/v stay zero, Adam counter stays zero, and a separate global completed-update counter increments once. These counter meanings must be explicit in any future record.

For first Adam step from m=v=0,t=0, each coordinate independently has m_new=(1-beta1)G, v_new=(1-beta2)G^2, t_new=1. With beta1,beta2 in [0,1), exact-real bias correction gives m_hat=G, v_hat=G^2, so

  theta_new = theta - eta G/(abs(G)+epsilon).

Epsilon is outside sqrt. Thus for proposed default beta1=9/10, beta2=999/1000, moments are G/10 and G^2/1000; each default parameter update is theta-G/[10(abs(G)+epsilon)]. Binary64 source must still expose the actual moment, power, correction, sqrt and division order rather than silently substitute the algebraically simplified formula. Inactive G=0 gives m=v=0 and no weight change, but the Adam step counter is still one for an available step. Old nonzero moments would invalidate this first-step simplification.

Eta=0: SGD weights and zero unused moments are unchanged but the global completed-update count advances; Adam weights are unchanged while moments and Adam/global counters advance. With finite gradients epsilon>0 the denominator is positive; check intermediate finiteness before publishing a new state. All-masked unavailability is not a completed update. Changing optimizer or resuming later must not silently reinterpret an Adam counter as the total update count.

### Exact admissible nonmonotonic-loss counterexample obligation

Here is a constructive exact-real counterexample using the conditional Y_a above, no generated decimals. Select A="a", B="aa", batch two, masks m_A0=m_B0=1 and m_B1=0. The two included rows both have the same position-zero feature y=Y_a, but targets EOS and a respectively. The second B row is evaluated as promised and has zero loss gradient. Let all U=0, active biases (a,b,EOS)=(1,-4,-1), inactive biases zero, eta=1, SGD. These initial values are inside proposed raw bounds; the raw extra mask slots still validate. Both documents have active class set (a,b,EOS), regardless of the chosen merge count zero.

Write C=1+||y||^2=1+A^2+alpha^2 and e=exp(1). At either included row the old logits are (1,-4,-1). Let P be their softmax and D=P_a-P_EOS. The target frequency is f=(1/2,0,1/2). Summed mean gradients are grad U_dc=y_d(P_c-f_c), grad b_c=P_c-f_c. Therefore the updated logits at both included rows are z'_c=z_c-C(P_c-f_c).

After subtracting their a/EOS midpoint, the updated logits are (x',w',-x') with x'=1-CD/2 and w'=-4-3C P_b/2. The old and new objectives are L=ln(2 cosh(1)+e^(-4)) and L'=ln(2 cosh(x')+exp(w')).

Exact lower bounds: alpha>4/9, hence d>17/18, r>2/3, A>19/9, and C>2291/405>11/2. Also e>65/24>27/10 implies e^3(e^2-7)>3, which is exactly sufficient for D=(e-e^(-1))/(e+e^(-1)+e^(-4))>3/4. Consequently x'<-17/16. Since sinh(1)>1, 2 cosh(17/16)-2 cosh(1)>1/8, while e^(-4)<1/16. Thus 2 cosh(x')>2 cosh(1)+e^(-4), and already this lower bound yields L'>L. No numeric evaluation or post-update old decoder call is required for the proof. This is a candidate future actual-model case conditional on the source feature check, not an executed test. Do not promise monotonic loss for every valid eta or Adam setting.

### Smooth readout-only gradient-check bounds

Hold documents, tokenization, active class IDs, attention/loss masks and Y fixed. Vary exactly one finite real readout coordinate x. For a U coordinate let a_i=Y_i,d; for bias a_i=1. Each included NLL is logsumexp with just one active class logit affine in x, minus an affine target term. Thus ell_i'''(x)=a_i^3 P_i,c(1-P_i,c)(1-2P_i,c). The target term contributes no third derivative. Inactive coordinates give an identically constant objective and zero derivative.

For all real x, |P(1-P)(1-2P)|<=1/4, hence |L'''|<=sum_i (m_i/N)|a_i|^3/4. This is conservative; no equality at 1/4 is asserted. For the one-byte defaults, 0<alpha<1/2, 0<r<1, so 0<A<5/2<3 and every |Y|<3. A fixed independent safe choice is M3=27/4 for U and M3=1/4 for bias, on the entire perturbation interval. Neither bound should be generalized to two-byte examples without a separate feature bound.

For ideal exact derivative L'(x), exact central difference has truncation error <=h^2 M3/6 by Taylor with remainders, provided h>0 and smoothness holds on [x-h,x+h]. If actual loss evaluations at both endpoints each have an independent absolute bound R, their propagated error is <=R/h. Using a deliberately looser allocation <=2R/h is sound, giving

  |reported_central_difference - L'(x)| <= h^2 M3/6 + 2R/h,

only when the arithmetic of endpoint representation, subtraction and division is also covered by that allocation (or separately added). Comparing against a computed analytic gradient needs its own rounding allowance. Specify representable steps/endpoints; x+h=x invalidates the intended denominator argument. Declare h, M3 and an independently justified R before looking at differences. IEEE rounding and Math.exp/log/log1p/sqrt assumptions cannot be replaced by an observed epsilon. A conservative M3 is not itself a binary64 accuracy certificate. No differentiation through tokenizer switches, argmax, mask changes, optimizer steps or ReLU crossings is part of this smooth fixed-feature check. The mathematical extension can go beyond raw editor bounds; it is not another raw input validation pass.

### Resource feasibility, pending actual loops

Review the supplied old-forward count F(T,V)=T^2+43T+3TV+4: F(2,5)=4+86+30+4=124, so two old full forward traces cost 248. The proposed two short old BPE traces cost at most 70; two explicit EOS appends add 2. A recomputed readout has V affine rows plus 2V+3 distribution steps per target row, namely 3V+3, at most 18 per row and 72 for four rows. This is actual readout/softmax/loss recomputation on saved Y, not another old full decoder forward.

If four row-gradient frames, fifteen whole parameter-contraction frames and fifteen whole update frames each retain their full operands/reduction evidence, the partial budget is 70+2+248+72+4+15+15=426. Count, loss reductions, state counters, summaries and any other frames have 85 available slots while keeping the total strictly below 512. This demonstrates feasibility only. Exact new loops, available/unavailable branches, selected batch one/two, byte/token lengths, record framing and tensor axes still require an actual source bound; do not claim 426 is the final count or omit old frames to fit a cap. Readout loss/distribution evidence must not be double-counted or silently dropped.

## Source reconciliation — not yet performed at first save

FIRST manual derivation above was written before inspecting old actual `src/parts/p10/model/tiny.ts`, `src/parts/p11/model/choice.ts`, or any p07 FFN/head source. The next bounded action is read-only inspection of those old sources, then append concrete reconciliation here. No new IV52 source will be sought, created, imported or executed.

## Subsequent bounded old-source reconciliation

Scope/status: **SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED** for this bounded paper inspection only. IV52 remains **UNSIGNED PREPARATION**. Read only the specified old actual `p10/model/tiny.ts`, `p11/model/choice.ts`, and their needed `p07/model/components.ts`, `p07/model/ffn.ts`, `p06/model/heads.ts`. Heads are actually located in p06, as imported by tiny; no new IV52 producer or oracle was read. Imported platform numerics/trace and p09 tokenizer implementations were not expanded. No old source was edited.

### Formula verdict and mechanisms corrected

**The owner's alpha=1/sqrt(5), d=1/2+alpha, r=d/sqrt(1+d^2), A=1+alpha+r formula is correct for the exact-real frozen default one-byte forwards.** The earlier table of all fifteen derivatives follows for the default active classes and EOS targets. This is algebra and source inspection, not a computed binary64 comparison.

In [tiny.ts](../../../src/parts/p10/model/tiny.ts), `TINY_NUMERIC_DEFAULTS` and `ALL_IDS` establish the stated embeddings/readout/bias and compact slot order `[97,98,512,256,257]` (a,b,EOS,ab,abab). `V=3+merges` selects the prefix; observing only a does not remove active b. Public ID512 is not an array offset. The source stores a real old forward's X/LN1/R1/LN2/Y as [1,T,2] with axes [B,T,D], B=1; this paper's [T,2] is its explicitly squeezed row notation, not the old tensor schema. A two-document batch here means two isolated B=1 calls, not an adopted B=2 packed representation.

[featureNorm](../../../src/parts/p07/model/components.ts) forms (x0+x1)/2, subtracts that mean separately, squares each centered coordinate, adds, divides by two, adds epsilon inside sqrt, divides each centered feature, multiplies gamma, then adds beta. Tiny explicitly supplies gamma=(1,1), beta=(0,0), epsilon=1 for both normalizations. This establishes the population variance and the alpha/d/r expressions, with no hidden final normalization after Y.

Tiny supplies identity Q/K/V and WO at H=1,Dk=Dv=2 to [heads.ts](../../../src/parts/p06/model/heads.ts). The actual shapes are WQ=WK=WV=[2,2], Q/K/V concatenations [1,T,2], split [1,T,1,2], permuted head arrays [1,1,T,2], scores/allowed/probabilities [1,1,T,T], and OHeads [1,1,T,2]. Concatenation yields [1,T,2] followed by WO [2,2]. Scores sum feature products in order 0 then 1 and divide by sqrt(2); head mixing left-adds key products from zero in ascending key order, including zero products for forbidden keys. WO similarly left-adds joined-feature products from zero. Mode1 permits key<=query only. The visible call uses the existing stableSoftmax contract; its imported implementation was not independently expanded here.

There is **no additive position embedding** in this old kernel. Tiny rotates Q/K at angle t with its single pair frequency one, while leaving V unchanged. At t=0, exact sin(0)=0 and cos(0)=1 make that rotation the identity. A singleton row has one allowed key, so its attention output is its normalized V, and the first residual is the original embedding plus that value. The same first-position feature is retained when another token follows in the same document because future keys are forbidden. This supports the counterexample's duplicate included features; per-document position restart is essential.

The actual [feedForward](../../../src/parts/p07/model/ffn.ts) call receives the tiny-local overrides, **not** standalone FFN_DEFAULTS. It uses W1=[[1,0,0],[0,1,0]]:[2,3], b1=(0,0,0), and W2=[[1,0],[0,1],[0,0]]:[3,2], b2=(0,0). The hidden preactivation and ReLU tensors are [1,T,3]; the third coordinate is actually calculated as zero and retained. Thus on LN2=(r,-r), hidden=(r,0,0), output=(r,0); swapping coordinates gives hidden=(0,r,0), output=(0,r). The first derivation's “identity -> ReLU -> identity” was only an effective two-feature shorthand. It is not an adequate description of the actual matrix shapes or frame count. The zero hidden unit is irrelevant to a derivative with respect to U/bias because no backward path through the fixed FFN is taken.

FFN hidden affine coordinates compute two products, their sum, then bias; all three hidden affines are visited before all three ReLUs, then two outputs. Each output starts at zero and multiplies/accumulates hidden coordinates 0,1,2 before adding bias. Residual additions require identical named shapes. Readout then computes each active class in compact order, product0=y0*u0, product1=y1*u1, sum=product0+product1, logit=sum+bias. These details reconcile the actual operation order without asserting that a real-number simplification reproduces every binary64 bit.

### Distribution, NLL and raw-versus-derived domains

Both old distribution bodies use active max, then shifted exp terms in compact class order, left-add denominator from zero, logS=ln(denominator), LSE=max+logS, then term/denominator probabilities. In [choice.ts](../../../src/parts/p11/model/choice.ts), `directDistribution` emits 2V+3 frames and deliberately has no raw [-40,40] editor clamp. It validates dense ordinary arrays of 3..5 entries, finite logits/IDs, equal lengths and the exact declared class prefix. That is a suitable existing **finite derived distribution** contract to review for future adoption; this paper adopts no caller or new producer.

Future actual NLL should compute gap=finite(max-z_target) then ell=finite(gap+logS), preserving the old factored max-minus-target convention explained in tiny's trace. Merely computing a saved rounded LSE and subtracting z_target can lose information. This corrects the first derivation's generic logsumexp notation at the source-operation level, not its exact-real mathematics. No clipping probability before log is permissible. An underflowed non-target probability can be zero; an underflowed target probability must not force a clipped or infinite NLL if the factored finite expression is available.

`forwardTiny` calls `tinyParameters` at entry on **every** call; it is not a finite-only derived-weights kernel. It requires all raw default fields, finite values and initial U/embedding bounds [-2,2], bias bounds [-4,4], including inactive slots. `choiceState` similarly enforces raw logit bounds. Therefore neither raw entry point may be reused on post-optimizer weights/logits simply because those are finite. Run the two starting full forwards only with validated starting parameters, then compute the genuine updated affine readout from their saved fixed Y, followed by the finite derived distribution and factored NLL. Check derived intermediate products/sums/updates for finiteness without clipping or reapplying initial bounds. Never edit old raw validators to make this training experiment fit.

The source dependency graph confirms Y is formed exclusively from embeddings, normalization, Q/K/V/RoPE, attention, FFN and residuals before U/bias enter `distribution`. Therefore fixed Y is independent of all fifteen trainable readout coordinates for any allowed document, not just the default. The updated readout on that Y is an actual new objective evaluation; it is not a fabricated loss curve and not a new full decoder call. General parameter-dependent KV/readout caches must not be carried across updates without a separately proven dependency boundary.

### Actual old frame formula checked by inspection

For B=H=1,Dk=Dv=2, the old tiny loops emit these frames; tensor creation itself does not call trace.add:

| Old operation | Frames |
| --- | --- |
| Gather observed input | T |
| First normalization: statistics + two features | 3T |
| Head projection setup + three reshapes | 4 |
| Q/K/V two-coordinate projections + head permutations | 12T |
| Q/K RoPE | 2T |
| Attention scores | T^2 |
| Key softmax rows + two-coordinate value mixing | 3T |
| Head concatenation + WO output | 4T |
| First residual | 2T |
| Second normalization | 3T |
| Three FFN affines + three ReLUs + two outputs | 8T |
| Second residual | 2T |
| Readout + active class distribution | 3TV+3T |

The total is exactly T^2+43T+3TV+4 for the inspected old source trace-add loops, so two F(2,5) contributions really total 248. The source-local trace guard allows at most 512 frames. The paper's requested strictly-below-512 target leaves the earlier 426+C accounting valid for C<=85. The <=70 two-BPE premise is supplied by the assignment/owner and was not independently rederived from tokenizer source in this restricted inspection. Explicit EOS appends must actually be counted once each. The <=72 updated-readout count includes distributions, not newly introduced per-row NLL frames; any such frames belong in C. This prevents an unnoticed loss-frame omission.

Grouping does not authorize discarding arithmetic evidence: each row-gradient frame needs all active probabilities, targets, masks, N and deltas; each parameter-contraction frame needs every product and its running sum; each update frame needs all old/new moments, bias corrections, denominator, gradient and parameter operands appropriate to that optimizer. All inactive coordinates still appear. Existing old tensors have small axes (T<=2, classes<=5, hidden width3); the eventual grouped tensors must separately obey the 64-per-axis constraint. New prefixing, counts, summaries, losses and unavailable branches can change the final frame count. **No exact new-loop bound exists yet; pending final source.**

## Brief helper, provenance and trust-domain risks for IV52/53

1. **Tokenization and isolation:** future IV52 should use the actually accepted IV51 EOS-off helper once per document and append exactly one explicit EOS, retaining its returned IDs/evidence and tokenizer identity. Do not retokenize, remap public IDs by a fabricated default lookup, or substitute a packing grid for the triangular-only old decoder. Both authored raw strings and all inactive raw numeric/mask fields still validate under the owner-proposed order before any selected-only work. This note did not inspect or accept IV51's still-finishing helper/API.
2. **Trace identity and evidence:** old `componentTrace` collects a flat steps array and an outputs object keyed by id+output-name; both isolated forwards otherwise reuse IDs such as input_0. Any future composition needs document/phase namespacing for every frame/output and tensor provenance, or explicit separated records. Concatenating duplicate IDs into one outputs map can overwrite evidence. Prefix arguments alone are not proof of uniqueness. Display, reductions, gradients and updated loss must refer to the same saved old/updated phase; do not confuse independent expected expressions with actual generated values. Imported snapshot/numerics internals were not inspected here, so their runtime detachment/validation remains outside this paper.
3. **Independence:** the manual anchor and counterexample above precede old-source inspection; they are exact-real analytical obligations, not generated expected floats. A future oracle that calls the same forward/distribution helper on both sides is not independent evidence. A finite-difference check must freeze the actual saved Y and class/mask selection; a comparison to exact-real alpha/d/r/A additionally needs a feature-roundoff budget. The predeclared |Y|<3 premise must be justified for the actual stored features before applying M3=27/4. R, h, analytic-gradient rounding and actual libm assumptions remain unresolved until independently specified; no discrepancy has been calculated.
4. **Derived trust boundary:** externally supplied raw controls and restored state are untrusted; internal optimizer products are derived but still need finite/intermediate/state checks. Do not run the raw initial bound checker on restored finite trained weights, trust unvalidated arbitrary arrays because they resemble a helper result, or accept user-supplied Y/logits as trusted decoder evidence. Reject malformed state before neural work; publish a completed state only after all required finite calculations succeed. Do not partially mutate moments/weights if a later coordinate fails.
5. **IV53 resumption:** future lossless state needs all fifteen weights/biases, optimizer kind/configuration, Adam m/v and its own step count, separate completed-update count, dataset/masks and tokenizer/fixed-model revision identity, and any actual seeded RNG plus shuffled iterator order/cursor/epoch. Missing/extra/wrong-identity fields must not be repaired by defaults. Structural validity, finite moments and nonnegative v, integer counters and iterator consistency require explicit validation. Recompute trusted fixed features from data and frozen configuration rather than accepting serialized cached Y. Compare continuous/resumed paths under the same deterministic implementation; do not promise cross-backend bit equality. Eta0/zero-gradient examples may show no visible weight/loss difference even when state differs; do not force a reset-state divergence. No checkpoint schema is adopted here.

## Bounded handoff — NO-WRITE HANDOFF STOP

Only `documentation/parts/p13/B_FIRST_PREPARATION.md` was authored. FIRST manual derivation was durably saved before all five old actual source reads; the later section explicitly reconciles its shorthand. The owner formula is supported, all fifteen default gradients are stated, unequal-token masked means and first SGD/Adam/state semantics are derived, and a bounded exact SGD loss-increase example is proved. Fixed-feature third-derivative/central-difference obligations and the inspected old frame formula are recorded with their actual limits.

No IV52 implementation, signed packet, schema/model adoption, imports/discovery code, test/oracle/fixture source, executable numerical scratch, Python/NumPy, generated decimal result, fitted tolerance, compiler/typecheck/build/install/server/browser/Playwright/screenshot/a11y/offline/benchmark/profile/training, Git mutation, push/merge/deploy/release, messages to other tasks, or nested agents occurred. Nested agents: **0**. No waiting for IV52 source. IV51 checkpoint and later owner authorization still control implementation; future loops and numerical/runtime validation remain pending. Parent should close this reviewer before any ownership transfer. **NO-WRITE HANDOFF STOP.**
