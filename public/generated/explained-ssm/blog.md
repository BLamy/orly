# State-Space Models

A language model that reads a long document has to keep the earlier text somewhere. A transformer keeps all of it, token by token, in what is called the KV cache. A state-space model (SSM) keeps a fixed-size summary instead, however long the text runs. This book follows that trade through five short steps, using small examples you can run and see.

The question to carry through is simple. When a model can't keep everything it has read, what does it keep, and what decides what survives?

### A fixed-size memory that fades

In the first example, a signal arrives one step at a time, 48 steps in all. The state is six numbers. At every step each number decays a little and then takes in a share of the new input. However long the signal runs, there are still six numbers. To see what they hold, a fixed readout tries to rebuild the input from them. It is close for the present, about 2% error. Four steps back the error is about 17%, and twelve steps back it is about a third of the signal's size.

{% viz scene="books/explained-ssm/chapter-1" section="chapter-1" cue="0" from="0.000" to="117.281" title="The Compressed Past" %}
{% endviz %}

The idea of compressing the past this way comes from the HiPPO paper, which starts from the point that the history cannot be perfectly memorized and must be compressed. It does so by projecting the history onto a subspace of bounded dimension. One of its measures weights recent history more, through an exponentially decaying measure. The six decay rates here are the book's own example, with the slowest keeping about twenty steps. Note that the error is the size of the miss relative to the signal. Squared, a third becomes about 11% of the signal's energy.

### Letting the input steer

A fixed-gate model treats every token alike, so a flagged token is blended away. In a twenty-token copy test, recall of the flagged token (measured as cosine similarity) jumps to about 0.67 when it arrives and falls to about 0.05 after fifteen more tokens. If the gates keep the flagged token and ignore the rest, recall stays at 1.00. In that demo the gates were set by hand to the flag's position, so 1.00 shows what a perfect gate gives.

{% viz scene="books/explained-ssm/chapter-2" section="chapter-2" cue="0" from="0.000" to="115.245" title="Selectivity" %}
{% endviz %}

Mamba's core change is to let the SSM parameters be functions of the input, so the model can selectively propagate or forget information depending on the current token. In the open-source code, each token is projected to the step size, B and C. This has a cost. The Mamba authors write that it can impede performance on data that fixed (time-invariant) models excel on. Their audio experiments support the hypothesis that layers closer to the raw audio signal should be time-invariant.

### One model, two computations

A small four-number model can be run two ways. As a recurrence, it steps through 32 inputs in order. Unrolled, its output is each past input weighted by a fixed curve, a convolution kernel, which can be slid across the whole input at once. Both give the same 32 outputs. The largest gap is about 6.7 × 10⁻¹⁶, which is floating-point rounding.

{% viz scene="books/explained-ssm/chapter-3" section="chapter-3" cue="0" from="0.000" to="117.514" title="The Convolution Duality" %}
{% endviz %}

The kernel is K_j = C·Aʲ·B, and the S4 paper computes such convolutions efficiently, noting that a plain step-by-step recurrence is not practical for training on modern hardware. Convolutions are efficient for training, while recurrence is efficient for inference. Double precision carries about 16 decimal digits, so a gap of this size is rounding. The duality holds only for fixed gates. Mamba says input-dependent parameters lose the equivalence to convolutions, and designs a hardware-aware parallel algorithm in recurrent mode instead.

### What the state saves, and what it costs

Take a 32-layer transformer, width 4,096, at 16-bit precision. Each token leaves 2 × 32 × 4,096 × 2 bytes = 512 KiB of cache. That is 2 GiB at 4,096 tokens, 16 GiB at 32,768, and 64 GiB at 131,072. A state-space model of the same scale, with a state of 32 × 8,192 × 128 × 2 bytes, needs 64 MiB at any length, a factor of 1,024 smaller at the longest context.

{% viz scene="books/explained-ssm/chapter-4" section="chapter-4" cue="0" from="0.000" to="119.441" title="The Long-Context Trade" %}
{% endviz %}

The cache is held while its request is decoding, and vLLM allocates and frees it per serving request. It does not always dominate. In vLLM's 13B example, about 65% of memory is weights and close to 30% is the requests' dynamic state. Pope et al. note that at batch size 512 and context length 2048 the cache totals 3 TB, 3 times the model's parameters. The 64 MiB state is this book's own example size: Mamba's benchmarks use a state expansion N = 16, and Mamba-2 allows much larger states. The cost is recall. DeltaNet notes that these models underperform transformers on recall-intensive tasks, since state size plays an important role there, and Gated DeltaNet explores interleaving attention layers.

### Three ways to forget

Attention never forgets: it keeps the exact list. A state-space model adds new information on top and lets decay clear the old. In a rewrite test, the same key is written twice with different values. Plain accumulation reads back a blend, with cosine 0.65 for each value. The delta rule reads what the state says about the key, removes it, then writes, and reads back the new value at 1.00.

{% viz scene="books/explained-ssm/chapter-5" section="chapter-5" cue="0" from="0.000" to="128.368" title="Where This Sits" %}
{% endviz %}

The delta rule's first step retrieves the old value using the current key, and the old value is completely removed. The −0.16 is just the chance overlap of the two made-up values. The rule has limits. Gated DeltaNet notes that the number of orthogonal key-value pairs a state can store is bounded by the model's dimensionality, so collisions become inevitable and hinder exact retrieval. Its decay gate can promptly clear memory. In its needle-in-a-haystack study, Mamba2 degrades significantly beyond 2K tokens since it decays historical information too quickly, and the delta rule softens that loss.

### Where this comes from

This rests on the Mamba paper (selective state spaces), HiPPO, S4, the Mamba-2 paper on structured state-space duality, the DeltaNet and Gated DeltaNet papers, the vLLM (PagedAttention) paper, and Pope et al. on serving transformers, plus the Wikipedia pages on the coefficient of determination and double-precision numbers. The demos are small made-up examples, not measurements of any production model. The book leaves out how the continuous-time model is turned into the discrete A and B, how the parallel scan works inside, and training results. It does not claim that any particular production model mixes attention, state-space and delta-rule layers.

**Main sources:** [Mamba](https://arxiv.org/abs/2312.00752) · [HiPPO](https://arxiv.org/abs/2008.07669) · [Mamba-2](https://arxiv.org/abs/2405.21060) · [Coefficient of determination](https://en.wikipedia.org/wiki/Coefficient_of_determination) · [state-spaces/mamba](https://github.com/state-spaces/mamba/tree/e9594ce1c732d97440f0332fdc43170a2294dbfa) · [S4](https://arxiv.org/abs/2111.00396)
