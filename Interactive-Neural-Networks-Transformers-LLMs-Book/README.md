# Book IV — Interactive Neural Networks, Transformers & LLMs

Independent fourth application in the interactive-books monorepo. Source implementation complete on feature/book-iv-implementation: **15 Parts, 66 substantive interactive chapter sources and 330 corrective exercises**. Runtime validation has not run. Copyright reserved; no license grant or release authorized.

**UNVALIDATED.** FluxGeo M4/M5 resource hold is active. Do not install, build, typecheck, execute Python/oracles/tests, run browsers or train models until explicit user clearance. All package scripts are for the later owner-run campaign.

Read documentation/IMPLEMENTATION_LEDGER.md, documentation/VALIDATION_HANDOFF.md, documentation/MASTER_PLAN.md and documentation/OPEN_VALIDATION_RISKS.md. The historical proposal is preserved in documentation/dossier; newer user authorization controls source sequencing.

The deferred independent-oracle runner invokes Python with `-E` so `PYTHONOPTIMIZE` cannot disable assertions. Direct oracle invocations must use `python3 -E` without `-O`; neither route is authorized during the resource hold.

After explicit validation clearance, `BOOK_IV_OPTIONAL_TORCH=yes` enables the optional real-framework unit suite. It is skipped by default; if requested and Torch is unavailable, it fails with UNAVAILABLE. Synthetic report fixtures test parsing only and never count as framework execution. No automatic framework installation is provided.

## Local preview launcher

`launch-book-iv.sh` lives in this Book IV directory. It does **not** run validation, a production build, or a deployment. A local Astro development preview has not been executed or verified.

During the FluxGeo M4/M5 resource hold, you may inspect its read-only instructions and metadata:

```bash
bash ./launch-book-iv.sh --status
```

**Only after both FluxGeo M4 and M5 are complete and you explicitly approve a local browser preview:**

```bash
FLUXGEO_M4_M5_DONE=yes bash ./launch-book-iv.sh --preview
```

The launcher reuses exact-version preinstalled packages from the canonical Book II `node_modules` via a *local ignored symlink farm*, avoiding new downloads and keeping build caches in Book IV. It serves only at `http://127.0.0.1:4357/` by default, can open that URL in your desktop browser, and stops with Ctrl+C. For a different port, set `BOOK_IV_PORT=4358`; add `--no-browser` to prevent opening the browser. Nothing is pushed or deployed.

A manual preview is **not** mathematical, type, browser-accessibility, production, offline, or release acceptance. Follow `documentation/VALIDATION_HANDOFF.md` for the separately authorized validation campaign.
