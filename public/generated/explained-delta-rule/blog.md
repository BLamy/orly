# The Delta Rule

A neural network usually keeps what it knows in weights that training fixes. The delta rule starts from a different idea: let a small grid of numbers act as a memory that changes on every token, so the model can store and look up facts while it reads. That grid is a matrix of fast weights, and the delta rule is the update that keeps it useful.

This article follows the book's one question: when that grid is full, how should it make room? The answers are error correction, decay, and rotation, and then the algebra that makes all three trainable on real hardware.

### A matrix as memory

Take a key vector and a value vector. Their outer product is a grid the same size as the matrix. Add it in, and the matrix has stored one association. To read, multiply the matrix by the key. In the book's example the matrix is 16 by 16, and after three random pairs the first one reads back at cosine 0.97.

{% viz scene="books/explained-delta-rule/chapter-1" section="chapter-1" cue="0" from="0.000" to="115.505" title="A Matrix as Memory" %}
{% endviz %}

Every pair shares the same cells. In the example, average recall falls from 1.00 to about 0.78 by pair twelve, and nothing was deleted. The source paper says what this means in general: keys in a space of width d can hold at most d orthogonal vectors, so storing more than d associations leads to retrieval errors. The plain additive write never checks what is already stored, and the paper notes that this objective gives no criterion for which memories to erase.

### Write the error, not the fact

The delta rule reads before it writes. It asks the matrix what it currently predicts for a key, then writes only the difference between the new value and that prediction.

{% viz scene="books/explained-delta-rule/chapter-2" section="chapter-2" cue="0" from="0.000" to="99.687" title="Write the Error, Not the Fact" %}
{% endviz %}

In the book's test, four keys each get three new values. Blind adding recalls the latest values at an average cosine of 0.59. The delta rule recalls them at 0.89. The two forms are the same operation: S + β k (v − Sᵀk)ᵀ equals (I − β k kᵀ) S + β k vᵀ. One catch: in this form a single number, β, sets both how much old content is erased and how much new value is written. Gated DeltaNet-2 is built to separate the two.

### Forgetting as a feature

Error correction handles repeats of one key. With many different keys, a state that never forgets keeps filling up. A decay shrinks the state a little before each write.

{% viz scene="books/explained-delta-rule/chapter-3" section="chapter-3" cue="0" from="0.000" to="95.414" title="Forgetting as a Feature" %}
{% endviz %}

In the example, 24 writes with no decay leave the four newest pairs at about 0.70 and the four oldest at about 0.59. With a decay of 0.85, the newest four recall at 0.96 and the oldest are near zero. Modern layers make the decay a gate computed from the input. Kimi Delta Attention uses S = (I − β k kᵀ) diag(α) S + β k vᵀ, with one gate value per channel, where standard Gated DeltaNet uses one scalar decay per head. A real decay between zero and one can only shrink a channel or keep it.

### When memory must rotate

Some state is a position in a cycle, such as a counter modulo five. No real number between zero and one has powers that cycle through five states. A complex decay can: multiplying by a unit phase turns the state without shrinking it.

{% viz scene="books/explained-delta-rule/chapter-4" section="chapter-4" cue="0" from="0.000" to="135.143" title="When Memory Must Rotate" %}
{% endviz %}

Semidirect Fourier Delta Attention, or SFDA, writes the decay as a magnitude times a phase. With the angles set to zero it reduces exactly to Kimi Delta Attention. In the paper's constructed counter, the rotating state is exact at every length tested, while the best real-diagonal baseline stays near chance, 1 in 5. In the book's 200-step run the rotating state ends with norm 1 and decodes to the right count, and a decay of 0.97 shrinks to about 0.0023. But this is a hand-built toy, not a trained language model. When the phase is learned, accuracy on a counter trained at length 48 falls from 0.95 at length 192 to 0.42 at length 768, as small phase errors build up.

### The chunked frontier

The update is a chain: each state needs the one before it. The way out is structure. Each transition is a diagonal matrix minus one rank-one correction, and the product of a whole chunk of them keeps that shape.

{% viz scene="books/explained-delta-rule/chapter-5" section="chapter-5" cue="0" from="0.000" to="141.608" title="The Chunked Frontier" %}
{% endviz %}

The product of a chunk is a diagonal minus a skinny correction, P = Γ − Y M Wᵀ, and the correction gains one column per token inside the chunk. The paper checks this against the dense product and reports agreement to numerical precision; the book's 8-step run differs by about 3.9 × 10⁻¹⁶. The cost: the reciprocal of the cumulative decay can become unstable, which secondary chunking fixes at extra cost. KDA avoids it, and the triangular solve is the most precision-sensitive part, so it can run in fp32. Dense transitions are not used because products of dense orthogonal matrices lose the cheap diagonal-plus-low-rank shape. KDA and Gated DeltaNet-2 train with chunk kernels; SFDA's fused kernel is left to future work.

### Where this comes from

This rests on Schlag, Irie and Schmidhuber's paper on linear transformers as fast weight programmers, the Kimi Linear paper, Gated Delta Networks, Gated DeltaNet-2, and the Semidirect Fourier Delta Attention paper. The recall numbers, the 24-write decay test and the 200-step counter are the book's own small simulations, not results from those papers. The book leaves out the training results, benchmarks and the dense-versus-chunk speed question, which the SFDA paper says must be measured rather than assumed.

**Main sources:** [Section 1](https://arxiv.org/abs/2510.26692) · [Section 8.2](https://arxiv.org/abs/2607.11897) · [Section 4.1](https://arxiv.org/abs/2102.11174) · [Gated DeltaNet-2](https://arxiv.org/abs/2605.22791) · [Section 2.2](https://arxiv.org/abs/2406.06484) · [Section 4.1](https://arxiv.org/abs/2411.12537)
