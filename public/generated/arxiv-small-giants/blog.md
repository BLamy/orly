# Scaling the Horizon

Bigger models are the usual answer to a smarter agent. A June 2026 paper, "Scaling the Horizon, Not the Parameters" (arXiv 2606.30616), asks about a second route. It trains Agents-A1, a mixture-of-experts model with 35 billion parameters in total and 3 billion active at a time, to work through very long runs: an average of 45K tokens, where a token is a small piece of a word. The horizon is how long an agent keeps gathering, acting, observing and checking before it commits to an answer.

The claim is narrower than the title. On some benchmarks the 35B agent reaches or beats the best of three trillion-class models. On more of them it does not. This article follows the book through the machine behind that, the teachers that shaped it, and the ledger of where it loses.

### Two axes and a scoreboard

The book opens with the common story, that capability comes from parameters, and sets a second axis beside it: the horizon.

{% viz scene="books/arxiv-small-giants/chapter-1" section="chapter-1" cue="0" from="0.000" to="96.351" title="Two Axes" %}
{% endviz %}

The paper's Table 9 has sixteen benchmarks, set against Kimi-K2.6, DeepSeek-V4-Pro (Max) and GPT-5.5. Against the best of those three, Agents-A1 wins five rows and trails on eleven. The book shows eight rows. It wins on Seal-0 (56.4 against 55.0), IFbench (80.6 against 75.9), HiPhO (46.4 against 43.3) and FS-O (79.0 against 78.0). It loses on MolBench-Bind (56.8 against 62.2), SciCode (44.3 against 56.1), HLE with tools (47.6 against 54.0) and BrowseComp (75.5 against 84.4). Baselines are not always run the same way. Where a model reported no score, the authors evaluated it with their own protocol. For tau-squared-Bench the paper reports Qwen's official 81.2 beside its own rerun of 33.0, and uses an open model as the user simulator.

### The solution tree

In the machine learning engineering harness the agent does not write one answer. It grows a tree of attempts.

{% viz scene="books/arxiv-small-giants/chapter-2" section="chapter-2" cue="0" from="0.000" to="114.560" title="The Solution Tree" %}
{% endviz %}

Writing a full script with write_full_code opens a new root. patch_code spawns a child. execute_code runs a node and records its output, exceptions and validation metric. The agent reads a metric-ranked listing, and update_answer commits a node as the submission candidate. invalidate_node removes a node whose metric is untrustworthy, for example through leakage or overfitting, and ended competitions are re-split with fresh private answers. A notebook, written with write_notes and read with read_notes, survives context compaction. The book's toy, 80 percent per step over five steps, passes 64 of 200 runs one shot and 192 of 200 with a verifier and three tries. That is our simulation, and it assumes independent tries. Real runs average 45K tokens: 48K for coding and engineering, 44K for deep research and 3K for instruction following.

### Teachers and a student

Training has three stages: supervised fine tuning, domain teachers, then distillation into one student.

{% viz scene="books/arxiv-small-giants/chapter-3" section="chapter-3" cue="0" from="0.000" to="89.272" title="Six Teachers, One Student" %}
{% endviz %}

Stage one uses about 100K trajectories. Some come from the tree harness; search trajectories are collected from strong models. Section 4.2 then describes four teachers: search (reinforcement learning), science (two-stage supervised tuning), instruction following (two-stage reinforcement learning) and tool calling (reinforcement learning). All start from the 35B Qwen3.5-35B-A3B. In the final stage each sample goes to the teacher for its domain, which scores the student's own attempt. The loss, salient vocabulary alignment, is a truncated reverse KL taken only over the teacher's top-k tokens at each position, averaged within each domain and then across domains. Because the teacher picks the support, the loss does not constrain student probability outside it, so the paper monitors how much of the student's mass falls inside. The distilled model also does not always beat its own domain teacher.

### The honest ledger

The book counts its losses and then tries a rough cost sum, flagged as ours.

{% viz scene="books/arxiv-small-giants/chapter-4" section="chapter-4" cue="0" from="0.000" to="82.866" title="The Honest Ledger" %}
{% endviz %}

On MLE-Bench-Lite, Agents-A1 scores 43.9 against 72.7 for GPT-5.5. The authors believe this is mainly because machine learning engineering is not a static task, and it places higher demands on keeping a stable goal, remembering past decisions and avoiding repeated trials. The paper has no cost analysis. Our arithmetic: the scaling-laws paper gives forward compute per token as 2N plus a term that grows with context length. Using active parameters, 3B here against 32B for Kimi K2 (1.04 trillion in total) is about eleven to one per token, so 45K tokens here are worth about 4,200 there. That ignores memory and serving costs. The nearest the paper gets to a price is one dedicated H200 and a 12-hour budget per task.

### A path, not a ladder

The last chapter steps back from the numbers to the shape of the claim.

{% viz scene="books/arxiv-small-giants/chapter-5" section="chapter-5" cue="0" from="0.000" to="88.737" title="Frontier, Not Ladder" %}
{% endviz %}

The paper describes a path from parameter scaling to horizon scaling and draws no frontier curve, so the sketch in the book is ours. It names three sources of the agent's ability: the base model Qwen3.5-35B-A3B, the knowledge-action infrastructure, and the routed distillation. In one 12-hour run on a right whale call detection task, the best validation AUC rose from 0.58 to 0.9935, a gold-medal-level result, even though long engineering runs are where the paper locates its gap.

### Where this comes from

This rests on the paper itself (arXiv 2606.30616), the Kimi K2 paper (arXiv 2507.20534) for active parameters, the Qwen3.5-35B-A3B model card for the 35B and 3B figures, and the scaling-laws paper (arXiv 2001.08361) for compute per token. The book leaves out the knowledge-action graph construction, the per-teacher training details and the Earth-science case study. The toy simulation, the cost sums and the frontier sketch are the book's own.

**Main sources:** [Section 1](https://arxiv.org/abs/2606.30616) · [Model card](https://huggingface.co/Qwen/Qwen3.5-35B-A3B-Base) · [Kimi K2 abstract](https://arxiv.org/abs/2507.20534) · [Scaling Laws](https://arxiv.org/abs/2001.08361)
