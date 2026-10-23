# Book IV — Interactive Neural Networks, Transformers & LLMs

Independent fourth application in the interactive-books monorepo. Source implementation complete on feature/book-iv-implementation: **15 Parts, 66 substantive interactive chapter sources and 330 corrective exercises**. Runtime validation has not run. Copyright reserved; no license grant or release authorized.

**UNVALIDATED.** FluxGeo M4/M5 resource hold is active. Do not install, build, typecheck, execute Python/oracles/tests, run browsers or train models until explicit user clearance. All package scripts are for the later owner-run campaign.

Read documentation/IMPLEMENTATION_LEDGER.md, documentation/VALIDATION_HANDOFF.md, documentation/MASTER_PLAN.md and documentation/OPEN_VALIDATION_RISKS.md. The historical proposal is preserved in documentation/dossier; newer user authorization controls source sequencing.

The deferred independent-oracle runner invokes Python with `-E` so `PYTHONOPTIMIZE` cannot disable assertions. Direct oracle invocations must use `python3 -E` without `-O`; neither route is authorized during the resource hold.

After explicit validation clearance, `BOOK_IV_OPTIONAL_TORCH=yes` enables the optional real-framework unit suite. It is skipped by default; if requested and Torch is unavailable, it fails with UNAVAILABLE. Synthetic report fixtures test parsing only and never count as framework execution. No automatic framework installation is provided.

## Local production build and preview launcher

`launch-book-iv.sh` supports a **production build → static Astro preview**, rather than running the development server. Safe, read-only inspection during the FluxGeo M4/M5 hold:

```bash
./launch-book-iv.sh --status
```

**Only after BOTH FluxGeo M4 and M5 are finished and the user authorizes Book IV machine use**, run the combined build and preview:

```bash
FLUXGEO_M4_M5_DONE=yes ./launch-book-iv.sh --build-preview
```

Or run these two phases separately:

```bash
FLUXGEO_M4_M5_DONE=yes ./launch-book-iv.sh --build
FLUXGEO_M4_M5_DONE=yes ./launch-book-iv.sh --preview
```

`--build` calls the existing `npm run build` under `/tmp/interactive-books-heavy-gate.lock`, producing `dist/`. A failed build prevents preview. `--preview` serves the **existing** `dist/` with `astro preview`, rather than compiling on every request. The default address is `http://127.0.0.1:4357/`. Set `BOOK_IV_PORT=4358` to change the port, or add `--no-browser` to either preview mode to disable automatic browser opening. Press Ctrl+C to stop.

The launcher prefers the **complete preinstalled Book II dependency tree under `/work/interactive-books/`**, because the D-volume's partial dependency links omit the Linux native Rollup and esbuild packages. It checks exact versions/native binaries, safely retargets only Book IV's known ignored `node_modules` symlinks, and installs nothing. A missing native package now fails clearly without recommending destructive reinstall commands. After the reported initial Rollup failure, the package links were repaired but neither another full build nor preview has been executed while other machine-heavy work may be active. No tests, Cloudflare deployment, push or publication are authorized by these commands. Visual review of a preview does **not** establish mathematical, accessibility, offline, or release acceptance; see `documentation/VALIDATION_HANDOFF.md`.
