# Book IV — Proposed complete curriculum

**Status: M0 proposal, not accepted/frozen.** Canonical source inspected at `1e2f2ba48b86a12033e1c16e2cb8bb2c4b2c46ae`.

Chapter IDs are permanent once M0 is accepted; slugs are proposed until then. Each row has a precise objective, a real numerical interactive and a failure/validity boundary in `CURRICULUM_PLAN.json`.

## Part I — Neural Network Foundations (IV-01–IV-05)

**Exit condition:** Distinguish fixed computation from trained parameters; see shapes and losses.

| ID | Title | Direct prerequisites | Flagship interaction |
|---|---|---|---|
| IV-01 | From Fixed Neurons to Learning | III-40, III-41, III-05 | Toggle target and inspect an initially unchanged neuron, then perform a declared update. |
| IV-02 | Parameters, Batches and Tensor Shapes | IV-01, II.9, III-02 | Rearrange X, W and b dimensions; reject illegal matrix multiplication and broadcasting. |
| IV-03 | Activations, Derivatives and Saturation | IV-02, III.6, III-40 | Manipulate preactivations and inspect ReLU, sigmoid and tanh slopes together. |
| IV-04 | A Trainable MLP Forward Pass | IV-02, IV-03, III-41 | Inspect shape-aware per-neuron products and activation tensors, including two samples. |
| IV-05 | Losses, Targets and Reduction Rules | IV-04, III-16, VII.4 | Change target, logits and reduction mode; trace samplewise and averaged losses. |

## Part II — Learning, Backpropagation and Optimization (IV-06–IV-15)

**Exit condition:** Calculate the full backward pass by hand before using autograd.

| ID | Title | Direct prerequisites | Flagship interaction |
|---|---|---|---|
| IV-06 | Computational Graphs and Local Derivatives | IV-05, III.10 | Inspect a scalar DAG with shared subexpressions and local gradient contributions. |
| IV-07 | Reverse-Mode Chain Rule and Gradient Accumulation | IV-06, III.6, III.8 | Walk a backward trace with arrows showing local factors and accumulated adjoints. |
| IV-08 | One Training Step: Hand-Derived Backpropagation | IV-07, IV-03, III-41 | REFERENCE A: trace forward, loss, four gradients, parameter update and new loss. |
| IV-09 | Backpropagation Through a Multi-Neuron Layer | IV-08, II.10 | Edit two hidden neurons and inspect outer-product gradient and shared loss. |
| IV-10 | Jacobians, VJPs and Batch Gradients | IV-09, III.9 | Switch between per-sample gradients and correctly scaled averaged batch gradients. |
| IV-11 | Gradient Checking and Kinks | IV-10, III.14 | Vary epsilon and plot truncation versus roundoff, including a ReLU kink. |
| IV-12 | Gradient Descent, SGD and Mini-Batches | IV-10, VI.4, VI.7, III-09 | Replay individual parameter moves and true loss changes on a tiny dataset. |
| IV-13 | Momentum, Adam and Optimizer State | IV-12, VI.6, VI.8 | Inspect optimizer internal state across replayable deterministic steps. |
| IV-14 | PyTorch Autograd as an Independent Check | IV-11, IV-09 | Side-by-side manual trace and optional PyTorch gradient table. |
| IV-15 | Initialization, Regularization and Gradient Pathologies | IV-12, IV-13, III-12 | Alter depth, initialization and regularization; inspect real gradient norms. |

## Part III — Embeddings (IV-16–IV-18)

**Exit condition:** Treat token IDs as indices and learn distributed vectors from a loss.

| ID | Title | Direct prerequisites | Flagship interaction |
|---|---|---|---|
| IV-16 | Token IDs and Embedding Lookup Tables | IV-04, I.8 | Edit vocabulary indices and see exact row retrieval and tensor shape. |
| IV-17 | Embedding Geometry and Similarity | IV-16, II.4, III-18 | Drag embedding vectors and compare cosine, Euclidean and dot scores. |
| IV-18 | How Embeddings Learn From Gradients | IV-16, IV-08 | Train a tiny lookup-plus-classifier with real updated embedding rows. |

## Part IV — Sequence Models (IV-19–IV-21)

**Exit condition:** Model ordered states and understand recurrent gradient limitations.

| ID | Title | Direct prerequisites | Flagship interaction |
|---|---|---|---|
| IV-19 | Sequences, Order and Recurrent State | IV-18 | Move sequence items and recompute each hidden state h_t from scratch. |
| IV-20 | Recurrent Networks and Backpropagation Through Time | IV-19, IV-09 | Trace h1,h2,h3, one loss and time-accumulated parameter derivatives. |
| IV-21 | Long Dependencies and Recurrent Limitations | IV-20 | Compare tanh recurrence, a simple gate and depth/time curves. |

## Part V — Self-Attention (IV-22–IV-26)

**Exit condition:** Compute single-head attention with exact masks and faithful probabilities.

| ID | Title | Direct prerequisites | Flagship interaction |
|---|---|---|---|
| IV-22 | Queries, Keys and Values as Projections | IV-16, II.9 | Edit projection matrices and inspect every output coordinate. |
| IV-23 | Dot-Product Attention Scores and Scaling | IV-22, II.4 | Highlight one query row, all dot products and the scaling divisor. |
| IV-24 | Masking and Numerically Stable Softmax | IV-23, VII.7 | Toggle allowed positions and inspect masked logits, max-shift and denominator. |
| IV-25 | Self-Attention: Complete Numerical Trace | IV-22, IV-23, IV-24 | REFERENCE B: select any token, expand every contribution and weighted value. |
| IV-26 | Causal, Bidirectional and Padding Attention | IV-25 | Swap masks and recompute full numerical attention and downstream outputs. |

## Part VI — Multi-Head Attention (IV-27–IV-29)

**Exit condition:** Separate independent heads and reconstruct the projected output.

| ID | Title | Direct prerequisites | Flagship interaction |
|---|---|---|---|
| IV-27 | Separating Attention Heads and Dimensions | IV-25 | Partition a projected tensor into H heads and inspect exact index mapping. |
| IV-28 | Independent Attention Heads | IV-27 | Compare two heads with different projections and recomputed maps. |
| IV-29 | Head Concatenation and Output Projection | IV-28, II.10 | Trace one token through concatenation and W_O to a final D vector. |

## Part VII — Transformer Blocks (IV-30–IV-33)

**Exit condition:** Assemble residual, normalization and MLP mechanics.

| ID | Title | Direct prerequisites | Flagship interaction |
|---|---|---|---|
| IV-30 | Residual Connections and Gradient Paths | IV-29, IV-09 | Toggle residual and inspect identical-shaped sums and gradient branches. |
| IV-31 | Layer Normalization and RMS Normalization | IV-30, VIII.3 | Edit one token vector and inspect both normalization variants. |
| IV-32 | Position-Wise Feed-Forward Networks | IV-30, IV-09 | Compare separate token paths through two affine layers and nonlinearity. |
| IV-33 | A Complete Transformer Block | IV-29, IV-30, IV-31, IV-32 | Trace each intermediate tensor of one pre-norm decoder block. |

## Part VIII — Positional Information (IV-34–IV-36)

**Exit condition:** Describe and compute positional signals and RoPE.

| ID | Title | Direct prerequisites | Flagship interaction |
|---|---|---|---|
| IV-34 | Why Position Matters to Attention | IV-25, IV-33 | Reorder tokens with and without position signals and recompute outputs. |
| IV-35 | Learned and Sinusoidal Position Embeddings | IV-34 | Edit positions and inspect sinusoidal coordinates and embedding sums. |
| IV-36 | Rotary Position Embeddings (RoPE) | IV-35, IV-25 | Inspect exact pair rotations and relative-position dot-product identity. |

## Part IX — Tokenization (IV-37–IV-39)

**Exit condition:** Convert Unicode text to reversible token IDs using deterministic algorithms.

| ID | Title | Direct prerequisites | Flagship interaction |
|---|---|---|---|
| IV-37 | From Unicode Text to Token IDs | IV-16 | Inspect byte sequences and exact decode for varied Unicode strings. |
| IV-38 | Subwords and Vocabulary Trade-Offs | IV-37 | Vary segmentation rules and inspect token counts and coverage. |
| IV-39 | Byte-Pair Encoding: A Full Merge Trace | IV-38 | Modify a tiny corpus and trace pair counts, tie-breaks, merges and decoding. |

## Part X — Language Modeling (IV-40–IV-43)

**Exit condition:** Compute causal likelihoods and next-token training losses.

| ID | Title | Direct prerequisites | Flagship interaction |
|---|---|---|---|
| IV-40 | Autoregressive Next-Token Prediction | IV-26, IV-39 | Inspect logits/probabilities conditioned on each real preceding token. |
| IV-41 | Teacher Forcing and Shifted Targets | IV-40 | Highlight which logits predict which next-token IDs and masked losses. |
| IV-42 | Cross-Entropy, NLL and Perplexity | IV-41, VII.4, VII.7 | Edit logits and target positions; show stable logsumexp derivation. |
| IV-43 | End-to-End Tiny Language-Model Objective | IV-33, IV-36, IV-39, IV-42 | Trace a tiny decoder network and one full training objective. |

## Part XI — Autoregressive Inference (IV-44–IV-47)

**Exit condition:** Trace prefill, decoding, probabilities and controlled sampling.

| ID | Title | Direct prerequisites | Flagship interaction |
|---|---|---|---|
| IV-44 | Prefill and Single-Token Decode | IV-43 | Trace token counts, causal positions and computed logits for prefill/decode. |
| IV-45 | From Logits to the Next Token | IV-44, VII.6 | Change token logits and inspect normalized probabilities and argmax. |
| IV-46 | Temperature, Top-k and Nucleus Sampling | IV-45, VIII.10 | Inspect filtered distributions and a reproducible uniform draw. |
| IV-47 | Complete Autoregressive Generation Trace | IV-44, IV-45, IV-46 | Step through each generated token, context, probabilities and RNG draw. |

## Part XII — KV Cache (IV-48–IV-50)

**Exit condition:** Verify cached decoding and understand costs and invalidation.

| ID | Title | Direct prerequisites | Flagship interaction |
|---|---|---|---|
| IV-48 | Keys, Values and the Cache Invariant | IV-44, IV-25 | Record token-by-token K/V growth and distinguish new queries. |
| IV-49 | Cached Versus Uncached Decoding | IV-48, IV-47 | Toggle cache and inspect equivalent tokens/logits under controlled arithmetic. |
| IV-50 | KV Cache Memory, Latency and Invalidation | IV-49 | Vary L,Hkv,T,Dk,Dv,bits and inspect allocations and step work. |

## Part XIII — Training Language Models (IV-51–IV-54)

**Exit condition:** Explain data flow, optimizer steps, checkpoints and limitations.

| ID | Title | Direct prerequisites | Flagship interaction |
|---|---|---|---|
| IV-51 | Training Data, Packing and Causal Boundaries | IV-39, IV-41 | Pack toy documents with separators and inspect allowed cross-boundary context. |
| IV-52 | Language-Model Training Steps and Batches | IV-43, IV-51, IV-13 | Trace a tiny model over a batch from logits to new parameters. |
| IV-53 | Checkpoints and Reproducible Resumption | IV-52, III-39 | Stop/restart toy training with optimizer moments and data iterator state. |
| IV-54 | Scaling Limits and Generalization | IV-52, III-04, III-36 | Explore a small measured training/validation experiment, not invented scaling curves. |

## Part XIV — Fine-Tuning and Alignment (IV-55–IV-58)

**Exit condition:** Inspect adaptation methods, preference objectives and their limits.

| ID | Title | Direct prerequisites | Flagship interaction |
|---|---|---|---|
| IV-55 | Pretraining, Fine-Tuning and Transfer | IV-52 | Fine-tune a tiny pretrained-by-us toy model on a small task. |
| IV-56 | Low-Rank Adaptation (LoRA) | IV-55, II.10 | Adjust rank and inspect real low-rank updates and output differences. |
| IV-57 | Preference Data and Optimization Objectives | IV-55, VII.1 | Evaluate a pairwise logistic objective with editable log-probabilities. |
| IV-58 | Alignment, Safety and Evaluation Limits | IV-57, III-35 | Compare small rubric-scored outputs with annotator disagreements. |

## Part XV — Modern LLM Architectures (IV-59–IV-66)

**Exit condition:** Evaluate architectural variants and integrated systems with explicit caveats.

| ID | Title | Direct prerequisites | Flagship interaction |
|---|---|---|---|
| IV-59 | Decoder-Only Transformer Anatomy | IV-43, IV-47 | Traverse an end-to-end model graph using actual tiny tensors. |
| IV-60 | Encoder, Decoder and Cross-Attention Variants | IV-59, IV-25 | Compute self- and cross-attention with distinct Q versus K/V origins. |
| IV-61 | Multi-Query and Grouped-Query Attention | IV-29, IV-50 | Vary Hq/Hkv and inspect exact sharing and computed cache sizes. |
| IV-62 | Mixture-of-Experts Routing | IV-33 | Route a small token batch to real toy expert MLPs. |
| IV-63 | Quantization and Numerical Approximation | IV-59, VIII.1 | Change bit width and per-tensor/per-channel scaling. |
| IV-64 | Inference Systems: Throughput and Latency | IV-50, IV-61, IV-63 | Compute analytical resource estimates and compare separately measured toy timings. |
| IV-65 | Evaluating LLMs, Leakage and Reliability | IV-58, III-35, III-39 | Score a tiny disclosed test set and alter leakage conditions. |
| IV-66 | From Text to Output: Full-Stack LLM Capstone | IV-59, IV-60, IV-61, IV-62, IV-63, IV-64, IV-65 | One integrated, editable, offline-capable numerical execution trace. |

