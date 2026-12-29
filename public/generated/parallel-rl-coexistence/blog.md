# The Geometry of Coexistence

*An O'RLY? visual explainer of **“SFT Conflicts, RL Coexists: A Theoretical and Empirical Analysis of Multi-Task Learning for LLMs”** by Kejian Zhu, Zhuoran Jin, Shangqing Tu, Hongbang Yuan, Yushi Bai, Kang Liu, Juanzi Li, and Jun Zhao. Stable paper ID: [arXiv:2608.03573](https://arxiv.org/abs/2608.03573) · [Hugging Face Daily Paper](https://huggingface.co/papers/2608.03573) · [paper PDF](https://arxiv.org/pdf/2608.03573) · [official Parallel-RL repository](https://github.com/GaryStack/Parallel-RL) at commit [`7c7ad31`](https://github.com/GaryStack/Parallel-RL/commit/7c7ad319fb1e1fe383602d1404501ea4578e6b44). It was the #1 Hugging Face Paper of the Day for August 10, 2026, with 42 visible upvotes when selected.*

Multi-task training asks one checkpoint to preserve several abilities while each task changes the same weights. This paper reports a sharp split: sequential supervised fine-tuning erases earlier abilities, while the same task sequence trained with reinforcement learning improves all four measured capabilities. Its explanation is geometric. Supervised updates are large, dense, and often aligned or opposed; reinforcement-learning updates are much smaller, sparser, and nearly orthogonal. The official repository turns that observation into analysis utilities and an explicit fork-train-merge-evaluate workflow.

### Chapter 1 · One Model, Four Moving Capabilities

The paper begins with DeepSeek-R1-Distill-Qwen-1.5B and four evaluated capabilities: math, science, logic, and code. Table 1 supplies the baseline and final scores used in this chapter.

{% viz scene="books/parallel-rl-coexistence/chapter-1" section="chapter-1" cue="0" from="0.000" to="67.802" title="One Model, Four Moving Capabilities" %}
{% endviz %}

After supervised fine-tuning, the final scores are 78.2, 31.1, 9.0, and 14.3, compared with baselines of 83.1, 34.9, 31.0, and 15.0. Logic shows the starkest collapse, falling from 31.0 to 9.0.

Resetting to the same base and applying the paper's multi-stage reinforcement-learning setup produces 86.6, 49.3, 43.0, and 17.3. Those four values all exceed their corresponding baseline.

The paper summarizes the aggregate contrast as a 23.1% average loss for multi-stage SFT and a 24.9% average gain for multi-stage RL. These are results for the evaluated models and tasks, not a claim that arbitrary task mixtures are conflict-free.

### Chapter 2 · Measure the Update Geometry

The repository's `src/parallel_rl/analyze_full.py` compares full-weight checkpoints by subtracting a common base. For a task-specific result \(W_i\), the update is \(\Delta W_i = W_i - W_{base}\).

{% viz scene="books/parallel-rl-coexistence/chapter-2" section="chapter-2" cue="0" from="0.000" to="73.219" title="Measure the Update Geometry" %}
{% endviz %}

For LoRA checkpoints, `src/parallel_rl/analyze_lora.py` reconstructs the effective update from the adapter matrices and scaling factor. The corresponding merge path in `merge_lora.py` operates on those recovered deltas.

The paper reports SFT update norms of roughly 6.5, 7.5, 8.9, and 6.6 across its four tasks. Pairwise cosines run from about 0.1 up to 1.0, and Math and Code even point in opposite directions, so large parts of the task updates occupy the same directions.

The RL update norms are about 0.02, 0.011, 0.087, and 0.011—more than two orders of magnitude smaller than the SFT values in the comparison.

Using the paper's threshold, about 20% of RL parameters have an absolute update above \(10^{-5}\), compared with 93% under SFT.

Normalizing the vectors removes size from the picture and exposes direction. The RL pairwise cosines are around \(10^{-5}\) to \(10^{-4}\), close to orthogonal at the paper's scale.

### Chapter 3 · Advantage Leaves Only the Residual

The paper's explanation starts from a group of on-policy samples. Its GRPO analysis uses groups of 16 rollouts, matching `num_rollouts: 16` in the repository's paper-default configuration and the statistics path in `src/parallel_rl/score_function_stats.py`.

{% viz scene="books/parallel-rl-coexistence/chapter-3" section="chapter-3" cue="0" from="0.000" to="80.987" title="Advantage Leaves Only the Residual" %}
{% endviz %}

Those score vectors share a broad group direction. Averaging makes that common component explicit.

GRPO's normalized advantages center the rewards within the group. Better trajectories receive positive weight, worse trajectories negative weight, and the shared component cancels from the weighted score function.

That cancellation changes the interference term in the paper's bound. The SFT expression depends on the absolute score norm; the RL expression depends on the much smaller within-group residual and its variance.

Table 3 reports an SFT score norm around 7.1 and an RL residual norm around \(10^{-2}\). It also reports cosine scales near \(10^{-1}\) for SFT versus \(10^{-3}\) for RL in this analysis.

Repeating the process for a second task produces another centered residual cloud. For compatible tasks, those clouds overlap much less than their original score directions.

Appendix D is an important boundary: task selection still matters, and the paper does not claim every pair of tasks will coexist. It also finds a cost to exploration. Sampling at a higher temperature helps each task alone but widens the spread within each group, so merged tasks interfere more; the best merge came at a middle setting, around 0.65, in a LoRA run on part of the data.

### Chapter 4 · Train Apart, Merge Once

The public workflow in `scripts/train/run_parallel_tasks.sh` launches independent task jobs from one shared base model. `configs/experiment_matrix.yaml` and `paper_defaults.yaml` supply the experiment structure and paper-aligned defaults.

{% viz scene="books/parallel-rl-coexistence/chapter-4" section="chapter-4" cue="0" from="0.000" to="95.846" title="Train Apart, Merge Once" %}
{% endviz %}

`src/parallel_rl/merge_full.py` then reconstructs the final checkpoint as the base plus a merged task delta. The LoRA path implements the same idea for adapter updates.

The repository exposes `sum`, `mean`, sign-aware `ties`, and `svd` merge modes. These are concrete command-line choices, not an unspecified model soup.

For the paper's 1.5B model, Table 4 reports 94.2% average single-task retention for naive sum merging.

TIES raises that reported retention to 97.4% by trimming small values, resolving sign disagreement, and combining the surviving updates.

A light adaptation stage using 5% of the training samples reaches 103.2% retention in that same result row.

Table 5 removes one task update at a time. The target task drops by 3.6 to 10.5 points, 7.1 on average, while the other tasks move by less than one point on average (one run on the 1.5B model), evidence that the merged deltas remain task-specific rather than acting as one inseparable blob.

Tasks that use the same circuitry still collide. In Appendix D.1, merging a SynLogic game task with math cut math by 4.0% and the game task by 6.0%, and the paper's only test for a safe pair is a rough t-SNE overlap plot. The repository is also deliberately honest about its boundary. Its analysis and merge tools are runnable, but datasets, model checkpoints, external evaluators, and some task-specific launch details must be supplied by the user; `docs/reproducibility_map.md` records that separation.

### Sources

- Zhu et al., [“SFT Conflicts, RL Coexists: A Theoretical and Empirical Analysis of Multi-Task Learning for LLMs”](https://arxiv.org/abs/2608.03573), arXiv:2608.03573.
- [Hugging Face paper page](https://huggingface.co/papers/2608.03573), selected as the #1 paper for August 10, 2026 with 42 visible upvotes.
- [Official Parallel-RL source repository](https://github.com/GaryStack/Parallel-RL), grounded at commit [`7c7ad319fb1e1fe383602d1404501ea4578e6b44`](https://github.com/GaryStack/Parallel-RL/commit/7c7ad319fb1e1fe383602d1404501ea4578e6b44).
- Repository grounding: `src/parallel_rl/analyze_lora.py`, `analyze_full.py`, `score_function_stats.py`, `merge_lora.py`, `merge_full.py`; `scripts/train/run_parallel_tasks.sh`; `configs/experiment_matrix.yaml`; and `docs/reproducibility_map.md`.
