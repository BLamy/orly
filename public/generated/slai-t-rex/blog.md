# Training T-Rex

**Paper:** *SLAI T-Rex: Full-Parameter Post-training of the DeepSeek-V4 Family on Ascend SuperPOD*  
**Authors:** Dongfang Li, Xiaodong Luo, Ruoyu Sun, Xuhui Chen, and collaborators  
**Stable identifier:** arXiv:2607.20145  
**Hugging Face:** https://huggingface.co/papers/2607.20145  
**Canonical paper:** https://arxiv.org/abs/2607.20145  
**PDF:** https://arxiv.org/pdf/2607.20145  
**Official code:** https://github.com/SLAI-AITP/SLAI-T-Rex

SLAI T-Rex connects two problems that are often discussed separately. The
report studies full-parameter post-training of the DeepSeek-V4 family on an
Ascend SuperPOD, while the public repository exposes the reproducible path for
Operations Research data construction, MindSpeed-LLM continued pre-training
and supervised fine-tuning, checkpoint conversion, and solver-backed
evaluation.

The report says its full system reaches 34.22% model FLOPs utilization on
DeepSeek-V4-Pro, a 2.93× improvement over the cited open-source baseline
recipe. The open repository does not publish every production kernel or
private dataset behind that result. This explainer therefore stays on the
released implementation boundary: the launch topology, the shared packed-data
index, the runnable SFT distillation pipeline, and the solver-grounded
benchmark suite.

### 1. Shard the Beast

The continued-pre-training launcher makes the hardware topology concrete:
eight nodes, sixteen Ascend accelerators per node, and a world size of 128.
That lattice is not treated as a featureless pool. The script chooses tensor
parallel size 1, pipeline parallel size 4, expert parallel size 32, and context
parallel size 1 for a 44-layer DeepSeek-V4-Flash configuration.

{% viz scene="books/slai-t-rex/chapter-1" section="chapter-1" cue="0" from="0.000" to="105.213" title="Shard the Beast" %}
{% endviz %}

Pipeline parallelism divides the layer stack into four stages. Expert
parallelism then distributes sparse experts across 32 lanes. Tensor and
context parallelism remain at one in the published template. Those values are
not universal tuning advice; they are the exact defaults in
`train_cpt_deepseek4_flash_4k.sh` and
`train_sft_deepseek4_flash_8k.sh`.

A micro-batch travels through the four pipeline stages because each stage owns a different portion of the model. With four micro-batches over four stages, GPipe's formula leaves three-sevenths of the time idle, about 43%; GPipe found that negligible at sixteen or more. The training scripts pair a
micro-batch size of one with a global batch size of 128. The CPT recipe uses a
sequence length of 4096; the SFT recipe extends that to 8192.

### 2. One Shuffle, 128 Readers

Packed instruction training needs a shuffle index. The repository includes
`prepare_sft_indexmap.py` specifically to prevent every node from racing to
create that index independently. In the multi-node launcher, node zero builds
while non-zero nodes invoke the helper in waiting mode.

{% viz scene="books/slai-t-rex/chapter-2" section="chapter-2" cue="0" from="0.000" to="80.083" title="One Shuffle, 128 Readers" %}
{% endviz %}

The helper resolves the required sample count directly or multiplies training
iterations by global batch size. It infers the document count from explicit
arguments, conversion statistics, an indexed dataset, or an unambiguous JSONL
source. It repeats document IDs until the array is long enough and optionally
shuffles each pass with NumPy’s seeded random state. The default seed is 1234.

The write path is deliberately staged. `build_index` writes to a
process-specific temporary path, then uses `os.replace` to install the final
NumPy array atomically. Only after that replacement does it write the adjacent
`.ready` marker.

Waiting nodes require both the marker and a valid index whose first dimension
meets the requested sample count. A marker without a loadable, sufficiently
large array is not accepted. The small helper therefore turns a filesystem
race into a reproducible rendezvous.

### 3. A Dataset That Rejects Itself

The runnable SFT distillation module begins with compact, high-quality
Operations Research seeds. One public seed describes a portfolio of
EquityFund, BondFund, and MoneyMarket assets with a sum-to-one constraint,
sector composition ranges, and a cost-minimization objective.

{% viz scene="books/slai-t-rex/chapter-3" section="chapter-3" cue="0" from="0.000" to="95.612" title="A Dataset That Rejects Itself" %}
{% endviz %}

The pipeline normalizes each seed into an intermediate representation with
explicit modeling dimensions: mode, domain, structure, difficulty, data
interface, and answer style. Controlled generation produces synthetic IR
candidates, then rendering turns each candidate into the two-message SFT
shape expected downstream: one user problem and one assistant modeling answer.

Generation is only the beginning. IR validation checks the synthetic
structure; `validate_sft_record` checks the rendered example. Failures go to
`rejected.jsonl` with their stage, attempt identifier, row, and issues.

The second gate tokenizes problem text and computes Jaccard similarity against
the existing index. Empty problem tokens, duplicate SFT IDs, and candidates
above the configured similarity threshold are rejected even if their schema
is otherwise valid.

The pipeline separates accepted rows, rejected attempts, and valid surplus
created after the target quota is reached. Its manifest records target count,
accepted count, similarity threshold, synthetic IR rows, SFT rows, rejected
rows, and output paths.

Accepted synthetic IRs can re-enter `accepted_synthetic_pool.jsonl` as parents
for later rounds. That gives the flywheel its expansion mechanism while the
original seeds remain anchors.

### 4. Let the Solver Keep Score

The evaluation module does not grade optimization answers as free-form prose.
Its prompt templates ask the model to emit Python compatible with Gurobi 12.x.
The solver-backed entry points extract code and evaluate the resulting
formulation against feasibility and objective checks.

{% viz scene="books/slai-t-rex/chapter-4" section="chapter-4" cue="0" from="0.000" to="105.419" title="Let the Solver Keep Score" %}
{% endviz %}

A candidate can sound plausible while landing outside the feasible region.
Executing the model makes that distinction mechanical. A valid formulation
must satisfy the constraints and recover the expected objective under the
benchmark’s solver checks.

The default `run_eval.sh` target set covers NL4OPT, OptiBench,
B40-Feasible, and B40-ORGEval. It exposes sampling and execution controls
including temperature, top-p, seed, few-shot settings, accuracy samples, and
per-target worker counts. The default seed is 42 and the default number of
accuracy samples is one.

The resulting metric is Pass@1: whether the first generated formulation
actually solves the task. The repository README reports a 71.81% average
zero-shot Pass@1 across the four benchmarks, 3.98 percentage points above the
reported GPT-5.4-Mini comparison and 11.27 points above the base
DeepSeek-V4-Flash comparison.
