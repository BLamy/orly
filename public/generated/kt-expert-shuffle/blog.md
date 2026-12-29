# The Expert Shuffle

Big mixture-of-experts language models split each layer into many small expert networks, and a router picks only a few of them for each token. That sparsity is what lets a model with hundreds of billions of parameters run on one machine with a modest graphics card: most experts wait in ordinary system memory, and only some sit on the card.

This book follows one open-source project, KTransformers and its SGLang integration, through four decisions: how many experts get a seat on the card, which ones, how to hide the processor's wait for the rest, and whether the seating can change while the server runs.

### Hot and cold

Lay the model flat: one row per layer, one cell per expert. DeepSeek-V3 has one shared expert and 256 routed experts in each MoE layer. The Qwen3-Next-80B model the project benchmarks has 512. The project's docs say expert activations can be highly skewed, and that is why a small seat budget on the card can pay off.

{% viz scene="books/kt-expert-shuffle/chapter-1" section="chapter-1" cue="0" from="0.000" to="90.839" title="Hot and Cold" %}
{% endviz %}

The budget is set with `--kt-num-gpu-experts`, the number of GPU experts per MoE layer, which the server multiplies by the number of layers. `--kt-gpu-experts-ratio` takes a fraction instead (0.1 means 10% of all experts across all layers) and overrides it. The project's guide states the trade: more GPU experts means lower latency but higher GPU memory use, and may cause out-of-memory errors. Which experts get the seats is a separate choice. The default strategy spreads seats evenly, so the hottest experts go up only with frequency placement. The heat in the animation is made up.

### Four ways to deal

The launch flag `--kt-expert-placement-strategy` decides who sits down. It takes `uniform` (the default, no statistics needed), `frequency`, `front-loading` and `random`.

{% viz scene="books/kt-expert-shuffle/chapter-2" section="chapter-2" cue="0" from="0.000" to="89.314" title="Four Ways to Deal" %}
{% endviz %}

`frequency` needs `--init-expert-location` pointing to a `.pt` file of activation statistics. `front-loading` fills experts from the first MoE layer onward. `random` uses a fixed seed, 42, as a baseline. On the project's benchmark (Qwen3-Next-80B-A3B-Instruct-FP8, four RTX 4090 cards, a Xeon Gold 6454S, ShareGPT) frequency beats every other static strategy at each ratio above zero. At 80% of experts on the card it reports 100.67 tokens per second, against 89.20 for front-loading, 79.71 for random and 79.20 for uniform. It is not a clean sweep everywhere: at 0% front-loading (54.18) is ahead of frequency (52.72), and at 50% uniform (65.25) is below random (70.38). All four strategies are chosen at startup, and only frequency reads a statistics file.

### Deferred experts

Put the card's work and the processor's work on one clock. In the plain schedule each waits for the other, and both lanes sit idle part of the time. The lanes here are a sketch with made-up timings (1 unit for the card and 1.6 for the processor per step), not a measurement.

{% viz scene="books/kt-expert-shuffle/chapter-3" section="chapter-3" cue="0" from="0.000" to="101.930" title="Deferred Experts" %}
{% endviz %}

`--kt-max-deferred-experts-per-token` is the dial. 0 is synchronous; 1 to 4 is the recommended range; 5 to 7 gives the biggest latency cut but may cost noticeable accuracy. In the code, `select_deferred_experts` keeps the experts with the highest router scores (using `torch.topk`) and defers the rest. The deferred output is merged in the next layer, so the delay is one layer, not one token. The LMSYS post describes this as reordering expert execution across layers so that processor work overlaps with the card's attention, and reports up to 1.45× higher decoding throughput with accuracy variation below 0.5%. In the sketch, four steps take 10.4 units one at a time and 7.4 units with deferral.

### The shuffle pays

The project published a table of tokens per second against the share of experts on the card, for each strategy. The lines for random and uniform climb together, though uniform dips at 50%.

{% viz scene="books/kt-expert-shuffle/chapter-4" section="chapter-4" cue="0" from="0.000" to="97.464" title="The Shuffle Pays" %}
{% endviz %}

With 10% of experts on the cards, dynamic update reports 70.22 tokens per second; the static strategies sit between 56.57 and 58.60. Dynamic update stays ahead of every static strategy from 10% to 50%. From 60% frequency catches up (82.33 against 82.30) and then leads, and at 100% every strategy lands between 111.82 and 114.26. The mechanism is `--kt-enable-dynamic-expert-update`: during layerwise prefill, when the model reads the whole prompt, the system collects actual routing statistics and redistributes the GPU experts. It needs `--kt-gpu-prefill-token-threshold` to be set, and the prefill length must reach that threshold. The docs' example uses 512. These numbers come from one rig, one model and one dataset.

### Where this comes from

This rests on the KTransformers repository (the kt-kernel README, the CPU-GPU Expert Scheduling tutorial and the `experts_base.py` source), the LMSYS post 'Accelerating Hybrid Inference in SGLang with KTransformers CPU Kernels' of 22 October 2025, the DeepSeek-V3 Technical Report (arXiv 2412.19437) and the Qwen3-Next-80B-A3B-Instruct `config.json`. The book leaves out the AMX CPU kernels, NUMA-aware parallelism, CUDA graphs and quantization, and it does not say what a live reshuffle costs, because the sources give no figure for it.

**Main sources:** [DeepSeek-V3 report](https://arxiv.org/abs/2412.19437) · [Qwen3-Next-80B-A3B-Instruct config.json](https://huggingface.co/Qwen/Qwen3-Next-80B-A3B-Instruct/raw/main/config.json) · [kvcache-ai/ktransformers](https://github.com/kvcache-ai/ktransformers/tree/ae67a6b0d5b55a13d557dcd6ee5a8af20e8b7876) · [3. Expert Deferral](https://lmsys.org/blog/2025-10-22-KTransformers)
