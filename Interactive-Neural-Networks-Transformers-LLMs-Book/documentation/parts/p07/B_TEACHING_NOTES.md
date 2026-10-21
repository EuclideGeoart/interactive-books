# Packet B Role C — IV-32 / IV-33 teaching source

Status: SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED. The two chapters are authored and manually aligned against the actual finished models, labs, views, controls and Python sources. No execution or runtime acceptance is claimed. Role C owns only the following three files in the single Book IV development worktree:

- `src/parts/p07/chapters/position-wise-feed-forward-networks.mdx`
- `src/parts/p07/chapters/a-complete-transformer-block.mdx`
- `documentation/parts/p07/B_TEACHING_NOTES.md`

Root: `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book`.

## Authority, boundaries and source reading

Read COMPLETE AGENTS.md, SOL_ULTRA_MASTER_EXECUTION_ASSIGNMENT.md, signed dispatch/p07b.md, referenced signed p07a.md, PACKET_B_ARCHITECTURE_DRAFT.md, NUMERICAL_PLATFORM_API.md, exact entries 32/33 in both dossier CURRICULUM_PLAN.json and src/curriculum/plan.json, chapter-authoring standard, verified prior-book prerequisite mapping and actual platform numerical/LessonLab/PythonSource/PrerequisiteLink contracts. Prior Part VII chapter/lab patterns and actual component and head kernels were read without edits.

Actual new mathematical source read: model/ffn.ts, iv32.ts, block.ts, iv33.ts; Python iv32.py, iv33.py, ffn_reference.py, block_reference.py. Reused Python component_reference.py and head_reference.py were inspected as text. Final actual IV32Lab.tsx, IV33Lab.tsx, FfnView.tsx, BlockView.tsx and b_controls.ts were read in full after appearing, alongside reused p06 controls. Exercise prompts, options, answer indices, corrective explanations, fixed live coordinates, native group names and saved-record projections were inspected directly, not inferred from B_AUTHOR_NOTES alone.

No changes to old Part sources, shared/platform files, manifests, curriculum, owner ledgers, tests, Python, models, protected IV08/25 or other Books. No Git mutations or commits were performed. IV08 and IV25 remain source-protected, not runtime-frozen. No nested spawning/resuming/delegation. All shell commands explicitly select the absolute Book IV cwd; sibling writes use require_escalated. Python used only standard-library text replacement, never numerical work, an authored import, evaluation or syntax compilation.

## Teaching inventory

Both files use plan-exact names, slugs and prerequisite lists. Early client:load labs import the actual IV32Lab/IV33Lab modules; reset/edit/navigation instructions precede derivations. Vocabulary defines tensor/feature/token/batch/axes, affine parameters, position-wise sharing, feed-forward network (FFN), multilayer perceptron (MLP), rectified linear unit (ReLU), and locally in IV33 layer normalization (LN), pre-norm and multi-head attention (MHA), query/key/value, causal mask, logits and softmax. Binary64/float64 and finite precision are distinguished from exact real hand expressions.

All manually authored tables have a labelled, keyboard-focusable table-scroll region. No chapter-authored derivation runs in MDX/JSX. Raw imports supply exact maintained Python source to PythonSource via its source prop. IV32 displays wrapper, FFN helper and reused component helper. IV33 displays its wrapper, block helper, isolated IV32 wrapper, FFN helper and both reused component/head helpers. The extra IV32 wrapper listing makes the component-to-block reuse inspectable without presenting a replacement implementation.

Prior books are linked using PrerequisiteLink and registry identities: II.9 matrix-vector, II.10 matrix-composition, VIII.3 conditioning and III-41 Composition and Learned Representations. No HTTP/browser link validation was performed. Existing planned-link handling belongs to the owner registry, not these chapters. Local bridges IV32 -> IV33 -> IV34 follow the exact plan; IV34 is not implemented by this role.

## Manual math coverage and meaning

IV32 gives every default W1/W2/bias value and all nine hidden-affine product pairs, sums, bias additions and ReLU values. It gives all six output triples of products, every immediate running sum from zero and output-bias addition. Batch-zero outputs are (2,0),(1,-1),(0,-1/2). All hidden affines precede all ReLUs before outputs, matching the helper's stage order. Shapes explicitly distinguish D=2 features from M=3 hidden width; no batch/token index is a contracted axis. Row-vector and Book II column-vector conventions are reconciled by transpose. The 17 shared parameters and 31-field exact raw state are explained without claiming a runtime check.

IV33 derives all three tokens through both independent LayerNorms, actual Q/K/V projections in both heads, all nine score cells per head, causal permissions, stable softmax terms/denominators/probabilities, all six per-head weighted mixtures, head concatenation, all six WO output calculations, both six-coordinate residual additions and the FFN's nine hidden/six output calculations. LN statistics include feature sums/means, centering, squares, population-variance division, epsilon addition, denominator, feature division, gamma and beta. LN2 reads R1 rather than X or N1.

Exact real authority: s=exp(1/4), E=1+s+s², a=(1-s²)/(2E); N1=(1/2,-1/2),(0,0),(-1/2,1/2). Actual head-zero outputs (1/2,1/4,a), head-one their negatives. Both maps coincide because Q and K both change sign, not because head outputs are shared or averaged. Actual default WO gives A=(0,1),(0,1/2),(0,2a). R1=(3,2),(2,5/2),(-1,1+2a). With u=1/sqrt(13), v=(1+a)/sqrt((1+a)²+3), and -1/2<a<0 proving v>0: N2=(u,-u),(-1/7,1/7),(-v,v); FFN=(u,u/2),(0,-1/14),(0,-v/2); Y=(3+u,2+u/2),(2,17/7),(-1,1+2a-v/2). These are manual expressions, never measured output or generated fixtures. Stable quotient simplification by s² is labelled algebra, not an altered executable operation order.

## Ten matched corrective outlines — actual final lab source confirmed

Actual authored answer indices in each lab are [1,2,0,2,1], zero-based. This is source inspection of the return arrays, not an executed grading check. The MDX outlines explain the same reasoning rather than copying option text.

IV32:
1. token-wise: same 2->3->2 MLP per token, shared weights do not mix tokens; index 1.
2. ffn-shapes: X[B,T,2] -> Z/Hidden[B,T,3] -> F[B,T,2]; index 2.
3. live-ffn: actual ffn_output_0_0_0 products/running sums plus bias yield F[0,0,0], independent of selectors; index 0.
4. token-edit: with T>=2 edit only x010; F[0,0,:] unchanged, only edited token can change; index 2.
5. equal-outputs: zero W2 AND b2 give equal zero outputs for distinct inputs; nonzero b2 yields shared bias; index 1.

IV33:
1. pre-norm-order: LN1(X), MHA, X+A, LN2(R1), FFN, R1+F; M differs from H; index 1.
2. first-residual: fixed X=(3,1), A=(0,1) give R1=(3,2), before LN2; index 2.
3. live-block: actual r2_0_0_0 skip+branch yield Y[0,0,0], independent of selectors; index 0.
4. zero-wo: active WO=0 gives A=0,R1=X, but FFN(LN2(X)) can still change Y; unchanged Q/K/V/probabilities are upstream. The default first row becomes (7/2,5/4); fully masked attention remains unavailable. Index 2.
5. zero-ffn: W2=0 AND b2=0 give F=0,Y=R1, not necessarily X; W1=0 alone insufficient with biases; index 1.

## Caveats and deferred owner work

ReLU is many-to-one and nondifferentiable at zero, though its forward value there is zero. A shared-weight edit may have no visible effect on a row because of ReLU or zero coefficients. Zero output weights require zero output bias to force a zero FFN. Zero WO only removes the attention branch. Positive epsilon is inside sqrt; epsilon=3 is a hand-friendly teaching choice, not a production recommendation. Population variance divides by D rather than D-1; affine parameters can alter normalized statistics. No proof of gradient/training stability or learned ability follows.

Raw editor bounds are distinct from legitimate finite derived inputs; N1 must not be clipped or passed back through raw head_state bounds. Masks remove keys, preserve queries, and share validity across batches/heads. Any fully masked query invalidates the entire block. Python must adapt the p06 helper's distinct NumericalFault to the component class with the same code/reason, and locate the head helper relative to its own file. Actual adapter source was inspected without execution. Allowed exponential underflow differs from exact forbidden zero; stable softmax does not remove cancellation or low-bit loss from a large common shift. Owner predeclared conditioning budgets and independent review remain necessary.

Unexecuted: all tests, typecheck/compile/build, servers, browsers/Playwright/screenshots/accessibility, installs, numerical Python/NumPy/Torch, oracle/reference execution, scratch calculations, fixture generation, training, profiling and benchmarks. No MDX compilation/rendering, Python import, dependency resolution, live interaction, full numeric parity, offline or URL/network check occurred. Owner alone integrates manifests/registry and runs validation after explicit human FluxGeo M4/M5 clearance. Role C supplies no runtime acceptance or freeze.

Completed manual source review: plan/frontmatter identities; all default products and symbolic expressions; actual final lab question arrays and corrective reasoning; native control-group names and view-only selectors; raw-source imports; labelled focusable wrappers around every teaching table. No discrepancy requiring a shared-source change was found in this read. MDX rendering, module resolution, runtime interaction and cross-language parity remain unverified. Registration, integration and independent validation belong to the owner.

Nested agents: 0. Heavy processes: 0.

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED
