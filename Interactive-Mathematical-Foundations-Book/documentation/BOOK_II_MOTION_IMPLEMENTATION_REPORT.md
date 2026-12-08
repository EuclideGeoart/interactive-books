# Book II mathematical motion implementation

8 December 2026 · `codex/book-ii-mathematical-motion` · base `498cec15427375085590229e264d49e4cea27928`

## Initial implementation

The initial implementation added 25 browser-rendered scenes across all eight Parts. The [coverage ledger](BOOK_II_MOTION_COVERAGE.md) maps the 97 published chapters and records why 72 keep their existing visual treatment. The new scenes sit alongside the existing explanations and labs. The tracked changes are inside Book II. Lesson math, grading, the curriculum catalog, and the navigation are unchanged.

The first wave established the chapter embed with a continuous shear, a comparison of three directions under one matrix, and two secants approaching the same tangent. The same interface now supports scenes such as Jacobian magnification, exact finite-sample CDFs, repeated confidence intervals, projected optimization, FP16 spacing, and CSR traversal. Scene drawings take a time and parameter values. Preact owns transport, viewport visibility, accessibility, and resource lifecycle. Existing KaTeX renders the checkpoint equations. The [authoring guide](BOOK_II_MOTION_AUTHORING.md) documents the contract, visual conventions, technology evaluation, and license details.

Canvas Commons core supplies easing for the continuous beats. Canvas 2D supports all 25 selected scenes. A pinned core dependency avoids tying Book II's static build to the Canvas Commons project plugin. The stock embed registered in the isolated spike. The project/plugin combination was outside the supported Vite peer range, and Book II required seek and pacing controls the stock embed does not expose.

## Initial implementation review

| Check | Result |
| --- | --- |
| Scope and source | All 97 authoritative IDs matched one ledger row each. All 25 scene IDs matched one module, one MDX embed, and one captured frame each. No existing MDX lines were removed. The scoped TypeScript compile and whitespace check passed. |
| Rendered scenes | Chromium opened all 25 chapter routes and selected each named checkpoint. All scenes produced visible canvas changes and fit their inspected panel. Captures used 390 px or 1440 px CSS viewports in light and dark themes. Part IV/V previews also included 320 px. |
| Player | The three reference routes exercised keyboard seek, replay, pause, restart, speed selection, offscreen suspension, paused theme redraw, and lazy scene isolation. Reduced-motion playback held checkpoint frames. An 820 px preview exercised two independent players and both bounds of the Vectors parameter. A JavaScript-disabled page retained the observation and takeaway. |
| Production build | `npm run build:subpath` rendered 101 pages under `/math-foundations/`. The build emitted 25 unique scene chunks. The player was 4.12 kB gzip and the shared drawing chunk 25.65 kB gzip in the Vite log. |
| Production browser | An untouched chapter requested no player or scene. After scrolling to the shear, Chromium requested its scene chunk and zero other scene chunks. KaTeX fonts and the distributed licenses resolved on the same origin. The local serve worked with nonlocal requests blocked. |
| Reference playback cadence | The production shear recorded 90 consecutive Chromium animation intervals during playback. Median and 95th percentile were 16.7 ms on the review machine. This is a local cadence sample. |

The screenshot bundle includes 25 PNG files and the reference, scene, and production check results. Three mobile captures were repeated with the sticky book header hidden during capture so the screenshot shows the whole embed. The FP16, projected-step, and CSR captures were refreshed from the final subpath build after scene refinements. The production isolation check keys on exact generated scene imports. An initial filename match also picked up Book II's existing `vectors` mathematics chunk.

## Four additional scenes

The next implementation adds the determinant column swap, SVD truncation, joint-table mixing with fixed marginals, and index reuse in broadcasting. This brings coverage to 29 embedded scenes. Chromium rendered each new checkpoint, with keyboard seeking at 320, 390, or 1440 px depending on the lesson. The broadcasting check exercised both bounds of the new index control. The scoped TypeScript compile and subpath build passed.

## Formal validation

Formal acceptance awaits authorization. The [validation plan](BOOK_II_MOTION_VALIDATION_PLAN.md) orders the shared build, mathematical anchors, browser interactions, accessibility checks, and existing regressions around reusable artifacts. Formal root and cross-browser runs, screen-reader use, and physical-device performance remain pending. A local static mirror can load the bundled animation and fonts without internet. Browser-managed first-visit offline playback would require a service worker, which Book II does not currently ship.
