# Role C — Part VI teaching source handoff

SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED

## Owned source and exact curriculum identities

Book IV root: `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book`.

Only these four new files were written:

- `src/parts/p06/chapters/separating-attention-heads-and-dimensions.mdx` — IV-27, **Separating Attention Heads and Dimensions**, prerequisites `[IV-25]`; objective: reshape concatenated projections into named head-specific axes.
- `src/parts/p06/chapters/independent-attention-heads.mdx` — IV-28, **Independent Attention Heads**, prerequisites `[IV-27]`; objective: execute separate head-specific score, mask, softmax and value paths.
- `src/parts/p06/chapters/head-concatenation-and-output-projection.mdx` — IV-29, **Head Concatenation and Output Projection**, prerequisites `[IV-28, II.10]`; objective: concatenate real head outputs and apply an explicit output matrix.
- `documentation/parts/p06/C_TEACHING_NOTES.md` — this handoff.

Titles, slugs, frontmatter prerequisites and objective wording follow plan entries 27–29. Every chapter imports its actual `code/python/p06/iv27.py`, `iv28.py` or `iv29.py` with `?raw`, plus the actual local `head_reference.py`; both raw sources are displayed with the existing `PythonSource` component. Each imports its corresponding real IV27/28/29Lab with `client:load`. Python prose uses the actual snake_case helper names. No TS, Python, test, fixture, manifest, shared, old-Part or other-book file was written. No Git mutation or commit occurred.

Read the complete Book AGENTS.md, dispatch/p06.md, master execution assignment, authoring standard, exact curriculum entries and owner derivations before authoring. Subsequently read Role A/B notes, all three actual lab sources, local controls, HeadView and the actual four Python sources. This is source/manual review only. All exec commands explicitly selected the full Book IV workdir; sibling writes used require_escalated. No additional agent was spawned, resumed or delegated to.

## Teaching journey and hand arithmetic

IV-27 begins with the problem of assigning projected coordinates to heads, then puts the real lab before the longer derivation. It defines every dimension and names Q/K/V and their packed/split/head tensor shapes. H counts attention paths, not earlier hidden-layer neuron width. Both input feature products remain in every projection even when a head width is one. A complete six-coordinate product table applies to each reset role Q, K and V.

The full six-entry index map distinguishes the storage-preserving reshape from the declared `[0,2,1,3]` permutation. Packed default flat `[1,0,0,1,1,1]` becomes head-first `[1,0,1,0,1,1]`. General source offset is `((b*T+t)*(H*F)+h*F+f)` and destination offset `((b*H+h)*T+t)*F+f`. For example token1/head1 source3 becomes destination4. F is explicitly Dk for Q/K and Dv for V. The chapter explains exact H*F shape equality and rejects truncation/guessing. An actual wq010=2 edit gives head-one Q=(2,1,3) while leaving K/V and head-zero Q fixed. Width-two default packing gives (a,b,b,a) for input (a,b), showing stable named parameter identity.

IV-28 gives all eighteen reset query/key products, all six stable softmax rows with allowed-only maxima, every allowed subtraction, all terms/denominators/probabilities, and every head output product plus immediate running sum, including masked 0*V. Put e=exp(1), g=1+2e. Head0 outputs are `[1,1/2,2e/g]`; head1 outputs are `[0,e/(1+e),2e/g]`. These actual distinct P rows drive the actual messages; last-query equality is derived rather than assumed. A wq110=2 edit gives head1 middle message e²/(1+e²) and last message 2e²/(1+2e²), with head0 unchanged. A changed causal+padding example valid2=0 recomputes both last messages to e/(1+e), retaining query2. Empty intersections make the entire result unavailable, with batch/head/query identity.

IV-29 gives the full six-entry inverse layout map into C, head-major/within-head-feature order c=h*Dv+f, active WO parameter identities, all twelve default output products and sequential running sums. C rows are `(1,0)`, `(1/2,e/(1+e))`, `(2e/g,2e/g)`. Default WO rows `(1,1),(1,-1)` give Y rows `(1,1)`, `(1/2+e/(1+e),1/2-e/(1+e))`, `(4e/g,0)`. The negative middle second coordinate and non-unit row sums are valid. There is no output softmax, mean, bias, residual, dropout or normalization.

The Dv2 example names all four WO rows in order h0f0,h0f1,h1f0,h1f1. C for default causal query0 is `(1,0,0,1)`; d0 products `(1,0,0,0)` give running `(1,1,1,1)`, and d1 products `(1,0,0,1/2)` give `(1,1,1,3/2)`. Final Y=(1,3/2). A wo101-only edit from -1 to0 keeps upstream arrays and C fixed while changing the second output column to `(1,1/2,2e/g)`.

## Owner conceptual refinements incorporated

All three chapters explicitly define independent heads as separate per-head parameters/calculations before WO, not statistical independence or a guarantee of different P. At default Dk2 the two heads swap both query/key coordinates, preserving dot products and legitimately producing equal probability maps. Different P can also produce equal messages, as the complete default last-query products demonstrate. No learned specialization or attention-as-explanation claim is made.

For H1,Dk=Dv2 and matched X/projection weights/masks/shift, squeezed head-axis arrays reproduce IV25 through OHeads. IV29 adds WO: matching old O as final Y requires the active identity output projection for the general equivalence. Both IV28 and IV29 explicitly name `wo000=1, wo001=0, wo010=0, wo011=1`. IV29 spells out the default H1,Dv2 WO `[[1,1],[1/2,0]]` as nonidentity, so the attention equivalence alone does not extend to its final Y. IV27 restricts its comparison to the projections it actually computes.

## Exact five-question matches to actual labs

Read all three completed actual IV27/28/29Lab sources, including prompts, feedback, result dependencies and numeric coordinates. Each MDX outline matches the five entries in order; no generic replacement questions or extra grading engine were added.

- IV27: `head-axis`; `split-shape` ([1,3,4] → [1,3,2,2] → [1,2,3,2]); `live-projection` (`project_Q_0_0_0_0`); `head-edit` (wq010); `layout-counterexample`.
- IV28: `independent-path`; `head-output-shape` ([1,2,3,2]); `live-head-mix` (`head_mix_0_0_0_0`); `value-head-edit` (wv010); `equal-or-masked`.
- IV29: `concatenation`; `output-shape` (C[B,T,4],WO[4,2],Y[B,T,2]); `live-output` (`output_0_0_0`); `wo-only-edit`; `signed-output` (given C=(1/2,3/4), Y=(5/4,-1/4)). The final counterexample explicitly distinguishes supplied 3/4 from the reset exponential ratio.

Each live question is tied to its named saved record, not inspector selection. Outlines show reset arithmetic and direct learners to actual saved products after edits. Dependency questions include inactive/zero contribution limits, so “may change” never becomes a promise that every output changes. The lab source contains actual immediate corrective feedback; source comparison does not establish runtime grading behavior.

## Controls, links and boundaries

Every chapter tells learners to open native matrix disclosures before editing. IV27 names exactly four groups in dispatch order; IV28 retains them and describes ungrouped mask/validity/shift; IV29 adds Output projection WO. Hidden controls still validate. The chapters describe actual head/batch/query/value-feature selection, explicit saved step IDs and output-feature selection where relevant. All static MDX tables use labelled focusable table-scroll regions, following existing chapter markup. HeadView consumes actual model result arrays and records; C did not author a second UI or calculation engine.

Prerequisites and recap bridges use the existing `PrerequisiteLink` component/registry, including Book II II.4, II.10, II.11, I.8, VII.7 and Book III III-41. Frontmatter requirements remain plan-exact; supplementary review links do not alter them. The IV30 bridge uses the registry, which suppresses a live route when a chapter remains planned. No raw guessed URLs or independent route registry was added. Registration/availability remains owner-owned.

All chapters define dimensions/indices/shapes, the row-feature convention where projections are introduced, default hand-set provenance, actual edit consequences, counterexamples, numerical bounds, recaps and the next conceptual step. They teach key-only validity shared across B/H, retained queries, strict inactive-state validation, independent batch calculations, Dk-versus-Dv roles and unavailable fully masked results. Real exponential identities are separate from binary64 approximations; allowed underflow is distinct from forbidden exact zeros. Large common shift can round score differences; signed WO cancellation needs conditioned owner numerical checks. Every imported helper is source displayed for later execution, not claimed measured output.

## Unexecuted owner checks and integration risk

No tests, TypeScript, compile/typecheck/build/dev server, browser, Playwright, screenshot, a11y scan, install, numerical Python/NumPy/Torch, reference/oracle run, scratch math, fixture generation, training, profiling or benchmark was executed. No nested agent was used. Only source reads, manual algebra, text edits, a word count and cheap Git status reads were performed. MDX parsing/rendering, imports under the actual build, link/network behavior, responsive equation/table layout, hydration, keyboard/screen-reader behavior, numeric parity and grading still need owner validation after explicit clearance. No runtime status is green.

The actual imported source files and lab exports are present at handoff. Owner owns manifest registration and downstream protected-reference/parity validation; Role D owns independent oracle/fixture/test source. No additional shared-source change is requested by C. The MDX follows existing imports/markup, but that is not compilation or accessibility evidence.

0 nested agents. 0 heavy processes.
