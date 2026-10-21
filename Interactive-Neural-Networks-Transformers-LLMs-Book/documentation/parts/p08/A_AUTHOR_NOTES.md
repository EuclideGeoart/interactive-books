# Part VIII A — numerical models and saved-record labs

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED.

Source authoring only. No authored module was imported or evaluated. No tests, typechecks, builds, compilers, installs, servers, browser, screenshots, accessibility scans, numerical Python/NumPy, references, oracles, scratch numerical programs, fixture generation, training, benchmarks or profiles were run. Standard-library Python was used only for exact text replacement, never calculation. Zero nested spawning/resuming/delegation. Zero Git mutations. No further writes after final handoff.

The signed `documentation/dispatch/p08.md` defines all numerical/state contracts. The owner's pre-authoring correction is retained: pair 0 has frequency 1 for both supported RoPE widths; matched first-pair rotations agree. D=4 adds a second pair and changes the full score divisor. No algorithm or schema was expanded.

## Exact owned inventory

Nine source files and this note, 10 files total:

- `src/parts/p08/model/positions.ts`
- `src/parts/p08/model/iv34.ts`
- `src/parts/p08/model/iv35.ts`
- `src/parts/p08/model/iv36.ts`
- `src/parts/p08/controls.ts`
- `src/parts/p08/PositionView.tsx`
- `src/parts/p08/IV34Lab.tsx`
- `src/parts/p08/IV35Lab.tsx`
- `src/parts/p08/IV36Lab.tsx`
- `documentation/parts/p08/A_AUTHOR_NOTES.md`

No manifests, shared sources, prior Parts, other books, Python/reference/oracle/test files, or Git state were edited by A. The owner owns registration/integration, B owns canonical Python, C owns the three MDX chapters, D owns independent assurance, and E owns browser-test source after lead dispatch.

## Source findings and numerical interface for owner/B/D

The model exports are `DEFAULT_IV34`/`deriveIV34`, `DEFAULT_IV35`/`deriveIV35`, and `DEFAULT_IV36`/`deriveIV36`. The helper exports `POSITION_ATTENTION_DEFAULTS`, `POSITION_EMBEDDING_DEFAULTS`, `ROPE_DEFAULTS`, `PERMUTATIONS`, `positionState`, and `positionTrace`. The latter reuses existing p07 `componentTrace`; it validates finite ordered record values, detaches inputs/outputs, flattens every step output and enforces the 512-step ceiling. Numerical tensor/fault helpers come from the existing platform. `LessonLab` supplies immutable trace snapshots, editing/reset, keyboard trace navigation, live announcements, full tensor/output inspection, and graded corrective feedback.

Exact scalar counts/order are preserved at 20/33/12 (65 editable fields overall). All own fields, including inactive slots, are validated before learned-position/odd-D semantic checks. Extra keys/symbols, holes in the required field inventory, non-plain objects, nonfinite/non-number fields, out-of-bound values and fractional integer choices cannot produce partial outputs. Learned positions above 3 produce UNSUPPORTED_SIZE after scalar validation. D=3 produces SHAPE_MISMATCH after scalar validation. The UI deliberately exposes these semantic unavailable choices so learners can inspect the boundary rather than receiving clamped values.

### IV-34

- `deriveIV25` is imported and called twice, unchanged. Child states begin with all 33 `ATTENTION_DEFAULTS` fields, replace active X and all 12 weights, and explicitly set B=1,T=3,Dk=Dv=2,mode=0,valid0=valid1=valid2=1,shift=0. Inactive child X stays valid; assembled X remains in the protected raw [-4,4] bounds.
- pi maps new slots to old rows. Left receives X+P, Right pi X+P. P is zero or fixed slots (0,0),(1,0),(0,1). Expected gathers LeftO by pi; Difference uses actual RightO−Expected. No synthetic zero suppression.
- All 93 records: `setup`, six `left_input_t_d`, six `right_input_t_d`, all 37 child `left_` records including `left_setup`, all 37 `right_` records including `right_setup`, six `compare_t_d`. Child labels begin `Left:`/`Right:`. Child step state is absent, as in the reused reference.
- All 31 tensors in signed order: RawX, SlotSignals, Permutation, then LeftX, LeftWQ, LeftWK, LeftWV, LeftQ, LeftK, LeftV, Leftraw, Leftscores, Leftallowed, Leftlogits, Leftprobabilities, LeftO; the analogous 13 Right tensors; Expected, Difference. The child dtype/shape/axes/values/provenance/precision are copied; boolean allowed tensors stay boolean. Permutation is int32 with NewSlot axis.
- Outputs begin `maxAbsDifference,difference00,difference01,difference10,difference11,difference20,difference21,B,T,D,permutation,signal`, then all child outputs prefixed `left_`/`right_`, then the complete outer flattened trace outputs.
- The saved UI displays all assemblies, both setups, all projections, scores, softmax terms/denominators/probabilities, value products/running sums, 31 tensors and six comparisons. It computes no attention mechanism.
- Teaching keeps equivariance separate from invariance, real identities separate from summation residuals, and unmasked attention separate from an unchanged causal-mask premise. Slot signals generally break equivariance; identity permutations/ignored signals/uniform-attention special cases can agree.
- The lab gives the signed a=1/sqrt(2),r=exp(a) reset expressions. With fixed signals, Right row 0 is (1,1); expected Left row 2's second coordinate is `(exp(3a)+2exp(5a))/(exp(a)+exp(3a)+exp(5a))>1`. The comparison is actual recomputation. Symbolic reset formulas are labelled as real expressions, not observed outputs.

### IV-35

- Ordered record inventory is `setup`; either six `sinusoid_t_r` or 12 `lookup_t_d`; then 12 `add_t_d`. Totals are 19 sinusoidal or 25 learned records. All signed inputs/outputs and flattened aliases are retained.
- Five tensors in order: X[3,4] T,D; LearnedTable[4,4] Position,D; Positions[3] int32 T; PE[3,4] T,D; Y[3,4] T,D. Defaults/aliases use signed row-major order.
- Frequencies use base**(-2*r/4), followed by angle, sine/cosine; table mode gathers exactly at offset=position*4+d. Addition records use `position` to mean the PE coordinate; the UI explicitly distinguishes this from the integer position index.
- All 12 Y aliases precede T,D,kind,base and all 12 PE aliases; all flattened record outputs follow. The view displays the complete inactive table as well as all active operations.
- Base=1 is valid repeated-frequency behavior. Learned rows are 0..3 without wrapping/extrapolation. A sinusoid being defined at a position does not imply trained generalization, unique codes for all positions or a collision-free universal representation. No training is performed.

### IV-36

- Ordered records: `setup`; all `q_rotate_r`; all `k_rotate_r`; all `relative_rotate_r` at signed n−m; all `dot_r`; all `relative_dot_r`; all `norm_r`; `summary`. Totals are 14 at D=4 or 8 at D=2.
- Each rotation retains frequency,angle,cosine,sine, the four ordered products, value0=product0−product1 and value1=product2+product3. Dot pairs retain both products, pairDot and previous/running; pair sums ascend from zero. Norm records retain explicit two-square sums, with pair totals accumulated from zero before final summary.
- Seven tensors in order: Q,K,RotatedQ,RotatedK,RelativeK [D] Feature; Frequencies[pairs] Pair; Angles[3,pairs] Route,Pair in Q,K,relative order. Outputs begin dot,relativeDot,score,difference,relativeScore,normQError,normKError,D,m,n,base, then every flattened trace output.
- The view reads all rotations, both dot routes, every pair norm and actual summary totals. Residuals are actual subtractions. The mechanism rotates Q/K rather than V. Positions/frequencies are radians-based mathematical units; adjacent pairing and even widths are explicit. Larger distance need not decrease the score.
- The reset real dot is cos(2)+7sin(2)+2sin(0.02), scaled by 2. Original reset squared norms are 6 and 14. These are authored derivations, not executed observations or synthetic result records.

## C/D/E — final actual exercise prompts, IDs, options and indices

There are five questions in each actual lab (15 total). Arrays below are zero-based correct option indices in source order:

- IV-34: `[1,2,0,2,1]`
- IV-35: `[0,2,1,0,2]`
- IV-36: `[2,0,1,2,0]`

All three live prompts now ask for a value **and operation**. This makes the method part of the answer even when two different source coordinates happen to have the same numeric value. The correct option includes the actual current saved value and the precise explanatory phrase requested by the owner; distractors use existing saved operands with incorrect mechanisms, without performing numerical mechanisms in the UI.

### IV-34 actual prompts

1. `equivariance-meaning` — “What does permutation equivariance mean for unmasked attention with no positional signal?” Correct index 1: “Reordering the input rows reorders the output rows in the same way”.
2. `permutation-gather` — “For permutation 4, pi=[2,0,1] maps each new slot to an old row. Which left-output row is Expected at new slot 0?” Correct index 2: “Left row 2, keeping its two feature coordinates together”.
3. `live-difference` — exact source template below; `live` is saved `compare_0_1`, a fixed Difference[0,0,1] coordinate independent of view selectors. Correct index 0.

```ts
prompt: `Using the current starting inputs, saved compare_0_1 has right=${live.inputs.right} and expected=${live.inputs.expected}. What value and operation produce Difference[0,0,1]?`
options: [
  `${live.outputs.difference}: subtract saved expected from saved right`,
  `${live.inputs.right}: copy saved right without comparing corresponding rows`,
  `${live.inputs.expected}: copy the gathered left value without subtracting`,
]
```

4. `slot-signal-edit` — “Keep tokens, weights and permutation fixed, then turn the fixed slot signals on. What can happen to the corresponding-output comparison?” Correct index 2: “The comparison can change because slot signals stay in place, but special cases can still agree”.
5. `causal-mask-premise` — “Does the same arbitrary-permutation proof apply if we keep a causal key≤query mask fixed while reordering tokens?” Correct index 1: “No: the permission matrix must also be permuted for that proof”.

### IV-35 actual prompts

1. `additive-position` — “What does an additive position embedding do to X with shape [T,D]=[3,4] in this lab?” Correct index 0: “Provide a [3,4] position tensor PE and add matching features, keeping Y at [3,4]”.
2. `sinusoidal-frequency` — “With D=4 and base=10000, what is the sinusoidal frequency for adjacent pair r=1?” Correct index 2: “1/100, because −2r/D=−1/2”.
3. `live-addition` — exact source template below; `live` is saved `add_0_0`, fixed Y[0,0]. Correct index 1.

```ts
prompt: `Using the current starting inputs, saved add_0_0 has token=${live.inputs.token} and position-vector coordinate=${live.inputs.position}. What value and operation produce Y[0,0]?`
options: [
  `${live.inputs.token}: keep only the token coordinate and discard PE`,
  `${live.outputs.value}: add saved token and PE coordinates`,
  `${live.inputs.position}: replace the token coordinate with PE`,
]
```

4. `shared-table-row` — “Choose learned mode with p0=p2=1. Hold everything else fixed and edit only l10. Which output coordinates can change?” Correct index 0: “Y[0,0] and Y[2,0], plus Y[1,0] if p1 is also 1; other features stay unchanged”.
5. `learned-boundary` — “Set p0=4 with all other fields valid. How do the two schemes handle that position?” Correct index 2: “Learned mode is unavailable; sinusoidal mode is defined, without proving model generalization”.

### IV-36 actual prompts

1. `rotary-pairs` — “Which operation is the standard RoPE mechanism shown here?” Correct index 2: “Rotate adjacent pairs of query/key features by position-dependent angles”.
2. `relative-sign` — “For m=1 and n=3, what signed relative position rotates the original K in dot(R_m q,R_n k)=dot(q,R_(n−m) k)?” Correct index 0: “2, from n−m=3−1”.
3. `live-rotation` — exact source template below; `live` is saved `q_rotate_0`, fixed RotatedQ[0]. Correct index 1.

```ts
prompt: `Using the current starting inputs, saved q_rotate_0 has product0=${live.outputs.product0} and product1=${live.outputs.product1}. What value and operation produce RotatedQ[0]?`
options: [
  `${live.outputs.product0}: use x×cos(angle) alone and omit the cross term`,
  `${live.outputs.value0}: subtract saved product1 from product0`,
  `${live.outputs.product1}: use y×sin(angle) alone and omit x×cos(angle)`,
]
```

4. `common-position-shift` — “Hold Q,K,D,base fixed and add the same integer shift to m and n, keeping both positions in 0..8. What does the real dot-product identity predict?” Correct index 2: “The real dot stays the same because n−m is unchanged; stored rounding residuals may differ”.
5. `width-counterexample` — “Hold q0,q1,k0,k1,base,m,n fixed and switch from D=2 to D=4. Which statement is correct?” Correct index 0: “Pair 0 rotations agree because its frequency is 1 in both widths; D=4 adds a second pair and changes score scaling”.

### E — actual UI selectors and behavior to cover later

The lab roots use `data-lesson="IV-34"`/`IV-35`/`IV-36`. Every scalar input/select is `#IV-34-<stateKey>` etc. Numeric control groups use existing details summaries. Permutation, signal, kind, D and every integer position are native selects; base, X/table/weight/Q/K coordinates use finite bounded numeric inputs. D includes option 3 (semantic unavailable); learned positions still expose 4..8 (semantic unavailable).

View selectors are `#IV-34-view-token`, `#IV-34-view-feature`, `#IV-35-view-token`, `#IV-35-view-feature`, and `#IV-36-view-pair`. They do not edit mathematical state or the live answer coordinate. Trace pickers remain `#IV-34-trace` etc. Saved operation rows use `data-step`; tensor wrappers use `data-tensor`. Meaningful live projection outputs use `data-position-value="difference"`, `"addition"`, or `"dot"`. Scalar summaries/inspector use the existing LessonLab output fields. Radio names are `<lesson>-<exercise-id>`, e.g. `IV-34-live-difference`; corrective feedback is the existing role=status text beginning “Correct.” or “Try again.”. Editing or resetting clears answers and starts a new trace. Invalid state hides outputs/exercises until corrected.

C should display B's actual raw Python wrapper **and** position helper source, plus the actual reused p05 attention helpers for IV-34, as required by the signed contract. A did not copy or author Python or chapter MDX. D's independently derived fixtures/unit/parity/gradient sources and E's browser sources remain separately owned and must be read before future validation is authorized.

## Static handoff, risks and unrun checks

Source inspection covered shared numerics/trace/LessonLab, the protected IV-25 derive/attention/weighted helpers and their callers, prior lab/control/view patterns, curriculum identities, signed dispatch and owner derivations. No shared fix or algorithm/schema change was needed. Owner reported full-read review of the four numerical files, PositionView/controls, and all three labs/15 answer indices with no mathematical blocker; the one source correction was replacing bare numeric live options with value-plus-mechanism options and meaningful distractors. C/D/E should review this final corrected wording.

No runtime claim is made: UI rendering/type compatibility, registration/MDX imports, Python parity, independent fixture/gradient accuracy, exact serialization/storage equality, floating-point residual budgets, focus/keyboard/screen-reader behavior, responsive layout/overflow, replay/edit resets, browser assertions, root/subpath builds and the complete surrounding-book regression campaign are all unrun. Shared/protected sources were read rather than edited; their runtime acceptance remains deferred. Book-wide integrity and other agents' changes are the owner's responsibility.

Later entry points are D's owned `tests/unit/p08/*`, `tests/unit/platform/p08-python-parity.test.ts`, `tests/unit/platform/p08-rope-gradient.test.ts`, `oracle/p08/*`, `fixtures/p08/iv34.json`, `iv35.json`, `iv36.json`, and E's separately dispatched `tests/e2e/p08/*`. These are future checks, not executed evidence.

Counts: 10 A-owned files; 3 actual labs; 15 exercises; 65 editable scalar fields; 0 nested agents; 0 heavy/validation executions; 0 Git mutations. No further writes after final handoff.
