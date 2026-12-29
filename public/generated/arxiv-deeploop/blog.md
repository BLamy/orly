# The Loop That Went Deep

Making a neural network deeper usually means adding layers, and every new layer brings its own weights. A looped transformer skips that. It stores a few blocks and sends the signal through them again and again, so a model that keeps three blocks can behave like one twelve layers deep.

The catch is training. Reusing the same weights changes how learning signals add up, and a paper called DeepLoop (arXiv 2607.13491) shows how to change one number so deep loops stay trainable. This article follows the book chapter by chapter and adds what the narration had no time for.

### Around the block

A standard transformer with twelve layers has twelve separate sets of weights, because each layer adds its own attention and feed-forward weights. Depth is paid for in memory. A looped model keeps a small stack and runs the signal through it several times.

{% viz scene="books/arxiv-deeploop/chapter-1" section="chapter-1" cue="0" from="0.000" to="93.878" title="Around the Block" %}
{% endviz %}

In the paper's notation a looped model stores K physical blocks and applies the stack for R rounds, so the unrolled depth is N = K × R. The book's example is K = 3 and R = 4, which gives N = 12 with a quarter of the parameters. The paper also counts M = 2N residual sublayer visits, since every block holds an attention sublayer and a feed-forward sublayer. The trouble is an assumption. The usual rules for scaling deep networks take each sublayer to own its own weights, and the paper says weight sharing violates precisely this assumption.

### Gradients that compound

A shared block gets one gradient from each visit, and its update is their sum. If the visits point in unrelated directions the sum partly cancels. If they point the same way it adds up.

{% viz scene="books/arxiv-deeploop/chapter-2" section="chapter-2" cue="0" from="0.000" to="96.386" title="Gradients That Compound" %}
{% endviz %}

The paper packs this into a visit-alignment coefficient κ, between 0 and R. Independent or nearly orthogonal visits give κ = O(1). Fully aligned visits give κ = Θ(R). The stability condition then becomes M·κ·(β/α)² = O(1), against M·(β/α)² = O(1) for DeepNorm, where α scales the skip connection and β is the initialization gain on the branch weights. On the book's toy loop (eight visits, gradients computed exactly) the average cosine between visits was 0.53. With equal-length gradients that makes the sum about 6.1 visit lengths against 2.8 for random directions. That is one toy example. The paper does not measure alignment in a trained looped model and lists it as future work, so its fix rests on a worst case, not an observed one.

### From fourth root to square root

DeepNorm made very deep post-layer-norm transformers trainable by scaling the skip connection up and the update down by the fourth root of depth. That was designed for networks where every layer owns its weights.

{% viz scene="books/arxiv-deeploop/chapter-3" section="chapter-3" cue="0" from="0.000" to="99.778" title="From Fourth Root to Square Root" %}
{% endviz %}

DeepNorm sets α = (2N)^(1/4) and β = (8N)^(-1/4). DeepLoop sets α = (2N)^(1/2) and β = (8N)^(-1/2), with N counted as unrolled blocks, and it also normalizes the input of each branch, which the paper calls standard in recurrent-depth models and inert for its bound. Theory makes one half the smallest exponent that keeps aligned visits bounded at a fixed block count. The paper's sweep (loop count 3, GPT-2 small, five seeds per exponent, 0.30 to 0.60 in steps of 0.05) found that 0/5, 1/5, 2/5, 2/5, 3/5, 5/5 and 5/5 seeds trained. Smaller exponents reach lower loss when they train, but at 0.45 and below at least three seeds in five failed, so the paper calls them not safe defaults. It also says the transition is gradual and only brackets one half. Whether the boundary holds at larger scale or longer training is left to future work.

### What looping buys

The authors trained GPT-2 small and medium on 50 billion tokens at 1, 3, 5 and 7 loops. At one loop DeepLoop and the baseline match within about a thousandth of a nat. At seven loops DeepLoop's loss is lower by 0.0186 on small and 0.0278 on medium.

{% viz scene="books/arxiv-deeploop/chapter-4" section="chapter-4" cue="0" from="0.000" to="88.079" title="What Looping Buys" %}
{% endviz %}

Each table cell is a single run, and the paper says more runs would be needed to quantify run-to-run variance. The baseline is a pre-norm looped model, so the table mixes the new exponent with a different block layout; only the loop-three sweep changes the exponent alone. On medium the gap widens at every loop count. On small it peaks at five loops. The loops themselves cost time: wall-clock grows roughly linearly with loop count, from 9 to 50 hours on small and 12 to 77 hours on medium. Downstream, on an eight-task suite at seven loops on medium, the zero-shot average rises from 52.95 to 53.88 and the one-shot average from 54.62 to 55.20, with DeepLoop ahead on seven of eight tasks in both settings.

### Depth you can dial

A looped model keeps its parameters fixed and lets you choose how many times to loop, so depth becomes something you choose when you run it. That is close in spirit to spending more compute at test time.

{% viz scene="books/arxiv-deeploop/chapter-5" section="chapter-5" cue="0" from="0.000" to="85.760" title="Depth You Can Dial" %}
{% endviz %}

The book's square-root-of-two example uses the update x ← x − 0.3(x² − 2) starting from 2. The error falls from 0.586 to about 2.7 × 10⁻⁸ in eight visits, a constant-factor shrink per visit that the fixed-point literature calls linear convergence. It is the book's own example, not the Babylonian method. The paper places looped transformers among Universal Transformers, ALBERT and recent recurrent-depth models, and says that for looped depth to become a practical scaling axis its residual parameterization must stay stable as the same blocks are revisited many times. DeepLoop's evidence for that stops at seven loops.

### Where this comes from

This rests mainly on the DeepLoop paper (arXiv 2607.13491), with the DeepNet paper (arXiv 2203.00555) for DeepNorm and Wikipedia's pages on fixed-point iteration and random walks for the toy examples. The toy gradient alignment, the perturbation curves and the square-root-of-two example are the book's own computations, not the paper's results. The book leaves out the proofs, the stability analysis of the normalization placement and the full per-task tables. The paper tests only GPT-2 small and medium up to seven loops, rests its fix on a first-order worst-case bound, and does not measure how aligned the visits really are.

**Main sources:** [Section 1](https://arxiv.org/abs/2607.13491) · [Section 1](https://arxiv.org/abs/1706.03762) · [Random walk](https://en.wikipedia.org/wiki/Random_walk) · [Abstract](https://arxiv.org/abs/2203.00555) · [Fixed-point iteration](https://en.wikipedia.org/wiki/Fixed-point_iteration)
