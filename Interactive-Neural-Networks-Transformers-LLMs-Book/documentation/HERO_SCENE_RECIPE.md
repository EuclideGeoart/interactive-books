# Book IV hero scenes: the recipe

A hero scene is the "watch first" animation at the top of a chapter: the reader **predicts**, one continuous motion
**reveals** the idea, and the reader **explores** it by hand. The reference is IV-25: `src/parts/p05/hero/` with
`tests/unit/hero/attention-hero.test.ts` and `tests/e2e/hero/attention-hero.spec.ts`. Read all of it first and copy its shape.

## Story (6–8 beats, 25–40 s)

1. Set up the objects, one idea per beat.
2. Ask. Playback holds (`useHero(timeline, guessBeat)`) while the reader sets a purple guess with a `Handle` or range input.
3. Reveal with a motion that *is* the idea: something stretches, turns, slides, fills. Fading in text or number grids is not a reveal.
4. Read it: the key equation, colour-linked to the picture, and how far off the guess was.
5. Generalise: two or three other cases, each held still long enough to read.
6. Explore at t = total: one or two controls; everything follows live.

Picture first. At least half of the stage is drawing. Aim at a reader seeing the idea for the first time: captions are one
or two short plain sentences, no jargon before the picture has shown what it names.

## Rules

- **Pure frames.** `xxxFrame(t, exploreState)` in a `.ts` model file that imports no component or CSS (Playwright loads it).
- **The chapter's own numbers.** At rest, values come from the chapter's `derive…` / model functions. Never re-implement
  softmax, RoPE, gradients, etc. in the scene. Interpolation is for pictures in motion only. Unit tests check the values
  against a closed form or the chapter's hand calculation, independently of the model.
- **No numbers or endpoint names while moving.** Bring them back when the picture stops.
- **`=` only when exact**, otherwise `≈` (`shown()` in `src/ui/hero/format.ts`). Copy is built from model values, not typed digits.
- **No spoilers** before the reveal, including server HTML and accessible descriptions.
- **No overclaiming.** These are small hand-set examples; do not imply training or understanding of language unless the chapter does.
- **Everything stays in view** in every beat and at every explore extreme; labels never cover each other, a handle or a line
  they do not name. The stage keeps its height between beats.
- **Colours are roles:** a blue, b green, c gold (inputs), result orange, guess purple, ink neutral. Never colour alone.
- **Reduced motion:** `STOPS` lists every beat end and every held case, ending at `timeline.total`. `HeroShell` does the rest.
- **Accessible:** live description, spoken commits through `hero.say`, full keyboard use, axe clean in light and dark.

## Files

New files only: `src/parts/<part>/hero/*`, `tests/unit/hero/<name>-hero.test.ts`, `tests/e2e/hero/<name>-hero.spec.ts`, plus the
import and one `<XxxHero client:load />` line above the chapter's opening paragraph. Prefix scene CSS. Do not edit
`src/ui/**`, existing labs, models, Python, oracles, fixtures, existing tests, other chapters or other books, and add no
dependencies. If the shared kit needs a change, ask for it in the report.

## Validation (targeted only; see AGENTS.md)

Unit test for the scene (always name the file; the suite bails on first failure), type check with no new errors, build, then the scene's spec
and the chapter's existing spec on all six Playwright projects. Look at screenshots of every stop, at desktop and phone widths.
