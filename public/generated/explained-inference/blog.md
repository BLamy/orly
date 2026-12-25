# Inference

Once a model is trained, what is left is the cost of answering. Take a seven billion parameter model stored at sixteen bits. Its weights come to about 14 GB, and producing one token means reading essentially all of them from memory. On a chip with 2 TB per second of memory bandwidth, that takes seven milliseconds, so one stream tops out near 143 tokens per second.

This article follows four ways serving gets around that limit: a cache, batching, speculation and smaller weights. The model numbers are a worked example, not a measurement of any product.

### The seven millisecond wall

Generating text one token at a time reads the whole model for every token. Memory speed, not arithmetic, sets the limit.

{% viz scene="books/explained-inference/chapter-1" section="chapter-1" cue="0" from="0.000" to="110.314" title="What Serving Actually Costs" %}
{% endviz %}

Pope et al. say the weights must be transferred from HBM to the compute cores once per forward pass, and that at small batch sizes and sequence lengths the time to load weights dominates. At larger batches and longer contexts the KV cache load dominates instead. An A100 40GB is listed at 312 TFLOPS of dense FP16. At about 14 billion operations per token (my estimate) that allows over 22,000 tokens per second, so one stream uses under one percent. Prefill is different: all prompt tokens go through in parallel in a single forward pass, so a 2,000-token prompt costs about 0.09 s, while generating 2,000 tokens takes about 14 s.

### The cache that remembers

Attention needs a key and a value for every earlier token. Computing them once and keeping them turns repeated work into stored memory.

{% viz scene="books/explained-inference/chapter-2" section="chapter-2" cue="0" from="0.000" to="137.224" title="The Cache That Remembers" %}
{% endviz %}

In the Transformer paper the decoder lets each position attend only to earlier positions, so old keys and values never change. For the example model, 32 layers × 2 × 4,096 × 2 bytes is 512 KB per token. A 4,096-token conversation takes 2 GB, and 32 of them take 64 GB, over four times the weights. The vLLM paper calls the KV cache memory for each request huge and says its management is critical to the maximum batch size. Grouped-query attention uses a single key and value head per subgroup of query heads; sharing among four cuts the example to 128 KB per token and 16 GB for 32 conversations.

### The seating problem

One read of the weights can serve many streams. But requests finish at different times, and a fixed batch waits for its slowest member.

{% viz scene="books/explained-inference/chapter-3" section="chapter-3" cue="0" from="0.000" to="130.893" title="The Seating Problem" %}
{% endviz %}

The Orca paper says that under request-level scheduling, newly arrived requests have to wait until the current batch completely finishes, and schedules each iteration instead. In the toy simulation here (24 requests, 8 slots, 7 ms per step) static batching takes 441 steps at 55% slot use and continuous batching 322 steps at 75%, or 1.37 times faster. The 630 and 862 tokens per second assume every step takes 7 ms whatever the batch. Pope et al. find that lowering the batch size improves latency at a higher cost per token, so bigger batches make each answer slower.

### Guess four, check once

Checking tokens in parallel is cheap, while producing them one by one is slow. A small drafter guesses and the big model verifies.

{% viz scene="books/explained-inference/chapter-4" section="chapter-4" cue="0" from="0.000" to="132.409" title="Guess Four, Check Once" %}
{% endviz %}

Leviathan et al. guarantee the same output distribution as the big model alone. With agreement α and γ guesses, the expected tokens per run is (1 − α^(γ+1)) / (1 − α): 2.773 at α = 0.7 and γ = 4, against 2.737 over 2,000 simulated rounds. If a guess costs a fraction c of a big-model step, the expected wall-time improvement is (1 − α^(γ+1)) / ((1 − α)(γc + 1)): about 1.98 at c = 0.1, but 0.89 at α = 0.2, which is slower than plain decoding.

### Shrink the sweep itself

Fewer bits per weight mean fewer bytes to read, and a smaller student model means fewer weights to read at all.

{% viz scene="books/explained-inference/chapter-5" section="chapter-5" cue="0" from="0.000" to="138.148" title="Shrink the Sweep Itself" %}
{% endviz %}

Block-wise quantization stores a scaling constant for each block. QLoRA notes that a 32-bit constant over a block of 64 adds 0.5 bit per parameter; a 16-bit one (my assumption) adds 0.25. So four bits is really about 4.25: 3.7 GB and about 538 tokens per second at 2 TB/s, nearly four times the 16-bit speed. The toy quantizer here has about 11% error per weight on 4,096 random Gaussian weights. GPTQ reports compressing models to 3 or 4 bits per parameter without significant loss of accuracy, using a more careful method. Distillation yields a small model more suitable for deployment: at 16 bits a 1.5 billion parameter student is 3 GB, about 667 tokens per second.

### Where this comes from

This rests on Pope et al. on transformer inference (arXiv 2211.05102), the Transformer paper (1706.03762), grouped-query attention (2305.13245), vLLM (2309.06180), Orca (OSDI 2022), Leviathan et al. on speculative decoding (2211.17192), QLoRA (2305.14314), GPTQ (2210.17323), Hinton et al. on distillation (1503.02531) and NVIDIA's A100 figures. It leaves things out. The vLLM paper names another big problem, KV-cache memory wasted by fragmentation and duplication, which limits the batch size and which none of the four ideas addresses. It also skips mixture-of-experts models. The simulations are seeded toys, and the example model's figures are arithmetic, not benchmarks.

**Main sources:** [Memory costs](https://arxiv.org/abs/2211.05102) · [A100 80GB memory bandwidth](https://www.nvidia.com/en-us/data-center/a100/) · [Ampere table](https://en.wikipedia.org/wiki/Ampere_(microarchitecture)) · [Analysis of decoder models](https://arxiv.org/abs/2403.14123) · [Applications of attention in the model](https://arxiv.org/abs/1706.03762) · [Abstract](https://arxiv.org/abs/2309.06180)
