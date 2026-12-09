# Author a Book II motion scene

Use motion to show a relationship that the surrounding lesson or lab leaves implicit. Begin with a concrete case from the chapter. Identify what the learner should follow, what stays fixed, and what they should be able to explain at the end.

## Add the scene to a lesson

1. Add `src/animations/scenes/<stable-id>.ts` with one default `Scene` export. Use the chapter slug for a chapter's first scene. Keep a published ID stable across copy edits. Vite discovers these modules and emits lazy imports. `Motion.astro` checks that the ID exists while rendering the chapter.
2. Import `Motion.astro` into the MDX and place the scene near its explanation. Keep the existing stage and exercises in place.

```mdx
import Motion from '../../animations/Motion.astro';

<Motion scene="matrix-transformations"
  title="Follow a horizontal shear"
  observe="Compare the fixed input with its moving image. At a fixed height, every point shifts horizontally by the same amount."
  takeaway="One column stays fixed and the other tilts. The same two columns determine the whole shear."
/>
```

3. Record the chapter, interaction, teaching objective, and one inspected frame in the [coverage ledger](BOOK_II_MOTION_COVERAGE.md). Use the existing chapter route for review. Keep captures outside the Git tree.

## Define the timeline and drawing

- Time is in seconds. Give the first checkpoint `at: 0`, list later checkpoints in strictly increasing order, and leave time to read the final frame. A checkpoint's label is its seek button. Its note describes the relevant geometry for learners who use text. `tex` is optional and uses the existing KaTeX macro table and math scroll area.
- `draw(frame)` samples a complete frame at any time and parameter values. It gets a transparent Canvas 2D context, CSS-pixel size, and role colors. Reading, pausing, and scrubbing should all show the same frame at the same time and parameter values. Use plain scene-local functions for sampling and the library-backed `progress` helper for eased beats. The player supplies the clock and browser lifecycle.
- Use `plane` for equal-scale world coordinates with positive y up. It reuses the book's `fitViewport` and `worldToScreen`. Mark specialized axes and scales when a scene uses a special chart. On mobile, reduce label density or change the layout when the same geometry needs more room.
- Keep primary geometry orange, horizontal or first components blue, vertical or second components green, derived quantities violet, and caveats amber. Use shape, line style, a label, or a spoken checkpoint to convey each important difference along with color. Draw labels in CSS pixels and use the shared text helper where suitable.
- Import the lesson's model for evaluated results or tie a fixed example directly to documented chapter semantics. Preserve column-vector conventions, dimensions, and exact versus rounded notation. A geometric path may be an actual family of mathematical states, as in the shear. Where a path only transports a graphic between discrete states, label the endpoints and describe what the movement represents. Keep exercises and grading independent of the scene.
- Optional parameters are bounded number ranges with stable IDs, labels, increments, and initial values. Choose domains that preserve the example's claim. A checkpoint equation should remain true across the parameter range or explicitly identify the fixed case it describes.

## Write a visual derivation

Give the relevant checkpoints `terms` with an `id`, a complete KaTeX fragment in `tex`, and an optional semantic `role`. Short fragments wrap at term boundaries. Keep the ID of a term as it moves or its value is substituted. Mark a term with `cancel: true` in the step where cancellation is justified, then remove it on the next step. The checkpoint note should state the condition that makes the operation valid.

Use the same role for a formula term and the corresponding geometry. A difference quotient can keep the blue denominator while its green numerator expands, then show the matching nonzero factors before cancelling them. Time each replacement to a pose where the canvas supports the statement. In reduced motion the equation moves directly to the checkpoint state. The adjacent canvas and text still show the same reasoning.

## Check the result

Open the existing lesson in the local preview. Check the first and last states and every mathematical claim introduced by motion. Seek directly to the checkpoints with the keyboard. Inspect a narrow plot with labels and a dark theme. For a parameterized scene, check the endpoints of its input range. With reduced motion enabled, the canvas holds checkpoint frames, including during playback. Keep description text meaningful at those frames.

For adoption in another book, bring over the scene/renderer contract and Astro player, then adapt the receiving book's formula component, viewport helper, and palette. Scene modules and prose stay local to their book. The consuming book owns its packaging, accessibility checks, and offline policy.

## Dependency and distribution notes

Book II pins `@canvas-commons/core` 0.4.0 (MIT) for `clampRemap` and `easeInOutCubic`. It resolves `chroma-js` 3.3.0, whose package carries BSD-3-Clause and an Apache-2.0 notice for the ColorBrewer colors. The static distribution includes [the dependency notices and license text](../public/motion-licenses.txt). The dependency is bundled locally with the scene drawing helpers. [Canvas Commons documentation](https://canvascommons.io/docs/), [Canvas Commons upstream license](https://github.com/canvas-commons/canvas-commons/blob/main/LICENSE).

The published Canvas Commons stock player registered in an isolated Astro build. It loads a compiled project via a runtime URL import and exposes autoplay and pause attributes. Its public embed interface omits the keyboard seek, named checkpoints, and speed controls required here. The `@canvas-commons/vite-plugin` 0.4.0 peer range also omits Vite 6, which Astro 5 in this book resolves to. The book therefore uses the core easing API with its own narrow Preact transport and direct Canvas 2D drawing. The motion work adds no p5.js, Three.js, MathJax, or editor runtime. [Canvas Commons Quickstart](https://canvascommons.io/docs/quickstart), [Vite plugin package](https://www.npmjs.com/package/@canvas-commons/vite-plugin), [p5.js reference](https://p5js.org/reference/).

Book II is a static site and currently ships no service worker. Publish or mirror the complete build directory, including `_astro/` chunks, CSS, fonts, and `motion-licenses.txt`. The animation uses the same base path as the chapter and depends on no CDN. A local HTTP server can serve that complete build without internet. Any future service worker should derive its asset manifest from the production build and include the lazy scene chunks as well as their shared imports if first-use offline playback is required.
