# Long Context

A language model reads text through attention, and attention by itself does not know the order of the tokens. Shuffle them and the scores stay the same. So a model needs some way to know where each token is, and the way almost every modern model does it also sets the longest text it can handle. This article follows that idea from the clock hands that mark position to the bill you pay for a long window.

The numbers below come from small examples worked out for this book, not from measurements of a real model, unless a paper is named. The ideas come from the papers listed at the end.

### Positions as rotations

Rotary position embedding, or RoPE, splits a head into pairs of numbers and treats each pair as a clock hand. Moving one token later turns every hand, each at its own fixed rate. In the RoPE paper the rate for pair i is 10000 raised to the power of minus 2(i-1)/d, where d is the head size.

{% viz scene="books/explained-long-context/chapter-1" section="chapter-1" cue="0" from="0.000" to="119.397" title="Positions as Rotations" %}
{% endviz %}

The useful part is what happens when you score a query against a key. In the book's small example (eight numbers, base 100) a query at position 5 and a key at position 2 score 0.386. Move both to 20 and 17, or to 80 and 77, and the score is 0.386 again. The rotations combine into one rotation by the gap, so only the gap survives. The RoPE paper proves that with its original rates the score also decays as the gap grows. That proof is for base 10000. Other models change the base: Code Llama scales it to 1M, which changes how the slow hands behave. And the position interpolation paper notes that, although the score depends only on relative position, extrapolation to longer text is not great.

### Stretching the ruler

A model trained on a short window has seen only a small arc of its slowest hand. Hand it a longer text and the hand reaches angles it never saw.

{% viz scene="books/explained-long-context/chapter-2" section="chapter-2" cue="0" from="0.000" to="106.171" title="Stretching the Ruler" %}
{% endviz %}

In the book's example head (sixteen numbers, base 100) the slowest hand turns 0.0178 radians per token. Trained on 64 tokens it covers 1.14 radians. At 256 tokens it reaches about 4.55. The fast hand is not the problem: it already wrapped about ten times in training. Position interpolation divides every position by four so the slow hand lands back inside its arc, but the score contrast between neighbours falls from about 0.09 to 0.006, roughly fifteen times weaker. Changing the base instead, from 100 to about 490, keeps the fast hands fast and brings the slow hand back to 1.14 radians, with contrast near 0.07. The position interpolation paper reports that extended LLaMA models lost only a little on standard benchmarks inside the original 2048 tokens, and that a very short finetune is enough. YaRN adds that dynamic NTK scaling works very well on models pretrained at the original length without any finetuning.

### Attention sinks

In a trained transformer, a large share of attention in the deeper layers lands on the first few tokens, whatever they are. The streaming paper calls them attention sinks. Softmax weights must add up to one, so when nothing deserves attention the spare mass has to go somewhere.

{% viz scene="books/explained-long-context/chapter-3" section="chapter-3" cue="0" from="0.000" to="108.599" title="Attention Sinks" %}
{% endviz %}

In a toy of forty tokens with a single learned sink score, softmax puts 43% of the weight on the sink. A plain sliding window drops the oldest token first, which is the sink. The other thirty nine tokens then share its mass and the layer output swings by 99% of its own length. The fix in the paper is to keep the first four tokens in the cache and slide a window over the recent ones: perplexity is restored with four initial tokens plus 1020 recent ones. The paper's reading is that the position of those tokens, rather than their meaning, is what matters.

### Context rot

A needle test hides one fact in a long document and asks for it back. Lost in the Middle found a U-shaped curve: models do best when the fact is at the start or the end.

{% viz scene="books/explained-long-context/chapter-4" section="chapter-4" cue="0" from="0.000" to="98.122" title="Context Rot" %}
{% endviz %}

The book's own example has 100 tokens, two bumps of bias near the ends and 500 trials at each depth. Recall is 98% at the start, 76% at token 10, 31% in the middle and 96% at the end. It is made up, but the shape matches what the paper reports. The paper also finds that recall drops in the middle even for models built for long context, and that extended-context models are not necessarily better at using their input. This rot happens inside the window. Beyond its trained length, an unextended model fails at a wall, with perplexity shooting up. Reranking retrieved documents toward the start is one suggested fix.

### The bill

In the book's example model (48 layers, 8 key-value heads, head size 128, two bytes per number) each token adds 192 KiB to the cache. At 8,192 tokens that is 1.5 GiB, at 128k it is 24 GiB, and at a million tokens it is 192 GiB, about 206 GB. That fits in one AMD Instinct MI355X, which has 288 GB of HBM3E.

{% viz scene="books/explained-long-context/chapter-5" section="chapter-5" cue="0" from="0.000" to="118.063" title="The Bill" %}
{% endviz %}

Memory grows in a straight line. Attention work grows with the square of the length: 128 times the context is 16,384 times the work. Generation pays differently: every new token reads the whole cache from memory. On an example chip with 3 TB/s, 206 GB per token caps you near 15 tokens a second. The MI355X datasheet lists 8 TB/s, which would raise that ceiling, but the cache still has to be read in full every time. A sliding window caps the cache but cannot extend the context: what it dropped stays out of reach. Sharing key and value heads also shrinks the cache, as in Llama 3's eight key-value heads. A hybrid that keeps one layer in eight on full attention divides the cache by eight, 24 GiB instead of 192 at a million tokens. It is not the only way out: Llama 3 stays a dense Transformer with a 128K window and raises its RoPE base to 500,000.

### Where this comes from

This rests on the RoFormer paper (rotary position embedding), the position interpolation paper from Chen and colleagues, YaRN, the streaming attention paper, Lost in the Middle, Attention Is All You Need, Efficiently Scaling Transformer Inference, the Llama 3 paper, MiniMax-01, the AMD MI355X datasheet and the NIST page on binary prefixes. The small examples (the eight-number head, the sixteen-number head, the forty-token sink toy, the hundred-token needle example and the 48-layer model) are the book's own and are not measurements of any real model. The book leaves out the real engineering of long-context training, the many other positional schemes, and the other cache-saving techniques.

**Main sources:** [Table 1](https://arxiv.org/abs/1706.03762) · [Eq. 15 and the Theta definition](https://arxiv.org/abs/2104.09864) · [Table 1 column headers under Evaluation Context Window Size](https://arxiv.org/abs/2309.00071) · [Extending the models to a context window of 8192 tokens](https://arxiv.org/abs/2306.15595) · [Window attention](https://arxiv.org/abs/2309.17453) · [Discussion of retrieval-augmented readers](https://arxiv.org/abs/2307.03172)
