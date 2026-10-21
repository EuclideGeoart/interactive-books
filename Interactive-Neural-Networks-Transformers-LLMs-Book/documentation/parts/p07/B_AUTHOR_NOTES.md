# Packet B Role A — stable implementation contract

Role A source implementation complete. No runtime validation authorized or executed. Signed documentation/dispatch/p07b.md controls all serialization and numerical order. Prior sources, IV08/25, shared files and manifests remain read-only for this role.

## Stable APIs for B/C/D

- model/ffn.ts: frozen FFN_PARAMETERS (17 fields), frozen FFN_DEFAULTS (31 fields), ffnState(state): Record<string,number>, feedForward(s,input:TensorRecord,trace:ComponentTrace,prefix='ffn') -> {output:TensorRecord,tensors:TensorRecord[],aliases:Record<string,number>}.
- model/iv32.ts: frozen DEFAULT_IV32, deriveIV32(state):NumericalResult. Tensor order X,W1,b1,Z,Hidden,W2,b2,F. Setup then all hidden affines, all ReLUs, all outputs. Summary f aliases, B,T,M, pre aliases,h aliases, full flattened trace.
- model/block.ts: frozen BLOCK_DEFAULTS (81 fields), blockState(state):Record<string,number>. The full block computation is implemented in deriveIV33; no generalized engine.
- model/iv33.ts: frozen DEFAULT_IV33, deriveIV33(state):NumericalResult. Actual featureNorm/sameShapeAdd and projectHeads/attendHeads/joinHeads reuse. N1 -> attention -> R1 -> N2 -> FFN -> Y; original X retained on first skip, R1 on second. Signed 48-tensor, alias and trace order. No headState call on derived N1. Entire unavailable on any fault, no partial result.
- IV32Lab/IV33Lab use LessonLab with grouped native numeric controls. FfnView/BlockView consume saved records; BlockView adapts prefixed saved attention records for the read-only HeadView. No mathematics rerun in a view.

## Stable five exercise outlines per chapter

IV32:
1. `token-wise`: one token's two features enter the same shared 2->3->2 FFN; shared parameters do not mix forward tokens. Correct option index 1.
2. `ffn-shapes`: X[B,T,2] W1[2,3] -> Z[B,T,3], W2[3,2] -> F[B,T,2]. Correct index 2.
3. `live-ffn`: current saved ffn_output_0_0_0 products/running sums and bias yield F[0,0,0]; coordinate fixed independently of view selectors. Correct index 0.
4. `token-edit`: with T>=2, edit only x010; F[0,0,:] stays unchanged, only that edited token's row can change, and shared weights stay fixed. Correct index 2.
5. `equal-outputs`: zero W2 and b2 produces equal zero outputs for distinct input rows; equality cannot prove equality of inputs; nonzero b2 would instead produce that shared bias. Correct index 1.

IV33:
1. `pre-norm-order`: LN1(X) -> MHA -> X+A -> LN2(R1) -> FFN -> R1+F; M=3 hidden features differs from H heads. Correct index 1.
2. `first-residual`: fixed default X[0,0,:]=(3,1), A[0,0,:]=(0,1), so R1=(3,2), before LN2. Correct index 2.
3. `live-block`: saved r2_0_0_0 skip and branch yield Y[0,0,0], fixed independently of view selectors. Correct index 0.
4. `zero-wo`: setting every active WO entry to zero makes A=0 and R1=X, but FFN(LN2(X)) can still change final Y; default FFN with row (3,1) is a concrete counterexample. Correct index 2.
5. `zero-ffn`: zero W2 AND b2 gives F=0 and Y=R1, which need not equal X when attention is nonzero; zero W1 alone is insufficient if b1/b2 are nonzero. Correct index 1.

All questions include corrective reasoning in the authored labs. Live questions use saved outputs and distinct symbolic distractors; no calculation is rerun to generate choices. Final lab sources are ready for C/D read-only alignment.

## Scope and deferred evidence

Only the ten signed Role A new files are writable. Python, oracle, fixture and test sources belong to other roles; registration/integration belongs to owner. No new dependency, generalized tensor engine, training, dropout, output softmax, optional residual or architecture variant is added. All tests/typechecks/builds/Python/oracles/browser/a11y and numerical execution remain UNEXECUTED. Nested agents 0; heavy commands 0.

## Completed Role A paths

All paths below are relative to the exact root `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book`:

- src/parts/p07/model/ffn.ts
- src/parts/p07/model/block.ts
- src/parts/p07/model/iv32.ts
- src/parts/p07/model/iv33.ts
- src/parts/p07/IV32Lab.tsx
- src/parts/p07/IV33Lab.tsx
- src/parts/p07/FfnView.tsx
- src/parts/p07/BlockView.tsx
- src/parts/p07/b_controls.ts
- documentation/parts/p07/B_AUTHOR_NOTES.md

No other Role A write occurred. No Git mutation or commit; shared files, manifests, chapters, Python, fixtures, oracles and tests remain in their assigned lanes. Existing concurrent owner/role edits are preserved. The one durable worktree was read as locked at source baseline 2d3ae8e6bd18a1cd1a0145a2b5dfc457790de1f5. This note does not assert the shared worktree stayed at that HEAD while peers continued.

## Source review and manual identities

Read complete AGENTS.md, master execution assignment, signed p07b/p07a, architecture draft, plan32/33, full existing component/head kernels, tensor/trace/LessonLab contracts and prior controls/views before implementing. Read owner V3/V5 source, current canonical helpers/wrappers, independent IV32 unit source and final C exercise outlines afterward without importing/evaluating any authored program. Current model/schema comparisons and all ten question answers were manually inspected. Owner-requested FFN_DEFAULTS annotation is `Readonly<Record<string,number>>`, preserving numeric B/T/X access through its dynamic default spread. This is a source-type decision, not compiler evidence.

FFN raw state is exactly B,T,12 X fields,17 parameters in signed insertion order. The reusable helper accepts only dense finite float64 [B,T,2] with B,T,D axes and validates all 17 finite parameters; it deliberately permits finite derived rows outside the editor's raw [-4,4] bounds. All hidden affines precede all ReLUs, followed by outputs; multiply then immediately accumulate hidden features m=0,1,2 from zero, bias last. Products are serialized before all running sums, as signed. Stage aliases are all pre, all h, all f. Caller X is followed by seven FFN tensors in IV32; summary puts F aliases first. Manual step counts 1+8BT give default25 and max49.

Manual default FFN expansion: Z=(x0,x1,x0-x1), h=max(0,Z) coordinatewise, F0=h0/2+h2/4, F1=-h1/2+h2/4. Batch0 Z=(3,1,2),(2,2,0),(-1,1,-2), h=(3,1,2),(2,2,0),(0,1,0), F=(2,0),(1,-1),(0,-1/2). Batch1 F=(1,1/2),(0,0),(0,-3/2). First row products/running sums for d0 are (3/2,0,1/2)/(3/2,3/2,2), and d1 (0,-1/2,1/2)/(0,-1/2,0), output biases zero. These are hand identities, not executed observations.

Block raw state preserves all original 54 head-key positions with NORM_DEFAULTS X values, then exact 17 FFN fields and ten independent norm fields. Only original raw head fields pass headState. Derived N1 replaces actual active X in a complete head state and directly enters projectHeads/attendHeads/joinHeads, with no clipping or headState call. The child trace is real; only setup is dropped. All other steps retain original input/output order, equation and explanation with attn_ IDs and Attention: labels. All 22 real child tensors retain original suffix case, shape, axes, values, dtype and precision, prefixed literally with Attn: Attnallowed, Attnlogits, Attnprobabilities stay lowercase. AttnX is N1 and the allowed mask stays bool.

Actual featureNorm('layer',...) handles LN1 and LN2 independently; both residuals use actual sameShapeAdd. Original X and then R1 remain the skips. The 48-tensor order is X;8N1;22Attn;R1;8N2;7FFN;Y. Summary is final y aliases, B,T,H,Dk,Dv,M, n1 aliases, actual attention aliases projected/attended/joined with attn_, r1 aliases, n2 aliases, FFN pre/h/f aliases with ff_, then every actual flattened full-trace output. No duplicate/shadowing stage aliases or step.state. Any fault returns only unavailable, never partial records. Default136 and max364 records follow the signed manual counts, below componentTrace's512 cap.

Full manual default chain, also visible in IV33Lab: N1=(1/2,-1/2),(0,0),(-1/2,1/2). With s=exp(1/4), E=1+s+s² and a=(1-s²)/(2E), both heads have probability rows (1,0,0),(1/2,1/2,0),(1,s,s²)/E because Q/K both flip sign. Head0 outputs (1/2,1/4,a), head1 their negatives. Actual WO gives A=(0,1),(0,1/2),(0,2a), so R1=(3,2),(2,5/2),(-1,1+2a). LN2 means are 5/2,9/4,a, variances1/4,1/16,(1+a)²; denominators sqrt13/2,7/4,sqrt((1+a)²+3). With u=1/sqrt13 and v=(1+a)/sqrt((1+a)²+3)>0, N2=(u,-u),(-1/7,1/7),(-v,v); FFN=(u,u/2),(0,-1/14),(0,-v/2); Y=(3+u,2+u/2),(2,17/7),(-1,1+2a-v/2). Distinct head projections can still yield equal maps.

Views perform indexing, selection and saved-record formatting only. HeadView receives a read-only projection that strips the exact saved attention prefixes, with a unique IV-33-attention namespace; its local X/Y are explicitly scoped as N1/A. FfnView uses N2 for IV33 and X for IV32. No derive/helper arithmetic is called inside either view or any quiz. Native closed parameter groups expose all31/81 fields; dimensions/masks/epsilons remain visible. Every new table has a caption and labelled keyboard-focusable scroll region. View selectors do not change model inputs; live graded coordinates stay fixed. Each quiz answer sequence is [1,2,0,2,1]. Full raw-source MDX/Python display and registration remain C/B/owner responsibilities.

## Caveats and future owner entry points

Fixed width-two LayerNorm/three-hidden FFN and the existing bounded p06 head shapes are intentional scope. ReLU can discard information and is not differentiable at zero; this source makes forward-only claims. Zero W2 with zero b2 proves F=0 and Y=R1, not necessarily X. Zero WO proves A=0 and R1=X for a defined result, but the FFN can still change Y; a fully masked row remains unavailable even with WO=0. Zero W1 alone need not remove a biased FFN. Normalization/residuals do not prove gradient or training stability. Epsilon3 is a hand-friendly default, not a production recommendation. Actual sqrt/exp rounding, cancellation, large-shift low-bit loss and allowed underflow require the predeclared conditioned owner/oracle checks after clearance. Prior IV08/25 contracts and old helper fault behavior are unchanged by these sources; runtime acceptance/freeze remains deferred.

Deferred owner entry points include tests/unit/p07/iv32.test.ts and iv33.test.ts; tests/unit/platform/p07b-ffn-gradient.test.ts and p07b-python-parity.test.ts; independent oracle/p07/iv32_fraction.py and iv33_decimal.py; canonical code/python/p07/iv32.py and iv33.py; packet browser specs and complete compilation/build/accessibility/offline integration. These are references to assigned source, not a statement that every peer file was finalized at this instant. Owner V3/V5 were read as text only. Python's known p06 NumericalFault adapter belongs to B and was manually inspected; no earlier helper was edited.

Unexecuted: all tests, typecheck, compile/build, server, browser/Playwright, screenshots, automated accessibility, installs, numerical Python/NumPy/Torch, oracle/reference/scratch calculations, fixture generation, training, profiling and benchmarks. No authored module was imported, evaluated or syntax-compiled. Only source reads/manual algebra, stdlib text edits, source writes and cheap read-only Git inspection were used. No runtime assertion passed by this role; no shared integration change is requested at this handoff.

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED

0 nested agents; 0 heavy processes.

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED
