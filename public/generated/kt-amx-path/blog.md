# The AMX Path

A giant mixture-of-experts model has hundreds of billions of numbers in it, and most of them sit in ordinary memory attached to an ordinary server processor. The open source KTransformers project argues that this processor does not have to be the slow half of the machine. This book walks through the four things its AMX path leans on.

The four are: how many bits each weight gets, a block of silicon that multiplies small matrices in one instruction, a memory layout that keeps that silicon fed, and the numbers the project reports. They are the project's numbers on the project's hardware, so treat them as reports, not as a promise.

### The precision menu

Every expert is a slab of numbers, and the width of each number sets the size of the whole invoice. DeepSeek-V3 has 671 billion parameters. At sixteen bits, two bytes each, that is 1,342 gigabytes.

{% viz scene="books/kt-amx-path/chapter-1" section="chapter-1" cue="0" from="0.000" to="109.109" title="The Precision Menu" %}
{% endviz %}

Eight bits halves that to about 671 GB and four bits quarters it to about 336 GB, before the small extra for scale factors. DeepSeek-V3 itself was trained with FP8 mixed precision, scaling activations per 1x128 tile and weights per 128x128 block. The server picks a format with the `--kt-method` flag: BF16, FP8, FP8_PERCHANNEL, AMXINT8, AMXINT4, RAWINT4 or LLAMAFILE. The hardware differs by row. AMXINT4 and AMXINT8 require AMX, which starts with Sapphire Rapids in 2023. FP8 needs AVX512F, AVX512BW, AVX512_BF16 and AVX512_VBMI. RAWINT4 needs AVX512F and AVX512BW. LLAMAFILE needs only AVX2 and reads GGUF files from the web. The docs also warn that AMXINT4 may cause a huge accuracy drop for some models, with Qwen3-30B-A3B as their example.

### Tiles that multiply

Each core of a recent Xeon has eight tile registers, tmm0 to tmm7. A tile holds up to 16 rows of 64 bytes, a small matrix parked inside the register file.

{% viz scene="books/kt-amx-path/chapter-2" section="chapter-2" cue="0" from="0.000" to="88.421" title="Tiles That Multiply" %}
{% endviz %}

The doc's intro example loads two sub-matrices with `_tile_loadd`, zeroes a result tile, then calls `_tile_dpbf16ps` to multiply them and accumulate into it. For int8 the instructions are TDPBSSD, TDPBUSD, TDPBUUD and TDPBSUD. One int8 instruction multiplies two 16 by 64 sub-matrices: 32,768 multiply-adds in 16 cycles, or 2,048 per cycle, which the docs put at eight times AVX-512. That makes about 4 TOPS per core on paper. The project's Xeon Gold 6454S has 32 cores per socket, so one socket is 128 TOPS on paper, a theoretical figure. To check your own machine, run `lscpu | grep -i amx`.

### Feeding the tiles

Tiles only pay off if data arrives in the right shape and on time. Weights stored in file order would cause cache misses that cancel the gain.

{% viz scene="books/kt-amx-path/chapter-3" section="chapter-3" cue="0" from="0.000" to="101.048" title="Feeding the Tiles" %}
{% endviz %}

So since v0.3 the project stopped memory-mapping GGUF files. At load time it rearranges each expert into tile-shaped sub-matrices, each starting on a 64-byte boundary, in the order the compute reads them. At run time a column of an expert is a task, a row-wise block of it is sized to stay in L2, and every weight is read from main memory once. For scale, one example CPU in the memory hierarchy page has L1 at 1 ns, L2 at 3.5 ns, L3 at 11.75 ns and main memory at 82.5 ns. The scheduler fuses the same type of matrix work for all experts in a layer, folds gate and up together, and ends with two major tasks, split fine and shared by work stealing. When each expert handles more than 4 tokens on average the kernel uses AMX; otherwise it uses a lighter AVX-512 kernel.

### The bill comes back

The project reports its kernel at 21 TFLOPS in BF16 and 35 TOPS in Int8 on Xeon 4 CPUs. Those are different units, so they are not one race.

{% viz scene="books/kt-amx-path/chapter-4" section="chapter-4" cue="0" from="0.000" to="103.133" title="The Bill Comes Back" %}
{% endviz %}

That is about four times PyTorch's general AMX kernel. Before the AMX path, DeepSeek-V3 prefill reached 91 tokens per second, because llamafile's code had not been optimized for AMX. Qwen3, a different model, reached up to 347 tokens per second in the workstation setup with AMX. For DeepSeek-V3, one Xeon 4 with one RTX 4090 gives 418 tokens per second end to end, which the authors call close to multi-machine, multi-GPU setups. The next book flips the arrow: the fine-tuning guide says that with two to four RTX 4090s and enough CPU memory you can fine-tune a model like DeepSeek-671B, and lists about 70 GB of GPU memory and 1.2 to 1.3 TB of CPU RAM for it.

### Where this comes from

This rests on the KTransformers repository, mainly its AMX document (Qwen 3 + KTransformers 0.3), the kt-kernel README and the fine-tuning guides, on the DeepSeek-V3 Technical Report for the FP8 scheme, and on Wikipedia's Memory hierarchy page for the latency example. All speed figures are reported by the project on its own hardware. The book leaves out the kernel code, the accuracy numbers behind the four bit warning, the GPU side of the system, and any independent test of the results.

**Main sources:** [kvcache-ai/ktransformers](https://github.com/kvcache-ai/ktransformers/tree/ae67a6b0d5b55a13d557dcd6ee5a8af20e8b7876) · [Abstract / Introduction](https://arxiv.org/abs/2412.19437) · [Memory hierarchy](https://en.wikipedia.org/wiki/Memory_hierarchy)
