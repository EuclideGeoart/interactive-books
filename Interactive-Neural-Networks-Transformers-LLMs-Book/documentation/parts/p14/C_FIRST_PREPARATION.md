# IV-57 independent FIRST mathematical preparation

**UNSIGNED — MATHEMATICAL PREPARATION ONLY — NO APPLICATION IMPLEMENTATION CLEARANCE.**

2026-10-22. Exclusive write ownership: `documentation/parts/p14/C_FIRST_PREPARATION.md`. Absolute Book root: `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book`; sole designated locked worktree/branch: `book-iv-development`, `feature/book-iv-implementation` (designation supplied by the lead; no Git inspection performed here). The active source gate remains IV-56 owner review, with accepted context **55/66 chapters, 275 exercises, 13/15 whole Parts**. This paper changes no count. No IV-57 application source is authorized before the IV-56 checkpoint and owner signature.

## Independence and governing text

This initial body was derived manually from the lead's mathematical definition BEFORE opening `C_SPEC_PROPOSAL.md` or any future IV-57 producer. FIRST means an actual independent text save, not an unsaved outline followed by reading the proposed solution. A later, separately marked reconciliation may follow; it must preserve the provenance of this first derivation.

Read: applicable Book-root `AGENTS.md` (no deeper AGENTS found), `documentation/SOL_ULTRA_MASTER_EXECUTION_ASSIGNMENT.md`, exact IV-57 row in `documentation/dossier/CURRICULUM_PLAN.json` and its review table, and VII.1 mapping in `documentation/dossier/PREREQUISITES_VERIFIED.json`. The human's resource hold and the lead's narrower paper-only assignment take precedence over the directive's historical execution/delegation/Git workflow.

Exact curriculum identity:

- **IV-57 — Preference Data and Optimization Objectives**; slug `preference-data-and-optimization-objectives`; Part p14.
- Direct prerequisites, in order: **IV-55, VII.1**. IV-56 is an execution gate here, not an invented curricular prerequisite.
- Objective: “Define scored/ranked pairs and a transparent preference loss.” Flagship: “Evaluate a pairwise logistic objective with editable log-probabilities.”
- Boundary: preference optimization establishes neither objective truth nor safety.
- IV-55 identity: `pretraining-fine-tuning-and-transfer`. VII.1: **Logarithms and log probabilities in computation**, mapped to `https://interactive-math-foundations.pages.dev/chapters/log-probabilities/`. This is a read of the stored mapping, not a new network verification.

Scope: this paper alone. No application, canonical, authority, oracle, fixture, test, data, registry, exercise, shared, old-kernel, earlier-book or ledger writes. No architecture signature, source freeze, runtime acceptance or clearance is given.

## 1. What this example means

A preference pair contains two possible responses and a label telling us which one was preferred in this example. A log-probability is the natural logarithm of a probability: exponentiating it recovers the original probability. A policy is the distribution whose relative scores we inspect; a reference is a separate distribution used as a fixed comparison. Here both are represented by editable numbers, not by an executing language model.

One possible fixed, entirely author-written benign pair is: prompt “Suggest a short break”; response A “Stretch your arms for a moment”; response B “Look away from your screen for a moment.” Both are innocuous suggestions. The responses and starting log-probabilities are authored demonstration material. The label is an editable pedagogical choice, not a reported human-study finding. Neither response is declared objectively better, safer, model-generated or experimentally validated. The owner may choose an equivalently disclosed fixed benign pair before implementation.

We compare how strongly the policy favors the labeled response against how strongly the reference already favors it. The objective penalizes an unfavorable relative comparison. Moving sliders evaluates that objective. It does not run training, fit a complete distribution, establish truth, or certify safe behavior. No SGD, optimizer state, framework comparison or parameter update is necessary for this flagship.

## 2. Six raw inputs and validation precedence

Conceptual raw order is exactly:

| Position | Raw name | Meaning | Actual numeric domain | Default |
|---|---|---|---|---|
| 0 | policyA | policy log-probability of response A | finite binary64 number in [-8,-1] | -2 |
| 1 | policyB | policy log-probability of response B | finite binary64 number in [-8,-1] | -2 |
| 2 | referenceA | reference log-probability of A | finite binary64 number in [-8,-1] | -2 |
| 3 | referenceB | reference log-probability of B | finite binary64 number in [-8,-1] | -2 |
| 4 | preferred | 0 selects A, 1 selects B | actual numeric 0 or 1 | 0 |
| 5 | beta | nonnegative comparison scale | finite binary64 number in [0,2], including -0 | 1 |

The six entries have different meanings despite occupying one conceptual length-six input vector. All are dimensionless scalars; a log-probability is expressed in natural-log units. Beta is dimensionless; loss is dimensionless (nats). A label is a discrete selector, not a differentiable coordinate.

Required error precedence: (1) exact own-data structure, (2) actual-number/finite checks for ALL SIX, (3) domain checks. A missing/extra own property, inherited replacement, or accessor is not an admissible own data field. Do not read a getter to decide whether its result is acceptable. Exact own keys include any extra symbol keys; property enumeration order need not be mistaken for the conceptual numeric order. Do not impose an additional prototype restriction without owner adoption.

After structural admission, collect/check the six actual primitive numeric values in the declared order, with no string/boolean/null/boxed-number coercion. All six must clear the finite stage before any bounded-domain verdict. Thus an out-of-range policyA plus nonfinite beta is a finite-stage failure, not a policyA-domain failure. NaN, infinities, booleans, strings and sparse/missing values do not become valid through conversion. Numeric 0/1 excludes true/false and fractional labels. Under ordinary numeric equality, preferred=-0 denotes label 0; any stricter signed-label rule would need explicit owner adoption. Beta=-0 is expressly valid and its raw word must not be silently discarded.

This is a mathematical precedence requirement, not a proposal for exception names or concrete object APIs. Final error names and raw-carrier representation await the owner's signed specification and actual helper inventory.

## 3. Symbols, scalar computation and shapes

Write a=policyA, b=policyB, c=referenceA, d=referenceB, y=preferred, and s=1-2y. Thus s=+1 for A preferred and s=-1 for B preferred. The following s notation proves identities; it does not replace explicit chosen/rejected selection in an implementation.

Select chosenPolicy/rejectedPolicy and chosenRef/rejectedRef using y. Then, in mathematical dependency order:

1. dPolicy = chosenPolicy - rejectedPolicy = s(a-b).
2. dRef = chosenRef - rejectedRef = s(c-d).
3. delta = dPolicy - dRef = s[(a-b)-(c-d)].
4. margin m = beta * delta.
5. t = exp(-abs(m)); denom D = 1+t.
6. If m>=0: p=1/D and q=t/D. If m<0: p=t/D and q=1/D.
7. L = max(0,-m) + log1p(t).

Every object in these equations is scalar, conceptual shape []. There is one preference example, not a batch or token axis. If later inspector conventions wrap scalars as [1], that is a declared representation choice, not a new mathematical dimension. Two response values have conceptual shape [2], response order [A,B]. The four original log-probabilities have conceptual shape [2,2] only if explicitly labeled model axis [policy,reference] and response axis [A,B]. No matrix multiplication, broadcasting, softmax, renormalization or hidden batch average belongs here.

The ordered mathematical list above is NOT an asserted inventory of future helper nodes, tensor IDs, trace stages, aliases or serialized fields. Those require a FIRST inventory of the actual future helper, followed by owner adoption and whole-record binding. This paper does not guess them.

A sigmoid maps a real margin to a number between zero and one. Here p=sigmoid(m), q=sigmoid(-m). They express the pairwise logistic objective, not the policy's original probability of either response. The identity L=-log(p) is mathematical explanation, not the prescribed numerical evaluation. Use the stated softplus expression and one stable exp, reused by both sigmoids and the loss. Never compute q as 1-p, or introduce exp(m), exp(-m) and separate redundant stable-exp calls. The four raw-probability exponentials below are additional, separately justified operations; “one stable exp” does not mean one total exp call.

## 4. Why the ranges and probability displays are honest

Each chosen-minus-rejected log difference lies in [-7,7]. Consequently delta is in [-14,14], m in [-28,28], t in [exp(-28),1], and D in [1+exp(-28),2]. In real arithmetic p,q are strictly between 0 and 1, p+q=1, and L is strictly positive:

`log1p(exp(-28)) <= L <= 28 + log1p(exp(-28))`.

All intermediate quantities are finite. This bounded stable exponential neither overflows nor underflows. Extremely small admitted beta values can nevertheless cause a binary64 multiplication to underflow or round a margin/gradient to signed zero; do not extrapolate the stable-exp range into a claim that every arithmetic node is exact or every computed gradient is nonzero.

Separately compute all four raw probabilities PA=exp(a), PB=exp(b), RA=exp(c), RB=exp(d), then SP=PA+PB, SR=RA+RB, RP=1-SP, RR=1-SR, in that dependency order. Their exact domains are:

- Each raw response probability lies in [exp(-8),exp(-1)].
- Each pair sum lies in [2 exp(-8),2 exp(-1)].
- Each remaining mass lies in [1-2 exp(-1),1-2 exp(-8)], strictly between zero and one. For example exp(1)>2 from its series, so 2/exp(1)<1.

Thus there exists positive mass for responses other than A and B. This demonstrates compatibility with some complete distribution, without specifying all its other events. The independent sliders are not a complete policy, and their probabilities must NOT be divided by the two-event sum. Doing so would display conditional probabilities within the pair and erase the meaning of remaining mass. In real arithmetic SP+RP=SR+RR=1; binary64 displayed sums require their actual RN record, not an automatic word-exact normalization claim.

A common additive shift to a and b preserves dPolicy and the loss if the shifted inputs remain in range; it changes the two raw probabilities and their remaining mass. That is a useful distinction between relative preference scores and probability mass.

## 5. Derive all formal gradients; keep freezing explicit

The smooth real loss is L(m)=log(1+exp(-m)). Differentiating gives L'(m)=-1/(1+exp(m))=-q. Although the stable implementation uses abs and max, the composed mathematical function is smooth at m=0; there is no ReLU-like loss kink there. Do not mechanically differentiate the separate branch operations and invent a nondifferentiable center.

The margin derivatives are `(s beta, -s beta, -s beta, s beta, delta)` with respect to `(a,b,c,d,beta)`. The chain rule therefore gives:

| Coordinate | Formal partial derivative |
|---|---|
| policyA | -s beta q |
| policyB | +s beta q |
| referenceA | +s beta q |
| referenceB | -s beta q |
| beta | -delta q |
| preferred | no derivative; discrete selection |

Here a gradient is the local sensitivity of a scalar loss to a numeric input, with every other input held fixed. In chosen/rejected order, policy gradients are (-beta q,+beta q), reference gradients (+beta q,-beta q). The sum within each model's two formal log-probability derivatives is zero in real arithmetic. These are derivatives with respect to independently editable log-probability coordinates; they are not already derivatives with respect to a network's normalized logits or parameters.

Reference and beta are FIXED within this objective's putative optimization. Their formal sensitivities still exist and can be taught; their effective optimizer selectors are zero. The policy selectors are one, but no update is run. A proposed explanatory mask on the five differentiable coordinates is (1,1,0,0,0); raw preferred remains a discrete selector rather than a sixth trainable coordinate. Do not confuse a frozen effective zero with a zero formal derivative, and do not silently omit the reference/beta sensitivities. Concrete mask/tensor names remain unspecified here.

Because 0<q<1 and 0<=beta<=2, formal policy/reference derivative magnitudes are at most 2; |dL/dbeta|<=14. Stable q must be reused directly; subtracting p from one would lose small positive q near a favorable margin. Different multiplication/sign placements can produce different signed-zero words or RN results. Actual future source order must be inventoried, not presumed algebraically interchangeable for bit-level validation.

For additional checks, L''(m)=pq>0 and L'''(m)=pq(1-2p). Writing z=2p-1 gives |pq(1-2p)|=|z|(1-z^2)/4, maximized at |z|=1/sqrt(3), hence |L'''(m)|<=1/(6 sqrt(3)). These facts will bound general centered differences, but symmetry below gives a stronger result at the default.

## 6. Complete hand cases

### Case A: all four log-probabilities -2, label A, beta=1

Chosen and rejected policy scores are both -2; reference scores are also both -2. Therefore dPolicy=(-2)-(-2)=0, dRef=0, delta=0-0=0, m=1*0=0. Then t=exp(0)=1, D=2, p=q=1/2, and L=log1p(1)=ln(2). This is an exact real expression, not a claimed native ln(2) word.

All four raw response probabilities are exp(-2). Each two-response sum is 2 exp(-2) and each remaining mass is 1-2 exp(-2). The default does not assign probability 1/2 to response A: the pairwise logistic score is 1/2, while the authored raw policy probability is exp(-2).

Formal derivatives in (a,b,c,d,beta) order are (-1/2,+1/2,+1/2,-1/2,0). Effective frozen reference/beta components are zero. No next parameter state is computed.

### Case B: policyA=-1, policyB=-2, referenceA=referenceB=-2, label A, beta=1

The policy difference is (-1)-(-2)=1, the reference difference is zero, delta=1, and m=1. Let e=exp(1). One stable t=exp(-1)=1/e gives D=(e+1)/e. Then p=e/(e+1), q=1/(e+1), and L=ln(1+1/e). These expressions are exact; no calculator-generated decimals are being asserted.

The formal derivatives are (-q,+q,+q,-q,-q). Raising policyA locally decreases the loss because its derivative is negative. Raising referenceA locally increases the loss because it raises the fixed comparison's relative preference; that sensitivity does not authorize training the reference. Policy probabilities are exp(-1), exp(-2), with sum exp(-1)+exp(-2) and remaining mass 1-exp(-1)-exp(-2). Reference probabilities, sum and rest are those from Case A.

### Case C: flip only the label in Case B

Now chosenPolicy=-2, rejectedPolicy=-1; dPolicy=-1, dRef=0, delta=-1, m=-1. The same t=1/e yields p=1/(e+1), q=e/(e+1), L=1+ln(1+1/e). Gradients are (+q,-q,-q,+q,+q), where this q is e/(e+1), not the smaller q from Case B. Flipping a nonzero-margin label does not merely negate an otherwise unchanged gradient magnitude.

### Case D: beta=0 or beta=-0 in Case B

In real arithmetic m=0, t=1, p=q=1/2 and L=ln(2), regardless of delta. All four formal log-probability derivatives are zero, but dL/dbeta=-delta/2=-1/2 remains nonzero. Frozen effective beta remains zero. A derivative at the beta-domain boundary means the derivative of the smooth extension, agreeing with the allowed one-sided derivative; no invalid negative-beta finite difference is proposed.

### Case E: domain extremes

With a=-1, b=-8, c=-8, d=-1, y=0 and beta=2: dPolicy=7, dRef=-7, delta=14, m=28. Thus t=exp(-28), p=1/(1+t), q=t/(1+t), L=log1p(t). Swapping only the label gives m=-28, p=t/(1+t), q=1/(1+t), L=28+log1p(t). Both use the SAME positive real t. This illustrates numerical stability and the limits of any “small loss means true or safe” interpretation.

## 7. Zero signs, swaps and limits

- Both +0 and -0 satisfy the branch comparison m>=0. abs(±0)=+0 and the negative stable-exp argument is -0 under the intended binary64 operations. Exact exp(±0)=1. The raw beta sign remains observable even when the real result does not distinguish signs.
- max(0,-m) is zero at either margin zero. Its emitted zero word depends on the actual language operation and operand convention. Likewise formal zero gradient signs depend on the inventoried multiplication order. Real equality to zero does not authorize canonicalizing all stored zero words. Effective frozen zeros need an explicit representation convention in a future specification.
- If delta=0 at any beta, the loss is ln(2), beta's formal derivative is zero, but policy/reference derivatives generally are nonzero for beta>0. If beta=0 at nonzero delta, the opposite beta-sensitivity distinction appears as in Case D.
- With the same raw four scores and beta, flipping y negates dPolicy, dRef, delta and m; it exchanges p and q, preserves t and D, and obeys **L(-m)=L(m)+m**. For a log-probability coordinate its new formal gradient uses the new q=p_old; equal-and-opposite gradients occur at m=0, not generally elsewhere.
- Swapping names A/B in both models AND flipping y leaves all chosen/rejected numeric quantities and the loss unchanged; raw fields/derivatives are permuted. This differs from flipping only the label.
- As beta approaches zero with fixed delta, L approaches ln(2); formal log-probability gradients approach zero and the beta derivative approaches -delta/2. As m grows positively the mathematical loss and q approach zero; as m grows negatively L behaves as -m and q approaches one. These infinite-margin statements are explanations of the function, outside the admitted finite m range, not additional slider states or exact native saturation claims.

## 8. Default-centered policy-only finite difference: derive before budgeting

This analysis is PRIOR to any tolerance choice. It is only about the default state a=b=c=d=-2, y=0, beta=1; perturb policyA or policyB ONLY, with h=2^-10. The two perturbed states stay strictly inside all input domains. There is no endpoint clipping and no derivative with respect to the discrete label, reference or beta in this initial V3 proposal.

### 8.1 Exact real nonlinear cancellation

Let F(x)=log(1+exp(-x)). Its stable expression is F(x)=max(0,-x)+g(|x|), where g(u)=log1p(exp(-u)). Therefore F(-h)=h+g(h), F(h)=g(h), so F(h)-F(-h)=-h EXACTLY. The centered quotient is -h/(2h)=-1/2. PolicyA produces margins (+h,-h) at its (+h,-h) endpoints, hence derivative -1/2. PolicyB produces (-h,+h), hence +1/2.

This is a nonlinear function: its even part g(|x|)+|x|/2 cancels. No “linear objective” assumption and no fitted tolerance is involved. The general centered-difference truncation estimate is |error|<=beta^3*h^2/(36 sqrt(3)), obtained from the third derivative above. It is not the right tight bound here: the exact symmetry makes the entire real truncation error ZERO at this center for every feasible h. Conversely, do not transfer zero truncation to an arbitrary edit. Away from the symmetric center the general nonzero bound applies, and arbitrarily small beta/delta may also alter representability.

### 8.2 Input and margin words are exactly representable

Assume binary64 round-to-nearest, ties-to-even (RN), with each stated scalar operation separately rounded, no contraction/reassociation, and the specified branch/formula. The default -2 and h=1/1024 are exact. The endpoints are:

| Value | Exact expression | Binary64 word (hex) |
|---|---|---|
| h | 2^-10 | 3f50000000000000 |
| -h | -2^-10 | bf50000000000000 |
| default score | -2 | c000000000000000 |
| default score + h | -2047/1024 | bffffc0000000000 |
| default score - h | -2049/1024 | c000020000000000 |
| +1/2 | 1/2 | 3fe0000000000000 |
| -1/2 | -1/2 | bfe0000000000000 |

These words are hand-derived from binary exponents/fractions, not generated by a script. Subtraction from the other -2 score yields exactly ±h, reference subtraction yields zero, subtraction of that zero preserves the nonzero margin, and multiplication by beta=1 is exact. For both signs, -abs(margin) has the same word bf50000000000000. The policyB endpoint order reverses the margins but not this stable-exp argument identity.

### 8.3 Conditional native-word proof, including output representability

For EACH producer separately, the + and - endpoint native exp witnesses must have the identical argument word -h AND identical returned word t_h. Their log1p witnesses must then have identical argument word t_h AND identical returned word r. Equal native inputs do not entitle this paper to assume unobserved output words, determinism, or cross-language equality. Both witnesses must be recorded.

Require also a proved interval 1/2<r<1-h. Four-ULP admissibility against the exact-function reference at these arguments implies a much tighter interior range; an easy sufficient coarse range is 1/2<r<7/8. To see the ample slack without a calculator: 1-h<exp(-h)<1; four neighboring binary64 steps are tiny compared with 1/8; hence t_h lies between 7/8 and 9/8. The exact log1p(t_h) then lies between log(15/8) and log(17/8). The exponential series gives exp(1/2)<sqrt(3)<7/4<15/8 and exp(7/8)>1+7/8+(7/8)^2/2>17/8. Four output ULPs cannot consume these coarse strict gaps. A future directed interval record must certify the inequalities rather than use these prose inequalities as a fabricated native witness.

Every binary64 r in [1/2,1) is an integer multiple of 2^-53. Since h=2^43*2^-53 and r+h stays in the same binade [1/2,1), **r+h is exactly representable**. Thus RN(h+r)=h+r, not merely an approximation with some generic half-ULP error. The favorable loss is RN(0+r)=r. The subtraction of the two losses is exact (also by Sterbenz, since their ratio is below two), yielding exactly ±h. Dividing by 2h=2^-9 scales exactly and gives exactly ±1/2. The same argument applies if the favorable addition selects a signed zero: adding it to positive r is exact.

Consequently the native endpoint FD rounding error is ZERO under these specific, recorded conditions even if the common exp/log1p values are not correctly rounded. The two producers may have different admitted t_h and r words and each may still satisfy this proof. This is not a promise of native cross-language word parity.

For equality to the computed central analytic gradient, inspect the central native exp witness at argument -0 as well. **If t_0 is exactly the word for 1**, then D_0=2, q_0=1/2 and beta=1 yields the exact central policy gradients ±1/2 under the stated arithmetic. Alternatively the actual central RN propagation may independently prove q_0=1/2. Four-ULP admission of exp(-0) alone does not logically imply either exact-word condition. The central log1p witness must still be admitted for complete loss-record validation, although it does not enter q_0.

### 8.4 Honest bounds if paired words are not identical

Do not silently apply the zero-error proof if native endpoint outputs differ. Let r_+ and r_- be the two actual log1p output words. With the same interior-binade conditions, all additions, the loss subtraction and division by the power-of-two denominator are still exact, and the FD differs from its real target by exactly `(r_+ - r_-)/(2h)`, up to the endpoint orientation. This expression is a record-derived residual, not a tolerable error by fiat.

For a conservative a-priori bound under four-ULP admission alone: exp(-h) is strictly inside [1/2,1), so its two admitted output words differ by at most 8*2^-53. log1p has derivative at most 1 on these positive arguments, so its exact-function outputs differ by at most that amount. Each admitted log1p output differs from its exact function by at most (4+1/2)*2^-53 in the relevant [1/2,1) binade. Therefore |r_+-r_-|<=17*2^-53 and the endpoint FD error is at most **17*2^-44**. This loose bound is intentionally derived rather than fitted. It does not include a central analytic-gradient mismatch, which must be computed from that producer's own central admitted t_0/D_0 words. A strict target tighter than the demonstrated residual is unsupported if paired equality fails.

No final V3 numerical budget is adopted here. Candidate disposition: the symmetric default policy-only check can support an exact-word comparison when its conditions are actually established; absent those conditions, use the actual-witness interval/error proof or leave the strict check unresolved. Do not skip the nonlinear derivation, grant a blanket zero-error claim, weaken a threshold from observed discrepancies, or claim any finite-difference experiment ran.

## 9. Conditional elementary-function admission and independent oracle

This is a proposed proof method for later source authoring and eventual human-cleared execution, not an executing oracle or a declaration that native math meets a bound.

### 9.1 Capture first, then assess

For every central and policy +/-h state, each producer must first complete its actual mathematical record and native elementary witness list, and then make a detached packet of that record and those witnesses BEFORE any acceptance/verdict. The same rule applies to other declared edited/endpoint packets. Invalid-input rejection may occur before a numerical record exists; successful numeric evaluation must not selectively omit an offending field/witness to obtain a verdict.

Each packet needs enough exact raw bits, operation identities/occurrences, actual native argument bits and returned bits, and actual derived fields to establish the dependency graph later adopted from the real helper. It must retain both loss operands, central gradient inputs, raw probability outputs, sums/rests and every adopted tensor/trace/alias value, not only the final loss or a favored scalar subset. These are coverage requirements, not invented current field names. Preserve a rejected candidate and reason; an incomplete record is not “unavailable” permission to skip checks.

The stable-exp occurrence feeds p, q and loss. The four raw-probability exps are four separate occurrences even when arguments repeat. For example Case A has five exp occurrences (one stable, four raw) and one log1p occurrence per evaluation. A different native primitive inventory must be explained, not silently accepted.

### 9.2 What outward Decimal120 must prove

For an exact binary64 argument word x, decode the dyadic rational exactly. Form an outward interval enclosing the REAL exp(x), or log(1+x) for the native log1p argument, using an independent Decimal120 reference with directed/enclosing arithmetic. Conversion to 120-digit decimal must itself enclose the exact dyadic input; not every small/subnormal binary64 number has an exact 120-significant-digit decimal representation.

For log1p, enclose the addition 1+x before the logarithm. A bare rounded Decimal `1+x` followed by `ln` is not automatically an enclosure of log1p at exact x. Likewise merely setting a directed context does not prove that a transcendental implementation obeys that direction. The future authority must establish a correctly-rounded primitive guarantee and wrap it with outward neighbors, or supply another justified enclosing construction. This caution requires no external docs or runtime assumption.

Use the enclosure to isolate the correctly RN-rounded binary64 reference word. Define the candidate's four-ULP admission in terms of ordered representable-word distance from THAT word, with the zero-sign rule explicitly declared. This avoids inventing one relative tolerance across binade boundaries. If the enclosure cannot isolate the relevant RN decision/admission boundary at Decimal120, the result is **inconclusive**, not an automatic pass. Exact identities such as exp(±0)=1 may be handled analytically. Four ULPs is a proposed elementary admission cap, not a guarantee that any native runtime satisfies it.

### 9.3 Propagate EACH producer's own admitted words

After elementary admission, independently reconstruct the full adopted scalar arithmetic using exact dyadic/rational operations and explicit binary64 RN at every specified operation. Use EACH producer's OWN actual native exp/log1p output words as the leaves of that reconstruction. Respect operation order, branching, max/abs, signed zero, divisions and gradient multiplications. This supplies a precise expectation for all derived fields without pretending native transcendental implementations are identical.

Do not use canonical Python results as the oracle for TS. Do not feed one producer's elementary words into the other's expected record. Do not assume fixed foreign native output words, fabricate witnesses from Decimal, reuse candidate intermediate values as the proof of those same intermediates, or make undeclared cross-language word-parity demands. Independence means both producer paths are checked against an independent mathematical/RN authority, not against each other.

An enclosing ideal-real evaluation and an exact replay of an admitted-native-word computation answer different questions. The former bounds analytic error; the latter checks fidelity to the specified native program. Four-ULP admission plus exact arithmetic replay does not make every derivative the correctly rounded real derivative, nor automatically allocate an FD or whole-record budget. Compose the elementary error and RN propagation first. At the special symmetric FD center, the separate proof in Section 8 can be stronger than a generic independent-errors bound.

### 9.4 Mutation limits and coverage

A future source-level acceptance design should distinguish: invalid raw structure/type/domain/precedence; altered elementary arguments/order/count; >4-ULP returned words; inconsistent elementary outputs/derived arithmetic; changed frozen selectors; changed labels/branch/signs; and omissions or corruptions in tensors, traces, aliases, raw-probability sums/rests. Each must be bound to the adopted real record, not an unreviewed list imagined here. Packet capture before verdict permits honest inspection of failures.

A coherent replacement elementary word WITHIN the adopted four-ULP cap, with every dependent field correctly reconstructed, may be intentionally admissible. An oracle cannot promise to kill every one-bit mutation while also allowing several native ULPs. Similarly two close mathematical values may round to one word: an algebraic/source mutation that changes no observable admitted record cannot be detected by that numerical packet alone. Source-closure inspection is separately necessary. Removing the reference/beta formal derivative fields or conflating them with frozen zeros is a semantic defect, not a tolerable numerical perturbation. A raw-domain-invalid mutation is rejected before any numeric packet expectation.

The paired-default FD identity also has limited adversarial power: it can pass despite common even-part errors and can coexist with wrong raw probability displays. It supplements, rather than replaces, elementary admission, full arithmetic reconstruction, nondefault hand cases and whole-record/source-closure checks. No mutation outcomes or killed-mutant counts are claimed.

## 10. Proposed source closures, not authored implementations

Only proposed new adjacent sources:

- Canonical: `code/python/p14/preference_reference.py` and `code/python/p14/iv57.py` (two new files).
- Independent: `oracle/p14/preference_authority.py` and `oracle/p14/iv57_decimal.py` (two new files), with read-only `oracle/p13/generalization_authority.py` counted as the third closure member **for generic primitive RN only**. No IV-54 task checks or chapter logic may be imported/executed/copied into the new chapter authority.

The proposed independent closure is thus three members but only two new files. No new framework. These paths reflect the lead's closure proposal; no future source has been read or written, no import discovery has occurred, and actual import reachability has not been established. A generic module's actual top-level behavior and callable boundary must be reviewed by the future authorized owner before reuse; its proposed status as “primitive only” is not proof about uninspected code. Do not broaden this preparation lane to shared/kernel edits or generic primitive changes.

No schema/API/trace/tensor/alias/exception-name freeze is made by this paper. Before application implementation, the owner must complete IV-56 review/checkpoint and sign the IV-57 mathematical decision locally. Once an actual helper exists under that later authorization, inventory the complete actual graph, ordered trace, tensors and aliases FIRST; only then bind prose, UI, canonical, authority and acceptance sources to that adopted inventory. This is not permission to begin creating the helper now.

## 11. Beginner teaching checks available from the paper

These are hand-derived explanation seeds, not new authored exercise/test files or acceptance-count increments:

1. Does default p=1/2 mean policy P(A)=1/2? No: policy P(A)=exp(-2), while p compares the labeled pair's relative policy/reference log odds.
2. In Case B why is delta=1? Policy chosen-minus-rejected is 1; the reference difference is 0; subtract to obtain 1.
3. What shape is margin? A dimensionless scalar for one preference pair; there is no hidden batch mean.
4. What happens if only the label flips in Case B? Margin changes from 1 to -1; the loss increases by exactly 1 in real arithmetic, and q changes, so gradient magnitudes change.
5. Does lowering this loss establish safety or justify updating the reference? No: the example scores an authored preference under a fixed comparison. Formal reference sensitivity exists, but the reference's effective optimizer selector is zero; no update or safety evidence is produced.

Recap for a novice: the label chooses the comparison order; the loss measures a relative log-probability margin; raw response probabilities keep their remaining mass; stable p/q/loss share one exponential; a formal sensitivity is different from an authorized update. IV-58 may then discuss evaluation and alignment limits; nothing here establishes that later chapter's empirical conclusions.

## 12. FIRST-save completion and limits

The independent mathematical body above is complete for this bounded paper: input/domain/zero semantics, shapes, forward and formal gradients, frozen selectors, full symbolic hand cases, label/limit/probability distinctions, exact nonlinear FD cancellation, conditional binary64 representability, explicit nonidentity error bounds, and conditional Decimal120/native-witness oracle and mutation limits.

All numerical work here was manual symbolic arithmetic. Runtime/import/module-discovery/assertion/test/Python/NumPy/numerical-scratch/oracle/fixture/TS/typecheck/compiler/build/install/server/browser/a11y/offline/benchmark/profile/training executions: **0**. Nested/resume/spawn/delegation/app-thread messages: **0**. Git operations/mutations: **0**. No authored application source or other file was written. This paper supplies no checkpoint signature, runtime clearance, freeze or acceptance increment.

**FIRST body saved before owner proposal access. Post-save reconciliation, if performed, is appended below.**

## 13. POST-FIRST owner-proposal reconciliation (unsigned)

Only AFTER the successful FIRST save above, read the FULL `documentation/parts/p14/C_SPEC_PROPOSAL.md`, headed “IV57 owner mathematical proposal — unsigned”. No future producer, application source, old kernel or proposed generic authority was opened. This section is an independent critique/reconciliation of that text, not a signature or authorization to implement it.

### 13.1 Agreement and mathematical disposition

The owner proposal and FIRST derivation agree on the exact chapter identity, six defaults and domains, own-data/finite/domain precedence, chosen/rejected semantics, raw probability masses, stable single-t p/q/loss calculation, all five formal derivatives, freezing reference/beta for optimization, no update requirement, narrow policy-only default FD, and native-witness-dependent independent RN reconstruction. There is no mathematical reason to invent training merely to satisfy the flagship.

**The proposed exact-zero symmetric V3 is mathematically defensible ONLY as a conditional, full-record, paired-word claim at the stated center.** The nonlinear truncation cancellation and binary64 representability are independently proved in Section 8; they are not empirical observations. Full central and endpoint evaluation/packet capture, separate elementary admission, paired stable-exp/log1p argument AND output identities, the interior binade, exact endpoint/denominator/quotient words, and the central analytic gradient words are conditions of that claim. They are not facts established by this preparation. If paired witnesses or any other condition fail, the proposed narrow strict verdict must fail closed; Section 8.4's error bound is explanatory evidence, NOT a replacement tolerance or permission to widen the proposed zero budget. No general nonlinear/default-neighborhood/reference/beta/cross-language zero budget follows.

No source/architecture decision is adopted by this paper. The owner must decide locally under the specified Sol Extra High gate after IV-56 closes, and sign an actual dispatch before any IV-57 application implementation.

### 13.2 Concrete corrections or precisions for owner adoption

**C1 — State the central exact-word requirement separately from four-ULP elementary admission.** The proposal refers to “actual central t1/denominator2”. Make those words an explicit independently checked precondition, or independently prove that actual central q rounds to exactly 1/2. They do not follow merely from a general four-ULP exp cap.

A manual counterexample shows why: at exact argument -0, the exact exp is 1, but hypothetical t0=1+2^-50 is four representable steps above 1 and hence lies within the FIRST paper's proposed four-step admission. Set u=2^-52, so t0=1+4u. Exact RN gives D0=2+4u. The real ratio is

`(1+4u)/(2+4u) = 1/2 + u/(1+2u)`.

Its distance below 1/2+u is 2u^2/(1+2u), smaller than half an ULP at 1/2. Thus the computed q is **1/2+2^-52**, not 1/2. Its full admitted-word primitive replay can be consistent while a zero FD-versus-central-gradient check fails. These are hypothetical mathematical words, not fabricated observations of a native backend or executed mutations. A strict center check must reject that case without treating the general elementary cap as a promise of exp(-0)=1. The proposal's whole-central-root word checks can enforce this; spell out the condition to avoid a misleading unconditional sentence.

**C2 — Give “4 ULP” one normative definition before signature.** The proposal says “PREDECLARED4ULP enclosure” without specifying whether it means four representable steps from the correctly RN-rounded exact-function word, or a real interval of width four local ULPs around the exact function. Those have different edge admissions, especially near binade boundaries. Section 9 proposes the former. The owner must explicitly choose one, bind exact zero signs/argument words, and adjust every inequality/authority/mutation premise consistently. Do not silently switch definitions after seeing native discrepancies. Four ULPs per elementary call is not a four-ULP whole-loss/gradient bound.

**C3 — Complete the Decimal120 enclosure premise.** Require outward argument conversion, outward 1+x for log1p, and a proved outward transcendental enclosure. Merely selecting a directed context or printing 120 digits is not a proof that exp/ln rounded outwards. If the fixed-precision interval cannot decide the required binary64 reference/admission boundary, report inconclusive. Do not substitute canonical output, a rounded Decimal midpoint, or an unproved closest-word guess. The proposal's admission approach is compatible with this correction, but needs these obligations stated before authority source is authored.

**C4 — Use precise fixed-reference language.** Replace any interpretation of “reference is fixed within differentiation” that would erase reference partials with: the full scalar objective has formal partials in all four log-probability coordinates and beta; reference/beta are frozen for any effective optimizer selection. Policy differentiation holds reference/beta constant, while a formal reference partial deliberately varies that coordinate holding the others fixed. Preferred has no derivative. The proposal later makes the intended distinction; use the same language throughout so the beginner sees no contradiction. At beta=0 and delta!=0, retain the nonzero formal beta derivative.

**C5 — Capture the full actual record and detached packet before numeric verdicts.** Separate producer evaluation/capture from authority evaluation. Elementary admission, paired-word checks and FD judgment must consume complete preserved packets, including all declared fields/copies/native occurrences, not conditionally stop capture after discovering a “good” or “bad” scalar. Later invalid raw inputs still reject at the trust boundary and need not manufacture successful numeric records. The future helper FIRST inventory controls exact IDs/counts/serialization; this paper and the proposal do not yet supply that inventory.

**C6 — Separate comparison roles correctly.** WORD applies to numeric arithmetic results, relevant constants, copied log-probabilities and beta under the adopted graph; VALUE applies to integer selector/count roles. Text/prose/metadata identities require exact declared strings/structures/order, not a nonsensical binary64-WORD comparison of text. Explicitly bind all actual aliases and metadata after inventory. Treat numeric preferred=-0 as value 0 under the stated numeric domain unless the owner deliberately adopts a different rule; beta=-0 is expressly admitted and remains a word-level input.

**C7 — Keep native mutation promises bounded.** A coherent alternate elementary word inside the declared cap, with all downstream arithmetic correctly changed, can pass the elementary/whole-record authority. The narrow V3 may impose stronger paired/central requirements and reject some such packets; distinguish the verdicts. A q=1-p source mutation might coincide numerically at the default, so this one FD point cannot by itself prove stable-q provenance. Full actual-operation inventory, source closure and nondefault cases matter. A packet alone also cannot prove that its claimed native words physically came from the named runtime; later trusted capture/source inspection is part of that premise. Do not claim “every bit flip” or “all mutations” are killed.

**C8 — Keep closure arithmetic and ownership explicit.** The canonical proposal has two NEW files; the independent proposal has three closure members but only two NEW files, plus the READ-ONLY generic p13 authority for primitive RN. No generic54 task checks or top-level task execution are authorized. Actual callable boundaries/top-level behavior remain uninspected here. The fixed benign break pair in Section 1 is an independently authored complete example; the owner's proposed held-out-grid response pair is a different candidate context. Choose and disclose one actual fixed A/B pair before implementation, without presenting either pair's preference label as observed human or LLM evidence. Neither context changes this mathematics.

### 13.3 Independent checks of the owner's hand enclosures and zero signs

The owner's ln(2) enclosure is correct by manual arithmetic. With z=1/3,

`ln(2)=2 sum_{n>=0} z^(2n+1)/(2n+1)`.

The first two terms total 2/3+2/81=56/81. For n>=2, replace each denominator by 5 to bound the positive tail by `(2/5)*(1/3)^5/(1-1/9)=1/540`. Thus `56/81 < ln(2) < 56/81+1/540 = 1123/1620`, and this interval is inside (0.69,0.70). These are exact rational inequalities, not native ln(2) output words. Since |F'(m)|=q<1, at 0<h<1/100 the real F(h) lies between ln(2)-h and ln(2); hence the owner's coarse (0.68,0.70) interval is justified. Actual witness admission must still be propagated, not silently replaced by this exact-real interval.

For completeness, the first body's coarse range proof can be quantified without a calculator under its four-step convention. For h=2^-10, `1-h < exp(-h) < 1-h/2` (use exp(h)>1+h and 0<h<1). The four-step output differs from the exact exp by at most `(9/2)*2^-53 < 2^-49`; it remains in (7/8,1), well away from a binade edge. Consequently exact log1p at its actual positive native argument is between log(15/8) and log(17/8). The lower endpoint exceeds `1/2+1/15`: exp(1/2)<7/4, so its gap above 1/2 exceeds log(15/14)>1/15. For an explicit upper slack, `exp(13/16)>1+13/16+(13/16)^2/2=1097/512>17/8`, so log(17/8)<13/16. The possible `(9/2)*2^-53` log1p output error is less than 1/64. Therefore the actual admitted common logPart remains strictly between 1/2 and 7/8, proving a large margin inside the needed `[1/2,1-h)` binade. This supplements the manual proof; it does not claim that any actual supplied witness has been admitted.

The default formal beta derivative is real zero in Section 6. With the owner's proposed operation `(-delta)*q` and default delta=+0, its binary64 word is **-0**. That is compatible with the paper's real result 0; do not silently replace that word with +0 when binding arithmetic outputs. Effective frozen-selector zeros need their separately specified representation. This is a representation clarification, not a different mathematical derivative.

For fixed delta, the beta effect is exactly `dL/dbeta=-delta*q`: increasing beta decreases the real loss if delta>0, increases it if delta<0, and leaves it unchanged if delta=0. That is a useful beginner counterexample to any universal “larger beta improves quality” statement, and agrees with the owner's prose.

Formal derivatives throughout mean the derivatives of the stated smooth real objective, evaluated numerically using the adopted stable quantities. They are not claims that the discrete mapping between rounded binary64 input/output words has that classical derivative at every word.

## 14. Bounded handoff — NO-WRITE HANDOFF STOP

**Deliverable:** `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book/documentation/parts/p14/C_FIRST_PREPARATION.md` ONLY. FIRST was actually saved before the full owner proposal was read; the post-FIRST comparison is explicitly separated. No future producer/app source was read or authored.

**Result:** complete independent mathematical preparation plus concrete reconciliation for owner review. Conditional exact-zero default policyA/B centered FD is supported by proof, not by a run. Native-word identities, actual backend four-ULP admission, exact graph/trace/tensor/alias bindings, generic primitive reuse and all runtime outcomes remain unverified. The owner retains every genuine decision, IV-56 checkpoint, IV-57 signature, architecture adoption, integration and later validation.

**Execution accounting:** runtime/validation/import/module-discovery/assertion/test/Python/NumPy/numerical-scratch/oracle/fixture/TS/typecheck/compiler/build/install/server/browser/a11y/offline/benchmark/profile/training executions **0**; nested/resume/spawn/delegation/app-thread messaging **0**; Git operations and mutations **0**. Only bounded text reads, manual mathematics and writes to this one authorized document occurred. No earlier-book/shared/old-kernel/application/ledger writes; no push/main merge/release/deploy/license action. Max-four lead-only worker rule respected by spawning none.

Accepted context remains **55/66 chapters, 275 exercises, 13/15 whole Parts** while IV-56 owner review is active. No architecture signature, freeze, runtime clearance or acceptance-count change is conveyed. Human FluxGeo hold remains in force. No polling, messaging, implementation or further write work is requested or started by this handoff.

**NO-WRITE HANDOFF STOP.**

Owner attribution correction after source checkpoint79c8404: the mathematical definition/closure proposal and paper-only task came from the lead; the human supplied full-book authorization, the resource hold and worker cap. The FIRST derivation and its before-owner-proposal provenance are unchanged. No runtime clearance is conveyed.
