# Part VIII C — teaching source handoff

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED

## Exact four-file ownership

Root: `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book`.

C authored exactly these four files:

- `src/parts/p08/chapters/why-position-matters-to-attention.mdx` — IV-34, **Why Position Matters to Attention**, prerequisites `[IV-25, IV-33]`.
- `src/parts/p08/chapters/learned-and-sinusoidal-position-embeddings.mdx` — IV-35, **Learned and Sinusoidal Position Embeddings**, prerequisites `[IV-34]`.
- `src/parts/p08/chapters/rotary-position-embeddings-rotary-position.mdx` — IV-36, **Rotary Position Embeddings (RoPE)**, prerequisites `[IV-35, IV-25]`.
- `documentation/parts/p08/C_TEACHING_NOTES.md` — this handoff.

Count: three actual chapter sources plus one note, four files; three client:load labs connected; fifteen actual lab questions matched. Titles, chapter IDs, filenames/slugs, frontmatter prerequisites and stated learning objectives follow `src/curriculum/plan.json` exactly. Registration remains lead-owned. No manifest, shared code, numerical implementation, test, fixture, oracle, prior-Part or other-Book file was written by C. No Git mutation occurred.

Before authoring, read AGENTS.md, the complete master execution assignment, the complete signed p08 dispatch, chapter authoring instructions, exact curriculum entries and owner derivations. Incorporated the owner's pre-authoring D=2/D=4 correction. Subsequently read all four actual p08 TS numerical files, controls.ts, PositionView.tsx, all four actual p08 Python sources, the reused p05 attention wrapper/helpers, LessonLab and existing chapter/source-display/link patterns. Read the complete three actual labs twice, including the final corrected live options, and A/B notes. Read D's independently established derivations as source, without importing or executing assurance. This is source/manual review, not a runtime result.

Every shell command explicitly used the full Book IV root above. All writes used require_escalated for the sibling worktree and remained within the four owned paths. Standard-library Python was used only for literal text editing; no authored module was imported/evaluated and no numerical computation was run. An initial `python` text-edit invocation found no executable and made no changes; the literal edits were then applied with `python3` and pathlib. No install or environment modification followed.

## Beginner journey and complete hand calculations

All three chapters open with a concrete purpose, state their objective, put their actual dynamic lab near the opening, explain controls/reset/view-only selection, define vocabulary and every equation's symbols/dimensions, work the default intermediates, derive why the operation works, give counterexamples/boundaries, map maintained Python to saved records, explain all five actual questions, and end with a recap and a prerequisite-aware bridge. Static tables use labelled focusable table-scroll regions following existing MDX markup. No second math engine, copied Python snippet or fabricated decimal output was authored.

IV-34 gives all six identity projection sums for each Q/K/V role, all nine raw query/key products, all scaled score rows, each stable maximum/subtraction/term/ascending denominator, and all six weighted-value sums. With a=1/sqrt(2), r=exp(a), O0=(2r/(2r+1),(1+r)/(2r+1)); O1 reverses coordinates; O2=((1+r)/(2+r),(1+r)/(2+r)). Permutation4 maps new slots to old rows2,0,1. The chapter separately recomputes the right raw matrix, probability rows and value sums, rather than merely asserting a row swap.

Its proof uses shared Q'=Pi Q,K'=Pi K,V'=Pi V, S'=Pi S Pi^T, row-softmax A'=Pi A Pi^T and A'V'=Pi AV. Equivariance is distinguished from unchanged-row invariance. A fixed causal mask does not satisfy the arbitrary-permutation premise unless also moved on both axes. The shape language distinguishes fixed B1/T3/D2, 2x2 weights, B/Query/Key score axes, and value-feature outputs.

For fixed signals, every left/right token-plus-signal addition is displayed. Left receives (1,0),(1,1),(1,2), Right receives (1,1),(2,0),(0,2). Both full raw matrices and all six exponential-quotient output rows are given. The key comparison is Right query0=(1,1) against expected Left query2=(1,L), L=(r^3+2r^5)/(r+r^3+r^5)>1 because L-1=(r^5-r)/(r+r^3+r^5)>0. The actual saved right-minus-expected coordinate is therefore represented symbolically as 1-L, strictly negative in real arithmetic. Identity permutations and appropriate uniform attention can still agree; no universal nonzero-difference claim appears.

IV-35 defines X/PE/Y[3,4], LearnedTable[4,4], Positions[3], separate slot/position/feature/pair indices and coordinatewise addition. It works exponents0 and -1/2, frequencies1 and1/100, all six sinusoidal pair records and all twelve default token additions. Position zero correctly supplies (0,1,0,1). Learned mode lists all four table rows, all twelve selected flat offsets, all twelve gathered coordinates and all twelve additions giving (1,0,0,0),(1,1,0,0),(0,1,1,0). A concrete l10 edit and repeated-row dependency explain parameter sharing. The paired angle-addition identities explain why cosine accompanies sine.

Learned position4 is unsupported without wrapping/clamping/extrapolation. Sinusoidal definition at4 is distinguished from trained generalization. Base1 repeats frequencies and is valid. No universal collision-free representation, training update or inferred model accuracy is claimed. All inactive inputs validate before semantic boundaries. The chapter correctly locates calculations in iv35.py; position_reference.py owns validation, trace/tensor boundaries and source loading.

IV-36 defines adjacent-pair/radian/width conventions and all seven stored tensors. It gives every four-product/subtract/add operation for Q at1,.01, K at3,.03 and relative K at2,.02, in route order. Both dot routes retain products, pair sums and ascending running sums. Direct pair0 is fully expanded into cos2+7sin2; pair1 becomes2sin(.02). The alternate path reaches the same real expression via original Q and separately rotated RelativeK. Score is the full dot divided by2 at D4. No symbolic expression substitutes for actual saved results.

The relative proof expands arbitrary q=(a,b),k=(c,d) into (ac+bd)cos(delta)+(bc-ad)sin(delta), delta=(n-m)*omega, then derives the same expression by rotating only k. The matrix transpose proof fixes the n-minus-m sign. Same-position, common valid shift and derived negative-angle cases are explained with their premises. Norm preservation is proved by expanding both coordinate squares and cancelling cross terms. Four explicit before/after pair-square rows give real total Q6 and K14. Saved dot/norm residuals are actual subtractions, never fabricated zeros.

The owner correction is explicit in the chapter and final width exercise: both supported D2/D4 have pair0 frequency base^0=1, so matched first-pair rotations agree. D4 adds pair1 and score divisor2 versus D2sqrt2; full scores may differ. Higher-pair frequencies generally depend on D. D3 is unsupported; inactive coordinates still validate at D2. Standard Q/K RoPE leaves V unrotated. Norm preservation does not preserve coordinates or imply a monotonic score with distance, long-context generalization or trained capability.

## Actual dynamic and maintained-source connections

Each chapter imports its corresponding actual IV34Lab/IV35Lab/IV36Lab and renders it with client:load. Each imports its maintained p08 wrapper with ?raw and also imports/displays the complete position_reference.py helper using existing PythonSource. IV-34 additionally imports/displays all three actual reused p05 files: iv25.py, attention_reference.py and value_reference.py. The owner-requested value mixer display correction is present. The full p05 files and their sibling relationship are needed to distribute the composed example; no new attention implementation was written.

The prose maps the actual calculation record order and source inventories: IV34 has93records/31tensors, IV35 has19sinusoidal or25learned records/5tensors, IV36 has14D4 or8D2 records/7tensors. These are static source inventories. IV34 retains both child setups and all37records per child. IV35 does every PE operation before additions. IV36 completes routes before dots/norms/summary. Known invalid states make the whole result unavailable, without successful partial numerical outputs.

Real symbolic expressions are labelled separately from saved binary64 values. Precision8 is metadata; PositionView/LessonLab display full saved values with String(value), not an eight-digit recomputation. No bitwise equality, measured decimal, numerical tolerance success or executed-parity claim is made. Input/view controls are named from actual controls.ts and PositionView: native numeric disclosures, token/feature or pair selectors, Calculation step and reset. Inspection changes the view only; the live questions retain fixed coordinates.

PrerequisiteLink uses the existing authoritative registry for Book II/III/local IDs. Supplemental published IDs are I.3, II.4, II.10, II.11, VIII.2, VIII.4, III-04, III-05, III-39, III-41, with local IV16/25/33/34/35/36 links as appropriate. Frontmatter remains plan-exact despite supplemental reviews. The IV37 bridge uses the registry's planned-link handling; C adds no guessed route or network claim.

## Final actual fifteen-question source review

After A's live-option correction, fully reread IV34Lab.tsx, IV35Lab.tsx and IV36Lab.tsx, including every prompt, option, answer index and corrective explanation. All fifteen agree with the signed/owner mathematics and the revised MDX outlines. Correct indices are zero-based, in source order:

| Chapter | Actual five IDs | Correct indices | Fixed live coordinate |
| --- | --- | --- | --- |
| IV34 | equivariance-meaning; permutation-gather; live-difference; slot-signal-edit; causal-mask-premise | [1,2,0,2,1] | compare_0_1 → Difference[0,0,1] |
| IV35 | additive-position; sinusoidal-frequency; live-addition; shared-table-row; learned-boundary | [0,2,1,0,2] | add_0_0 → Y[0,0] |
| IV36 | rotary-pairs; relative-sign; live-rotation; common-position-shift; width-counterexample | [2,0,1,2,0] | q_rotate_0 → RotatedQ[0] |

Live correct options now pair the actual saved value with the operation: IV34 subtract expected from right; IV35 add token and PE; IV36 subtract product1 from product0. Distractors reuse actual operands with incorrect mechanisms rather than bare +/-1 guesses. Prompts ask for both value and operation, so accidental numeric equality between two operands does not make their proposed operations equivalent. Every MDX exercise section explicitly explains that distinction. Readings establish source alignment only; real browser grading, answer resets and hydration remain unexecuted.

No additional source blocker or shared fix is requested from C. Lead retains authority over registration, final independent all-source review, source checkpoint and future validation. D/E assurance sources are future entry points, not C-executed evidence: tests/unit/p08/*, tests/unit/platform/p08-python-parity.test.ts, tests/unit/platform/p08-rope-gradient.test.ts, oracle/p08/*, fixtures/p08/iv34.json/iv35.json/iv36.json and tests/e2e/p08/*.

## Unrun risks and final no-write handoff

Unrun: authored-module imports/evaluation; tests; typechecks; compilers; builds; installs; servers; browsers; screenshots; accessibility scans; numerical Python/NumPy; reference/oracle/scratch math programs; fixture generation; training; benchmarking/profiling. MDX parsing, raw imports and bundler resolution, dynamic hydration, actual links/registration, keyboard/screen-reader operation, responsive equations/table overflow, trace/edit/reset behavior, all15grading behaviors, Python loader isolation/dependency compatibility, cross-language power/trig rounding, declared parity/error budgets, independent numerical assertions, offline and root/subpath integration all remain owner-validation risks. C does not claim a protected-book integrity audit or runtime acceptance of IV08/25.

Only source reads, manual algebra from settled authority, literal text edits, a word count and cheap read-only Git inspection were used. No external message, dependency or source-license change. No tests/checks were invented or run to bypass the resource hold. Final status is source-reviewed, never runtime-frozen or release-ready.

Final no-write handoff: C has finished the exact four-file source packet and will make no further writes. 0 nested spawning/resuming/delegation. 0 heavy/validation executions. 0 Git mutations.
