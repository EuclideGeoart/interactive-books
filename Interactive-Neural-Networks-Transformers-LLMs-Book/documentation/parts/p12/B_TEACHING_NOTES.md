# IV50 ROLE C — teaching source and bounded owner relay

2026-10-22. Baseline 3ff3ffc0226d5c77310df1c0beba5ee7cc0ab5a6; signed primary contract documentation/dispatch/p12b.md. Accepted source counts remain49 chapters/245 exercises/11 whole Parts until owner integration. Runtime0. This note records manuscript work, not a packet gate, freeze, release or executed validation.

Exclusive writes in the specified existing ROOT:

1. src/parts/p12/chapters/kv-cache-memory-latency-and-invalidation.mdx
2. documentation/parts/p12/B_TEACHING_NOTES.md

Full absolute ROOT: /media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-development/Interactive-Neural-Networks-Transformers-LLMs-Book. Every shell call uses that absolute workdir. Sibling writes use require_escalated with the authorized Book IV source-only reason. No writes to other source, tests, fixtures, old p12a files, shared contracts, ledgers or Books I–III. No Git mutations, new worktrees, nested agents/delegation or app messages. Lead alone manages the maximum FOUR slots and closes this owner before transferring either path.

## Independent manuscript first

Started and saved substantive prose before A's numerical inventory or UI existed, as requested. Read signed p12b completely, AGENTS, master execution directive/MASTER_PLAN, CHAPTER_AUTHORING, NUMERICAL_TENSOR_CONTRACT, exact IV50 curriculum and p12 OWNER_DERIVATIONS. Read old adopted A_AUTHOR_NOTES/B_CACHE_PYTHON_NOTES/D_MATH_REVIEW/A_INTERVAL_AUDIT as source contracts, distinguishing historical pending statements from final source adoption. Read lead-adopted independent FIRST B_MATH_REVIEW and the owner's new RN paper anchors. No architecture change requested.

The manuscript defines vocabulary before equations, each planner symbol/range, named shapes, scalar/bit/byte units, actual model parameters, logits versus attention weights, and why a single new query still reads the whole key/value prefix. The analytical planner and fixed real neural probe are prominently separated above the lab and again in the probe section. Counts exclude Q/weights/metadata/allocator/teaching evidence; hypothetical bits do not quantize the real float64 probe. Hq=Hkv is explicit; GQA is resolver-linked IV61.

## Manual arithmetic and meaningful deferred assertion anchors

No arithmetic program was used. These are paper derivations for source review and later owner-authored assertion binding, never observed results:

| State | Exact anchor |
| --- | --- |
| Reset B=L=Hkv1,T2,Dk=Dv2,bits64 | factor1; K4,V4,elements8,bits512; old64,+32,next96 bytes; Tk3; cells3/9; projected head rows1/3 |
| Reset except T0 | K/V/elements/bits/oldBytes0; perToken32,next32; Tk1; cells1/1; head rows1/1; real probe still N2 |
| Reset except bits8/16/32/64 | old8/16/32/64; perToken4/8/16/32; next12/24/48/96 bytes |
| Max B4,L64,Hkv32,T8192,Dk=Dv256,bits64 | factor8192; K=V17179869184; elements34359738368; oldbits2199023255552; oldbytes274877906944 |
| Max one-token increment | elements4194304; bits268435456; bytes33554432; nextbytes274911461376; nextbits2199291691008 |
| Max next-step work | Tk8193; square67125249; cachedcells67117056; fullcells549890039808; headrows8192/67117056 |

Every primitive integer is below2^53; count tensors are float64 precision0, never int32 or bitwise. Analytical T8192/next8193 never becomes a neural axis. A projected head row counts the K/V projection pair for one head/token, not distinct embedding tokens or declared FLOPs. Full score counts include future raw cells of the square kernel, later masked. No latency, speedup or runtime ratio is asserted.

For model edits1/4/5, source fixture/assertion anchors should bind the ACTUAL target addition, actual modelChanged, actual guard code/reason and presence/absence of real new evidence together:

| δ | Represented target | Expected actual modelChanged / reuse |
| --- | --- | --- |
| ±0 | 1 | 0 / accept |
| +2^-53 | 1 (upward midpoint tie) | 0 / accept |
| -2^-54 | 1 (downward midpoint tie) | 0 / accept |
| ±2^-1074 | 1 | 0 / accept |
| +2^-52 | 1+2^-52 | 1 / model rejection |
| -2^-53 | 1-2^-53 | 1 / model rejection |
| -1,+1 | 0,2 | 1 / model rejection |
| +.5 | 1.5 | 1 / model rejection |

Spacing above1 is2^-52 and below1 is2^-53; both midpoint ties choose even1. Exact RN identity interval for represented δ is [-2^-54,+2^-53], inclusive. These asymmetric boundaries are explained in novice language, without tolerance/nonzero heuristics. The actual B mechanics source has corresponding explicit unrun assertions; C authors no test/fixture source. Delta always validates, including inactive edits0/2/3. Numeric signed zeros compare equal.

All six actual requested edits are taught: same; active e00; separately requested prefix[98,97]; detached attempted positions[1,2]; readout-only u00; inactive e40 at merges0. Active e00 edit−1 makes required old a K/V zero; +.5 changes normalized a from±1/sqrt5 to±3/5. Readout/inactive-row rejection is explicitly the full26 operational policy, beyond minimum one-layer K/V dependency. No automatic repair, hidden rebuilding or arbitrary finite-payload certification is claimed.

Exact-real default neural derivation uses alpha1/sqrt5,u=(alpha,-alpha), RoPE at absolute0,1,2; old K[u,-R1u],V[u,-u]; appended a scores(sqrt2/5)[cos2,-cos1,1]. All3 attention keys and all3 active output classes are retained. Both residuals, LN2, hidden3 FFN, actual readout and stable class denominator are explained. Formula simplification does not replace actual ordered binary64 products/sums. Wrong-position same-winner and identical-value counterexamples show why scores/keys must also be inspected.

Actual probe rows are2 prefill+optional1 new row; no independent full-append reference/tokenizer invocation. Failed attempts retain actual prefill but have zero new neural tensors/frames and no fabricated probabilities/prediction. Unknown faults propagate. Separate prefix/positions, immutable baseline and structural-coherence limits are taught.

## Actual raw source closure already source-inspected

Eleven unique project panels: code/python/p12/iv50.py; p12/cache_reference.py; p11/inference_reference.py; p11/choice_reference.py; p10/tiny_reference.py; p09/iv39.py; p09/bpe_reference.py; p09/token_reference.py; p07/component_reference.py; p07/ffn_reference.py; p06/head_reference.py. Each is loaded by the chapter as its maintained ?raw source, using the established MDX convention and PythonSource component. No rewritten demo/oracle excerpt replaces executable implementation.

Read actual loader declarations: iv50 uses Path(__file__).resolve().with_name(cache_reference.py); cache loads p11 inference/choice; inference loads Tiny/IV39; Tiny loads component/FFN/head/BPE; IV39 loads adjacent BPE; BPE loads adjacent token. Distinct loaded instances do not add unique paths. Old Tiny explicitly supplies/restores its intended component_reference binding around FFN loading. NumPy/stdlib are external requirements, not extra project panels. Probe fixed IDs mean tokenizer/text conversion/growth/comparison/decoding/training/objective functions in the displayed closure are not called by this calculation.

Real resolver-backed links inspected in book-ii.json/book-iii.json and PrerequisiteLink.astro: IV49; BookII I.8,II.4,VIII.2; BookIII III41,III16. Forward IV51/IV61 references use the same resolver and may render planned according to registry status. No guessed URL or older-book edit.

## Runtime boundary

All authored-module imports, discovery/tests, numerical scratch/Python/NumPy/oracles, fixture generation, TS/typecheck/compiler/build/install/server/browser/Playwright/screenshots/a11y/offline/bench/profile/training remain UNRUN. Source panels are import declarations only; C did not load them as executable modules. Static readback is not a parse/type/import/render/CLI/parity assertion. No pass, frozen reference, release or count increment is claimed.

## Additional actual numerical source read

Read the entire newly saved src/parts/p12/model/iv50.ts as text, including its explicit opt-in sourceSelfCheckIV50 leaf. It stores first4 summaries payloadBytes,nextPayloadBytes,bytesPerToken,reuseAccepted; three fixed float64 precision0 planner tensors; complete actual prefill; separate baseline/target/attempt; exact caught code/reason pairs; complete successful append evidence; absent failed neural evidence. Its authored assertions bind the requested RN boundary/subnormal anchors to actual targetValue/reuseAccepted/appendFrames and complete record source counts, not just an isolated addition.

Manual count from this actual source: setup1 + planner3 + full prefill112 + capture1 + probe_edit1 + probe_outcome1 + finish1 =120 frames when rejected; accepted adds G(3,3)=57, giving177. Tensors3 planner+61 prefill+2 parameter+1 expected IDs+4 attempt cache=71, accepted adds67 giving138. These are bounded SOURCE COUNTS, not outputs observed by running a derive. Planner values do not affect them. The lead subsequently adopted this numerical inventory and C read the actual final UI/questions as recorded below; no schema gate or runtime acceptance is granted by C.

Lead relayed SOURCE ADOPTION of the actual complete numerical iv50.ts after independent review: accepted177/138, rejected120/71; planner3 F64 precision0 vectors, prefill61, accepted-only67. Numerical file is now read-only. C has not written it. The chapter now distinguishes these manual source counts from actual query-row counts and logical K/V payload bytes. The active-E/unequal-width examples and RN interval were also read as sound by the lead; that is source review, never execution.

## Actual five-question and interaction binding

Read the ENTIRE actual src/parts/p12/IV50Lab.tsx (76 lines), including all nine raw controls, every actual prompt, all15 options, all5 zero-based answers, each full corrective explanation, and every live branch. Read the complete CacheBudgetView.tsx and the current shared numeric LessonLab as text. Actual A FINAL UI publication is in B_AUTHOR_NOTES; this prose binds actual definitions rather than inventing another set. Exactly five exercise objects remain defined ONCE in A's UI. C authors no graded exercise definitions.

| Actual ID, in order | Answer | Live binding and corrective feedback read |
| --- | --- | --- |
| iv50-live-payload | 0 | All7 planner controls in prompt; actual old/next/perToken bytes versus T-is-bytes and includes-Q/weights/heap distractors. Feedback actual K/V/elements/bits/perToken products, hypothetical bits, no allocation, fixed float64 probe. |
| iv50-live-work | 1 | Actual Tk/factor; constant-work and measured-speedup distractors. Saved cells/paired K/V head rows; feedback square raw cells vs one query, Hq=Hkv, head-pair rather than embedding/FLOP units, bandwidth/no timing, actual probe rows/scores separate. |
| iv50-probe-evidence | 2 | Actual accepted/rejected status. Accepted option reads real Q[1,1,1,2], K[1,1,3,2], Logits[1,3], ChoiceP[3]; rejected option reads only actual prefill K[1,1,2,2] and absent new neural region. Feedback accepted actual copy flag/winner/probability/external observed97, or rejected actual reason/zero append frames/rows/scores/request-metadata noncertification. No failed branch lookup of absent tensors. |
| iv50-live-invalidation | 0 | Actual editKind,delta,editField,targetValue,modelChanged. Correct option branches accepted deltaUsed1 (actual target remains1), accepted unused delta (matching full request), or rejected actual code/reason. Nonzero-delta and finite-shape-certifies-coherence distractors. Feedback validates inactive delta, separate prefix/position faults, no repair, readout/inactive full26 policy vs dependency, signed-zero/actual equality, accepted real evidence or actual fault. |
| iv50-transfer-rounding | 1 | Static transfer prompt; asymmetric exact RN interval/endpoint/subnormal answer versus symmetric-nonzero and tolerance/double-rotation distractors. Full feedback upward2^-52/downward2^-53 gaps, midpoint +2^-53/-2^-54 ties to1, negative -2^-53 actual change, all three fields and no tolerance. |

Answer sequence EXACT [0,1,2,0,1]. Chapter explanation follows these SAME five checks without duplicating the graded prompts/options. Raw invalid/unavailable state produces no questions. Accepted/rejected and used/unused-delta branches are all covered in prose; analytical edits affect footprint/work without changing probe calls. Read actual default lab composition and saved projection narrowing; no view/kernel arithmetic invented by C.

Source UI instructions bind actual path/query/key/class native labels, full-prefill last-row clamp1 versus accepted absolute2/local0, explicit prefill0 inspection, key/class clamps, baseline/attempt and accepted before/after rows, separately requested IDs, parameter table, real copy flags and no failed prediction. LessonLab edits/reset/Previous/Next/step-select clear grades; local inspection changes preserve grades/cursor/raw state. Captions, header scopes, focus regions and full inspector were read as source only. Lead identified a local policy paragraph false reference to computed differences. C read the actual final A correction: CachePolicy import/use removed locally, replaced with source-literal policy texts and a local explanation of retained-copy evidence versus conditional independent numerical coherence. It explicitly states there are no comparison/difference tensors. The old shared source and adopted model remain untouched.

## Actual complete B derive/CLI source binding

Read current complete budget_state/logical_counts/invalidation_probe/derive_iv50 and actual run/main source. They now implement the complete adopted record, rather than the old mechanics checkpoint. Chapter prose names actual `derive_iv50` → budget_state → logical_counts / invalidation_probe → unchanged prefill_cache / actual append_cached → chapter_record. No old IV48/49 growth/tokenization/decoding/comparison wrapper is invoked. All three planner count vectors use8/6/6 small F64 precision0 metrics, complete real prefill61 and accepted-only67 remain, actual rejected guard adds zero NN frames.

Actual CLI run parses strict complete replacement JSON with unchanged duplicate/constant rejecting callbacks, then calls derive outside the JSON parse catch. No args defaults, JSON argument or '-' stdin query; --self-check separate/outside catches and disallowed with a query. Main calls run. Unknown errors propagate rather than becoming INVALID_INPUT. Return is a complete detached plain Python record, caller-mutable; this is not a Python freezing claim. Chapter's exact full default JSON shows all9 fields and explains why a partial T-only object rejects. No entry point was executed.

Actual check graph:7 declaring project files /7 source_self_check functions,6 explicit+1 nested. Explicit: p12/iv50, p12/cache_reference, p11/inference_reference, p11/choice_reference, p10/tiny_reference, p09/iv39; the last invokes p09/bpe_reference.source_self_check. Token/head/component/FFN declare none. New IV50 leaf calls ordinary assertion utilities only, never dependency leaves; ordinary import/default/JSON/stdin query paths call ZERO leaves. iv48.py/iv49.py are outside IV50's eleven-file import closure. Repeated module instances do not change the unique path/function inventory. All assertion and CLI behavior remains UNRUN.

## Final actual publication reconciliation

Read A's complete FINAL appended UI inventory and its lead-requested local policy correction, plus the actual corrected CacheBudgetView import and complete final policy details. All5 actual prompts/options/answers/corrective/live branches were read directly in the actual final IV50Lab and reconciled with that final note. No exercise changed during the local policy fix. No false computed-differences claim remains in the view consumed by this manuscript; IV50 deliberately has no comparison path. No A numerical or old-source change was made by C.

Read B's FINAL B_BUDGET_PYTHON_NOTES, actual complete adopted derive, budget/probe routines, strict run dispatch, actual main and complete record assertions as text. The earlier mechanics checkpoint is superseded. Final B derives the complete public record and has an executable main, with no staged serializer or query placeholder. Its full eleven-file closure,7-file/7-function check graph (6 explicit+1 IV39→BPE nested), complete replacement JSON/stdin/default CLI and unknown-error propagation match the manuscript. Standalone B probe counts114 rejected/171 accepted include its local probe_edit; those are distinct from public120/177 and are not mislabeled as chapter counts. Python returns are detached caller-mutable data, not frozen objects.

The chapter's raw panels display those actual final sources. Exact frontmatter matches IV50 title/slug/prerequisite IV49. Definitions, shapes, default/max/T0/allbits/unequal-width manual examples, actual fixed neural path, every invalidation, exact RN interval and real policy counterexamples remain substantive beginner material. No pending source/flow/question description remains in the chapter. All5 graded definitions remain solely in AUI. The recap links toward IV51's training-context boundary and IV61's different query/KV head mapping through real PrerequisiteLink resolution.

## Final source-only review and exact NO-WRITE handoff

**SOURCE-REVIEWED — RUNTIME VALIDATION DEFERRED.** ROLE C manuscript and teaching note are complete. Intended changed paths are EXACTLY the two exclusive paths at the top of this note. No source outside them was written by C. Text readback and cheap read-only Git inspection only; no parse, source import or executable syntax/type check. No Git mutation/commit, new worktree, nested delegation or app message; zero nested agents. Lead owns registration, shared fixes, independent/assurance reconciliation, source gate and commits. Accepted counts remain49/245/11 here; C grants no packet self-gate, freeze, release or runtime acceptance. There is no C commit SHA.

**C FINAL NO-WRITE after final bounded text/Git readback; STOP. Lead must close C before ownership transfer of either file.** This saved note and final response are the bounded lead relay. No pending manuscript binding, unresolved source ownership request or staged teaching implementation remains. No further authoring, idle work or compaction continuation follows.

IMPLEMENTATION COMPLETE — UNVALIDATED — OWNER VALIDATION REQUIRED

Skipped/prohibited: ALL authored-module imports/discovery/tests, numerical scratch/Python/NumPy/oracles, fixture generation, TS/typecheck/compiler/build/install/server/browser/Playwright/screenshots/a11y/offline/bench/profile/training. Runtime0. Syntax/import/type/CLI/record/parity/witness/render/focus/accessibility/offline and conditional math-library behavior remain unverified until BOTH FluxGeo M4+M5 completion AND explicit human Book IV validation clearance.
