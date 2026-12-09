# Book II hero scenes: the recipe

A **hero scene** is the "watch first" animation at the top of a chapter. It is not a clip: the reader **predicts**, the
picture **reveals** the idea, and the reader then **explores** it with their own hands. The approved reference is II.8,
`src/lessons/linear-algebra/TransformHero.tsx` + `transform-hero.ts` (+ `.css`), with tests in
`tests/unit/transform-hero.test.ts` and `tests/e2e/transform-hero.spec.ts`. Read those first; copy their shape.

Hero scenes are separate from the short `<Motion scene=…>` clips in `src/animations/` (canvas-commons). Both may sit in
one chapter: the hero at the top, the clip where the text needs it. Do not modify or remove the clips.

## The story (5–7 beats, 20–35 s in total)

1. **Set up** the objects with names and colours (one idea per beat; captions are one or two plain sentences).
2. **Ask.** A hold (`holds: [end of that beat]`) pauses playback. The reader drags a purple guess handle (arrow keys work,
   Enter/Space locks the guess where it is). The button reads "Skip guess · continue" or, after a guess, "Show me".
3. **Reveal** with one continuous motion that *is* the idea (the plane morphs, the secant slides into the tangent…).
4. **Read it**: the key equation appears colour-linked to the picture, with exact numbers. If the reader guessed, the
   caption reports how far off the guess was.
5. **Generalise**: two or three other cases, each moved to and then *held still* long enough to read its exact value.
6. **Explore** (the end state, t = total): the reader drags the defining objects and everything follows live.

## Hard rules

- **Pure frames.** `xxxFrame(t, exploreState)` in a `.ts` model is a pure function of scene time. The component only
  draws it. Beats come from `Timeline` (`src/ui/motion/timeline.ts`); a beat owns its end instant.
- **Exact only at rest.** While anything moves, show no numbers (the note says "values return when it stops"). At rest,
  values come from the book's exact math modules (`src/math/**`), never from floating interpolation.
- **Names only at endpoints.** A mid-motion object is not yet "Ax" or "the tangent"; drop or neutralise its label.
- **No spoilers before the reveal**, including in the server-rendered HTML and in the accessible description.
- **Copy built from the model's constants** (`fmt()` like II.8), never hand-typed numbers that can drift.
- **Viewport always contains what matters**, including in explore (refit like `fitHalf`, frozen during a drag).
- **Colours = roles.** `--c-x` blue, `--c-y` green, `--c-primary` orange (the reader's object / result),
  `--c-derived` purple (guesses, derived quantities). Text uses `--role-text` / `--c-primary-text` for contrast.
- **Reduced motion** (`usePlayhead` handles it): no autoplay; "Next step" walks every beat's end state *and* every held
  case (a `XXX_STOPS` list), uses `aria-disabled` (never `disabled`) at the end so focus stays.
- **Reader in control.** `focusin` / `pointerdown` on the root call `head.claim()` so autoplay never rewinds under them.
- **Accessible.** Root has `data-stage="hero-…"`, `data-hydrated`, `data-beat`, `data-scene-time`. The plane has a live
  text description; caption is `aria-live="polite"`; commits are announced in an sr-only `aria-live` node. Handles are
  `DragPoint`s with keyboard hints. Axe must pass in light and dark.
- **Shared code is shared.** Do not edit `src/ui/motion/*`, `src/ui/plane/*`, `src/ui/Formula*`, `stage.css` or other
  chapters. If you need a change there, stop and say what and why. Scene CSS lives in the scene's own `.css`, prefixed.

## Mounting

At the top of the chapter MDX, before the existing first `<Stage>`:

```mdx
import XxxHero from '../../lessons/<area>/XxxHero';
<Stage caption="Watch first: <one-line promise>. <what the reader will do>."><XxxHero scope="<chapter>-hero" client:load /></Stage>
```

## Tests (both required)

- **Unit** (`tests/unit/<name>-hero.test.ts`, Vitest + preact-render-to-string): timeline total and holds; the exact
  revealed value; frames at rest vs. moving (no numbers while moving); names only at endpoints; explore recomputes;
  stops list covers every held case; captions use the model constants; SSR contains no answer.
- **E2E** (`tests/e2e/<name>-hero.spec.ts`, Playwright, default reduced motion): Next-step walks all stops with the right
  equation at each; keyboard guess + Enter lock + announcement + guess-gap caption; explore by keyboard and mouse drag,
  values announced, viewport keeps the result inside the SVG; axe in light and dark at guess / read / explore; one
  `test.use({ reducedMotion: 'no-preference' })` block proving autoplay holds at the prediction and focus prevents rewind.
- Run: `npx vitest run tests/unit/<name>-hero.test.ts`, then
  `flock /tmp/interactive-books-heavy-gate.lock -c 'npx playwright test tests/e2e/<name>-hero.spec.ts <chapter's existing spec>'`.
  The chapter's existing visual baseline may shift by sub-pixel antialiasing because the hero pushes content down:
  refresh only that baseline, only after confirming the diff is antialiasing.

## Done means

Unit + e2e pass, the chapter's existing specs still pass, `npm run build` passes, and you watched it play once at normal
motion in a browser (dev server: `npx astro dev --port <free port>`).
