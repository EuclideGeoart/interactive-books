# Book IV — Interactive Neural Networks, Transformers & LLMs

**Authority status:** M0 architectural proposal, awaiting independent acceptance and the user's authorization to implement. **Do not describe this document as a foundation freeze.**

**Canonical monorepo:** `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books` (`D:\coding-projects\interactive-books` on Windows). GitHub `EuclideGeoart/interactive-books` main and Linux local checkout both independently matched `1e2f2ba48b86a12033e1c16e2cb8bb2c4b2c46ae` on 2026-10-16. Existing Books I–III must remain byte-for-byte unchanged.

**Proposed sibling root:** `Interactive-Neural-Networks-Transformers-LLMs-Book`. **Future linked worktree:** `/media/mario-geometry/WD_SN7100_NVMe/coding-projects/interactive-books-worktrees/book-iv-foundation`, branch `feature/book-iv-foundation`. Neither has been created yet. Never use a fresh independent clone. The final name and worktree layout are proposals until M0 acceptance.

## Educational contract

A neural model is a sequence of **actual computations**, not an illustrative animation: input provenance → parameter and axes → primitive operations → intermediates → result/loss → backward/updates where applicable → errors, assumptions, and limits. The UI shows *what, why, how computed, and what changes if the learner edits it*. No fabricated training, attention heatmaps, checkpoints, model outputs or benchmark curves. No paid APIs, credentials, or runtime network fetches in the core.

Six verbs for each chapter: **see → manipulate → inspect the numbers → derive → implement in Python/NumPy → independently verify**. Every substantive chapter must have its own flagship interaction, derivation, genuine example, runnable Python reference, trace, counterexamples and five graded questions with corrective feedback. Learners should finish knowing the distinction between an architectural computation and a claim about a trained production LLM.

## 15-Part sequence / accepted scope proposal

| Part | Chapters | Milestone exit |
|---|---|---|
| I Neural Network Foundations | IV-01–05 | Inputs, tensors, activations, losses are intelligible |
| II Learning, Backpropagation and Optimization | IV-06–15 | Complete manual training step accepted |
| III Embeddings | IV-16–18 | Index lookups and embedding gradients accepted |
| IV Sequence Models | IV-19–21 | Recurrent states and long-range limits accepted |
| V Self-Attention | IV-22–26 | **IV-25 numerical reference frozen** |
| VI Multi-Head Attention | IV-27–29 | Correct independent heads/concatenation |
| VII Transformer Blocks | IV-30–33 | Correct block operations/order |
| VIII Positional Information | IV-34–36 | Learned/sinusoidal/RoPE mechanisms |
| IX Tokenization | IV-37–39 | UTF-8/BPE deterministic round-trip |
| X Language Modeling | IV-40–43 | Shifted-target NLL/perplexity |
| XI Autoregressive Inference | IV-44–47 | Repeatable decode/sampling |
| XII KV Cache | IV-48–50 | Cache correctness and cost |
| XIII Training Language Models | IV-51–54 | Reproducible toy LM optimizer/checkpoint |
| XIV Fine-Tuning and Alignment | IV-55–58 | Transparent adapters/preferences/caveats |
| XV Modern LLM Architectures | IV-59–66 | Integrated, critically evaluated capstone |

`CURRICULUM_PLAN.json` is the **complete 66-row draft**: every chapter's exact proposed title, stable intended ID, slug, prerequisite identifiers, objective, flagship control and numerical boundary. `CURRICULUM_REVIEW.md` is its human-readable map. No curriculum row counts as implemented.

## Critical references and dependency gates

**IV-08, One Training Step: Hand-Derived Backpropagation:** Build as the *only* numerical foundation chapter during M1, including actual scalar two-layer learning, exact rational fixture, analytical gradients, independent finite differences at differentiable points and accessible state/trace replay. This is a stronger successor to Book III's deliberately untrained III-40/41. Once accepted, protect its model, reference Python, mathematical oracle, fixtures, tests, and content behind an immutable reference footprint.

**IV-25, Self-Attention: Complete Numerical Trace:** Specify semantics in M0; implement and freeze in Wave C, **before** releasing multi-head, transformer or positional downstream content. Q/K/V, scaling, masking, stable softmax and weighted sum all come from a single actual numerical state. Reference contract in `NUMERICAL_TENSOR_CONTRACT.md` and `IV25_REFERENCE_CONTRACT.md`.

Do **not** move later Part agents ahead of an unaccepted reference merely to maximize parallelism. Changes to a frozen reference require owner-authorized corrective process, revalidation, and downstream impact audit.

## Integration with earlier books

Book II supplies mathematics using IDs `I.3`, `II.9`, `III.6`, `III.10`, `VII.7`, etc. Book III uses `III-40`, `III-41` and preceding machine-learning concepts. `PREREQUISITES_VERIFIED.json` contains **source-inspected IDs and slugs**, two independently HTTP-200-verified live routes, source commit/tree provenance, and configurable absolute deployment bases:

- Book II: `https://interactive-math-foundations.pages.dev/`
- Book III: `https://interactive-machine-learning.pages.dev/`

Always validate every used ID/slug against source maps and construct URLs through exactly one base-resolution helper. Source mapping and the live site are different checks; do not claim all 56 external routes were live-tested. Do not runtime-import implementation from another book.

## Waves, owners and stopping conditions

- **Preflight / M0:** inspect source, determine identity/shape/ownership/numerical/reference/evidence contracts, gather user decisions, independent design review. **Current status: drafted; no repo write.**
- **M1 foundation:** on an authorized locked linked worktree, implement minimal Astro/Preact/MDX/KaTeX shell, 15-Part/66 planned map, validated external prerequisites, tensor/trace/control platform and **one IV-08 reference chapter**. Owner runs every test/oracle/build/browser audit and freezes only after independent review.
- **Wave A:** Parts I–II (remaining IV-01–07, 09–15; IV-08 protected).
- **Wave B:** Parts III–IV (IV-16–21).
- **Wave C:** Part V (IV-22–26; freeze IV-25).
- **Wave D:** Parts VI–VII (IV-27–33).
- **Wave E:** Parts VIII–IX (IV-34–39).
- **Wave F:** Parts X–XI (IV-40–47).
- **Wave G:** Parts XII–XIII (IV-48–54).
- **Wave H:** Parts XIV–XV (IV-55–66), then integrated full-book acceptance.

One integrator owns shared runtime, manifests, numerical conventions, release control and validation. At most two independent Part implementation agents in a normal wave, disjoint physical paths, working from the *actually accepted* previous integration HEAD. **Implementation agents never run unit/oracle/fixture-generation/type/build/browser/performance commands.** Only the owner validates combined delivery under `/tmp/interactive-books-heavy-gate.lock`, separately coordinating Windows/other host activity.

## Release, licensing, and evidence gates

The entire core works offline as a static installable site with no model download. Compare root and subpath deployments (proposed `/neural-networks/`) and three viewports in both themes. Freeze source SHA + effective configuration before validation and reject any mid-run mutation. Commit concise acceptance records, not thousands of screenshots or megabytes of raw reports. Preserve failed evidence as local reproducible captures; see `VALIDATION_AND_EVIDENCE_POLICY.md`.

**No Book IV push, PR merge, production Cloudflare deployment, public release, or license assignment is authorized.** Book III's CC BY-NC-SA 4.0 scoped educational-content license and rights-reserved software policy are *background only*, not an automatic Book IV grant. License, code/source reuse, third-party asset permissions and commercial policy require an explicit Book IV decision before publishing.

## Definition of done

66 substantive chapters; all Part gates and both references accepted; independent arithmetic and validation ladder V0–V6; exact code ↔ rendered trace integrity; robust mobile/keyboard/touch/screen-reader/reduced-motion; local offline operation; no protected book regression; auditable compact evidence and carefully authorized publication. Chapter count alone is not acceptance.
