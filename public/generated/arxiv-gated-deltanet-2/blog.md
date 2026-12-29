# Erase, Then Write

A language model that reads a long text has to remember it. A transformer does this by keeping every key and value it has seen, so its memory grows with the text. Linear attention makes a different bet: it squeezes the history into one matrix of fixed size. That matrix has no free shelves, so every new write lands on top of old ones and the old ones blur. Something has to be forgotten.

The 2026 paper Gated DeltaNet-2 argues that the forgetting has been wired badly. Earlier models used one number to decide how much to erase and how much to write. This article walks through what that costs, what the paper changes, and what it leaves unsolved.

### A box with no free shelves

Each token adds its key and value to the state as an outer product: a column times a row, added to the matrix. Nothing is ever removed, so old associations survive only until later writes pile on top of them.

{% viz scene="books/arxiv-gated-deltanet-2/chapter-1" section="chapter-1" cue="0" from="0.000" to="85.924" title="The fixed-state problem" %}
{% endviz %}

In the book's own toy run, with 8 channels and 24 random tokens, recall of the very first pair falls from 1.00 to about 0.35. That is an example the book computed, not a result from the paper. The paper's point is the same one: long contexts force many associations to share the same finite space, which makes exact retrieval difficult.

### The delta rule: write only the error

The delta rule fixes some of this. Instead of writing the value, it writes the value minus what the state already returns for that key. That is one online gradient step on a small regression loss, taken once per token.

{% viz scene="books/arxiv-gated-deltanet-2/chapter-2" section="chapter-2" cue="0" from="0.000" to="89.914" title="The delta rule: write only the error" %}
{% endviz %}

In the book's toy run with six overlapping pairs, plain adding makes the mean recall error climb past 1.0 and keep rising to about 4.5 over eight passes, while the delta rule drives it toward 0.1. But the delta rule has one coefficient, beta, that sets both how much old content is erased from the read direction and how much new value is written. Erase and write are welded together.

### Erase, then write

Gated DeltaNet-2 gives erasing a channel-wise gate on the key side and writing a channel-wise gate on the value side. The update is S = (I - k (b * k)T) D S + k (w * v)T, where b is the erase gate, w the write gate and D the channel-wise decay. The paper says both gates come from independent projections of the token.

{% viz scene="books/arxiv-gated-deltanet-2/chapter-3" section="chapter-3" cue="0" from="0.000" to="106.244" title="Erase, then write" %}
{% endviz %}

In the toy example, sweeping the single scalar from 0 to 1 gives a curve whose best compromise leaves both memories at about 0.86. Hand-set gates reach 0.95 for the old memory and 1.00 for the new one. The paper also compares a variant with one channel-wise vector for both jobs, called FG2-GDN+. Because that vector also sets key-side erasure, weakening erasure on a channel weakens every write into that row. Relative to it, the paper reports 0.52 lower average perplexity.

### Gates and decay

The erase and write gates are sigmoids, so each is a number between 0 and 1 per channel. Decay is built differently: it is exp(g), with g = -exp(a) times a softplus, computed in fp32. Each step multiplies the state by something below 1.

{% viz scene="books/arxiv-gated-deltanet-2/chapter-4" section="chapter-4" cue="0" from="0.000" to="91.394" title="Gates and decay" %}
{% endviz %}

That only says what decay does alone. Writes add memory, and a channel-wise erase can stretch a vector, so the whole state is not guaranteed to shrink. The channel-wise decay is inherited from Kimi Delta Attention; the older Gated DeltaNet used one scalar decay per head. In the book's example, eight channels with different rates keep between 91% and about 0% of their content after 60 steps, where one scalar rate of 0.948 keeps about 4% everywhere.

### What it buys, and what it costs

At 1.3 billion parameters and 100 billion tokens, the authors report WikiText perplexity of 15.90 against 16.40 for Gated DeltaNet. On single-needle retrieval at 4K it scores 93.0 against 87.2, and on multi-key retrieval at 4K 37.8 against 27.8.

{% viz scene="books/arxiv-gated-deltanet-2/chapter-5" section="chapter-5" cue="0" from="0.000" to="105.465" title="Where this line is going" %}
{% endviz %}

These are the authors testing their own model on synthetic retrieval suites. The idea that gains grow with interference is, in the paper's words, a mechanistic expectation, not an established claim. The cost is modest: a modeled 4.3 to 6.5 percent more decoding latency than KDA, and training throughput from 38.0 to 36.1 thousand tokens a second on one H100. The limit is state tracking: on S5 permutation composition the standard erase range stays near chance, and widening it to 2 reaches only 2.8 percent.

### Where this comes from

This article rests on the paper Gated DeltaNet-2: Decoupling Erase and Write in Linear Attention (arXiv:2605.22791, 2026), with background from the original transformer paper (arXiv:1706.03762), the Gated Delta Networks and Kimi Linear work that preceded it, and the paper's released code. The toy numbers about recall of 0.35, 0.86, 0.95 and the decay curves are the book's own computed examples, not results from the paper. The book leaves out the hybrid models with sliding-window attention, the 31.6B scaling run, and the kernel details beyond noting that the paper uses fused Triton kernels.

**Main sources:** [Conclusion](https://arxiv.org/abs/2605.22791) · [Section 3.2.3](https://arxiv.org/abs/1706.03762) · [Introduction](https://arxiv.org/abs/2211.05102) · [NVlabs/GatedDeltaNet-2](https://github.com/NVlabs/GatedDeltaNet-2/tree/de8476de0fecae08fc16f0bf3154900244c61c73) · [Section 2](https://arxiv.org/abs/2406.06484) · [Kimi Delta Attention](https://arxiv.org/abs/2510.26692)
