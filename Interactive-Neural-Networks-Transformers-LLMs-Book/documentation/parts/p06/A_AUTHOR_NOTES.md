# Role A: Part VI source contract and handoff

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED

Only Role A's ten new local sources listed below were written. Zero nested agents; zero heavy processes. Signed dispatch p06.md and exact plan27–29 govern. No validation executed, Git mutations, shared/manifest edits, old-Part writes or other-Book writes.

## Stable interface published for B/C/D

- `model/iv27.ts`: frozen `DEFAULT_IV27`, pure `deriveIV27(state): NumericalResult`.
- `model/iv28.ts`: frozen `DEFAULT_IV28`, pure `deriveIV28(state): NumericalResult`.
- `model/iv29.ts`: frozen `DEFAULT_IV29`, pure `deriveIV29(state): NumericalResult`.
- `model/heads.ts`: frozen `HEAD_DEFAULTS` (41), `ATTENTION_HEAD_DEFAULTS` (46), `OUTPUT_HEAD_DEFAULTS` (54); `headState(state,stage:27|28|29)`, `headTrace()`, `splitHeads(id,values,B,T,H,F,features,trace)`, `projectHeads(s,trace)`, `attendHeads(s,projected,trace)`, `joinHeads(s,attended,trace)`.
- `splitHeads('Q',...)` returns `{split,heads,tensors}` with QSplit/QHeads. The K/V forms use their own names; tensors are detached from input and each other. Exact shape validation precedes finite-value traversal.
- Project result arrays: X,WQ,WK,WV,QConcat,KConcat,VConcat,QSplit,QHeads,KSplit,KHeads,VSplit,VHeads; stage-local `aliases`, 13 stage-local `tensors`.
- Attend result arrays: raw,scores,allowed (boolean),logits,probabilities,OHeads; stage-local `aliases`, six stage-local `tensors` (19 in IV28 wrapper).
- Join result arrays: C,WO,Y; stage-local `aliases`, three stage-local `tensors` (22 in IV29 wrapper).
- Wrappers explicitly concatenate stages. Output summaries begin B,T,H,Dk,Dv; stage aliases follow, then all `${step.id}_${outputKey}` trace aliases. No step.state. Exact signed IDs, input/output keys, order and axes in dispatch are retained.
- Default UI exports: `IV27Lab.tsx`, `IV28Lab.tsx`, `IV29Lab.tsx`. Shared local view: `HeadView.tsx`. Local controls only; no shared UI edits.
- Exactly four IV27 groups, in order: Input token rows X; Query projection WQ; Key projection WK; Value projection WV. IV28 keeps these and IV29 appends Output projection WO. Open the native matrix disclosure before editing. Dimensions and mask/shift controls remain ungrouped.

## Five exercise outlines (MDX must match)

IV27 Separating Attention Heads and Dimensions (`separating-attention-heads-and-dimensions`; prerequisite IV25):
1. `head-axis`: H counts independent attention heads, not hidden-layer width or token count.
2. `split-shape`: [1,3,4] at H2,Dk2 reshapes to [1,3,2,2], then permutes to [1,2,3,2].
3. `live-projection`: read project_Q_0_0_0_0 actual product0/product1/value and add the two products.
4. `head-edit`: changing only wq010 (head1 feature0 input0) may change active head1 Q but leaves head0 Q, all K and V unchanged; inactive head1 changes no active projection.
5. `layout-counterexample`: reshape preserves flat order, but moving the head axis generally changes it; a mismatched packed feature count must be rejected.

IV28 Independent Attention Heads (`independent-attention-heads`; prerequisite IV27):
1. `independent-path`: each B/H/query has its own key probability row and uses that row on its own head's V.
2. `head-output-shape`: B1,H2,T3,Dv2 gives OHeads [1,2,3,2]; Dk is contracted in scores.
3. `live-head-mix`: sum actual saved products in head_mix_0_0_0_0 using its recorded running sums.
4. `value-head-edit`: changing only wv010 may change active head1 V/O but leaves every Q/K/P and head0 O unchanged.
5. `equal-or-masked`: independent heads may coincide; fully masking even one row makes the whole result unavailable, never uniform.

IV29 Head Concatenation and Output Projection (`head-concatenation-and-output-projection`; prerequisites IV28 and II.10):
1. `concatenation`: joins actual head/feature coordinates in h*Dv+f order; no averaging.
2. `output-shape`: H2,Dv2 makes C [B,T,4], WO [4,2], Y [B,T,2].
3. `live-output`: sum all saved output_0_0_0 products from zero to its final value.
4. `wo-only-edit`: WO-only edits may change Y but cannot change projection, probabilities, OHeads or C.
5. `signed-output`: C=(1/2,3/4), WO rows (1,1),(1,-1) gives Y=(5/4,-1/4); Y is not normalized.

## Manual mathematical cross-check and deferred checks

H1,Dk=Dv2 maps head0 weights to IV25's two columns exactly; after removing the singleton H axis, X/Q/K/V/raw/scores/allowed/logits/P/O use IV25's operation order. No protected source was edited. Real causal default with e=exp(1): head0 O=[1,1/2,2e/(1+2e)], head1 O=[0,e/(1+e),2e/(1+2e)]; C joins those coordinates. Default WO rows (1,1),(1,-1) give Y=(1,1),(1/2+e/(1+e),1/2-e/(1+e)),(4e/(1+2e),0).

Binary64 is approximate: a large common shift can change rounded probabilities; allowed tiny exponentials can underflow while mask-forbidden probabilities are exactly zero. No claim of learned head specialization or necessarily different heads. Runtime/type/build/browser/accessibility/parity/oracle/test execution is deferred to the owner after explicit clearance. D owns test/oracle sources; no duplicate test files are authored by A.

## Completed Role A paths

All paths below are relative to the sole authorized root `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book`:

- `src/parts/p06/model/heads.ts`
- `src/parts/p06/model/iv27.ts`
- `src/parts/p06/model/iv28.ts`
- `src/parts/p06/model/iv29.ts`
- `src/parts/p06/IV27Lab.tsx`
- `src/parts/p06/IV28Lab.tsx`
- `src/parts/p06/IV29Lab.tsx`
- `src/parts/p06/HeadView.tsx`
- `src/parts/p06/controls.ts`
- `documentation/parts/p06/A_AUTHOR_NOTES.md`

## Final manual/source review

The nine implementation files are authored, with exact plan titles and all fifteen graded exercises. C's three chapter exercise outlines match their IDs and mathematical answers by text inspection. B's completed Python notes report the same numeric stage boundaries, scalar operation order, output-key insertion order, 13/19/22 tensor totals and 41/46/54 states; no parity process was run. The owner subsequently reported full TS/final Python numeric-contract alignment by inspection and requested an exported-helper boundary correction: headState now rejects any runtime stage other than 27/28/29 with NumericalFault INVALID_INPUT before default selection. The three wrappers retain their valid stage choices.

Manual index review: projection column h*F+f retains both input rows, split preserves flat order, and each separate permutation reads ((b*T+t)*(H*F)+h*F+f) into ((b*H+h)*T+t)*F+f. Concatenation applies the inverse indexed copy into C[b,t,h*Dv+f]. The selected IV27 token/value-feature coordinate now displays the actual saved V permutation record and both storage offsets; token/query matrix rows identify the selected position. Every local table uses a labelled focusable scroll region, and native selectors change only the inspected records. Owner UI/prose review is still separate from runtime validation.

Manual maximum trace count: setup1 + projection72 + reshape3 + permutation72 + scores36 + softmax rows12 + head mixes24 + concat24 + output12 =256, below the512 cap. These are hand counts, not executed results. For H1,Dk=Dv2, projecting the same input/weights and removing H preserves IV25's two-product score and ascending-key weighted-sum arithmetic. Default Y's second middle coordinate is negative; the final row's zero follows equal head outputs with opposite WO coefficients, without normalization. Cancellation and tiny nonzero tails require the owner's independently predeclared error budgets.

All tests, compile/typecheck/build, dev servers, browser/Playwright, screenshots, accessibility scans, installs, numerical Python/NumPy/Torch, reference/oracle execution, scratch computations, fixture generation, training, profiling and benchmarks remain unexecuted. Only source reads, manual algebra, text authoring and cheap Git reads occurred. The Python authoring command used pathlib for text replacement only, without importing or evaluating lesson code. No additional execution followed the owner's final boundary review; its correction and this handoff were source patches only.

Owner validation entry points after explicit clearance: the Part VI unit/E2E sources owned by D, tests/unit/platform/p06-python-parity.test.ts, tests/e2e/platform/control-groups.spec.ts, independent Part VI oracle/fixture sources and the three Python chapter entry points. Registration/manifests, shared controls and commits remain owner responsibilities. No shared fix is requested by A.

0 nested agents. 0 heavy processes.
