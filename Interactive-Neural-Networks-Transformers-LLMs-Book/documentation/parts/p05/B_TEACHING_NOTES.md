# Part V packet B — role C teaching handoff

Status of the scoped manual source review: **SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED**.

## Ownership and authorization

Role C authored only these three NEW files, all under the explicitly authorized Book IV root:

`/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book`

- `src/parts/p05/chapters/self-attention-complete-numerical-trace.mdx`
- `src/parts/p05/chapters/causal-bidirectional-and-padding-attention.mdx`
- `documentation/parts/p05/B_TEACHING_NOTES.md`

Read AGENTS.md and the complete signed dispatch/p05b.md before implementation; also read dispatch/p05a.md, master execution instructions, current IV25 reference contract, chapter-authoring requirements, exact plan.json IV25/26 identities/objectives/prerequisites and OWNER_DERIVATIONS.md. Explicit packet B authorization supersedes historical proposal runtime-freeze gates for source authoring only. No claim of runtime acceptance or freeze is made.

Every exec_command explicitly supplied the absolute Book IV workdir. Every write used an absolute destination and require_escalated for the authorized sibling checkout. Python usage was strictly pathlib/string TEXT editing; no chapter/helper/reference/oracle was imported or executed. Git operations were read-only. No shared/platform/config/manifest/old chapter/other Book/Git-index edits or commits were made by C. No nested agents were spawned, resumed or delegated: **0**. No context compaction or ownership transfer was needed.

## Chapters, components and canonical sources

Exact title/slug/prerequisites:

- IV-25, **Self-Attention: Complete Numerical Trace**, `self-attention-complete-numerical-trace`, `[IV-22, IV-23, IV-24]`.
- IV-26, **Causal, Bidirectional and Padding Attention**, `causal-bidirectional-and-padding-attention`, `[IV-25]`.

Both chapters mount their actual IV25Lab/IV26Lab using `client:load`. Each imports and displays exactly THREE actual raw Python files through PythonSource: its own `iv25.py?raw` or `iv26.py?raw`, `attention_reference.py?raw`, and `value_reference.py?raw`. No copied executable snippet, fake result, measured decimal or second numerical engine was introduced.

The lessons follow the existing MDX/frontmatter/PrerequisiteLink pattern. II.9/II.4 and VII.7 resolve through the existing Book II registry; III-41 resolves through Book III's registry. Local prerequisite and future bridge links use PrerequisiteLink so planned chapters receive planned labels rather than invented URLs. Network/link resolution is unexecuted. Owner owns registration/availability; these new MDX files do not modify it.

Both chapters are roughly 2.2k whitespace-separated source words, including frontmatter, imports, table separators and equations, with substantial beginner prose within the ~1300–2200 useful-word guideline. They open with the problem before notation, mount the live calculation early, define symbols and shapes, show all output-coordinate arithmetic, explain why masking/normalization/weighted sums exist, disclose counterexamples and floating-point limits, show all three actual sources, give five lab-matched exercise outlines and close with recap/bridge.

## Manual arithmetic review and owner's correction

IV25 uses a=1/sqrt(2), r=exp(a), identity projections and causal allowed rows 100/110/111. It expands all six identity projection coordinates for each of Q/K/V, all nine dot products, score scaling, every row's allowed max subtraction/terms/denominator, and all SIX O coordinates. O rows are `(1,0)`, `(1/(1+r),r/(1+r))`, `((1+r)/(2+r),(1+r)/(2+r))`.

Owner identified an initial operation-order wording error. Corrected throughout: **for each key, compute its product, add it immediately to the running sum, then move to the next key**. The actual TS/Python loops interleave multiplication/addition; trace field serialization lists products before running fields and does not change execution order. Every canonical running-sum entry now explicitly states previous + product = result, including every zero addition. No bare `+0`/`+fraction` shorthand remains in that table. All nonzero products also have explicit equality results.

IV25 includes a complete changed-mask query-two recomputation: combined mode valid2=0 gives allowed110, max a, shifted(0,0),terms(1,1,0),denominator2,P(1/2,1/2,0), then both coordinate products and immediate sums yield O=(1/2,1/2). The query remains present.

The required nonsymmetric matrices produce Q rows(1,2),(0,1),(1,3), K(0,1),(1,0),(1,1), V(1,-1),(2,0),(3,-1), raw rows(2,1,3),(1,0,1),(3,1,4). Causal O0=(1,-1), O1=((r+2)/(r+1),-r/(r+1)), O2=((r²+2+3r³)/(1+r²+r³),-(r²+r³)/(1+r²+r³)). Both coordinates are expanded as weighted values. Nonnegative normalized P can produce signed V/O; real coordinate convex bounds are explained without calling O a probability distribution.

IV26 defaults to bidirectional with unchanged X/weights/projections. Its full three-row normalization and SIX-coordinate weighted trace use h=1+2r and g=2+r. P rows(r,1,r)/h,(1,r,r)/h,(1,1,r)/g give O0=(2r/h,(1+r)/h), O1=((1+r)/h,2r/h), O2=((1+r)/g,(1+r)/g). The first output differs from causal (1,0) with identical inputs/weights.

IV26 then restores reset, selects padding-only and valid2=0, keeps valid0=valid1=1, and recomputes ALL rows through every product/running sum. With k=1+r, P rows(r,1,0)/k,(1,r,0)/k,(1/2,1/2,0) give O rows(r/k,1/k),(1/k,r/k),(1/2,1/2). Query two's allowed maximum is a rather than its forbidden score2a. Combined mode with those flags changes only query zero to(1,0).

Additional manual counterexamples: mode3 valid0=0,valid1=valid2=1 empties query zero and rejects the WHOLE result with FULLY_MASKED_ROW; no deletion or invented output. Reset nonsymmetric combined valid2=0 produces query-two P=(r²,1,0)/(1+r²) and O=((r²+2)/(1+r²),-r²/(1+r²)). Starting from reset before this experiment is explicit because the example button preserves flags/shift. A valid zero X2 under identity projections and bidirectional mode instead gives first-row P=(r,1,1)/(r+2),O=(r/(r+2),1/(r+2)); declaring that key padding gives denominator r+1 instead. This extension is direct manual ratio/value algebra, not executed numeric evidence.

## All ten actual graded questions aligned by source

Read the full IV25Lab.tsx and IV26Lab.tsx, including every option, zero-based answer and corrective explanation. The outlines retain actual order, fixed scenarios and current-result coordinates:

| Lesson | Actual exercise IDs in order | Correct option indices |
| --- | --- | --- |
| IV25 | weighted-sum; output-shape; live-weighted-output; value-only-edit; signed-values | `[2,1,1,0,0]` |
| IV26 | causal-rule; bidirectional-output; live-allowed-count; prefix-isolation; empty-intersection | `[0,2,2,1,1]` |

IV25 question two specifically uses B1,T3,Dk2,Dv1 and output `[1,3,1]`, rather than a generic shape prompt. Question three reads actual saved mix_0_0_0 products/running sums, independent of view selectors, with reset sum1 only as a worked example. Question four holds X/WQ/WK/dimensions/mask/shift fixed; V/O MAY change and Q/K/scores/P cannot. Question five uses the actual graded transfer values −2 and4, weights3/4 and1/4, products−3/2 and1, output−1/2; no substitution of the chapter's different nonsymmetric example.

IV26 question one includes self in j<=i. Question two matches the exact default bidirectional first-output expression and explains causal/padding distractors. Question three counts actual saved Boolean allowed entries in batch0/query0 over active T, rather than nonzero displayed probabilities; this is NOT a weighted-output question. Question four states fixed earlier inputs/weights/mask policy and no upstream future leakage. Question five names whole-result FULLY_MASKED_ROW for T3,mode3,valid0=0,valid1=valid2=1. LessonLab supplies actual grading and corrective feedback; C changed no exercise code. Runtime grading is unexecuted.

## Source interfaces and limitations

Read the actual shared attention.ts/attention_reference.py, weighted.ts/value_reference.py, iv25.ts/iv26.ts, iv25.py/iv26.py, both labs, ValueView, controls, LessonLab, PythonSource, PrerequisiteLink, registry and prior Part V chapters. Owner's updated AttentionView wording now distinguishes full output results using O presence.

Text follows actual shapes and aliases: projection row-feature convention; D remains2; Dk/Dv select leading OUTPUT columns while retaining both input-feature rows; contraction fixes b,i,f and sums j only. O is last with axes B,Query,Dv; mix inputs are b,i,f,p0,v0,..., output fields product0..,running0..,value. Each inspector's batch/query/feature selection and independent saved trace are explicitly distinguished while sharing one complete NumericalResult.

Causal prefix isolation fixes earlier embeddings and weights, dimensions/shift/mask policy, and excludes prior future information mixing. Mask validity is shared across batch and keys-only, ignored flags still validated, queries retained. Fully masked any query rejects the full record. T1, B2, Dk!=Dv, repeated/zero/signed values, WV-only dependence, large common-shift roundoff and exact mask zeros versus allowed underflow zeros remain explicit. Real expressions are not binary64 operation-order serializations or measured outputs.

## Owner handoff and deferred checks

No shared change is requested by C. Owner retains manifest/metadata/reference-footprint/ledger integration and independent final review. Future validation must cover MDX parsing and KaTeX/table rendering, all raw imports, registered links, actual edits/trace/grade reset, independently labelled selectors, keyboard/touch/mobile/light/dark behavior, table scrolling/accessibility, and numerical/full-record Python↔TS parity. Source reading alone cannot establish these.

Relevant owner/D deferred entry points: `oracle/p05/iv25_decimal.py`, `iv26_decimal.py`; `fixtures/p05/iv25.json`, `iv26.json`; `tests/unit/p05/iv25.test.ts`, `iv26.test.ts`; planned `tests/e2e/p05/iv25.spec.ts`, `iv26.spec.ts`; owner `tests/unit/platform/p05b-python-parity.test.ts`, `p05b-value-sensitivity.test.ts`. These names identify separate author/owner work, not C's authored or executed validation.

Only bounded source reads/manual algebra/text edits/read-only Git whitespace checks occurred. No tests, builds, compilation, typechecks, devservers, browsers, Playwright, screenshots, a11y scans, installs, benchmarks, profiling, training, numerical Python/NumPy/Torch/reference/oracle/scratch-math/fixture-generation executions occurred. Heavy executions: **0**. Nested agents: **0**.

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED
