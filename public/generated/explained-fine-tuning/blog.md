# Fine-Tuning

Fine-tuning takes a model that was trained once, at great cost, and teaches it something new. Retraining every weight is the obvious way and the expensive one, and it has a catch: the model can forget what it knew. This book looks at four ideas that make fine-tuning practical. Store only the change. Learn from a teacher's soft answers. Round the numbers down. Don't let the new job overwrite the old one.

The question running through it is simple. How do you teach a huge model something new without paying for all of it, and without breaking what it already knows? Each chapter uses a small example you can check by hand. The matrix, the weights and the teacher's scores are made up for the pictures; the published numbers they stand for are named below.

### The change is thin

Fine-tuning does not replace a model's weights, it nudges them. Subtract the old weight matrix from the new one and what is left is the update. The question is how much structure is hiding inside it.

{% viz scene="books/explained-fine-tuning/chapter-1" section="chapter-1" cue="0" from="0.000" to="124.405" title="Low-Rank Updates" %}
{% endviz %}

The book uses a made-up 16 by 16 update: two strong directions plus a little noise. A singular value decomposition splits a matrix into a rotation, a scaling, and another rotation, and the scalings are the bars you see. Keep only the strongest directions and the update can be rebuilt from two thin matrices. Rank 1 misses 41% of this update, rank 2 misses 9%, and rank 4 about 7% while storing 128 numbers instead of 256.

LoRA, from Hu et al., writes the new weights as W0 + BA, where B is d by r and A is r by k. The original weights are frozen. B starts at zero, so BA is zero when training begins, and only A and B are trained. For d = 4096 and r = 8 that is 2 × 4096 × 8 = 65,536 numbers instead of 16,777,216, or 0.4%. On GPT-3 175B the paper reports 10,000 times fewer trainable parameters and 3 times less GPU memory than fine-tuning with Adam. This is a hypothesis, not a law. The authors suggest the change has a low intrinsic rank, and they find the weaker directions still matter for some tasks and layers.

### Soft answers carry more

A big model answers with a probability for every class, not just a verdict. Divide its raw scores by a temperature first and the small probabilities become readable.

{% viz scene="books/explained-fine-tuning/chapter-2" section="chapter-2" cue="0" from="0.000" to="107.218" title="Distillation" %}
{% endviz %}

Hinton, Vinyals and Dean write the softmax as q_i = exp(z_i / T) / Σ exp(z_j / T). The z values are the logits, the raw scores, and T is normally 1. The book's teacher is invented: scores of 5.0, 3.2, 2.8, 0.5, −1 and −2 for dog, wolf, coyote, cat, car and toaster. At T = 1 the dog gets 77%. At T = 4 the dog gets 34%, wolf 22%, coyote 20% and toaster 6%. A toy student of six numbers, trained for 400 steps of gradient descent, ends up matching it.

The paper's own test is on MNIST. A small net with no regularization made 146 test errors. The same net, also trained to match soft targets from a large net at temperature 20, made 74. The paper also keeps a term for the true labels and reports that it helps, so soft targets work alongside the labels, not in place of them.

### Fewer positions, measurable noise

A model is mostly numbers stored in 16 or 32 bits. Quantization lets each number take only a limited set of positions, and every number snaps to the nearest one.

{% viz scene="books/explained-fine-tuning/chapter-3" section="chapter-3" cue="0" from="0.000" to="123.420" title="Quantization" %}
{% endviz %}

The 256 weights in the book are invented, with a spread of 0.5. The scheme sets its scale from the largest weight, about 1.5 here, and rounds to the nearest code. Eight bits give 256 codes and this symmetric version uses 255. Four bits give 16 and it uses 15. The typical error is 0.003 at int8 and 0.062 at int4, about 19 times larger.

Then one weight is set to 5. The scale stretches to reach it, every tooth of the comb moves apart, and the error on the other 255 weights rises from 0.003 to 0.011. The real version of this problem is documented. In LLM.int8(), Dettmers and colleagues report that regular quantization fails once systematic outliers appear at about 6.7 billion parameters. Their fix sends the outlier dimensions through a 16-bit multiplication while more than 99.9% of values stay in 8-bit. Block-wise quantization, from their 8-bit optimizers paper, quantizes each block of a tensor independently. Four times smaller is measured against 32-bit storage. The speed gains in the sources are about twice, not four times.

### Don't pay in task A

Train a network on one job, then keep training it on another, and it can lose the first. The book shows this in a network small enough to watch.

{% viz scene="books/explained-fine-tuning/chapter-4" section="chapter-4" cue="0" from="0.000" to="122.755" title="Catastrophic Forgetting" %}
{% endviz %}

The network has one input, 24 tanh hidden units and one output. Task A is y = sin(2.2x) on the left half, and 3000 steps of gradient descent bring its loss to 0.0002. Task B is a different wave on the right half. Another 3000 steps on B alone push the loss on A up to 3.4 while B reaches 0.001. No gradient ever mentions task A. The shared units are simply reused.

In the replay run, every third task A point is mixed back in. Task A ends at about 0.009 and task B at 0.006. Replay is a strong fix, but not the only one. Goodfellow and colleagues compared several methods and found dropout best among those they tested. Elastic weight consolidation adds a quadratic penalty, which can be imagined as a spring anchoring the parameters to their old values. Freezing the weights and learning a low-rank nudge, as in chapter 1, is another way to leave the old knowledge alone.

### Where this comes from

What this rests on: the LoRA paper by Hu et al. (arXiv 2106.09685); Hinton, Vinyals and Dean on distillation (1503.02531); Jacob et al. on integer-only inference (1712.05877); Dettmers et al. on LLM.int8() (2208.07339), on 8-bit optimizers with block-wise quantization (2110.02861) and on QLoRA, which reports a 65B model fine-tuned on a single 48 GB GPU (2305.14314); Goodfellow et al. on forgetting (1312.6211); Kirkpatrick et al. on elastic weight consolidation (1612.00796); Rolnick et al. on experience replay (1811.11682); and the Wikipedia article on singular value decomposition. The book leaves out how to choose the rank, adapters and other ways to fine-tune, and distillation at the scale of language models. The matrix, the weights, the teacher and the small network are all toys made for the pictures, so their numbers show how the ideas work, not how any real model behaves.

**Main sources:** [Introduction](https://arxiv.org/abs/2106.09685) · [Compact SVD](https://en.wikipedia.org/wiki/Singular_value_decomposition) · [Table 2.1](https://arxiv.org/abs/2005.14165) · [Abstract](https://arxiv.org/abs/2305.14314) · [Section 2](https://arxiv.org/abs/1503.02531) · [Section 4](https://arxiv.org/abs/1712.05877)
