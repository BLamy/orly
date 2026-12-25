# Experts in a Smaller Room

A mixture-of-experts model keeps hundreds of small expert networks in memory and wakes only a few for each token. That is cheap in arithmetic, but serving cost is often dominated by moving things around: weights out of memory, tokens between chips. NVIDIA's LatentMoE paper (arXiv 2601.18089) asks whether the width of what gets moved is worth its cost.

Its answer: shrink the vectors the experts work on to a quarter of their width, and spend the savings on four times as many experts.

### Two bottlenecks, one width

In interactive serving, batches are small, each expert gets few tokens, and the time goes into loading its weights. In high-throughput serving, tokens must travel to whichever chip holds their expert, and back.

{% viz scene="books/arxiv-latent-moe/chapter-1" section="chapter-1" cue="0" from="0.000" to="100.476" title="The Width You Pay For" %}
{% endviz %}

The paper's example is Qwen3-235B-A22B on GB200 GPUs at FP4: 128 experts, 8 woken per token, hidden width 4096. An expert becomes compute-bound only at about 1,418 tokens per pass; latency-critical serving gives it a few hundred. In the throughput regime, all-to-all shipping takes about nine times as long as the expert arithmetic. Both figures belong to that setup, not to every system.

### A smaller room for the experts

LatentMoE puts a learned down-projection before the routed experts and an up-projection after them, so the experts work in a smaller latent width.

{% viz scene="books/arxiv-latent-moe/chapter-2" section="chapter-2" cue="0" from="0.000" to="91.696" title="Experts in a Smaller Room" %}
{% endviz %}

In the 95B model the width goes from 4096 to 1024, a factor of four. Experts go from 128 to 512, and the number woken per token (top-k) from 6 to 24. The router still reads the full-width token and the shared experts stay at full width. The efficiency variant keeps top-k, so weights hauled and traffic shipped fall fourfold. The recommended accuracy variant also raises top-k fourfold, keeping both at standard levels and spending the savings on accuracy. The projections add some compute: about 9 percent in the paper's trillion-scale projection.

### Why the squeeze is safe

A quarter of the width sounds like a quarter of the capacity. The paper offers two arguments and some ablations, which are training runs with one thing changed.

{% viz scene="books/arxiv-latent-moe/chapter-3" section="chapter-3" cue="0" from="0.000" to="112.856" title="Why the Squeeze Is Safe" %}
{% endviz %}

Barron's classical result says a network with one hidden layer of u nonlinear units reaches an error of order 1/u, whatever the input dimension. The paper takes an MoE layer's budget to be K times m, active experts times inner width. Compression alone leaves it unchanged; the recommended variant multiplies it by four. The counting argument: scaling both experts and top-k by four gives at least C(N,K) to the fourth power combinations. As a toy case, 2 of 16 experts is 120 ways, about 7 bits; 8 of 64 is about 4.4 billion ways, about 32 bits. Ablations on a 16B model found quality preserved up to four-fold compression, and four was adopted; the text does not say what happens beyond. Without extra experts quality degraded significantly; with them the loss was effectively mitigated. The theory gives only a task-specific floor on width, found by sweeping.

### The receipts

The paper trains a 95B-parameter Transformer on 300B tokens and compares it with a standard mixture of nearly the same size: 94.8B parameters against 94.4B.

{% viz scene="books/arxiv-latent-moe/chapter-4" section="chapter-4" cue="0" from="0.000" to="100.186" title="The Receipts" %}
{% endviz %}

The accuracy variant scores higher on all five benchmarks: MMLU Pro 29.26 to 34.91, MMLU 58.95 to 62.23, code 40.33 to 41.50, math 64.39 to 64.88, commonsense 74.32 to 75.18. The efficiency variant scores comparably with 5.62B active parameters instead of 8.47B. On a 73B hybrid Mamba-attention model trained on 1T tokens, MMLU Pro rises from 48.30 to 52.87 and MMLU from 70.10 to 72.11. At trillion scale, a simulator projection says a standard mixture needs about 350B more parameters to match, and runs 1.24 to 3.46 times slower. NVIDIA's Nemotron 3 Super (120B total, 12B active) uses LatentMoE.

### What it costs

The paper measures throughput on the 73B hybrid model on two H100 GPUs with vLLM and FP8.

{% viz scene="books/arxiv-latent-moe/chapter-5" section="chapter-5" cue="0" from="0.000" to="97.616" title="The Honest Ledger" %}
{% endviz %}

At concurrency one the latent model runs 181.6 tokens per second per GPU against 206.6, about 12 percent lower. At higher concurrencies the gap is up to 6 percent, for example 1625.8 against 1725.9 at 128; at 4 and 64 the latent model is slightly ahead. The paper ties the gap to smaller expert matrix multiplications and kernel choice. Every run reused the baseline's hyperparameters, and the paper says more tuning might help. A later study (arXiv 2610.14644, Section 5.3) found that expert shape must be optimized.

### Where this comes from

This rests on NVIDIA's LatentMoE paper (arXiv 2601.18089), its Nemotron research page, the Nemotron 3 Super page, and a later study from Xiamen University and Tencent Hunyuan (arXiv 2610.14644). The book leaves out the router design, the full ablation curves, kernel details and training setup. Throughput figures come from the paper's own examples, and the trillion-scale results are simulator projections, not measurements.

**Main sources:** [Section 2.3](https://arxiv.org/abs/2601.18089) · [Introduction](https://research.nvidia.com/labs/nemotron/LatentMoE) · [Nemotron 3 Super page](https://research.nvidia.com/labs/nemotron/Nemotron-3-Super) · [Section 5.3](https://arxiv.org/abs/2610.14644)
