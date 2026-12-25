# Skip the Giant Model

*An O'RLY? visual explainer of **“TurboVLA: Real-Time Vision-Language-Action Model at 32 Hz on an RTX 4090 with <1 GB VRAM”** by Hengyi Xie, Chenfei Yao, Xianjin Wu, Xuanyang Xi, Yiping Tang, Di Xu, Yingying Zhu, Dingkang Liang, Xiang Bai, and Han Ding. Stable paper ID: [arXiv:2607.27205](https://arxiv.org/abs/2607.27205) · DOI `10.48550/arXiv.2607.27205` · [Hugging Face Daily Paper](https://huggingface.co/papers/2607.27205) · [paper PDF](https://arxiv.org/pdf/2607.27205) · [official TurboVLA repository](https://github.com/H-EmbodVis/TurboVLA) · [official project page](https://h-embodvis.github.io/TurboVLA/). It was the #1 Hugging Face Paper of the Day for July 30, 2026, with 122 visible upvotes when selected.*

Vision-language-action policies have to turn camera frames, an instruction, and robot state into motion quickly enough for closed-loop control. TurboVLA asks what happens when the large generative language model is removed from that execution path. Its answer is a 0.2-billion-parameter policy that preserves token-level language, lets vision and language interact directly, and predicts a short action chunk in parallel. The paper reports 31.2 ms inference latency, 0.9 GiB of inference memory, and 97.6% average LIBERO success (the authors' project page says 97.7%) at batch size one on an RTX 4090.

### Chapter 1 · Remove the Language Model Bottleneck

The comparison begins with two paths. A conventional VLA can send visual observations and language through a large language model before producing an action. TurboVLA instead uses two camera views and the instruction as inputs to one compact policy. In `turbovla/models/turbovla.py`, the forward path extracts visual tokens, joins them with cached instruction tokens in `feature_enhancer`, adds robot state later, and sends the resulting memory to `action_policy`.

{% viz scene="books/turbovla/chapter-1" section="chapter-1" cue="0" from="0.000" to="85.028" title="Remove the Language Model Bottleneck" %}
{% endviz %}

That architectural substitution changes the timing budget. The paper's Table 1 reports 238.8 ms for π0.5, or roughly 4 Hz, versus 31.2 ms for TurboVLA, or about 32 Hz. The project page's table lists 93.6 ms for the same policy, so the two published versions disagree. These are measured system comparisons on the same RTX 4090 at batch size one; they are not hardware-independent constants.

The complete online policy is reported at 0.2 billion parameters and 0.9 GB of inference VRAM. The important claim is not that language disappears. Language stays present as a sequence of semantic features; the large autoregressive language model disappears from the time-critical route.

### Chapter 2 · Make the Tokens Look at Each Other

TurboVLA starts visual processing with two DINOv3 views. The implementation concatenates their feature sequences after adding a learned `view_embed` that identifies which camera produced each token. The instruction is encoded separately and cached, but it remains a full sequence rather than being collapsed to a single class label.

{% viz scene="books/turbovla/chapter-2" section="chapter-2" cue="0" from="0.000" to="78.431" title="Make the Tokens Look at Each Other" %}
{% endviz %}

The key mechanism is bidirectional cross-attention. In `turbovla/models/fusion.py`, `BiAttentionBlock` computes visual-to-language and language-to-visual updates, then adds both results back through learned residual scales. Visual features can therefore become instruction-conditioned while language features become aware of the observed scene.

The model stacks six `GroundingDINOFeatureEnhancer` layers. The paper's interaction ablation reports 96.3% average LIBERO success with no interaction, 96.8% or 97.2% for the two one-way variants, and 97.6% for bidirectional interaction (the project page says 97.7%). Its depth sweep reports 95.4% for two layers, 96.9% for four, and 97.6% for six. Six is the deepest setting tested and the best of those, not a universal optimum for every robot policy.

### Chapter 3 · Ask for Twelve Moves at Once

Robot state enters after visual-language fusion. `StateProjector` maps the current state into two learned tokens, and `VLAActionModel.forward` concatenates them with the enhanced visual and text features to form `act_memory`. This placement keeps the earlier grounding stage focused on the relationship between what the cameras see and what the instruction asks.

{% viz scene="books/turbovla/chapter-3" section="chapter-3" cue="0" from="0.000" to="89.730" title="Ask for Twelve Moves at Once" %}
{% endviz %}

Above that memory sit twelve learned queries. `ACTActionDecoder` sends all twelve through the transformer decoder together; its final head maps each hidden state to a seven-dimensional continuous action and bounds the normalized output with `tanh`. The result has shape `[12, 7]`, so one forward pass predicts a coordinated action chunk rather than waiting for twelve autoregressive rounds.

The evaluation policy denormalizes the chunk and can execute it whole or slice the first few moves before requesting a new observation-conditioned chunk. The paper's horizon sweep reports 96.8% at 8 steps, 97.3% at 10, 97.6% at 12, and 96.7% at 15. Twelve is the best of the settings tested: in LIBERO the whole chunk runs before the next observation, so a longer chunk also means a longer stretch of open-loop execution, and the paper notes that a longer chunk does not necessarily help.

### Chapter 4 · Put Speed on the Same Plot as Success

Table 1 makes latency and task success visible together. TurboVLA sits at 31.2 ms and 97.7% average LIBERO success (97.6% in the paper's own table). For context, π0.5 is reported at 238.8 ms, 96.9%, 3.4 billion parameters, and 7.7 GiB, while TurboVLA is 0.2 billion parameters and 0.9 GiB. The comparisons use batch size one on an RTX 4090.

{% viz scene="books/turbovla/chapter-4" section="chapter-4" cue="0" from="0.000" to="81.482" title="Put Speed on the Same Plot as Success" %}
{% endviz %}

The 97.7% average on the project page comes from 99.2% on LIBERO-Spatial, 99.8% on LIBERO-Object, 97.4% on LIBERO-Goal, and 94.2% on LIBERO-Long; the paper's own tables list 97.0%, 100.0%, 98.2% and 95.2% for an average of 97.6%. The paper evaluates 40 tasks across those four suites with 50 rollouts per task, for 2,000 trials. Removing language drops average success to 68.5% and LIBERO-Goal to 8.6%, reinforcing that the compact policy still depends on semantic instruction features.

Training in `turbovla/training/trainer.py` uses cached text features, mixed demonstration data, and a masked L1 behavior-cloning loss. The resulting recipe is an execution specialist: semantic language, six bidirectional fusion layers, twelve-step chunks, and parallel continuous actions. The authors explicitly leave complex high-level planning outside the current system's scope; the paper evaluates concrete execution-level instructions rather than claiming a general robot planner.

### Sources

- Xie et al., [“TurboVLA: Real-Time Vision-Language-Action Model at 32 Hz on an RTX 4090 with <1 GB VRAM”](https://arxiv.org/abs/2607.27205), arXiv:2607.27205, DOI `10.48550/arXiv.2607.27205`.
- [Hugging Face paper page](https://huggingface.co/papers/2607.27205), selected as the #1 paper for July 30, 2026 with 122 visible upvotes.
- [Official TurboVLA source repository](https://github.com/H-EmbodVis/TurboVLA).
- [Official TurboVLA project page](https://h-embodvis.github.io/TurboVLA/).
