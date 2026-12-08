# Book II animation coverage

The ledger covers all 97 published chapters. 35 motion scenes appear in 33 chapters. The other 64 chapter rows explain how the existing lesson covers the visual idea.

| Part | Chapters reviewed | Scenes |
| --- | ---: | ---: |
| I · [Mathematical Language](animation-coverage/part-i.md) | 9 | 1 |
| II · [Linear Algebra](animation-coverage/part-ii.md) | 19 | 8 |
| III · [Calculus](animation-coverage/part-iii.md) | 15 | 12 |
| IV · [Probability](animation-coverage/parts-iv-v.md#part-iv--probability) | 16 | 4 |
| V · [Statistics](animation-coverage/parts-iv-v.md#part-v--statistics) | 10 | 3 |
| VI · [Optimization](animation-coverage/parts-vi-viii.md#part-vi--optimization) | 10 | 1 |
| VII · [Information Theory](animation-coverage/parts-vi-viii.md#part-vii--information-theory) | 8 | 2 |
| VIII · [Numerical Computing](animation-coverage/parts-vi-viii.md#part-viii--numerical-computing) | 10 | 4 |

## Rendered evidence

Each new scene uses Canvas 2D with the shared playback, speed selector, scrubber and named checkpoints. Continuous beats use Canvas Commons easing. Vectors lets the learner vary the vertical leg. Vectorized computation lets the learner select the right-vector index. The linked chapter rows describe each proposed treatment and its learning objective.

This table records the 29 scenes before the visual derivation pass. Filenames match the original motion evidence bundle. The final derivation captures appear in the next section. The evidence JSON records the checkpoints exercised on each route. Existing-lesson decisions are based on source review of the lesson and its interactive stage.

| Chapter | Captured checkpoint | CSS viewport width | Theme | Screenshot |
| --- | --- | ---: | --- | --- |
| I.3 · [Vectors: components, magnitude, and direction](../src/content/chapters/vectors.mdx) | Two open squares | 1440 px | light | `vectors-desktop-light.png` |
| II.1 · [Vector addition and subtraction](../src/content/chapters/vector-addition.mdx) | Compare the two routes | 390 px | light | `vector-addition-mobile-light.png` |
| II.5 · [Projection and distance to a direction](../src/content/chapters/vector-projection.mdx) | Go past the projection | 1440 px | dark | `vector-projection-desktop-dark.png` |
| II.8 · [Matrices as linear transformations](../src/content/chapters/matrix-transformations.mdx) | Halfway through the shear | 1440 px | light | `matrix-transformations-desktop-light.png` |
| II.12 · [Determinant: orientation and area/volume scaling](../src/content/chapters/matrix-determinant.mdx) | The tile collapses | 1440 px | light | `matrix-determinant-desktop-light.png` |
| II.15 · [Rank and invertibility](../src/content/chapters/rank-invertibility.mdx) | Many inputs share one output | 390 px | light | `rank-invertibility-mobile-light.png` |
| II.17 · [Eigenvalues and eigenvectors](../src/content/chapters/eigenvalues-eigenvectors.mdx) | Test the diagonal | 390 px | dark | `eigenvalues-eigenvectors-mobile-dark.png` |
| II.18 · [Orthogonal bases and least-squares geometry](../src/content/chapters/orthogonal-least-squares.mdx) | Go beyond the best slope | 1440 px | dark | `orthogonal-least-squares-desktop-dark.png` |
| II.19 · [Singular Value Decomposition](../src/content/chapters/singular-value-decomposition.mdx) | Halve the weaker term | 390 px | dark | `singular-value-decomposition-mobile-dark.png` |
| III.3 · [Derivative as secant → tangent](../src/content/chapters/derivative-secant-tangent.mdx) | The common limit | 1440 px | light | `derivative-secant-tangent-desktop-light.png` |
| III.6 · [Chain rule](../src/content/chapters/chain-rule.mdx) | Take three quarters | 1440 px | light | `chain-rule-desktop-light.png` |
| III.8 · [Gradient and directional derivatives](../src/content/chapters/gradient-directional-derivatives.mdx) | Against the gradient | 1440 px | light | `gradient-directional-derivatives-desktop-light.png` |
| III.9 · [Jacobian](../src/content/chapters/jacobian.mdx) | Close to linear | 1440 px | dark | `jacobian-desktop-dark.png` |
| III.11 · [Hessian and curvature](../src/content/chapters/hessian-curvature.mdx) | Bends down | 390 px | light | `hessian-curvature-mobile-light.png` |
| III.13 · [Fundamental derivative/integral connection](../src/content/chapters/fundamental-theorem.mdx) | Read the slope | 1440 px | dark | `fundamental-theorem-desktop-dark.png` |
| IV.6 · [Bayes' theorem as probability-mass update](../src/content/chapters/bayes-theorem.mdx) | Use the retained total | 1440 px | light | `bayes-theorem-desktop-light.png` |
| IV.8 · [PMF, PDF, and CDF](../src/content/chapters/pmf-pdf-cdf.mdx) | Half the area | 1440 px | light | `pmf-pdf-cdf-desktop-light.png` |
| IV.13 · [Joint, marginal, and conditional distributions](../src/content/chapters/joint-distributions.mdx) | Mix the two tables equally | 320 px | light | `joint-distributions-mobile-light.png` |
| IV.16 · [Central Limit Theorem](../src/content/chapters/central-limit-theorem.mdx) | Thirty observations | 1440 px | dark | `central-limit-theorem-desktop-dark.png` |
| V.5 · [Confidence intervals through repeated sampling](../src/content/chapters/confidence-intervals.mdx) | Tally the repeated runs | 390 px | light | `confidence-intervals-mobile-light.png` |
| V.6 · [Covariance matrices and multivariate spread](../src/content/chapters/covariance-matrices.mdx) | Find the narrowest direction | 1440 px | light | `covariance-matrices-desktop-light.png` |
| V.10 · [Maximum A Posteriori estimation](../src/content/chapters/maximum-a-posteriori.mdx) | Compare the final modes | 390 px | light | `maximum-a-posteriori-mobile-light.png` |
| VI.9 · [Constraints and projected/penalized intuition](../src/content/chapters/constraints-regularization.mdx) | Commit | 1440 px | dark | `constraints-regularization-desktop-dark.png` |
| VII.5 · [KL divergence](../src/content/chapters/kl-divergence.mdx) | Read the excess | 1440 px | light | `kl-divergence-desktop-light.png` |
| VII.7 · [Numerical stability: log-sum-exp and stable softmax](../src/content/chapters/stable-logsumexp.mdx) | Direct sum overflows | 1440 px | light | `stable-logsumexp-desktop-light.png` |
| VIII.1 · [Floating-point representation](../src/content/chapters/floating-point-representation.mdx) | Compare the gaps | 390 px | light | `floating-point-representation-mobile-light.png` |
| VIII.4 · [Catastrophic cancellation](../src/content/chapters/catastrophic-cancellation.mdx) | Keep the small result | 390 px | light | `catastrophic-cancellation-mobile-light.png` |
| VIII.8 · [Sparse matrices and sparse structure](../src/content/chapters/sparse-matrices-structure.mdx) | Read the result | 1440 px | dark | `sparse-matrices-structure-desktop-dark.png` |
| VIII.9 · [Vectorized computation](../src/content/chapters/vectorized-computation.mdx) | Read the full output | 390 px | dark | `vectorized-computation-mobile-dark.png` |

## Visual derivation pass

The pass reviewed the original 25 scenes, the four later additions, and the relevant calculus lessons. Six scenes were added and ten were enhanced. The chapter rows distinguish the two treatments. The scenes outside this pass keep their existing visual explanations. Integration by parts is embedded as an application of the product rule and definite fundamental theorem within III.13.

The derivation evidence bundle contains one final Chromium capture per scene in this pass. Its JSON records seek positions and viewport widths, the strict KaTeX compilation of the authored steps, and the shared term-transition check.

| Chapter and topic | Change | Captured checkpoint | CSS viewport width | Screenshot |
| --- | --- | --- | ---: | --- |
| I.3 · [Pythagoras](../src/content/chapters/vectors.mdx) | Enhanced scene | Remove the equal triangle areas | 390 px | `derivation-final-vectors.png` |
| II.5 · [Projection error](../src/content/chapters/vector-projection.mdx) | Enhanced scene | Make the penalty zero | 390 px | `derivation-final-vector-projection.png` |
| II.12 · [Column exchange](../src/content/chapters/matrix-determinant.mdx) | Enhanced scene | Cancel the two squares | 1440 px | `derivation-final-matrix-determinant.png` |
| III.3 · [Secant quotient](../src/content/chapters/derivative-secant-tangent.mdx) | Enhanced scene | Cancel h | 390 px | `derivation-final-derivative-secant-tangent.png` |
| III.4 · [Velocity and Taylor coefficients](../src/content/chapters/derivative-rate-linear-model.mdx) | New scene | Match the derivatives | 390 px | `derivation-final-derivative-rate-linear-model.png` |
| III.5 · [Product rule](../src/content/chapters/derivative-rules.mdx) | New scene | Divide by the step | 320 px | `derivation-final-derivative-rules.png` |
| III.5 · [Power rule](../src/content/chapters/derivative-rules.mdx) | New scene | Sort the shell | 1440 px | `derivation-final-power-rule.png` |
| III.6 · [Composition of rates](../src/content/chapters/chain-rule.mdx) | Enhanced scene | Substitute for du | 390 px | `derivation-final-chain-rule.png` |
| III.7 · [Coordinate slices](../src/content/chapters/partial-derivatives.mdx) | New scene | Read the y slope | 320 px | `derivation-final-partial-derivatives.png` |
| III.8 · [Directional derivative](../src/content/chapters/gradient-directional-derivatives.mdx) | Enhanced scene | Project the gradient | 1440 px | `derivation-final-gradient-directional-derivatives.png` |
| III.9 · [Local area scale](../src/content/chapters/jacobian.mdx) | Enhanced scene | Read the local area scale | 390 px | `derivation-final-jacobian.png` |
| III.11 · [Directional curvature](../src/content/chapters/hessian-curvature.mdx) | Enhanced scene | Balance on the diagonal | 390 px | `derivation-final-hessian-curvature.png` |
| III.12 · [Signed and geometric area](../src/content/chapters/integrals-accumulation.mdx) | New scene | Read geometric area | 1440 px | `derivation-final-integrals-accumulation.png` |
| III.13 · [Derivative of accumulation](../src/content/chapters/fundamental-theorem.mdx) | Enhanced scene | Cancel the shared area | 320 px | `derivation-final-fundamental-theorem.png` |
| III.13 · [Integration by parts](../src/content/chapters/fundamental-theorem.mdx) | New scene | Isolate the green region | 1440 px | `derivation-final-integration-by-parts.png` |
| IV.6 · [Bayes update](../src/content/chapters/bayes-theorem.mdx) | Enhanced scene | Remove the old reference total | 1440 px | `derivation-final-bayes-theorem.png` |
