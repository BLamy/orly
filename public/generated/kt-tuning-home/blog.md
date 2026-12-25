# Tuning at Home

Fine-tuning means taking a finished language model and training it a little more on your own examples. For a model the size of DeepSeek-V3, with 671 billion parameters, that sounds like data-centre work. The KTransformers project says it can be done with two to four RTX 4090 cards and a high-memory processor.

This book follows one question: can the memory a giant model needs for training fit on a rig you could own? The answer comes in three moves. Freeze the giant, train only a thin sliver of it, and split the memory between the cards and the processor.

### Why training is heavier than serving

Serving a model only needs its weights. Training also keeps a gradient for every weight, plus the optimizer's running state. The ZeRO paper counts mixed-precision training with the Adam optimizer at 2 bytes for the weight, 2 for its gradient and 12 for optimizer state: 16 bytes per parameter.

{% viz scene="books/kt-tuning-home/chapter-1" section="chapter-1" cue="0" from="0.000" to="98.203" title="The Fine-Tune You Couldn't Afford" %}
{% endviz %}

At 671 billion parameters, that is about 10.7 terabytes (our arithmetic: 671 billion times 16 bytes), against about 1,342 GB for the weights alone. The KTransformers guide's 1,400 GB figure is a weights-only FP16 footprint, which it marks as theoretical and not runnable. LoRA, low-rank adaptation, freezes the base weights and learns two thin matrices per layer, so that h = W0x + BAx. The guide uses rank 8. Gradients and optimizer state are then needed only for those thin matrices. The frozen weights still have to sit somewhere, so KTransformers keeps attention on the cards and offloads the mixture layers (58 of DeepSeek-V3's 61) to processor memory. The guide reports a measured peak of about 70 GB of GPU memory across all cards, plus about 1.2 to 1.3 TB of CPU RAM. On DeepSeek-V2-Lite it measures 6.08 GB of card memory against 32.12 GB for the standard stack. The guide calls that model 14B; the DeepSeek-V2 paper gives 15.7 billion parameters.

### One config, a new engine

The project plugs into LLaMA-Factory, which keeps handling the data, the training schedule and the configs. Installing the fine tuning extra brings in the kernel, plus patched versions of the transformers and accelerate libraries.

{% viz scene="books/kt-tuning-home/chapter-2" section="chapter-2" cue="0" from="0.000" to="91.941" title="One Config, New Engine" %}
{% endviz %}

In the training config two lines matter: use_kt: true, and kt_optimize_rule, a path to a YAML file of injection rules. At load time the rules match modules by name and replace them. In the sft rule file the book follows, DeepSeek-V3-Chat-sft-amx-multi-gpu.yaml (now in the project's archive folder), expert modules become KTransformersExperts. Their generate_op is KSFTExpertsCPU, which runs on the processor, while the prefill_op is KExpertsTorch on cuda:0. The same file swaps attention for KDeepseekV2Attention and the router for KMoEGate, and spreads the layers over two cards: layers 0 to 29 on cuda:0, the rest on cuda:1. Training then starts with accelerate launch and a distributed config such as fsdp2_kt_bf16.yaml.

### Getting the weights ready

DeepSeek publishes only FP8 weights, eight bits each. The fine-tuning path wants a BF16 model, sixteen bits each, so there is a one-time conversion.

{% viz scene="books/kt-tuning-home/chapter-3" section="chapter-3" cue="0" from="0.000" to="93.511" title="Weights Before Training" %}
{% endviz %}

The official conversion script multiplies each FP8 weight by its block scale and stores the result in BF16, so the values match the FP8 ones up to BF16 rounding. The files double in size, from about 671 GB to about 1,342 GB by our arithmetic. Then you choose a CPU backend in the rule file's backend line: AMXInt8, AMXBF16 or llamafile, which is the default. AMXInt8 quantizes online while the model loads and reads from a BF16 GGUF file, so only the BF16 copy sits on disk. The file name does not say which precision you get; it holds the model, the purpose, the tile backend (amx) and the card count. An AWS post on AMX says INT8 maximizes throughput when accuracy can be slightly compromised. The material this book rests on does not measure how much faster it is than BF16.

### Closing the loop

Training writes a small adapter beside the frozen model. You chat with the base model plus the adapter, or serve it through an API, and use what you see to improve the dataset.

{% viz scene="books/kt-tuning-home/chapter-4" section="chapter-4" cue="0" from="0.000" to="101.472" title="The Loop Closes" %}
{% endviz %}

On DeepSeek-V3 671B a training step took 203 seconds. At 8,192 tokens per step, that is about 40.35 tokens per second. For V2-Lite, a step took 36 seconds, about 227.6 tokens per second. Outputs go to output_dir in safetensors format. For scale, the LoRA paper reports a GPT-3 175B checkpoint shrinking from 350 GB to 35 MB. Chat uses infer_backend: ktransformers. On V2-Lite the guide measures 530.38 tokens per second for KTransformers, 455.37 for Unsloth and 303.58 for HuggingFace. On the AfriMed-QA medical multiple-choice benchmark, the V3 base model scored 0.5833 and the KT-LoRA fine-tuned model 0.7930. The guide says personalized adaptation can be achieved within hours.

### Where this comes from

This rests on the KTransformers fine-tuning user guide and developer notes, the project's rule files and conversion script, the ZeRO paper (arXiv 1910.02054) for the memory count, the LoRA paper (arXiv 2106.09685), the DeepSeek-V2 paper for the 15.7 billion parameter count, and an AWS post on AMX. The speeds and scores are the project's own measurements on its own setup, and the 10.7 TB figure is our arithmetic from ZeRO's byte counts. The book leaves out what the processor-side expert compute costs in latency, how rank 8 compares with other ranks, how well the result holds up beyond one medical benchmark, and the fact that the rule file it follows has since moved to the archive folder.

**Main sources:** [ZeRO-DP](https://arxiv.org/abs/1910.02054) · [kvcache-ai/ktransformers](https://github.com/kvcache-ai/ktransformers/tree/ae67a6b0d5b55a13d557dcd6ee5a8af20e8b7876) · [Section 4.2](https://arxiv.org/abs/2106.09685) · [Appendix B](https://arxiv.org/abs/2405.04434) · [deepseek-ai/DeepSeek-V3](https://github.com/deepseek-ai/DeepSeek-V3/tree/9b4e9788e4a3a731f7567338ed15d3ec549ce03b)
