# KTransformers

DeepSeek-V3 has 671 billion parameters. An RTX 4090 has 24 GB of memory. At one byte per parameter the model needs about 671 GB, roughly 28 cards' worth, so it cannot be loaded onto the card, and it is not close. KTransformers runs it on one consumer card anyway, with a server processor and a lot of ordinary system memory.

The trick is that the model is not used all at once. DeepSeek-V3 is a mixture of experts: for each token, a router picks a few experts and the rest do nothing. KTransformers keeps the busy parts on the card and the idle experts in system memory, and lets the processor run them. The result is a server you start with two words and talk to like any hosted model.

### The model that does not fit

DeepSeek-V3's technical report gives the sizes: 671B parameters in total, 37B activated for each token. Each mixture-of-experts layer has one shared expert and 256 routed experts, and the router picks 8 of the 256 for each token. That leaves 248 routed experts idle in each layer for any one token. Only 58 of the 61 layers have routed experts; the first three are dense.

{% viz scene="books/kt-first-token/chapter-1" section="chapter-1" cue="0" from="0.000" to="114.109" title="The Model That Doesn't Fit" %}
{% endviz %}

That idle majority is the opening. From the report's sizes (58 layers, 256 experts, three 7168-by-2048 matrices each), the routed experts come to about 654B of the 671B parameters. That is my own sum, not the project's. KTransformers keeps attention and a few hot experts on the GPU and runs the cold experts on the CPU, with Intel AMX matrix kernels, AVX-512 vector kernels and thread pools laid out by NUMA node. The project reports 418 tokens/s end-to-end for DeepSeek-V3 on a Xeon 4 processor with one RTX 4090. It does not say how that splits between reading a prompt and writing a reply.

### Two words to boot it

The command is kt run deepseek-v3. A registry of known models, with aliases, download sources and launch defaults, turns a nickname into a full configuration. For MiniMax-M2, for example, m2 is an alias and the source is the MiniMaxAI/MiniMax-M2 repository.

{% viz scene="books/kt-first-token/chapter-2" section="chapter-2" cue="0" from="0.000" to="94.208" title="kt run" %}
{% endviz %}

_build_sglang_command in kt-kernel/python/cli/commands/run.py assembles an ordinary SGLang launch: python -m sglang.launch_server with --kt-cpuinfer, --kt-threadpool-count and --kt-num-gpu-experts among its flags. What it fills in is plainer than it sounds. CPU threads are 80 percent of your logical threads, not physical cores. The thread-pool count follows your NUMA nodes. The number of experts on the card is a default (1 when non-interactive, 8 at the interactive prompt), not computed from your card's memory. The tool also adds flags of its own, such as --kt-enable-dynamic-expert-update, --trust-remote-code and --enable-mixed-chunk, so typing the flags yourself gives nearly the same server. The default port is 30000, and kt doctor checks CUDA and your CPU's instruction sets.

### One token's journey

Attention runs on the card. The router picks 8 experts. Those that live on the card run there, and the rest run on the processor. Only the token's activations cross the bus, not the weights.

{% viz scene="books/kt-first-token/chapter-3" section="chapter-3" cue="0" from="0.000" to="105.761" title="One Token's Journey" %}
{% endviz %}

How small? The hidden size is 7168, so a token's activation is 7168 numbers, about 14 KB at 16 bits. One expert's weights are about 44 MB at one byte each. On the processor, a KTMoEWrapper owns the experts and spreads the work over thread pools, one per memory domain. submit_forward does not block, so the card keeps working, but sync_forward waits for the CPU's result before the layer finishes. The router's weights are copied to the CPU with the input, the CPU weights each expert's output and sums them, and only that one result is copied back. An optional flag, --kt-max-deferred-experts-per-token, lets some answers arrive a step late. It defaults to 0 (off), and the README warns that high settings can cost noticeable accuracy.

### The familiar door

The server exposes an OpenAI-compatible API at http://localhost:30000/v1. A curl request to /v1/chat/completions with a messages list and stream set to true is enough to talk to it.

{% viz scene="books/kt-first-token/chapter-4" section="chapter-4" cue="0" from="0.000" to="94.510" title="The Familiar Door" %}
{% endviz %}

The docs show three ways in: curl, the OpenAI Python client with base_url set to the local server and api_key='none', and the built-in kt chat command, which builds the same address from its host and port. Clients that speak the OpenAI chat API should work, and only those. The Python example also sets a model name (model='MODEL_NAME'), so pointing an existing app at your server means changing the address and the model name. With stream on, the reply arrives as a loop of chunks (for chunk in response); the docs do not say each chunk is one token.

### Where this comes from

This rests on two sources: the KTransformers repository (the kt-kernel README, doc/en/AMX.md, the launcher in kt-kernel/python/cli/commands/run.py and the expert wrapper in kt-kernel/python/experts.py, read at one commit) and the DeepSeek-V3 Technical Report (arXiv 2412.19437) for the model's sizes. The 28-cards, 654B, 14 KB and 44 MB figures are my own arithmetic from those sizes, with the one-byte and 16-bit assumptions stated. The book leaves out how the hot experts are chosen, what precision does to size and quality, fine-tuning, the speed of the bus, and any benchmark beyond the project's one reported number.

**Main sources:** [Model architecture](https://arxiv.org/abs/2412.19437) · [kvcache-ai/ktransformers](https://github.com/kvcache-ai/ktransformers/tree/ae67a6b0d5b55a13d557dcd6ee5a8af20e8b7876)
