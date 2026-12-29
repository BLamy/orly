# Hybrid Attention

Every attention layer in a transformer keeps a cache. For each token it has seen, it stores a key vector and a value vector, and it can read any of them back exactly. The price is that the cache grows with every token. A recurrent layer, such as a state space layer or a delta rule layer, keeps a state that is fixed in size and updated in place. It never grows, but it can hold only so many exact facts.

Several recent open models mix the two: a few attention layers among many recurrent ones. This article follows the argument for that mix: what each memory costs, what each is good at, how few attention layers are enough, where they go, and what the saving looks like when you serve the model. Some numbers come from small examples built for this book, and we say which.

### Two memories, two price tags

Feed the same stream of tokens to both kinds of layer. The attention layer's cache adds one key and value pair per token and reads any of them back unchanged. The recurrent layer folds each token into its state, so its cost stays flat.

{% viz scene="books/explained-hybrid-attention/chapter-1" section="chapter-1" cue="0" from="0.000" to="99.307" title="The Two Memories" %}
{% endviz %}

Real states are not six numbers. Delta-rule layers are described as linear RNNs with matrix-valued hidden states, one matrix per head. A plain linear memory can hold an association exactly only while the keys are orthogonal, so it holds about one per key dimension; storing more gives a retrieval error and reads return blends of values. The delta rule instead rewrites the value stored under a key. The book's six-number toy, with hand-picked decay, loses about 2% of the signal at once, 21% at eight steps back and 37% at twenty. That is an illustration, not a measurement of any real model. Training has a cost too: a plain recurrence runs one step at a time and cannot be parallelized across sequence length, so Yang and colleagues wrote a hardware-efficient algorithm for training delta-rule layers.

### Spotlights and floodlights

Give both layers a lookup job: twenty-four key and value pairs went by, and a query asks for the value paired with one key. Attention scores every stored key and applies a softmax, so one key takes nearly all the weight, like a spotlight. The linear layer has folded all the pairs into one matrix, so reading it back mixes in every pair, like a floodlight.

{% viz scene="books/explained-hybrid-attention/chapter-2" section="chapter-2" cue="0" from="0.000" to="104.297" title="Spotlights and Floodlights" %}
{% endviz %}

In the book's toy, random 16-dimensional keys with 300 trials per store size, softmax attention found the stored value every time. The linear memory found it less often as pairs were added: about 54% at 32 pairs and 31% at 64 in the book's own run. The published Zoology tests agree on the direction: attention solves multi-query associative recall perfectly at all sequence lengths. Running summaries are the reverse. A decaying average is a linear recurrence, so one slot of the state tracks it at constant cost, while attention must re-scan the cache. Recurrent layers still struggle with long lookup. Zamba2's passkey test fails shortly outside its context window, and Kimi Linear calls long-context retrieval the primary bottleneck for pure linear attention, so it keeps a few full-attention layers.

### How few is a few?

Take a 48-layer model that is all attention and turn one dial: the share of layers that keep a cache. As you turn it down, the attention layers stay evenly spread and the rest become fixed-state recurrent layers.

{% viz scene="books/explained-hybrid-attention/chapter-3" section="chapter-3" cue="0" from="0.000" to="112.869" title="The Ratio Question" %}
{% endviz %}

The book's example model has 8 key and value heads of dimension 128 in 16-bit numbers, so each attention layer stores 4 KB per token. At 128 thousand tokens, all-attention needs 24 GB of cache for one sequence, half needs 12 GB, and one layer in eight needs 3 GB plus a fixed recurrent state of about 42 MB (here 1 GB is 2^30 bytes). Published ratios sit low: Nemotron-H has roughly 8% attention layers, Jamba one in eight, MiniMax-Text-01 a one-eighth softmax component, and Kimi Linear one in four. The ratio is found by experiment. Jamba picked one in eight from preliminary ablations as the most compute-efficient of the best performers, and saw virtually no difference from one in four in its small tests. Kimi Linear found one in eight significantly worse on validation than one in four. Its half-and-half version kept a similar validation loss but cost more at inference, so it chose 3:1.

### Where the attention goes

With one in four fixed, attention can sit first or last in each block. The book's argument for last is that a retrieval cue is rarely one clean token, and a recurrent layer that averages four noisy mentions cuts the noise in half, because the standard error of a mean is the standard deviation divided by the square root of the sample size.

{% viz scene="books/explained-hybrid-attention/chapter-4" section="chapter-4" cue="0" from="0.000" to="102.305" title="Placement" %}
{% endviz %}

That argument is a toy built for this book, not a finding from a paper. In it, 24 random 32-dimensional keys and 400 trials per point at cue noise 0.6, attention reading the raw cue found the needle about 36% of the time, and about 85% when a smoothing step came first. On real models, the Qwen3-Next card gives its layout as 12 times (3 Gated DeltaNet layers, then 1 Gated Attention layer), so its first attention layer is the fourth. The card gives no reason for that placement.

### What it saves when serving

Take an accelerator with 80 GB of fast memory, as on an H100 SXM. In the book's example the model weights take 24 GB and never move, which leaves 56 GB for caches.

{% viz scene="books/explained-hybrid-attention/chapter-5" section="chapter-5" cue="0" from="0.000" to="104.106" title="The Serve-Time Payoff" %}
{% endviz %}

Under full attention each 128K-token sequence needs 24 GB of cache, so two fit and 8 GB is left; a third does not. With the one-in-eight hybrid each needs about 3 GB plus a small state, so 18 fit. That is nine times here after rounding down (56 / 24 is 2.3, and 56 / 3.04 is 18.4); the cache itself is eight times smaller. Decoding is memory-bandwidth bound and every token streams both the weights and the cache from memory, so on these numbers a token reads 48 GB under full attention and 27 GB under the hybrid, an improvement of about 1.8 times, not eight. Batch size is limited by how the cache is managed, as the vLLM paper points out.

### Where this comes from

This rests on the Jamba, Nemotron-H, MiniMax-Text-01 and Kimi Linear papers for the ratios, Kimi Linear's ablation and Jamba's ablations for how a ratio is chosen, the Zamba2 report for the passkey failure, the Qwen3-Next model card for its layout, the Schlag et al. paper on linear transformers as fast weight programmers and the DeltaNet paper for the delta rule, Zoology for associative recall, Efficiently Scaling Transformer Inference and the vLLM paper for serving, and a Wikipedia entry for the standard error. What it leaves out: no source measures needle recall against the share of attention layers, so none is claimed. The toy experiments are the book's own, not published results. Real recurrent states depend on the model, and the 42 MB used here is an assumed size. Granite 4.0 and Zamba2 ratios were not in the sources we read, so they are not plotted. Mixture-of-experts layers and other hardware are left out.

**Main sources:** [Section 3](https://arxiv.org/abs/2403.19887) · [Section 1](https://arxiv.org/abs/2406.06484) · [Passage supporting the claim](https://arxiv.org/abs/2006.16236) · [Passage supporting the claim](https://arxiv.org/abs/2102.11174) · [Introduction](https://arxiv.org/abs/2309.06180) · [Inference strategy](https://arxiv.org/abs/2510.26692)
