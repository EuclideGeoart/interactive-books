# Book IV architecture decisions

## 2026-10-21 — M0 design adoption

The owner adopts dossier AD-01–AD-14 subject to these explicit corrections from the user's new authorization. Historical claims stay in documentation/dossier; they are not live repository facts.

- Use feature/book-iv-implementation and one locked book-iv-development checkout, superseding foundation-only names. Initial worktree inventory: canonical main only; sibling worktree directory empty. Main clean at 1e2f2ba; all three book tree IDs match dossier. Remote lookup failed DNS; no current remote-tip claim.
- Proceed serially after independent static source/pedagogy review. Runtime acceptance/freeze and V0–V6 remain deferred; later Parts may use source-reviewed IV-08/IV-25 contracts without claiming tested references.
- Retain exact 66 chapter identities and 15 Part boundaries. Retain column math, explicit row batches, feature-last transformer axes, true=allowed masks, fully masked unavailable, and ReLU zero subgradient 0 with nondifferentiability warning.
- Foundation bound: rank ≤4, each dimension ≤64, ≤4096 tensor elements, ≤512 trace steps. Reject nonfinite input/intermediates, ragged tensors and unsupported bounds. Part controls may impose tighter domain limits. Bounds deliberately support tiny inspectable examples, not a general ML engine.
- Define pure NumericalResult with tensors, scalar outputs and operation steps. Display formatting never feeds arithmetic. Detached, frozen, acyclic JSON trace snapshots reject exotic objects, cycles and nonfinite numbers. Manual step navigation has no timer; editing creates a fresh trace and returns to its first displayed state.
- Build independent Astro 5/Preact/MDX/KaTeX shell using the already source-audited Book III dependency versions. No dependency install, lock resolution or upgrades under hold. New package declares only required dependencies. No shared runtime import from published books.
- Physical Part manifests bind exact plan ID, title, slug, MDX file and frontmatter. p10/p15 are explicit supported cases. Planned pages are not links. External prerequisites use source-inspected mappings and separate HTTP(S) bases; live URL checks deferred.
- Visual direction: a computation notebook, warm paper/ink with vermilion signals and restrained teal outputs; serif lesson text, system sans controls, monospace values. Part cards use small domain diagrams and compact numbered progression. A searchable dedicated contents page replaces a permanent sidebar. No illustration generation, animation engine or dependency added.
- Source-only protected references remain under Part p02/p05 ownership. B independently derives expectations before reading A's source; the owner resolves integration findings. Full source footprints and future hashes are not runtime freeze evidence.
- Original annotations inviting author commits or owner execution now yield to owner-only commits and the global no-execution hold. Copyright reserved, no inferred reuse/publication license.

Independent M0 review: documentation/foundation/M0_MATH_REVIEW.md (pending author delivery at initial checkpoint). No architectural permission requested: the user explicitly assigns architecture ownership and authorizes these compatible choices.

## Independent M0 refinements adopted

Plato's independent review (foundation/M0_MATH_REVIEW.md) supports the 66-row sequence and exact reference arithmetic. The owner adopts these source-level clarifications: IV-34 permutation equivariance holds without positions for unmasked attention or with a correspondingly permuted mask P M Pᵀ, not arbitrary permutations under a fixed causal mask; IV-10 distinguishes reverse VJP vᵀJ / Jᵀv from forward JVP Jv; IV-27 separates storage-preserving reshape from a declared index permutation; ReLU(0) itself is nonsmooth, while some parameter partials or degenerate full compositions may still be smooth. eta=2 remains in IV-08's control range to show a genuine loss increase. Runtime verification and reference freeze remain deferred.

The native Git worktree was created/locked successfully. Optional desktop attachment returned “not a managed worktree”; this does not affect the authorized native linked checkout. No replacement or extra checkout was created.

M1 UI source review found the standalone IV-08 contract's derivative-check residuals were not yet visible. The owner assigned four bounded central-difference diagnostic trace steps (h=2^-12, original pre-update state; exclude zero/sign-crossing ReLU). These remain supporting numerical demonstrations, separate from exact oracle authority and the wider deferred V3 sweep. Core reference output keys and update semantics remain unchanged.

M1 independent source findings resolved: explicit complete-trace starting-state labels and hidden original exercises during updated-state navigation prevent grading against a different displayed parameter state. Dense arrays reject missing own indices before hole-skipping JavaScript array operations, including tensor shape/axes/values, softmax logits/masks, logsumexp and trace snapshots. New regression assertions remain unexecuted. No numerical contract was weakened.

Part I integration requirement: NumericControl may supply a small explicit numeric choices list for native selectors (fixed/update, loss kind, reduction and dimensions), rather than making beginners type encoded mode values. Choice membership is validated in the shared UI and each Part model still validates its semantic integer domains. Existing IV-08 numeric controls take the unchanged input path; its protected Part source is untouched. Runtime regression of shared control rendering remains deferred.

Part I prose review found that manually written absolute prerequisite URLs bypassed the configurable per-book bases. Add one PrerequisiteLink view over the existing authoritative prerequisite resolver; authors use IDs in prose as well as frontmatter. The owner authorizes the narrow IV-08 MDX link-only correction for II.9/III-41; its numerical/model/Python/oracle/fixture/test contracts are untouched, default URLs are identical, and no runtime-frozen reference exists. Source protection remains in force. Global deferred E2E source now covers configured prose links separately from the own root/subpath.

Part I source layout correction: the thirteen-control MLP pushed its solved result behind a long mobile form. The shared workbench now presents its labelled starting-state summary before editable controls, and the selected operation/trace before expanded chapter-specific diagrams/tables. Every projection still reads the same result and no numerical state changes. This implements the immediate-outcome teaching requirement at source level; actual first-viewport fit and all affected reference/layout behavior remain deferred browser checks.

- 2026-10-21: Owner source review found assertion stripping through PYTHONOPTIMIZE could falsely complete independent oracles. The future runner uses Python -E, direct-command metadata matches, and a regression source requires an intentionally failing assertion to remain a failure. This does not authorize executing any oracle during the hold.
