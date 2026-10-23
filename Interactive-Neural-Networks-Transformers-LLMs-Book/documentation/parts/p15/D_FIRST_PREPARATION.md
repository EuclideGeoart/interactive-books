# IV-62 — Mixture-of-Experts Routing: independent first preparation

**UNSIGNED MATHEMATICAL CANDIDATE — PAPER ONLY — NOT IMPLEMENTATION ACCEPTANCE.**

Only this new paper is owned by this assignment. No public API, inventory, producer, canonical reference, oracle, fixture file, test file, schema, registry, manifest, ledger or other paper is adopted or changed. No IV-62 application work is authorized until the IV-61 source checkpoint exists and the lead signs a bounded IV-62 specification. This preparation does not inspect any new IV-61 producer/canonical/oracle. Human-authorized paper parallelism does not change the serial implementation gate.

The FluxGeo hold remains absolute: all checks UNRUN; project runtime executions 0; numerical scratch computations 0; nested agents 0; Git operations 0; apps/browsers/goals/waits 0. Mathematics here is manual real arithmetic, not measured native output. The draft is saved early with substantive choices; the later sections will supply the complete independent derivation and owner decisions.

## Authority and scope

Read as text: root `AGENTS.md`; complete `documentation/SOL_ULTRA_MASTER_EXECUTION_ASSIGNMENT.md`; complete `documentation/SUBAGENT_DISPATCH_TEMPLATE.md`; exact IV-62 entry in `documentation/dossier/CURRICULUM_PLAN.json` and matching curriculum review; numerical tensor dossier; IV33 and its imported `feedForward` source. The user's narrower one-paper/no-execution assignment controls this preparation. Other applicable dossier details and exact source limits are recorded below when read.

Exact curriculum: Part p15; ID IV-62; title **Mixture-of-Experts Routing**; slug `mixture-of-experts-routing`; direct prerequisite IV-33. Objective: “Compute router scores, top-k dispatch and gated expert outputs.” Flagship: “Route a small token batch to real toy expert MLPs.” Boundary: “Capacity overflow/ties/lost tokens use an explicit policy, not hidden.” IV-66 is a later consumer; this paper changes no consumer.

## Small candidate, not an adopted interface

Use one batch, three tokens, two features, three experts, two ReLU hidden coordinates per expert: B=1, T=3, D=2, E=3, M=2. Both k=1 and k=2 are supported conceptually. Expert IDs are 0,1,2; tokens keep input order 0,1,2. Default token rows are X=((1,0),(0,1),(1,1)). All weights are hand-set, never trained.

For a mathematical column token x, router scores are R x with

R = ((1,0),(0,1),(-1,0)), with router bias (0,0,0).

Thus scores are (x0,x1,-x0). A bounded editable router multiplier a may multiply each R coefficient before its input product; default a=1. No temperature, random routing or training is needed. Row storage uses W_router=transpose(R), explicitly.

For each token, compute full three-expert stable softmax; rank by descending score then ascending expert ID, so equal scores choose the lower expert ID. Select k distinct expert IDs. Renormalize probabilities on that selected set **before capacity** to obtain g. Visit assignments in token order, then selected rank order. Each expert has an integer capacity C counted in admitted token-expert assignments for this batch, not feature coordinates or distinct tokens across experts. Admit if its current count is below C, otherwise mark that assignment dropped. No reroute, fallback expert or implicit residual. Post-drop weight is g for admitted assignments and zero for dropped assignments; do not renormalize survivors. A token with no admitted assignments has output (0,0) and an explicit fully-dropped marker. Partial loss of gate mass is also visible.

Default k=2,C=3 has no overflow; C=1 and C=2 exhibit real overflow. Capacity is an absolute small integer, not a capacity-factor formula with hidden rounding. Top-2 produces two assignments per token, not two distinct tokens.

The actual expert column matrices (all coordinates, with bias added after products) are:

| Expert | A: input to hidden | b: hidden bias | B: hidden to output | c: output bias |
|---|---|---|---|---|
| 0 | ((1,-1),(1,1)) | (0,-1) | ((1,1),(1,-1)) | (0,1) |
| 1 | ((-1,1),(1,0)) | (0,0) | ((2,1),(-1,1)) | (1,0) |
| 2 | ((1,0),(0,-1)) | (1,0) | ((1,-1),(0,2)) | (-1,1) |

Expert f_e(x)=B_e ReLU(A_e x+b_e)+c_e is a genuine two-layer MLP. Biases and ReLU matter; the expert is not an identity or a lookup table. Combine admitted results as y_t=sum over selected ranks r of postDropGate[t,r]*f_selectedExpert(x_t), coordinate by coordinate.

## First exact real anchor

For token 0 x=(1,0), scores (1,0,-1) have shifted scores (0,-1,-2), exponentials (1,exp(-1),exp(-2)) and denominator 1+exp(-1)+exp(-2). Top-2 selects experts (0,1). Writing q=exp(-1) and d=1+q, selected gates are (1/d,q/d), after cancelling the full-softmax denominator in real arithmetic.

Expert 0: hidden ((1*1+(-1)*0)+0,(1*1+1*0)-1)=(1,0); ReLU=(1,0); output ((1*1+1*0)+0,(1*1+(-1)*0)+1)=(1,2).

Expert 1: hidden (((-1)*1+1*0)+0,(1*1+0*0)+0)=(-1,1); ReLU=(0,1); output ((2*0+1*1)+1,((-1)*0+1*1)+0)=(2,1).

With both assignments admitted, y0=((1+2q)/d,(2+q)/d). This is an exact real expression, with no invented decimal/native word. With k=1, selected gate is 1 and y0=(1,2); using the original full-softmax winning probability would yield a different policy and result.

## Initial reuse finding

Read `src/parts/p07/model/ffn.ts` and `iv33.ts` as text. `feedForward` requires B in 1..2, T in 1..3, D=2 and **M=3**. Its public raw validator `ffnState` validates all 31 scalar fields, including inactive X, using raw bounds [-4,4]; the lower kernel only finite-checks expert parameters and validates exact input axes/shape. It is not an arbitrary-width MoE expert function. IV33 calls it after normalization and deliberately bypasses raw X bounds for derived inputs. Do not generalize or modify that shared dependency for this small candidate.

Recommendation pending lead signature: a small p15-local width-2 affine/ReLU/affine loop using the same visible primitive order; existing platform finite/tensor/result/trace conventions only after their exact text contracts are consulted. Padding each expert with an unused third hidden coordinate solely to call IV33 would obscure the beginner example and still require routing/admission logic. No module reuse is promised by shape analogy alone.

## Independent completion checkpoint — before reading any owner proposal

This section completes FIRST's own mathematics before any read of `D_OWNER_PREPARATION.md`. The original saved candidate above is preserved. Width M=2 is a deliberate small teaching candidate, not a conclusion that meaningful M=3 experts cannot reuse `feedForward`. No owner proposal has supplied any of the numbers below.

### Gentle opening and vocabulary for the future lesson

A position-wise feed-forward network applies the same small network separately to each token vector. A mixture of experts instead keeps several small networks and chooses which ones receive each token. We will route three two-number token vectors, compute the chosen networks' actual hidden and output values, then combine their outputs. An expert is simply one of these parameterized networks; the word does not establish learned expertise.

A **token** here is one input row representing an already embedded position, not a word or a vocabulary ID. A **feature** is one coordinate of that row. A **batch** is the group being routed together; this example has one batch with three tokens. A **tensor** is a numbered array with named axes. A **projection** multiplies a vector by a parameter matrix. A **router score** or **logit** is an unrestricted real preference number for an expert, not yet a probability. **Softmax** converts a finite score row into positive weights summing to one by exponentiation and division by their sum. **Stable** softmax first subtracts the largest score, leaving the exact real probabilities unchanged and avoiding positive exponential overflow.

**Top-k** keeps k distinct expert IDs with the largest scores for each token. A **tie** means exactly equal comparison scores; here the lower expert ID goes first. A **gate** is the multiplier applied to an expert output, distinct from the expert's own MLP activation. **Renormalization** divides selected weights by their selected sum. **Dispatch** records a token-expert assignment and sends the input to that expert. An **assignment** is one token paired with one expert: top-2 therefore makes two assignments for each token. **Capacity** is the maximum number of assignments admitted by each expert in this one batch. **Admission** accepts or rejects an assignment in the declared order; a **slot** numbers an admitted assignment within one expert, starting at zero. **Overflow** is an assignment rejected because that expert's capacity is full.

An **MLP** (multilayer perceptron) here has an affine input-to-hidden layer, a coordinatewise ReLU, and an affine hidden-to-output layer. **Affine** means multiply then add a bias. A **bias** is a fixed added coordinate; it need not vanish for a zero input. **Hidden** refers to the intermediate feature coordinates, not hidden information. **ReLU**, rectified linear unit, replaces a nonpositive coordinate by zero and keeps a positive one. **Combine** means sum the admitted expert output vectors multiplied by their gates. **Gate mass** is a sum of gates, not a count of tokens. A **fully dropped token** has no admitted assignment; its vector remains in the record with an explicitly marked zero branch output. There is no fallback, reroute, residual addition, attention, training loss or optimizer in this isolated MoE branch.

**Exact real** refers to mathematical values such as exp(-1); **binary64** is the finite native floating-point representation used by the later application. A **primitive order** specifies the sequence of multiplication, addition and division before display rounding. A **counterexample** is a small case that disproves an overbroad claim; it is not a production measurement.

### Shapes and orientation, all axes explicit

Use mathematical columns for one token: x:[D,1], R:[E,D], scores:[E,1], A_e:[M,D], b_e:[M,1], z_e/h_e:[M,1], B_e:[D,M], c_e/f_e:[D,1]. Here D=2,E=3,M=2. The letter B in B_e is an expert matrix; batch size B=1 is a separate shape symbol.

Feature-last row storage explicitly transposes the column matrices: W_R=R^T:[D,E], W1_e=A_e^T:[D,M], W2_e=B_e^T:[M,D]. The equations are S=X W_R and Z_e=X W1_e+b_e with an explicitly declared bias broadcast from [M] to each token's [M] row; expert output H_e W2_e+c_e broadcasts [D] to each output row. Bias broadcasting occurs per token, never across expert identities or by accidental shape matching.

| Mathematical quantity | Conceptual dense shape / named axes | Meaning |
|---|---|---|
| X | [1,3,2] / Batch,Token,Feature | Six editable token coordinates |
| W_R, router bias | [2,3] / Feature,Expert; [3] / Expert | a times the fixed base projection; zero bias |
| S, shifted scores, exp terms, P | [1,3,3] / Batch,Token,Expert | Full three-expert row, before top-k |
| row max, full denominator, selected-probability sum | [1,3,1] / Batch,Token,Statistic | Three different statistics, never conflated |
| selected IDs, selected P, g, admission, post-drop gates | [1,3,k] / Batch,Token,Rank | Rank is 0..k-1; IDs are expert identities |
| W1, b1 | [3,2,2] / Expert,Feature,Hidden; [3,2] / Expert,Hidden | All fixed expert input parameters |
| W2, b2 | [3,2,2] / Expert,Hidden,Feature; [3,2] / Expert,Feature | All fixed expert output parameters |
| each admitted z,h,f | [2] / Hidden or Feature | Only evaluated for admitted assignments |
| assignment-count vector | [3] / Expert | Integer counts in assignment units |
| accepted/dropped counts per token, kept/lost gate mass | [1,3,1] / Batch,Token,Statistic | Counts and masses have different units |
| Y | [1,3,2] / Batch,Token,Feature | Combined branch vector for every original token |

A dispatch list is ordered metadata with (token,rank,expert,admitted,slot-if-admitted); it can be empty for an expert. Do not create a [E,0,D] tensor when C=0: the actual platform tensor helper forbids empty dimensions. Omit absent per-assignment evaluation tensors rather than filling unevaluated MLP results with fake zeros. The hand tables below also give expert outputs not selected in a fixture for independent comparison; those are explicitly counterfactual calculations, not a claim that sparse dispatch executed them.

### Precisely ordered candidate arithmetic

First validate the complete raw state, including values that capacity or routing will make inactive. For each router coefficient form a times its listed base coefficient. For token order t=0,1,2 and expert order e=0,1,2, form product0=x0*coefficient0 and product1=x1*coefficient1, then sum=product0+product1, then score=sum+zeroBias. Do not first form a*(x0*base0+x1*base1): that is real-equivalent but changes the native primitive order.

For each token find its maximum score; form shifted_e=score_e-max in expert-ID order; form term_e=exp(shifted_e); start denominator at +0 and add term_0, term_1, term_2 in that order; form P_e=term_e/denominator. Rank the computed scores by direct greater/less comparisons and exact equality, with expert ID resolving equality. No tolerance tie, epsilon tie, probabilistic tie-break, sorting by displayed decimals, or sorting by rounded softmax probabilities. A monotone real softmax preserves score order, but two native probabilities can round equal despite unequal scores; the score comparator is authoritative.

Select the first k distinct IDs. In selected rank order start selectedSum=+0 and add P_selected[r]. Set g_r=P_selected[r]/selectedSum. This is **pre-drop top-k renormalization**. In native arithmetic do not replace these two divisions by a simplified exponential ratio without a separately signed operation-order change. In exact real algebra the full denominator cancels:

g_r = (term_r/Z)/(sum_selected term/Z) = term_r/(sum_selected term).

Reset all expert admitted counts to zero for every recomputation. Visit token then selected-rank order, decide admission against that expert's current admitted count, assign its current count as the slot only on admission, and then increment that count. Rejection does not increment admitted counts or steal another expert's capacity. Counts are not carried between edits, playback recomputations, or independent invocations.

For each admitted assignment compute hidden coordinates m=0,1: product0=x0*A[m,0], product1=x1*A[m,1], sum=product0+product1, z=sum+b[m], h=max(0,z). For output coordinates j=0,1: product0=h0*B[j,0], running0=+0+product0, product1=h1*B[j,1], running1=running0+product1, f=running1+c[j]. Add output bias last; no ReLU after this output affine map. Negative expert outputs are legitimate.

Set post-drop gate w_r=g_r for admission and +0 for rejection. For each original token/output coordinate start Y=+0; visit ranks ascending; for admitted assignments form contribution=w_r*f_r then immediately add it. A rejected assignment has a declared zero combine contribution without evaluating its expert. A fully dropped token therefore has Y=(+0,+0). Sum kept gate mass over admitted ranks; sum lost gate mass over rejected ranks separately rather than computing native loss as 1-kept (which could be a tiny negative rounding artifact). In exact reals kept+lost=1. Do not clip, redistribute or renormalize after dropping.

Proposed signed-zero policy: accept -0 as numerical zero within bounds, canonicalize all validated raw zeros and every exposed primitive zero to +0, including negative-coefficient products, score sums, ReLU zeros, dropped gates and output sums. Apply that normalization after the finite guard at each saved primitive; it does not change real arithmetic. Equality ties treat both signs as equal. Existing `finite` alone does not enforce this policy, so a future local loop must make it explicit. JSON serialization must not silently be the only explanation of zero-sign loss. This policy remains unsigned and requires owner selection.

### Full independent router worksheet for the default

All entries here use a=1. Each score shows its two products, sum and bias. Let q=exp(-1), d=1+q, Z0=1+q+q^2, Z1=1+2q, Z2=2+q^2. All these are exact real symbols; q is strictly between 0 and 1.

| Token x | s0 | s1 | s2 |
|---|---|---|---|
| 0: (1,0) | (1*1+0*0)+0=1 | (1*0+0*1)+0=0 | (1*(-1)+0*0)+0=-1 |
| 1: (0,1) | (0*1+1*0)+0=0 | (0*0+1*1)+0=1 | (0*(-1)+1*0)+0=0 |
| 2: (1,1) | (1*1+1*0)+0=1 | (1*0+1*1)+0=1 | (1*(-1)+1*0)+0=-1 |

| Token | max; shifted scores | exp terms; full denominator | Full P in expert order | Complete rank order |
|---|---|---|---|---|
| 0 | 1; (0,-1,-2) | (1,q,q^2); ((0+1)+q)+q^2=Z0 | (1/Z0,q/Z0,q^2/Z0) | (0,1,2) |
| 1 | 1; (-1,0,-1) | (q,1,q); ((0+q)+1)+q=Z1 | (q/Z1,1/Z1,q/Z1) | (1,0,2) |
| 2 | 1; (0,0,-2) | (1,1,q^2); ((0+1)+1)+q^2=Z2 | (1/Z2,1/Z2,q^2/Z2) | (0,1,2) |

Token 1 has a tie exactly at the top-2 boundary: expert 0 is selected ahead of expert 2. Token 2 has a tie for first place: expert 0 precedes expert 1. These are both purposeful deterministic fixtures.

| Token | k=1 selected; selectedSum; g | k=2 selected; selectedSum; g in rank order |
|---|---|---|
| 0 | (0); 1/Z0; (1) | (0,1); d/Z0; (1/d,q/d) |
| 1 | (1); 1/Z1; (1) | (1,0); d/Z1; (1/d,q/d) |
| 2 | (0); 1/Z2; (1) | (0,1); 2/Z2; (1/2,1/2) |

The full softmax P is still displayed. Its unselected mass is not capacity overflow: at k=2 it is q^2/Z0, q/Z1 and q^2/Z2 respectively. Top-k renormalization replaces the selected P values by gates totaling 1 before admission. A different model that retains full P as its gate would have smaller pre-capacity mass and different outputs even without overflow.

### All expert coordinates for all three default tokens

Each z entry lists the two input products, their sum, then the bias. Each f entry lists both hidden products, their running sum from zero, then output bias. These are independent hand products for all experts, including the unselected expert 2. The actual dispatched default uses only experts 0 and 1.

| Expert/token | z0; z1 | h=(h0,h1) | f0; f1 |
|---|---|---|---|
| e0,t0 | (1*1+(-1)*0)+0=1; (1*1+1*0)+(-1)=0 | (1,0) | ((0+1*1)+1*0)+0=1; ((0+1*1)+(-1)*0)+1=2 |
| e0,t1 | (1*0+(-1)*1)+0=-1; (1*0+1*1)+(-1)=0 | (0,0) | ((0+1*0)+1*0)+0=0; ((0+1*0)+(-1)*0)+1=1 |
| e0,t2 | (1*1+(-1)*1)+0=0; (1*1+1*1)+(-1)=1 | (0,1) | ((0+1*0)+1*1)+0=1; ((0+1*0)+(-1)*1)+1=0 |
| e1,t0 | ((-1)*1+1*0)+0=-1; (1*1+0*0)+0=1 | (0,1) | ((0+2*0)+1*1)+1=2; ((0+(-1)*0)+1*1)+0=1 |
| e1,t1 | ((-1)*0+1*1)+0=1; (1*0+0*1)+0=0 | (1,0) | ((0+2*1)+1*0)+1=3; ((0+(-1)*1)+1*0)+0=-1 |
| e1,t2 | ((-1)*1+1*1)+0=0; (1*1+0*1)+0=1 | (0,1) | ((0+2*0)+1*1)+1=2; ((0+(-1)*0)+1*1)+0=1 |
| e2,t0 | (1*1+0*0)+1=2; (0*1+(-1)*0)+0=0 | (2,0) | ((0+1*2)+(-1)*0)+(-1)=1; ((0+0*2)+2*0)+1=1 |
| e2,t1 | (1*0+0*1)+1=1; (0*0+(-1)*1)+0=-1 | (1,0) | ((0+1*1)+(-1)*0)+(-1)=0; ((0+0*1)+2*0)+1=1 |
| e2,t2 | (1*1+0*1)+1=2; (0*1+(-1)*1)+0=-1 | (2,0) | ((0+1*2)+(-1)*0)+(-1)=1; ((0+0*2)+2*0)+1=1 |

For example e0's second hidden unit contributes to t2 and e1's first hidden unit contributes to t1; neither hidden coordinate is a dummy. ReLU actually suppresses negative values (e0,t1 and e1,t0). Output bias makes e0,t1 nonzero even though its hidden vector is zero. e1,t1's second output is negative, demonstrating why routing probabilities are not output probabilities.

### Exact default: k=2, C=3, no dropped assignments

All slot numbers are per expert, zero-based. The ordered assignment ledger is:

| Visit | token,rank,expert | Count before | Decision, slot | Counts (e0,e1,e2) after |
|---|---|---|---|---|
| 0 | 0,0,0 | 0 | admit,0 | (1,0,0) |
| 1 | 0,1,1 | 0 | admit,0 | (1,1,0) |
| 2 | 1,0,1 | 1 | admit,1 | (1,2,0) |
| 3 | 1,1,0 | 1 | admit,1 | (2,2,0) |
| 4 | 2,0,0 | 2 | admit,2 | (3,2,0) |
| 5 | 2,1,1 | 2 | admit,2 | (3,3,0) |

Dispatch queues are e0=((t0,r0),(t1,r1),(t2,r0)), e1=((t0,r1),(t1,r0),(t2,r1)), e2=empty. Y retains original token order rather than concatenating expert queues.

All weighted output products and sums are:

- t0 rank0: (1/d)*(1,2)=(1/d,2/d); rank1: (q/d)*(2,1)=(2q/d,q/d). Starting each coordinate at zero gives Y0=((0+1/d)+2q/d,(0+2/d)+q/d)=((1+2q)/d,(2+q)/d).
- t1 rank0 e1: (1/d)*(3,-1)=(3/d,-1/d); rank1 e0: (q/d)*(0,1)=(0,q/d). Thus Y1=((0+3/d)+0,(0-1/d)+q/d)=(3/d,(q-1)/d).
- t2 rank0 e0: (1/2)*(1,0)=(1/2,0); rank1 e1: (1/2)*(2,1)=(1,1/2). Thus Y2=((0+1/2)+1,(0+0)+1/2)=(3/2,1/2).

Accepted assignments=6; dropped assignments=0; admitted counts=(3,3,0); distinct tokens with any admitted assignment=3; fully dropped tokens=0. Each token has kept mass 1 and lost mass 0. There are three tokens, six assignments, and six output feature coordinates: those three counts have different meanings. Expert 2 being unused is not overflow and does not authorize redistribution.

### Top-1 on the same real MLPs

With k=1,C=3, the visited experts are (0,1,0). Their gates are all 1 by top-k renormalization. The e0 slots are 0 for t0 and 1 for t2; the e1 slot is 0 for t1. Counts=(2,1,0), accepted=3, dropped=0. Explicit combinations are Y0=(0+1*1,0+1*2)=(1,2), Y1=(0+1*3,0+1*(-1))=(3,-1), Y2=(0+1*1,0+1*0)=(1,0).

With k=1,C=1, t0/e0 admits, t1/e1 admits, t2/e0 rejects with count 1 unchanged. Counts=(1,1,0), accepted=2,dropped=1, Y=((1,2),(3,-1),(0,0)); t2 is fully dropped with kept mass 0/lost mass 1. Expert 2 still has spare capacity, but no fallback was selected.

### Default-input overflow: k=2 with C=2 or C=1

At C=2 visits 0..3 in the default ledger admit unchanged. Visit 4 rejects t2/e0 because count0=2; visit 5 rejects t2/e1 because count1=2. Both counts stay 2. Post-drop gates for t2 are (0,0), contributions are (0,0) for each rejected assignment without evaluating its MLP, and Y2=(0,0). Y0,Y1 retain their exact default expressions. Counts=(2,2,0); accepted=4,dropped=2; fully dropped tokens=1 (t2); kept masses=(1,1,0),lost=(0,0,1).

At C=1 visits 0,1 admit t0/e0 and t0/e1. Visits 2..5 all reject because their target expert has count 1. Y0 retains its exact default expression and Y1=Y2=(0,0). Counts=(1,1,0); accepted=2,dropped=4; fully dropped tokens=2. The per-token kept masses are (1,0,0) and lost masses (0,1,1). No hidden identity output X, residual, or uniform gate is substituted for either lost token.

These are actual capacity counterexamples: with three tokens and k=2 there are six assignments competing for the two chosen experts. Stating that C=1 has three total expert slots does not imply three admissions, because the unused expert's slot cannot be used by an unselected assignment.

### Partial-drop counterexample: a genuine surviving second route policy distinction

Keep t0=(1,0),t1=(0,1), but set t2=(-1,0); use a=1,k=2,C=1. Router products for t2 are ((-1)*1+0*0)+0=-1, ((-1)*0+0*1)+0=0, ((-1)*(-1)+0*0)+0=1. Maximum=1, shifts=(-2,-1,0), terms=(q^2,q,1), full denominator=((0+q^2)+q)+1=Z0 in exact real algebra, probabilities=(q^2/Z0,q/Z0,1/Z0), rank=(2,1,0). The selected probability sum=d/Z0 and gates=(1/d,q/d).

For completeness, the independent expert products at x=(-1,0) are:

| Expert | z0;z1; ReLU h | f0;f1 |
|---|---|---|
| 0 (unselected) | (1*(-1)+(-1)*0)+0=-1; (1*(-1)+1*0)-1=-2; (0,0) | ((0+1*0)+1*0)+0=0; ((0+1*0)+(-1)*0)+1=1 |
| 1 (selected, rejected) | ((-1)*(-1)+1*0)+0=1; (1*(-1)+0*0)+0=-1; (1,0) | ((0+2*1)+1*0)+1=3; ((0+(-1)*1)+1*0)+0=-1 |
| 2 (selected, admitted) | (1*(-1)+0*0)+1=0; (0*(-1)+(-1)*0)+0=0; (0,0) | ((0+1*0)+(-1)*0)-1=-1; ((0+0*0)+2*0)+1=1 |

Visits 0,1 admit t0/e0 and t0/e1 as before, leaving counts=(1,1,0). Visits 2,3 reject t1/e1 and t1/e0, leaving the same counts. Visit 4 admits t2/e2 into slot 0, leaving (1,1,1); visit 5 rejects t2/e1 because count1=1. Thus t2 is partially dropped, not fully lost. Its post-drop gates are (1/d,0), its admitted contribution is ((1/d)*(-1),(1/d)*1)=(-1/d,1/d), the rejected contribution is zero, and Y2=(-1/d,1/d). Kept mass=1/d and lost mass=q/d. Total accepted=3,dropped=3; fully dropped tokens=1 (t1), partially dropped tokens=1 (t2), unaffected tokens=1 (t0).

Post-drop renormalization would instead give the surviving e2 gate 1 and Y2=(-1,1). That is a different policy; FIRST does not adopt it. Retaining original full-softmax P as gates would instead give Y2=(-1/Z0,1/Z0). With C=3 both selected experts would admit, giving Y2=(((-1)/d)+(3q/d),(1/d)+((-1)*q/d))=((-1+3q)/d,(1-q)/d). These three alternatives expose exactly which gate was used. No decimals are needed.

### All-zero input, all-tie router, and zero-capacity fixtures

**All-zero input fixture:** set every token to (0,0), a=1,k=2,C=3. Each router score is (0*coefficient0+0*coefficient1)+0=0, so max=0, shifts=(0,0,0), terms=(1,1,1), denominator=((0+1)+1)+1=3, P=(1/3,1/3,1/3), rank=(0,1,2), selectedSum=2/3 and gates=(1/2,1/2). Each token's expert arithmetic is:

- e0: z0=(1*0+(-1)*0)+0=0; z1=(1*0+1*0)-1=-1; h=(0,0); f0=((0+1*0)+1*0)+0=0; f1=((0+1*0)+(-1)*0)+1=1. Thus f0-vector=(0,1).
- e1: z0=((-1)*0+1*0)+0=0; z1=(1*0+0*0)+0=0; h=(0,0); f0=((0+2*0)+1*0)+1=1; f1=((0+(-1)*0)+1*0)+0=0. Thus f1-vector=(1,0).
- e2 (counterfactual): z0=(1*0+0*0)+1=1; z1=(0*0+(-1)*0)+0=0; h=(1,0); f0=((0+1*1)+(-1)*0)-1=0; f1=((0+0*1)+2*0)+1=1. Thus f2-vector=(0,1).

Each token combines ((1/2)*(0,1))+((1/2)*(1,0))=(1/2,1/2); counts=(3,3,0), accepted=6,dropped=0. Zero input does not imply zero output because of bias. With k=1,C=3, each token selects e0 with gate 1 and output (0,1), counts=(3,0,0). With C=1 only t0's selected assignments admit for either k; later tokens are marked fully dropped.

**All-tie router fixture with nonzero inputs:** retain the default X but set a=0,k=2,C=3. Every coefficient and every router product, sum, bias, score and shift is zero, so terms=(1,1,1), denominator=3, P=(1/3,1/3,1/3), selected IDs=(0,1), selectedSum=2/3 and gates=(1/2,1/2) for all tokens. The full expert products remain those in the default table; only the gates change. Explicit weighted sums are Y0=(1/2*1+1/2*2,1/2*2+1/2*1)=(3/2,3/2), Y1=(1/2*0+1/2*3,1/2*1+1/2*(-1))=(3/2,0), Y2=(1/2*1+1/2*2,1/2*0+1/2*1)=(3/2,1/2). Counts=(3,3,0). For k=1 the lower-ID tie rule selects e0 for all three tokens, gates 1, giving ((1,2),(0,1),(1,0)), counts=(3,0,0). At C=1, for k=2 or k=1, only t0 survives; there is no random spreading to e2.

**Zero capacity:** C=0 is an explicit permitted no-admission setting. On default X,a=1, router scores/P/ranks/g remain the default worksheet for either k. Every visit sees count_e=0 and 0<C is false, so no slot is allocated, no expert is evaluated, all post-drop gates and combine contributions are +0, and Y is three (0,0) rows. Counts=(0,0,0); dropped=3 for k=1 or 6 for k=2; all three tokens are fully dropped; kept masses all 0 and lost masses all 1. This is a defined and explicitly explained branch result, not an invalid softmax and not permission to skip raw validation.

**Signed zero and inactive-invalid variants:** replacing any zero raw coordinate or a or C by -0 leaves the mathematical fixtures unchanged under the proposed canonical-zero policy. With a=0, a token coordinate is still needed by its expert; with C=0 none is evaluated, but all six token coordinates and a,k,C must still pass validation. A nonfinite or out-of-bound coordinate in this state is invalid, not a zero-output success. These are manually specified future invalid fixtures; no check has executed.

### Independent derivation is complete at this point

Default router projection, all nine default token-expert MLP products, top-1, top-2, full and partial overflow, all-zero inputs, all-score ties and zero-capacity outcomes have now been derived and saved without reading any owner paper. Subsequent reconciliation must preserve these calculations and their pre-owner origin.

## Bounded controls, validation, and proof limits — independent recommendation

### Nine numerical controls rather than a parameter bank

The proposed numerical state has exactly nine own scalar data fields, with illustrative paper labels only: x00,x01,x10,x11,x20,x21,a,k,C. Defaults in that order are (1,0,0,1,1,1,1,2,3). These labels are not exported identifiers or an adopted inventory. B,T,D,E,M and all 36 expert coordinates are fixed constants, not additional editable state. Display the complete matrices read-only and let the learner select a token/expert/step for inspection; selection is presentation state and must not change arithmetic.

| Fields | Accepted domain | Why bounded / how inactive fields are handled |
|---|---|---|
| All six x coordinates | Primitive finite numbers, each in [-2,2] | All six validated before routing, even when a=0 or C=0 or the token will be dropped |
| a | Primitive finite number in [0,2] | All router coefficients are a times the fixed base coefficients; validate a even at C=0 or all-zero X |
| k | Primitive finite integer in {1,2} | No k=0 or k=3; this lesson compares top-1 and top-2 only |
| C | Primitive finite integer in {0,1,2,3} | Absolute assignment capacity per expert per invocation, including explicit zero-capacity teaching case |

Validate a plain data record with exactly those own keys, no missing, extra, inherited-only, symbol, accessor or sparse-array substitute fields. Numeric strings, booleans, null and coercion are not numerical input. Inspect structure/data descriptors before retrieving values rather than invoking untrusted getters. Then validate scalars in the fixed table order (the six x coordinates, a,k,C). Normalize signed zeros under the candidate rule; integer checks follow finite/range checks. An invalid raw field makes the entire result unavailable with its reason and offending field; do not return a partially routed batch, silently clamp values or show stale success. These are proposed trust-boundary semantics, not a claim that any validator has been authored or run.

There are no raw gate, dispatch, admission, hidden, output, unused expert-bank, second-rank-only or inactive token-bank scalar controls. All of those are derived. Nevertheless every existing raw field is always validated, including all coordinates of fully dropped tokens. If the lead selects another state bank later, all of that bank's inactive editable scalars need the same unconditional validation; FIRST's smaller bank is not permission to ignore them.

Changing a changes gates for unequal scores while preserving real score ranking for a>0, and a=0 exposes ties. For native subnormal a, coefficient/input multiplication can round or underflow and create additional computed-score ties; the real ranking statement does not prove native rank invariance. Negative input edits can select expert 2. There is no temperature slider or score override that bypasses the actual router projection.

A concrete meaningful edit is t2=(0,-1),a=1,k=2,C=3. Its scores are (0,-1,0), shifts (0,-1,0), terms (1,q,1), denominator 2+q and selected experts (0,2), each gate 1/2. Expert 2 has z=((1*0+0*(-1))+1,(0*0+(-1)*(-1))+0)=(1,1), h=(1,1), output (((0+1*1)+(-1)*1)-1,((0+0*1)+2*1)+1)=(-1,3). Thus its second hidden coordinate really participates. Expert 0 has z=(1,-2),h=(1,0),f=(1,2), so this token's combined output is ((1-1)/2,(2+3)/2)=(0,5/2). Previous default t0,t1 leave e0 count 2,e1 count 2; this t2 admits e0 at slot 2 and e2 at slot 0, with final counts (3,2,1). This is an authored counterexample, not a trained specialization claim.

### Real and native magnitude bounds, without a fabricated error tolerance

For all proposed inputs, |a|<=2 and |x_j|<=2. Each router row has only one nonzero base coefficient of magnitude 1, so |score_e|<=4. Max-shift differences lie in [-8,0]. Real exp terms lie in [exp(-8),1], full denominator in [1,3], and P_e>=exp(-8)/3>0. Top-k always includes a maximum-score expert, so selectedSum>=1/3>0; hence its division is defined. No attention-style mask or fully masked row exists here. C=0 happens after this well-defined router calculation.

Expert bounds use the actual fixed matrices, not a generic promise:

| Expert | Preactivation bounds | Hidden bounds | Real output-coordinate bounds |
|---|---|---|---|
| 0 | z0 in [-4,4]; z1 in [-5,3] | h0 in [0,4]; h1 in [0,3] | f0 in [0,7]; f1 in [-2,5] |
| 1 | z0 in [-4,4]; z1 in [-2,2] | h0 in [0,4]; h1 in [0,2] | f0 in [1,11]; f1 in [-4,2] |
| 2 | z0 in [-1,3]; z1 in [-2,2] | h0 in [0,3]; h1 in [0,2] | f0 in [-3,2]; f1 in [1,5] |

These are conservative interval bounds; simultaneous extrema need not be attainable. Every real expert coordinate has magnitude <=11. With g>=0 and selected sum 1, post-drop kept mass is in [0,1], so each real combined coordinate also has magnitude <=11. With dropping, Y is in the convex hull of the admitted expert vectors **and the origin**, since the missing gate mass multiplies zero; it need not be in the convex hull of admitted experts alone.

For the specified scalar native loop, router products have magnitude <=4; hidden input products <=2, sums <=4 and hidden bias sums <=5; output products <=8, running sums <=10 and biased expert values <=11 under the stated bounds. A deliberately loose combine safety bound is two products of magnitude at most 11 and a running magnitude at most 22; it does not rely on rounded gates summing to exactly one. All dimensions/counts/indices are tiny integers (at most six assignments). These bounds are far from binary64 overflow. The exponential argument interval [-8,0] is far from the ordinary binary64 underflow range. Still require finite checks at each saved primitive, positive full/selected denominators and positive finite exp terms, rather than treating the paper as certification of a native math library.

A finite but subnormal raw coordinate can underflow during multiplication; canonical zero and deterministic computed-score ties apply. Exact zeros, IDs, counts and decisions have discrete semantics; q-based results are exact **real expressions**, not exact native words. No hexadecimal word, measured decimal, ulp limit, Math.exp error claim, TS/Python bit equality, tolerance, benchmark or training result is supplied. After hold clearance the owner must justify a transcendental error budget separately from operation-order parity and require exact routing decisions for fixtures sufficiently separated from ties. At ties use explicit discrete expectations, not a relaxed numeric tolerance.

No gradient check is warranted for this preparation. Top-k changes discontinuously at score ties; capacity decisions are discrete and depend on earlier assignments; ReLU is nondifferentiable at zero. If a later lesson differentiates the admitted smooth branch, it must disclose the fixed routing/admission region and the chosen ReLU subgradient 0 at the kink, never claim a unique derivative there. This paper does not train a router or expert.

### Small invariants and counterexamples for a later signed packet

In exact real arithmetic, full P sums to 1, selected g sums to 1, post-drop kept+lost mass sums to 1, and Y equals the coordinatewise sum of the admitted weighted MLP outputs. Selection contains exactly k distinct experts. Sum of admitted counts equals admitted assignments; admitted+dropped=3k; each admitted count is <=C; distinct tokens with any admission plus fully dropped tokens equals 3. Distinct admitted tokens can be fewer than admitted assignments. Native probability sums need a justified tolerance rather than a fabricated exact-one assertion.

Adding the same finite real shift to every score leaves full P, selection and g unchanged in real arithmetic, but this candidate has no editable bias bank just to demonstrate that identity. For a>0 ranking is real-invariant under a, while gates change; a=0 creates ties. Rank comparisons, capacity policy and expert outputs are separate mechanisms and must not be inferred from a rounded probability display.

First-come admission couples tokens through expert load although each MLP is position-wise. Permuting the tokens can change which original token survives. For example put the default t1=(0,1) first at k=2,C=1: it consumes e1 and e0, so its output is (3/d,(q-1)/d); the original t0 and t2 now drop. This is not permutation equivariance of the full capacity-limited routing rule. There is no global score-priority sort or fairness guarantee. Lower-ID ties can concentrate traffic rather than balancing it.

Lost gate mass is not itself an output norm or a quality score. Removing one signed expert contribution can remove cancellation and increase a coordinate's magnitude; neither more experts nor more capacity is a quality theorem. The default unused expert 2 and biased zero-input result are particularly small counterexamples to “top-k balances load” and “zero input means zero output.” A production architecture may add a residual outside MoE; that must be explicit in a later integration and cannot silently rescue this branch's lost tokens.

## Exact source reuse recommendation, grounded in text bounds

Additional source read as text only: complete `src/platform/numerics.ts` (through its final `stableSoftmax` return). Its `tensor` accepts 1..4 uniquely named axes, each dimension 1..64 and at most 4096 dense finite elements, and returns detached ordinary numeric arrays with dtype float64 and display precision 8. FIRST's conceptual dense shapes fit those bounds (largest listed parameter tensor 12 values; full token/expert/output comparison 18 values if explicitly counterfactual). The helper does not construct int32/bool records even though the interface permits those dtypes; future ID/admission storage must respect that distinction rather than falsely label its float64 result. Empty dispatch queues belong in metadata/steps, not zero-dimension tensors.

Reuse without changing shared signatures: `bounded`/`finite` and `NumericalFault`/`unavailable` for validation and explicit errors, `tensor` for actual dense numeric tensors, and `stableSoftmax` for the full length-three unmasked row. Its returned max, terms, denominator and probabilities match the needed full-row trace. It validates all input logits and its boolean mask; it reduces terms from zero in index order. FIRST's extra zero canonicalization and explicit denominator/term guards remain local policy requirements. Reuse is a recommendation for the later signed source packet, not an import performed here or a guarantee that a caller exists.

Do **not** reuse `deriveIV33` as an MoE expert: it includes both feature normalizations, attention, both residuals, the fixed M=3 FFN, 81-field raw validation and a whole-block unavailable path. Do **not** send FIRST's nine fields through `ffnState`: that raw validator requires its entire 31-field bank and its own bounds. The lower `feedForward` kernel permits B<=2,T<=3,D=2,M=3, exactly B,T,D axes and float64 input, with finite parameter checks; it is suitable for a **meaningful width-3 candidate** supplied with its full parameter state and a compatible bounded token block. It is unsuitable for direct evaluation of FIRST's width-2 matrices without a representation change.

FIRST recommendation: retain M=2 and author one short p15-local expert affine/ReLU/affine loop plus explicit router selection/admission/combine loops. This avoids a shared FFN refactor, an adapter pretending M=2 is M=3, and evaluating rejected assignments. It duplicates a few width-specific products but keeps every taught coordinate visible. Alternative legitimate recommendation: select meaningful M=3 experts and call read-only `feedForward` per admitted token with B=1,T=1 and all parameter fields, preserving the actual three-term accumulation. The integrator must resolve tensor-ID/trace-prefix collisions by detached namespaced projections, without mutating IV33 records. It must also distinguish model work from projection bookkeeping. Changing the shared FFN to arbitrary widths is unnecessary for either option.

The only currently authorized change reaches this paper. Future source/model/canonical/oracle/fixtures/tests/UI/lesson/registration consumers are outside this write assignment. Routing/capacity policy must be signed once and consumed consistently by all future projections; FIRST adopts no public API, field inventory, generated fixture or manifest. This is a recommendation about the smallest complete computation, not a request to edit p07 or any shared file.

## Five future graded concept designs, with corrective reasoning

These are designs only, not implemented exercises or acceptance tests. A future exercise must identify the fixture it uses and grade its actual derived numbers; it must not grade a stale default while controls display another state. An invalid draft receives validation feedback before grading.

| Grade / purpose | Prompt | Exact expected reasoning and corrective feedback |
|---|---|---|
| 1 point, vocabulary/intuitive | At T=3,k=2, before capacity, how many token-expert assignments exist? | 6=3*2. Three counts tokens; twelve would count feature coordinates per assignment. An assignment routes the entire two-coordinate token to one expert. |
| 2 points, straightforward router arithmetic | For default t1=(0,1), compute its three scores and top-2 expert IDs. | Scores (0,1,0) from the three displayed two-product projections; IDs (1,0). Expert 2 ties expert 0 for second, and lower ID wins. Choosing (1,2) forgets the tie policy; using the softmax values as scores skips the projection. |
| 2 points, MLP arithmetic and shape | For e1 on default t1, name column A's shape and compute z,h,f. | A:[2,2], x:[2,1], z=(1,0),h=(1,0),f=(3,-1). Award one point for legal shapes/hidden arithmetic and one for both output coordinates. A negative final output is legal; a second ReLU giving (3,0) is not this MLP. Bias adds after the two products. |
| 2 points, edit prediction | Change only C from 3 to 2 in the top-2 default. What happens to t2 and the admitted-count vector? | Both its assignments reject after t0,t1 filled e0,e1; t2 becomes (0,0), kept mass 0/lost mass 1, counts=(2,2,0). Award one point for decisions/counts and one for explicit fully-dropped output/status. Spare e2 capacity does not authorize fallback. |
| 3 points, transfer/counterexample | In the partial-drop fixture t2=(-1,0),k=2,C=1, should the surviving e2 output be (-1,1)? Give the specified output and explain. | e2's MLP output is (-1,1), but its retained gate is 1/d, so Y2=(-1/d,1/d). Award one point each for e2 admission/e1 rejection, retained pre-drop gate, and weighted vector. (-1,1) silently renormalizes after drop; (-1/Z0,1/Z0) silently uses full-softmax P instead of selected g. |

The total is 10 points, with partial credit tied to the shown reasoning. Questions 2–5 use real interactive-state operands. Feedback should point to the relevant projection, hidden/output products or dispatch visit, and expose the correct computation immediately. No string-only “wrong” feedback or arbitrary decimal matching is proposed.

## Future teaching sequence and limits

The future chapter can open with the already solved three-token default and expose k first, then C, then a and the six coordinates. Keep full matrices, expanded products and the selected token's dispatch visits in progressive disclosure. Trace, formulas, inspector, table, routing arrows and spoken output must all project one numerical result. Provide keyboard/touch editing, text admission labels and counts (not color alone), clear invalid reasons, reset, reduced-motion behavior and immutable replay that forks/restarts on edit. Canonical Python source must eventually be a real authored scalar/NumPy reference displayed from its actual file; no illustrative pseudocode is delivered as a runnable reference here.

Recap for that lesson: scores come from the router matrix; top-k creates assignments and pre-drop gates; each admitted expert runs an actual MLP; capacity can discard one or every route; the selected policy determines the combined output. The direct bridge back is IV-33's position-wise FFN; the next curriculum chapter IV-63 concerns quantization and numerical approximation. The IV-66 capstone is a later consumer whose exact adoption needs a separate signed integration. No new prerequisite, chapter slug, external network link, inventory or API is added.

This hand-set branch demonstrates routing arithmetic and capacity consequences only. It demonstrates no learned skill, statistical generalization, language-model quality, load-balancing loss, router gradients, measured throughput/latency, distributed communication, expert parallelism, token padding policy for variable lengths, capacity-factor rounding or production MoE standard. B,T,E,D,M are fixed by design. Neither a low admitted-work count nor shared-module reuse establishes a speedup. No implementation or acceptance claim follows from the algebra.

## Source-reading record and unresolved evidence

Plain-text reading covered the complete Book root AGENTS, complete master assignment and dispatch template; the dossier's README, manifest, complete curriculum plan/review, master plan, architecture decisions, numerical tensor contract, chapter authoring, source reuse audit, ownership map, verified-prerequisite mapping, evidence policy, foundation assignment, preflight report, IV08 and IV25 reference contracts; and necessary p07 `ffn.ts`, `iv33.ts` plus `src/platform/numerics.ts`. Dossier dates, hashes, historical worktree counts, route checks and prior pass assertions are historical source text only, not freshly verified facts. No current Git baseline or protected-tree equality was checked. No new IV61 producer/canonical/oracle, other agent implementation, application tool, AST, module import, JSON parser, numerical scratch, Fraction/Decimal/NumPy or oracle was used.

All automated and runtime checks remain **UNRUN**: V0 structure, V1 executable fixture comparison, V2 independent executable oracle, V3 derivatives, V4 framework comparison, V5 native/canonical parity, V6 browser/state/accessibility, typecheck, build, lint, schema/registry/manifest/route checks, Git status/diff/whitespace/hash checks and source-signature verification. This paper contains manual derivations and source observations only. Runtime campaigns 0; tests/oracles executed 0; nested agents 0. The special preparation status is **UNSIGNED — NOT IMPLEMENTATION ACCEPTANCE**; the standard implementation-complete handoff phrase would incorrectly describe this one-paper task.

## Bounded reconciliation after independent completion

Only after all preceding independent derivations and recommendations were saved, read the complete separately saved `documentation/parts/p15/D_OWNER_PREPARATION.md` as plain text. It is an **UNSIGNED separate owner proposal**, not authority adopted by this paper. No owner producer/canonical/oracle or new IV61 source was read. FIRST's original candidate and all calculations remain intact.

The owner's width-3 proposal is a legitimate different model. In particular, its e0/e1 hidden vector for default t0 is (1,0,1); the third hidden coordinate contributes to both experts' output products. Its e2 third coordinate also participates in the second output. These are meaningful three-hidden-unit experts, **not padding with an unused coordinate**. FIRST's earlier sentence about dummy padding describes only converting FIRST's own width-2 candidate merely to call a width-3 function; it does not characterize the owner's actual candidate.

| Topic | Equivalence or precise difference | Consequence for the lead |
|---|---|---|
| Objective and sizes | Both use real hand-set ReLU MLPs, X default ((1,0),(0,1),(1,1)), B=1,T=3,D=2,E=3,k in {1,2}. FIRST uses M=2; owner uses meaningful M=3. | Both satisfy the exact curriculum mechanism; they are different expert functions. |
| Reuse | FIRST's M=2 favors one short local expert loop. Owner's M=3 fits the actual read-only `feedForward` at B=1,T=1 per admitted assignment. | Reuse can be exact for the owner candidate, preserving all three products, sums, biases and ReLU; no shared FFN generalization or dummy coordinate is required. Namespace detached trace/tensor projections without mutating p07 records. |
| Router base and control order | FIRST scores at a=1 are (x,y,-x), with common nonnegative a applied to coefficients before products and zero bias. Owner uses base (x,y,-x-y), then independent signed postprojection r gains and per-expert biases. | The bases and floating-point operation sequences differ. Owner's third router row contains two meaningful products; FIRST cannot silently inherit its bounds or fixtures. |
| Default softmax versus selected gates | Both rank the default top-2 as (0,1),(1,0),(0,1), with real gates (1/d,q/d),(1/d,q/d),(1/2,1/2). Full P differs for t1 and t2: FIRST exp terms (q,1,q),(1,1,q^2); owner (q,1,q^2),(1,1,q^3). | Selected-gate equivalence is exact **real algebra only**. Saved full-P/selected-sum native evaluation need not produce identical low bits; full-softmax fixtures are not interchangeable. |
| Expert outputs | FIRST e0 default outputs ((1,2),(0,1),(1,0)); owner e0 ((2,1),(0,1),(1,1)). FIRST e1 ((2,1),(3,-1),(2,1)); owner e1 ((-1/2,-1/2),(0,2),(-1,2)) before its output gains. | The differing combined default vectors are expected model differences, not evidence that either worksheet matches the other. Do not transfer golden outputs between them. |
| Capacity/default | FIRST permits C=0..3 and defaults C=3; owner permits 1..3 and defaults C=2. Both use assignment capacity per expert and token/rank first-come admission. | FIRST default is the no-overflow anchor; owner default already loses t2. Either pedagogical sequence is possible; zero capacity is an explicit domain decision. |
| Gate/drop policy | Both rank actual computed logits with lower-ID exact ties; renormalize selected full probabilities before capacity; retain those gates after drops; no reroute/fallback/post-drop renormalization; rejected MLPs are not evaluated. | These common semantics can be signed together after the gate. Keep full P, selected g, admission and post-drop gates separate in every projection. |
| Partial overflow | FIRST changes t2 to (-1,0),C=1: rank0/e2 admits, rank1/e1 drops, Y2=(-1/d,1/d). Owner changes only r2=-1,C=2: rank0/e2 drops, rank1/e0 admits. | These complementary cases cover survival of either rank. Neither permits treating the whole token as dropped merely because one assignment rejected. |
| Raw bank | FIRST proposes 9 scalars and fixed expert parameters, no expert gain; owner proposes 17 including 3 router gains,3 router biases,3 expert post-output gains. | Nine versus seventeen is a teaching/control choice for the lead. All editable raw scalars, including owner unused e2 gain and every value at zero gain, require unconditional validation. |
| Zero behavior | FIRST zero X gives biased nonzero outputs; C=0 explicitly yields zero branch without expert work. Owner has zero-bias MLPs and separate post-output gains: a zero expert gain still follows an actually evaluated admitted MLP. | Zero input, zero router gain, zero expert gain and zero capacity are different interventions; their expected work and output cannot be conflated. |
| Native bounds | FIRST's router shifts are [-8,0]. Owner's raw limits give |base projection|<=4, |postgain+bias score|<=6 and shifts [-12,0]. Both are small finite ranges. | These are independent manual magnitude bounds, not an accepted exponential-native contract or certified tolerance. Owner's cited generic exp closure/word guards were not inspected here and are not promised by FIRST. |

For the owner's r2=-1 partial-overflow case, a short manual admission reconciliation confirms its stated policy without adopting its model: t0 selects (e0,e2) and admits both; t1 selects (e1,e2) and admits both, leaving counts (1,1,2); t2 selects (e2,e0), rejects e2 at count 2 and admits e0 at slot 1. Final counts=(2,1,2), accepted=5,dropped=1, fully lost tokens=0, partially dropped tokens=1. For t2 the selected gates are (1/d,q/d), so its surviving e0 vector (1,1) gives Y2=(q/d,q/d), not (1,1). This is a manual comparison, not an executed check or a signature. It reinforces rather than replaces FIRST's separately derived partial-drop fixture.

## Remaining owner decisions and bounded STOP

The paper is complete as an independent candidate; the following decisions remain with the lead, precisely:

1. **Choose the model and corresponding fixture family:** FIRST's explicit width-2 matrices/local loop, or the owner's meaningful width-3 matrices/read-only actual `feedForward`. Choose its matching router base and any expert post-output gains together. Preserve the other paper as independent history; do not splice their output expectations.
2. **Choose the raw-control domain and initial teaching state:** FIRST's nine fields/common nonnegative coefficient gain/C in 0..3/default C=3, or the owner's seventeen fields/signed per-expert postprojection gains and biases/expert gains/C in 1..3/default C=2. If revised, state every field, bound and inactive-field validation explicitly. B,T,E,D and hidden width remain bounded; no general bank is necessary.
3. **Sign the shared routing policy once:** computed-logit descending order/exact lower-ID ties, full stable softmax before selected-gate renormalization, token-then-rank first-come admission with per-expert assignment units, no reroute or fallback, no post-drop renormalization, explicit partial/full losses and zero branch outputs. Both unsigned candidates already recommend this policy; its appearance in a paper does not adopt it.
4. **Choose the exact native/source contract for the selected model:** coefficient-before-product versus postprojection router gain order, two versus three actual MLP output products, expert-gain placement if present, zero-sign convention, raw structural/field validation and failure precedence, finite/positive guards, namespaced detached trace/tensor representation and actual-not-computed markers. Inspect any proposed generic native/word closure separately before promising reuse; FIRST supplies neither native words nor a closed native inventory. Resolve these in the later signed bounded specification rather than changing platform APIs from this paper.
5. **Open the next lane only through the required gate:** the lead first records the IV61 source checkpoint and then signs a bounded IV62 source assignment with disjoint ownership, chosen independent expectations and future validation obligations. Application/model/canonical/oracle/fixture/test/UI/manifest work remains unauthorized by this preparation. Actual V0–V6, type/build/native/trace/accessibility verification additionally awaits explicit FluxGeo clearance; no source checkpoint or signature can relabel unrun runtime checks as accepted.

**STOP — UNSIGNED PAPER COMPLETE — NOT IMPLEMENTATION ACCEPTANCE.** Only `documentation/parts/p15/D_FIRST_PREPARATION.md` was written. No API, inventory, schema, registry, manifest, ledger, other paper or implementation was changed. No signature was issued. All checks **UNRUN**; project/runtime/numerical execution **0**; nested agents **0**; worker Git/apps/goals/waiting **0**. No background continuation or IV61 dependency polling is scheduled. Stop here before compaction with the five owner decisions above; no IV62 application is authorized.
