# E — Independent first preparation for IV-63

**UNSIGNED MATHEMATICAL PREPARATION ONLY — 2026-10-23.**

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.** This describes the bounded textual review and manual derivation in this paper, not an implementation, acceptance, signed specification, or runtime result.

Exclusive authored path: documentation/parts/p15/E_FIRST_PREPARATION.md. No producer, canonical reference, oracle, fixture, test, schema, registry, manifest, other paper, or application source is authored here. New IV-61/62/63 producer/canonical/oracle sources and the owner IV-63 paper were not consulted in deriving this candidate. No such comparison is required to finish this preparation. The signed IV-61 source-binding lane remains outside this worker's scope.

The actual IV-62 source checkpoint and a subsequent lead-signed IV-63 specification are BOTH required before an IV-63 application assignment. The curricular prerequisite IV-59 does not waive that operational gate. This paper grants no application authority, public API, frame layout, tensor schema, native instruction inventory, source binding, or acceptance. No signature is awaited here.

## 1. Authority, exact curriculum, and real prerequisites

Read as text: complete Book-root AGENTS.md, documentation/SOL_ULTRA_MASTER_EXECUTION_ASSIGNMENT.md, and documentation/SUBAGENT_DISPATCH_TEMPLATE.md; the exact IV-63 and IV-59 records in the dossier and current curriculum plan; the relevant dossier numerical, authoring, reuse, architecture, ownership, prerequisite, foundation, protected-reference, preflight and evidence documents. Historical dossier implementation/freeze/worktree statements are historical proposals; the current human restriction controls this worker.

The exact IV-63 record is:

| Field | Curriculum text |
| --- | --- |
| Part / ID | p15 / IV-63 |
| Title | Quantization and Numerical Approximation |
| Slug | quantization-and-numerical-approximation |
| Prerequisites | IV-59 and VIII.1 |
| Learning objective | Quantize small weight tensors and measure reconstructed output error. |
| Flagship interaction | Change bit width and per-tensor/per-channel scaling. |
| Numerical boundary | Clipping, zero point, saturation, rounding and error measured independently. |

VIII.1 is **Book II**, not Book IV Part VIII or chapter IV-34. The current Book IV src/curriculum/book-ii.json and dossier/PREREQUISITES_VERIFIED.json map it to:

- Title: Floating-point representation.
- Slug: floating-point-representation.
- House URL: https://interactive-math-foundations.pages.dev/chapters/floating-point-representation/
- Actual earlier-book source: Interactive-Mathematical-Foundations-Book/src/content/chapters/floating-point-representation.mdx. Its frontmatter says curriculumId: VIII.1. The actual Book II src/curriculum/curriculum.ts registers it as chapter 1 of the numerical-computing Part.

IV-59 is Decoder-Only Transformer Anatomy, slug decoder-only-transformer-anatomy. Its actual source is src/parts/p15/chapters/decoder-only-transformer-anatomy.mdx, with chapterId: IV-59. That chapter explains hand-set, untrained decoder weights and distinguishes a forward recommendation from a generation loop. It also explicitly describes row-feature products and the transpose relation to column-vector mathematics. This preparation uses a separate small column-oriented linear map, not an asserted extraction from that decoder. Resolve an eventual IV-59 link through the house prerequisite mechanism; no deployment/base or current availability is inferred here.

These are textual identity checks. No HTTP probe, routing check, registry execution, or browser inspection occurred. Book II VIII.2, Rounding and representation error, is useful optional background; it is not silently added to the exact prerequisite list.

## 2. Beginner story and vocabulary

A weight says how strongly one input number contributes to one output number. Keeping every weight as a binary64 number is convenient, but a storage scheme might keep a small integer label instead. A scale turns that label back into an approximate weight. The practical question in this lesson is what happens to a real matrix-vector product when we replace its weights by those reconstructed values.

A small weight error does not have a fixed effect on the answer. Input coordinates multiply it; errors can reinforce or cancel. Therefore the lesson must actually compute both outputs with the same input. A storage estimate or a weight heatmap alone does not answer the learning objective.

A **tensor** is an array with named axes. Here the weight tensor is a matrix: two output-feature rows and three input-feature columns. A **channel** means one output feature, hence one complete row of this column-oriented W. A **per-tensor** scale is shared by all six weights; **per-output-channel** scaling uses one scale and zero point for each of the two rows.

A **bit width** b determines how many logical integer labels are available. With b bits there are 2^b labels. A **code** q is the actual integer label, not a decimal string or a fake low-precision floating-point value. **Affine** reconstruction means multiply by a scale after subtracting an offset: s(q-z). The positive **scale** s is a weight increment per code increment. The integer **zero point** z names the code that reconstructs exactly to zero. An unsigned code can represent a negative weight because q-z can be negative.

**Calibration** chooses a range from the current clipped weights, including zero. **Clipping** deliberately replaces a weight outside the learner's selected interval by the nearest interval endpoint. **Rounding** chooses a nearest integer for a scaled weight. **Saturation** is a later integer clamp when the proposed code is outside the allowed code interval. Merely obtaining an endpoint code is not evidence that saturation occurred.

**Dequantization** reconstructs an approximate real weight from its code, scale and zero point. It does not recover information discarded by clipping or rounding. **Binary64** is the arithmetic format used throughout this candidate, including the matrix product after reconstruction. Selecting 2-bit storage does not make multiplication or accumulation run in 2-bit hardware.

An **error** here is computed minus reference. Absolute error measures its size without a sign. A **norm** summarizes several errors: the Euclidean norm is the square root of a sum of squared vector coordinates; the Frobenius norm does the same for every matrix cell. A **relative error** divides by a reference norm and is undefined when that reference norm is zero. No epsilon is inserted to disguise that undefined denominator.

## 3. Smallest complete candidate and units

Propose a fixed, editable W:[2,3], axes [outputFeature,inputFeature], and x:[3,1], axes [inputFeature,singleSample]. Compute y=W x:[2,1], axes [outputFeature,singleSample]. No bias, activation quantization, training, decoder execution, random initialization, batch mode, or model download is needed for this objective.

All numbers are authored, dimensionless toy measurements. Thus s has weight-units/code-step, q and z are dimensionless integers, W-error norms have weight units, and output-error norms have weight-times-input units. The units happen to be dimensionless numerically; their roles still differ. A transpose to row-feature storage would give W_row:[3,2] and x_row W_row:[1,2]. Its output-channel axis would then be the SECOND matrix axis. Never rename the first axis “channel” just because a memory layout changed.

Proposed controls:

- Six finite W entries in [-4,4], three finite x entries in [-2,2].
- b in the explicit set {2,3,4,8}; no coercion from an arbitrary integer.
- Scaling mode perTensor or perOutputChannel.
- Clipping off, or clipping on with finite L,U in [-4,4], L<U and L<=0<=U. Bounds apply globally before group calibration.
- Reset to the default below. Editing any control recomputes calibration, codes, reconstruction and BOTH reference/approximate outputs from current state.

The fixed shapes keep every contribution inspectable. The output row's sum of absolute original products is at most 3*4*2=24. An exact-real reconstruction endpoint can extend beyond a calibration endpoint by up to half a step; do not assert that reconstructed weights must remain inside the input bound [-4,4]. Finite checks remain necessary, especially during tiny-scale division.

This is a mathematical/control proposal, not a declaration of existing interfaces. Invalid types, sparse/ragged/wrong-sized inputs, invalid mode/bits, nonfinite numbers, and invalid clipping bounds must withhold results with a typed reason. Validate every input even if another operand is zero. The lead must bind these reasons to the existing error representation rather than invent a public fault-code expansion here.

## 4. Quantizer: exact-real definition and deliberate stage order

For b bits set qmin=0 and Q=qmax=2^b-1. For every original weight w:

1. Clip first: c=min(U,max(L,w)) if clipping is on, otherwise c=w. Retain BOTH w and c. Comparisons, not subtraction of displayed decimals, determine whether clipping occurred.
2. Select the scale group: all six c values for perTensor, or each outputFeature row separately for perOutputChannel.
3. For that group set a=min(0, all c), d=max(0, all c), and h=d-a.
4. If EVERY c in the group is numerically zero, select an explicitly marked zero-group convention s=1, z=0, all codes 0, all reconstructions +0. The scale is a convention, not a calibrated resolution. Otherwise h>0 and s=h/Q.
5. Compute t=(-a)/s, integer z0=RNE(t), then z=clamp(z0,0,Q).
6. For each c compute v=c/s, r=RNE(v), u=r+z, q=clamp(u,0,Q).
7. Reconstruct each weight as wHat=s*(q-z).
8. Compute y=W x, yClip=C x, and yHat=WHat x using actual reconstructed weights. Integer labels themselves are never substituted as ordinary weights.

RNE means round to nearest integer, with an exact halfway value choosing the even integer. **Round c/s BEFORE adding z.** This choice is part of the mathematical candidate. RNE(c/s+z) is a different operation at some halfway points when z is odd. It must not be substituted as an algebraic simplification.

Why choose this affine convention? It exposes an integer zero point, makes zero exactly reconstructible, covers positive-only/negative-only/mixed groups with one formula, supports a visibly nonzero zero point in the default, and separates rounding from adding the offset. Including zero avoids a zero span for constant NONZERO rows. Using the full unsigned code interval makes “b bits” unambiguous. This is one disclosed teaching policy, not a claim that all quantization libraries or hardware use this convention.

A zero point shifts the grid's origin; it is not a learned bias added to y. The represented endpoints are -s*z and s*(Q-z). Rounding z means these can differ from a and d. Display both calibration and reconstruction endpoints, and their signed differences.

For an all-positive group a=0 and z=0. For an all-negative group d=0 and ideally z=Q. A constant positive row still has interval [0,c], not [c,c]; a constant negative row similarly includes zero. Only an actually all-zero clipped group takes the zero-group branch.

### Nearest-even, including negative halfway values

For a finite real v let n=floor(v) and f=v-n. If f<1/2 choose n; if f>1/2 choose n+1; if f=1/2 choose the even member of {n,n+1}. The relevant test is integer parity, not the sign of v.

| v | RNE(v) | Reason |
| ---: | ---: | --- |
| -5/2 | -2 | -2 is even |
| -3/2 | -2 | -2 is even |
| -1/2 | 0 | 0 is even |
| 1/2 | 0 | 0 is even |
| 3/2 | 2 | 2 is even |
| 5/2 | 2 | 2 is even |

JavaScript Math.round is not this policy: Math.round(-3/2) gives -1 and Math.round(1/2) gives 1. Its negative-zero behavior also does not define the integer code policy. Do not substitute floor(v+1/2), truncate, an epsilon-based near-half test, or decimal display rounding.

At s=1,z=1,c=1/2 the chosen order gives r=0,q=1,wHat=0. Rounding c/s+z instead gives RNE(3/2)=2 and wHat=1. At c=-1/2 the chosen order again reconstructs 0, while RNE(-1/2+1)=0 would reconstruct -1. Both are distance-1/2 ties in the real lattice; they are different specified tie conventions.

## 5. Actual binary64 primitive order

RN denotes rounding one real arithmetic result to binary64, nearest/even with gradual underflow. This is separate from RNE, which produces an integer from a stored binary64 quotient.

The future binary64 path must retain this order:

- Input values are already bounded binary64 numbers. Clipping selects stored operands.
- Find a and d by comparisons including +0. Compute h=RN(d-a).
- Branch on all clipped entries being zero, not on a rounded scale having become zero.
- For a nonzero group compute s=RN(h/Q). Require h finite and positive, and s finite and STRICTLY positive.
- Compute t=RN((-a)/s); require finite; apply integer RNE; then clamp z.
- For each entry compute v=RN(c/s); require finite; integer RNE(v); exact small-integer addition u=r+z; clamp to [0,Q].
- Compute k=q-z as a small exact integer, then wHat=RN(k*s); require finite.
- For each output feature o initialize accumulator +0. Visit inputFeature i=0,1,2: p_i=RN(w[o,i]*x[i]); accumulator=RN(accumulator+p_i). Run fresh independent accumulations for W, C and WHat. Do not use y plus an error product to manufacture yHat.
- Compute per-cell differences and output differences with an explicit binary64 subtraction. For norms visit row-major matrix cells or increasing vector indices, multiply each difference by itself, add to +0 in that order, then take a binary64 square root. A formatted number never reenters the computation.

No fused multiply-add, BLAS reduction reorder, hidden float32 conversion, fused affine rearrangement, integer dot-product kernel, or lower-precision accumulator is part of this proposed baseline. This is a future implementation requirement; no actual native call inventory has been inspected or authorized. The lead must make primitive binding reviewable in its signed scope.

### Nonzero tiny span: fail, do not silently repair

Let one outputFeature row be [0,0,2^-1074], and the other [0,0,0], with clipping off and b=2. The first row is NOT a zero group. Its exact positive span and binary64 h are 2^-1074, the smallest positive binary64 subnormal. The exact scale would be 2^-1074/3, but RN(h/3)=0. Return a typed unavailable/error outcome identifying the nonzero group and scale underflow.

Do not switch to s=1, substitute the smallest positive number, add epsilon, merge this channel with another, or show fake zero error. The second all-zero row is valid by its explicit convention; it does not repair failure of the first. With b=8 the same nonzero span also fails. Other tiny positive spans that produce positive subnormal scales remain subject to finite quotient/reconstruction checks. Their binary64 errors are not covered by a normal-number relative-error formula.

A decimal draft smaller than representable binary64 that has already become zero is a DIFFERENT input-conversion issue. This candidate does not claim to preserve arbitrary exact decimal intent. The eventual input layer must explain its stored binary64 values, reject malformed/nonfinite drafts, and avoid presenting parsed zero as a measurement of a nonzero exact-real weight.

## 6. Complete default: dyadic scales and every cell

Set b=2, Q=3, clipping off,

W = [[-1, 1/2, 2],
     [-1/2, 1/4, 1]],

x = [1,2,-1]^T.

All inputs, scales, quotients, integer decisions, reconstructed weights, products, sums, differences and squared-error sums in this default are exactly representable binary64 values. The positive square roots used by some norms are separately rounded; radical expressions below state their exact-real targets.

The original products are:

| Output feature | Input-feature 0 product | Input-feature 1 product | Input-feature 2 product | Running sums from +0 | y |
| --- | --- | --- | --- | --- | ---: |
| 0 | (-1)*1=-1 | (1/2)*2=1 | 2*(-1)=-2 | -1, 0, -2 | -2 |
| 1 | (-1/2)*1=-1/2 | (1/4)*2=1/2 | 1*(-1)=-1 | -1/2, 0, -1 | -1 |

### Per-tensor calibration and codes

a=-1, d=2, h=3, s=1, t=1, z0=z=1. Reconstruction endpoints are -1 and 2.

| Cell [o,i] | w=c | v=c/s | r=RNE(v) | u=r+z | q | q-z | wHat | wHat-w |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [0,0] | -1 | -1 | -1 | 0 | 0 | -1 | -1 | 0 |
| [0,1] | 1/2 | 1/2 | 0 | 1 | 1 | 0 | 0 | -1/2 |
| [0,2] | 2 | 2 | 2 | 3 | 3 | 2 | 2 | 0 |
| [1,0] | -1/2 | -1/2 | 0 | 1 | 1 | 0 | 0 | 1/2 |
| [1,1] | 1/4 | 1/4 | 0 | 1 | 1 | 0 | 0 | -1/4 |
| [1,2] | 1 | 1 | 1 | 2 | 2 | 1 | 1 | 0 |

WHat_tensor = [[-1,0,2],[0,0,1]].

| Output feature | Product 0 | Product 1 | Product 2 | Running sums from +0 | yHat | yHat-y |
| --- | --- | --- | --- | --- | ---: | ---: |
| 0 | (-1)*1=-1 | 0*2=0 | 2*(-1)=-2 | -1,-1,-3 | -3 | -1 |
| 1 | 0*1=0 | 0*2=0 | 1*(-1)=-1 | 0,0,-1 | -1 | 0 |

The weight-error matrix is [[0,-1/2,0],[1/2,-1/4,0]]. Its squared Frobenius norm is 1/4+1/4+1/16=9/16, so its norm is 3/4. The output-error vector is [-1,0]^T, with squared norm 1 and norm 1.

### Per-output-channel calibration and codes

OutputFeature 0 retains a=-1,d=2,h=3,s=1,z=1. OutputFeature 1 has a=-1/2,d=1,h=3/2,s=1/2,t=1,z=1. Both use the SAME code endpoints 0 and 3; their reconstructed endpoints are respectively [-1,2] and [-1/2,1].

| Cell [o,i] | c | Group s | v | r | u=q | q-z | wHat | wHat-w |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [0,0] | -1 | 1 | -1 | -1 | 0 | -1 | -1 | 0 |
| [0,1] | 1/2 | 1 | 1/2 | 0 | 1 | 0 | 0 | -1/2 |
| [0,2] | 2 | 1 | 2 | 2 | 3 | 2 | 2 | 0 |
| [1,0] | -1/2 | 1/2 | -1 | -1 | 0 | -1 | -1/2 | 0 |
| [1,1] | 1/4 | 1/2 | 1/2 | 0 | 1 | 0 | 0 | -1/4 |
| [1,2] | 1 | 1/2 | 2 | 2 | 3 | 2 | 1 | 0 |

WHat_channel = [[-1,0,2],[-1/2,0,1]].

| Output feature | Product 0 | Product 1 | Product 2 | Running sums from +0 | yHat | yHat-y |
| --- | --- | --- | --- | --- | ---: | ---: |
| 0 | (-1)*1=-1 | 0*2=0 | 2*(-1)=-2 | -1,-1,-3 | -3 | -1 |
| 1 | (-1/2)*1=-1/2 | 0*2=0 | 1*(-1)=-1 | -1/2,-1/2,-3/2 | -3/2 | -1/2 |

The weight-error matrix is [[0,-1/2,0],[0,-1/4,0]], squared Frobenius norm 5/16, norm sqrt(5)/4. Output error is [-1,-1/2]^T, squared norm 5/4, norm sqrt(5)/2.

### Norms, counters and the scaling counterexample

| Quantity | Original | Per tensor | Per output channel |
| --- | --- | --- | --- |
| Weight Frobenius norm | sqrt(105)/4 | sqrt(6) | 5/2 |
| Weight error Frobenius norm vs original | 0 | 3/4 | sqrt(5)/4 |
| Maximum absolute weight error | 0 | 1/2 | 1/2 |
| Output vector | [-2,-1] | [-3,-1] | [-3,-3/2] |
| Output Euclidean norm | sqrt(5) | sqrt(10) | 3*sqrt(5)/2 |
| Output error Euclidean norm | 0 | 1 | sqrt(5)/2 |
| Relative weight error | 0 | 3/sqrt(105) | 1/sqrt(21) |
| Relative output error | 0 | 1/sqrt(5) | 1/2 |
| Clipped-low / clipped-high cells | 0 / 0 | 0 / 0 | 0 / 0 |
| Integer saturation low / high | — | 0 / 0 | 0 / 0 |
| Endpoint-code occupancy, low / high | — | 1 / 1 | 2 / 2 |
| Code equals group zero point | — | 3 | 2 |
| Reconstruction changed from c | — | 3 | 2 |
| Reconstructed cells below a / above d | — | 0 / 0 | 0 / 0 |

Per-channel scaling reduces total WEIGHT error here but increases OUTPUT error: sqrt(5)/2>1. In the per-tensor second row, errors (1/2)*1 and (-1/4)*2 cancel exactly. Per-channel scaling removes the first error and leaves the second. This is a direct counterexample to “smaller weight error always means a closer answer” and to “per-channel scaling always improves a particular output.”

At x=[0,0,0]^T both output errors are zero despite nonzero weight error. At x=[1,0,0]^T per-channel output error is zero while per-tensor output error is [0,1/2]^T. Changing x changes error propagation without changing codes or weight-error norms.

## 7. Explicit clipping intervention, including all hand products

Keep the same W,x and b=2. Enable L=-1,U=1/2 and perTensor scaling. Two original cells exceed U; none is below L.

C = [[-1,1/2,1/2],[-1/2,1/4,1/2]].

Its calibration is a=-1,d=1/2,h=3/2,s=1/2,t=2,z=2. Reconstruction endpoints are -1 and 1/2.

| Cell | w | c | c-w | v=c/s | r | u=q | wHat | wHat-c | wHat-w |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [0,0] | -1 | -1 | 0 | -2 | -2 | 0 | -1 | 0 | 0 |
| [0,1] | 1/2 | 1/2 | 0 | 1 | 1 | 3 | 1/2 | 0 | 0 |
| [0,2] | 2 | 1/2 | -3/2 | 1 | 1 | 3 | 1/2 | 0 | -3/2 |
| [1,0] | -1/2 | -1/2 | 0 | -1 | -1 | 1 | -1/2 | 0 | 0 |
| [1,1] | 1/4 | 1/4 | 0 | 1/2 | 0 | 2 | 0 | -1/4 | -1/4 |
| [1,2] | 1 | 1/2 | -1/2 | 1 | 1 | 3 | 1/2 | 0 | -1/2 |

The original products and y=[-2,-1]^T remain as in section 6; the reference is never overwritten by C.

| Matrix / output feature | Product 0 | Product 1 | Product 2 | Running sums from +0 | Output |
| --- | --- | --- | --- | --- | ---: |
| C / 0 | -1 | (1/2)*2=1 | (1/2)*(-1)=-1/2 | -1,0,-1/2 | -1/2 |
| C / 1 | -1/2 | (1/4)*2=1/2 | (1/2)*(-1)=-1/2 | -1/2,0,-1/2 | -1/2 |
| WHat / 0 | -1 | (1/2)*2=1 | (1/2)*(-1)=-1/2 | -1,0,-1/2 | -1/2 |
| WHat / 1 | -1/2 | 0*2=0 | (1/2)*(-1)=-1/2 | -1/2,-1/2,-1 | -1 |

Thus yClip=[-1/2,-1/2]^T and yHat=[-1/2,-1]^T.

| Independently computed difference | Matrix difference | Weight-error norm | Output difference | Output-error norm |
| --- | --- | --- | --- | --- |
| Clipping vs original | C-W=[[0,0,-3/2],[0,0,-1/2]] | sqrt(10)/2 | yClip-y=[3/2,1/2] | sqrt(10)/2 |
| Quantization vs clipped | WHat-C=[[0,0,0],[0,-1/4,0]] | 1/4 | yHat-yClip=[0,-1/2] | 1/2 |
| Total vs original | WHat-W=[[0,0,-3/2],[0,-1/4,-1/2]] | sqrt(41)/4 | yHat-y=[3/2,0] | 3/2 |

For completeness, ||C||F=sqrt(33)/4, ||WHat||F=sqrt(2), ||yClip||2=sqrt(2)/2 and ||yHat||2=sqrt(5)/2. Maximum absolute total weight error is 3/2; maximum absolute total output error is 3/2. Relative total errors are sqrt(41/105) in weights and 3/(2*sqrt(5)) in outputs.

The signed matrix differences add, and the signed output differences add, in this exactly represented example. Their NORMS do not add. Showing only error versus C would conceal the 3/2 output error relative to the original computation.

Here strict integer saturation is low=0,high=0. Endpoint occupancy is low=1,high=3. Zero-point-code occupancy is 1. Clipped-low=0,clipped-high=2; one cell equals U without having been clipped. One reconstructed cell differs from C; three differ from W. No reconstructed cell lies outside [a,d]. Clipping and saturation therefore cannot be inferred from endpoint-code counts.

Clipping recalibrates the grid. It is an intervention with its own error, not a guaranteed improvement, and not a claim of a statistically optimal calibration threshold.

## 8. Saturation, zero point and zero-channel counterexamples

### Symmetric calibration does not imply symmetric reconstructed endpoints

Use W=[[-3/2,0,3/2],[0,0,0]], x=[1,1,1]^T, b=2, clipping off, perOutputChannel.

For row 0: a=-3/2,d=3/2,h=3,s=1,t=3/2,z0=z=2.

| Row-0 cell | c/s | r | u | q | wHat | Error |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 | -3/2 | -2 | 0 | 0 | -2 | -1/2 |
| 1 | 0 | 0 | 2 | 2 | 0 | 0 |
| 2 | 3/2 | 2 | 4 | 3 | 1 | -1/2 |

Original row-0 products are -3/2,0,3/2; running sums -3/2,-3/2,0. Reconstructed products are -2,0,1; running sums -2,-2,-1. Row 1 has all original and reconstructed products 0; both outputs there are 0. Consequently y=[0,0]^T,yHat=[-1,0]^T, output error norm 1, weight-error norm sqrt(2)/2. Relative output error is undefined because ||y||2=0.

Row 0 has one strict high-code saturation, no low saturation, two endpoint codes, and one zero-point code. Its reconstruction endpoints are -2 and 1, differing from calibration endpoints by -1/2 on both sides. One reconstructed cell is below a; none is above d. Input clipping count is zero. Endpoint occupancy and reconstruction outside the calibrated interval are separate facts.

The second row takes the zero-group convention s=1,z=0,q=[0,0,0],wHat=[0,0,0]. It contributes three low-endpoint codes and three zero-point codes but no saturation. Counting the whole tensor gives low endpoint occupancy 4, high endpoint occupancy 1, zero-point occupancy 4, saturation low/high 0/1, and changed-reconstruction count 2. Counters must identify their group scope.

### Zero and constant rows

An all-zero original tensor, clipping off, gives C=WHat=W=0 and all three outputs zero for any valid x. Both absolute error norms are zero; both relative error norms are undefined. A zero row beside a nonzero row is an ordinary case in per-output-channel mode, not a division by zero.

If clipping on [0,1] turns a negative row into zero, the zero-group convention applies to C; the clipping error against original W remains nonzero. “Zero clipped group” does not mean “originally zero group.”

For a constant row [1,1,1] the ideal range is [0,1], s=1/3,z=0,c/s=3,q=3 and reconstruction 1. This does not use the all-zero convention. The binary64 path must still compute its scale, quotient and reconstruction in the specified order rather than replace them by this exact-real simplification.

### Ignoring the zero point changes the model

In the section-6 per-tensor default, the code matrix is [[0,1,3],[1,1,2]], s=1,z=1. Incorrectly using s*q as weights gives [[0,1,3],[1,1,2]]. Its outputs at x=[1,2,-1]^T are (0+2-3,1+2-2)=(-1,1), instead of the correct reconstructed output (-3,-1). The wrong answer differs by (2,2), because z*s*sum_i x_i=1*(1+2-1)=2 per row. The offset is applied to EACH weight before its contribution; it is not one scalar adjustment regardless of x.

## 9. Bit-width exploration: ideal rational worksheet only

The controls must eventually evaluate every selected b in binary64. The following extra table is an independently derived EXACT-REAL worksheet for the same default W,x with clipping off. It is not a set of asserted binary64 fixture values. For b>2 the scales below are not dyadic; section 10 explains why integer decisions cannot be certified by replacing the binary64 path with Fraction arithmetic.

Write s=3/Q. In perTensor mode the full code matrices and reconstructed weights are:

| b / Q | s / z | Complete code matrix | Complete WHat, in units of s |
| --- | --- | --- | --- |
| 2 / 3 | 1 / 1 | [[0,1,3],[1,1,2]] | [[-1,0,2],[0,0,1]]*s |
| 3 / 7 | 3/7 / 2 | [[0,3,7],[1,3,4]] | [[-2,1,5],[-1,1,2]]*s |
| 4 / 15 | 1/5 / 5 | [[0,7,15],[3,6,10]] | [[-5,2,10],[-2,1,5]]*s |
| 8 / 255 | 1/85 / 85 | [[0,127,255],[43,106,170]] | [[-85,42,170],[-42,21,85]]*s |

For perOutputChannel, row 0 uses the same s,z and row-0 codes; row 1 uses scale s/2 and the SAME three codes as row 0. This follows because the original row 1 is exactly half row 0 and the ideal quotient for each matching cell is the same.

Every ideal original output remains [-2,-1]. The independently substituted output sums are:

| b | Per-tensor yHat; yHat-y | ||WHat-W||F; ||yHat-y||2 | Per-channel yHat; yHat-y | ||WHat-W||F; ||yHat-y||2 |
| --- | --- | --- | --- | --- |
| 2 | [-3,-1]; [-1,0] | 3/4; 1 | [-3,-3/2]; [-1,-1/2] | sqrt(5)/4; sqrt(5)/2 |
| 3 | [-15/7,-3/7]; [-1/7,4/7] | 9/28; sqrt(17)/7 | [-15/7,-15/14]; [-1/7,-1/14] | 3*sqrt(5)/28; sqrt(5)/14 |
| 4 | [-11/5,-1]; [-1/5,0] | 3/20; 1/5 | [-11/5,-11/10]; [-1/5,-1/10] | sqrt(5)/20; sqrt(5)/10 |
| 8 | [-171/85,-1]; [-1/85,0] | 3/340; 1/85 | [-171/85,-171/170]; [-1/85,-1/170] | sqrt(5)/340; sqrt(5)/170 |

For example b=3 perTensor reconstructs [[-6/7,3/7,15/7],[-3/7,3/7,6/7]]. Products in the first row are -6/7,6/7,-15/7 and in the second -3/7,6/7,-6/7. Their sums are -15/7 and -3/7. Weight differences, in row order, are [1/7,-1/14,1/7,1/14,5/28,-1/7]; squaring over denominator 784 gives (16+4+16+4+25+16)/784=81/784.

For b=4 the weight differences are [0,-1/10,0,1/10,-1/20,0], squared sum 9/400. For b=8 they are [0,-1/170,0,1/170,-1/340,0], squared sum 9/115600. Their per-channel counterparts retain the first-row middle error and half that error in the second-row middle cell, all other errors being zero. These calculations explain the table without an executable reference.

These examples do not prove output-error monotonicity in bit width for all tensors and inputs. The lattices for different Q are generally not nested, clipping changes the reference, and cancellation depends on x.

## 10. Independent rational formula versus the actual RN boundary

An eventual independent Fraction derivation should calculate the ideal range, exact s=h/Q, integer decisions, reconstruction and exact matrix products without calling a producer. That proves the IDEAL formula for its stated input interpretation. It does not prove codes from RN(RN(d-a)/Q) and RN(c/s) match the ideal. Integer equality cannot be replaced by an output tolerance.

There are two useful future independent reference questions:

1. What does the ideal quantizer do for exact input rationals? If inputs are decimal strings, their exact-decimal meaning must be stated separately from their stored binary64 meaning.
2. What does the specified sequence of correctly rounded binary64 primitives do for the EXACT rationals encoded by its inputs? Each primitive result must be rounded before it feeds the next. This can eventually be reasoned about with exact rational interval comparisons or an independently specified binary64 rounding model. It must not call the TS quantizer or canonical producer to obtain its expected code.

No Fraction program, rounding model, bit decoder or oracle was executed for this paper.

### A concrete, manually proved code disagreement

Let b=2, Q=3, clipping off, and use

W = [[0, 1-2^-53, 2],
     [0, 0, 0]].

Use perTensor calibration, x=[0,1,0]^T. The middle first-row weight is the binary64 predecessor of 1, so every input value here is exactly representable.

Ideal range: a=0,d=2,h=2,s*=2/3,z=0. The exact ideal middle quotient is

(1-2^-53)/(2/3) = 3/2 - 3*2^-54,

strictly below 3/2. Thus ideal RNE gives q*=1 and reconstruction 2/3.

For the actual binary64 scale, define the exact integer D=6004799503160661. Since 3D=2^54-1,

s=RN(2/3)=D/2^53=2/3 - 1/(3*2^53).

This is the nearer binary64 value: the next value at this scale is one spacing 2^-53 higher; 2/3 is one third of that spacing above s.

Before rounding the division, the exact quotient using the STORED scale is

(1-2^-53)/s = (2^53-1)/D = 3/2 - 1/(2D).

It is still below 3/2. Around 3/2 the binary64 spacing is 2^-52 and the half-spacing is 2^-53. Because D>2^52,

0 < 1/(2D) < 2^-53.

Therefore the binary64 division rounds UP to the exactly representable v=3/2. Integer RNE then chooses the even integer 2. The actual code is q=2, different from ideal q*=1.

Complete ideal code matrix: [[0,1,3],[0,0,0]]. Complete binary64-path code matrix: [[0,2,3],[0,0,0]]. For the last first-row entry, 2/s is just above 3 by 1/D, less than half the spacing at 3, so RN(2/s)=3; it still codes to 3. RN(3*s)=2 because 3*s=2-2^-53 is the midpoint between 2 and its predecessor, and ties/even selects 2.

Actual reconstruction is [[0,2*s,2],[0,0,0]]; multiplication by 2 is exact here. Every matrix-vector product is zero except the selected middle contribution. Thus:

- Original y=[1-2^-53,0]^T.
- Ideal reconstructed output [2/3,0]^T and error [-1/3+2^-53,0]^T.
- Binary64-path reconstructed output [2*s,0]^T.
- The exact difference between that stored output and the stored original input is [(D+1)/2^54,0]^T: subtracting gives (2D-2^53+1)/2^53, and 3D=2^54-1 reduces the numerator to (D+1)/2. This difference is representable binary64, so the specified output subtraction returns it exactly.
- Actual weight error has only that same nonzero middle cell. Its Frobenius norm and the output-error norm have exact-real value (D+1)/2^54. The future multiply/sum/square-root norm evaluation is still a separate rounded computation.

This is a scale-rounding PLUS divide-rounding mechanism, not a mislabeled direct-decimal-to-format conversion. No experiment is claimed: each comparison above is an exact symbolic argument. Future machine checks remain UNRUN. An exact ideal Fraction result alone would be the wrong expectation for actual binary64 integer-code parity at this input.

## 11. Error identities, bounds and proof limits

In exact real arithmetic define Eclip=C-W, Eq=WHat-C, Etotal=WHat-W. Then Etotal=Eclip+Eq. With the same x,

yHat-y = Etotal*x = Eclip*x + Eq*x.

This explains the clipping example but does not mean norms add. In binary64, directly computed differences and independently accumulated products can differ in their final bits from the algebraically rearranged decomposition. Report the directly computed outputs and differences; an eventual independently evaluated decomposition residual is a distinct quantity. It must never overwrite the actual result to force an identity.

For ideal s=(d-a)/Q and z=RNE(-a/s), put t=-a/s. Both reconstructed endpoints differ from their calibration endpoints by the common shift delta=s*(t-z), with |delta|<=s/2. The reconstruction grid has spacing s. Every c in [a,d] has a nearest available grid point within s/2, including boundary cases. The centered RNE rule, followed by clamping, chooses such a point; endpoint clamping does not invalidate this ideal absolute bound. Consequently

|wHat-c| <= s/2,

and if clipping is on,

|wHat-w| <= |c-w| + s/2.

This proof assumes exact scale arithmetic, exact division and the specified lattice. It is not an exact binary64 half-step guarantee. A rounded scale changes both grid spacing and endpoint alignment; RN division can change a code as section 10 proves; reconstruction also rounds. Underflow invalidates a purely relative scale-error bound. Do not put an ideal bound on a machine inspector as if it were measured error or a proved machine invariant.

For an exact matrix E and vector x, each output error obeys

|(E*x)[o]| <= sum_i |E[o,i]|*|x[i]|.

Cauchy-Schwarz gives ||E*x||2 <= ||E||F * ||x||2. The default has ||x||2=sqrt(6). Thus the tensor bound is (3/4)*sqrt(6), while actual exact output error is 1. The channel bound is sqrt(30)/4, while actual error is sqrt(5)/2. These are bounds, not predicted equalities or comparative guarantees.

For the machine output difference, let rho(W,x) denote the exact difference between the specified binary64 matvec result and the exact-real matvec of the STORED matrix/input. The exact difference of the two stored matvec outputs equals E*x+rho(WHat,x)-rho(W,x). If the displayed output-error subtraction rounds, its own subtraction error is an additional term. A weight-only bound omits these arithmetic terms. Normal-range product/sum error analyses can support future tolerances; subnormal and halfway cases require separate reasoning. No tolerance or passing check is declared here.

Square roots of nonsquare rational squared norms, such as sqrt(5), are exact-real notation, not exact binary64 numbers. The default squared sums are exact; a runtime norm would be their binary64 square root. This separation applies even to the easy dyadic fixture.

## 12. Independent measurements and counters to retain

The later implementation should calculate these from actual current operands, per group and in total, rather than infer one count from another:

| Observable | Definition / distinction |
| --- | --- |
| Clipped low/high | Original w<L or w>U with clipping enabled; equality is not clipping |
| Input zeros / clipped zeros | Separate counts before and after clipping |
| Calibration | a,d,h, actual s, zero-group flag, z0,z, any zero-point clamp activation |
| Scaled values / integer decisions | Actual v, integer r, preclamp u, final integer q |
| Strict saturation low/high | u<0 / u>Q; u=0 or u=Q is not saturation |
| Endpoint occupancy low/high | q=0 / q=Q, whether saturation occurred or not |
| Zero-point occupancy | q=z, not merely q=0 |
| Reconstructed endpoints | Actual RN((0-z)*s), RN((Q-z)*s), plus differences from a,d |
| Reconstruction outside calibration | Actual wHat<a / wHat>d |
| Changed reconstruction | Actual wHat differs from c; separately differs from original w |
| Per-cell weight error | c-w, wHat-c, wHat-w, signed and absolute |
| All three output computations | Original y, clipped yClip, reconstructed yHat, with every product and accumulation |
| Output differences | yClip-y, yHat-yClip, yHat-y, each directly evaluated |
| Norms | Weight Frobenius and maximum absolute errors; output Euclidean and maximum absolute errors; reference norms and explicit undefined relative errors |

Counts are integers; they do not use approximate comparisons. A halfway indicator, if supplied, means the actual stored quotient is exactly halfway between adjacent integers; it is not “close to a tie.” The exact-real oracle may identify a different halfway status and must label that separately. Underflow or unavailable computation must not be replaced by a record of zero counters presented as success.

All projections should consume one eventual authoritative numerical result. The independent derivation specifies mathematical observables, not a new serialized field contract, frame kind or native-operation name.

## 13. Logical storage only

Six b-bit codes have nominal payload 6b bits: 12,18,24,48 for b=2,3,4,8. Six binary64 weights have 384 logical payload bits. One versus two scale/zero-point pairs adds metadata.

If, solely for an explicit analytic comparison, each scale is budgeted as 64 bits and each zero point as b bits, totals are 6b+64+b perTensor and 6b+2*(64+b) perOutputChannel. This gives:

| b | Codes only | With one scale/zero pair | With two scale/zero pairs |
| ---: | ---: | ---: | ---: |
| 2 | 12 | 78 | 144 |
| 3 | 18 | 85 | 152 |
| 4 | 24 | 92 | 160 |
| 8 | 48 | 120 | 192 |

This deliberately omits headers, packing/alignment, clipping settings and shape metadata. The actual candidate keeps binary64 arithmetic and may store its integer-valued codes in ordinary numeric arrays; it does not actually allocate a packed b-bit buffer or measure memory. No RAM reduction, speedup, latency, throughput, energy use, hardware support, perplexity, model quality, or deployment benefit is established by this accounting.

## 14. Five future graded concept designs

These are designs with solutions and corrective feedback, not authored grading logic or executed tests. An eventual edit must invalidate stale answers. At least questions 2–4 should use the current derived numbers or explicitly select the named default.

1. **Vocabulary / role of zero point.** At default perTensor, why can unsigned code 0 represent weight -1? Correct answer: s=1,z=1, so s*(0-1)=-1. Corrective feedback for “unsigned means nonnegative weight”: the code is nonnegative, but reconstruction subtracts the zero point. For “z is an output bias”: the offset applies per reconstructed weight before multiplication.

2. **Arithmetic and shape.** For the default perTensor, find code/reconstruction of W[1,0]=-1/2 and compute outputFeature 1. Correct answer: quotient -1/2, nearest-even r=0, q=1, reconstructed weight 0; the three products are 0,0,-1, so yHat[1]=-1. Feedback for q=0: nearest-even sends -1/2 to 0 before adding z. Feedback for a three-coordinate output: W has two output rows, so y:[2,1].

3. **Clipping versus total error.** In the section-7 intervention, give yHat-yClip and yHat-y. Correct answers: [0,-1/2] and [3/2,0]. Feedback for reporting only 1/2: that measures the output norm against already clipped weights and omits the changed reference. Show the original and clipped products in the feedback.

4. **Edit prediction / scaling.** At the default x, does moving to perOutputChannel improve both weight and output error? Correct answer: weight Frobenius norm decreases from 3/4 to sqrt(5)/4, output norm increases from 1 to sqrt(5)/2. Feedback must expose second-row cancellation. A follow-up at x=[1,0,0]^T reverses the output comparison, demonstrating input dependence.

5. **Transfer / boundary.** A nonzero channel [0,0,2^-1074] at b=2 yields a binary64 scale zero. May it take the all-zero convention? Correct answer: no; the clipped entries are not all zero, so scale underflow requires a typed unavailable reason. Feedback contrasts that channel with an actually all-zero row and explains why s=1 or an epsilon would change the experiment. A deeper extension asks why the ideal code in section 10 is 1 while the binary64-path code is 2; the answer must name scale rounding, division rounding to 3/2, then nearest-even integer rounding.

Future presentation needs labeled numeric inputs, keyboard/touch-equivalent controls, readable output-feature/input-feature axes, scrollable complete cell tables, reset, visible invalid reasons, and spoken updates of actual results. Color alone cannot carry error or saturation meaning. Replay and inspector values must agree with the selected computation. No browser or accessibility result is asserted by listing these requirements.

## 15. Reuse audit and narrow recommendation

Text inspected in the immutable canonical earlier book:

- Interactive-Mathematical-Foundations-Book/src/math/numerical-computing/floating.ts, in full.
- Its floating-point-representation.mdx and rounding-representation-error.mdx chapters.
- Its code/python/rounding_representation_error.py, as text only.
- The actual curriculum registration establishing VIII.1 and VIII.2.

The earlier floating.ts performs exact rational-to-IEEE-format encoding with nearest/even significand rounding; its private nearestInteger receives a nonnegative rational after absolute value handling. That is useful evidence for rounding pedagogy and independent conversion methodology. It is not an exposed signed affine weight quantizer. Its encode/decode/representation/roundedSum calculations describe IEEE exponent/fraction formats and exact rational conversion errors, whereas this chapter needs bounded integer codes, per-output-feature affine calibration, clipping, saturation and a real reconstructed matrix product.

The earlier rounding chapter usefully separates intended decimal, stored operand and arithmetic evaluation errors. Reuse that explanatory distinction. Do not runtime-import an old-book kernel, copy a private positive-only helper and assume negative ties work, or route integer quantization through FP16/BF16 format emulation. Earlier books stay read-only.

Current Book IV src/platform/numerics.ts was read as text. It supplies finite/bounded input checks, a NumericalFault/unavailable pattern, tensors and other mathematical helpers; this paper changes none of them. Its inspected tensor helper returns float64 records. Do not silently pretend that it creates a new packed-bit storage dtype or infer a public code-tensor API from its general interfaces.

**Recommendation after the lead signs actual scope:** author a small Part-local integer affine quantizer for the needed scope, following this explicit negative-tie policy and stage order. Reuse existing local validation/error conventions where applicable, but let the owner decide any shared representation work. Reconstruct ordinary binary64 weights and perform the actual ordered matvec. Keep prior precision kernels and all protected references read-only. No generic quantization framework, format selection matrix, model loader, hardware abstraction, or training wrapper is justified.

Potential later application reach, for the lead to assign rather than this worker to edit: Part-local producer and displayed canonical source; independent oracle and compact cases; chapter/lab and five graded concepts; owner-authorized trace/representation binding; tests and curriculum availability integration. No caller, export, fixture or manifest is changed by this paper. Those future assignments need disjoint owners.

## 16. Precise owner decisions before application work

1. Obtain and identify the ACTUAL IV-62 source checkpoint; independently issue the lead-signed IV-63 scope. This paper neither certifies the former nor substitutes for the latter.
2. Adopt or reject the fixed [2,3] column-weight / [3,1] input scope, bounded edits and no-bias, weight-only matvec. If adopting row-feature storage instead, explicitly transpose and name outputFeature as its second weight axis.
3. Sign the unsigned [0,2^b-1] code range, b set {2,3,4,8}, inclusion of zero in calibration, s=(d-a)/Q, clipped-group calibration, centered RNE before adding z, and integer clamp order. A shifted RNE policy requires new halfway derivations, not a silent substitution.
4. Sign true nearest/even including negative halfway values; bind it to a reviewed implementation without Math.round substitution or near-tie epsilon.
5. Sign clipping off/default and the explicit shared [L,U] intervention before calibration. Preserve W and C and all three output computations. Decide whether to expose the named clipping preset.
6. Sign the per-output-feature grouping and all-zero clipped-group convention. A nonzero scale that underflows to zero must be typed unavailable; owner chooses the existing error carrier/reason text. No new public error enum is granted here.
7. Bind the exact binary64 primitive order, finite checks, integer decisions and reconstruction to actual source. Decide how to expose raw quotients, preclamp codes, endpoints, counters and norms using existing authorized representation. No invented frame/native inventory from this paper is binding.
8. Distinguish the ideal rational reference from an independent RN-path reference, especially section 10. Require exact code/counter comparisons; specify defensible numeric-output comparisons later without choosing tolerances from observed failures.
9. Choose the minimal pedagogical projections and current-number grading behavior. Keep original/clipped/quantized errors visible and accessible. No quality or performance guarantee belongs in copy.
10. Keep all execution deferred until the human releases the FluxGeo hold and authorizes the appropriate owner validation. No application checkpoint, runtime acceptance, publication, licensing decision or continuation is authorized by this preparation.

## 17. Bounded stop and handoff

The substantive independent derivation is saved in this one paper before any new IV-61/62/63 producer/canonical/oracle or owner IV-63 reading. This worker does not proceed to such reading or application work. Manual reasoning is the authority claimed here; runtime fidelity remains unvalidated.

All checks UNRUN: numerical scratch, Python/Fraction/NumPy, imports, runtime discovery, AST/parser/introspection, fixture generation, oracle execution, self-checks, tests, typecheck, compilation/build, browser/UI, profiling, installs, Git inspection/commit and application/source-binding acceptance. No model, API, training or measured timing was used.

Runtime numerical execution: 0. Nested/spawned/resumed/delegated agents: 0. Apps, goals and idle loops: 0. Global lead concurrency was not inspected; this worker launched nobody. Only literal source/prose reading and literal text writes to this one paper were performed, including correction of a manually noticed algebra factor and clipping-count wording. Stop now without waiting for signature.

**IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED**
