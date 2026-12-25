# Notes Between Tokens

**Paper:** [Recurloop Transformer: Superposition Across Depth and Tokens](https://arxiv.org/abs/2612.03907) by Wenjun Feng, Yifei Shen, Hao Liu and 7 others · [Hugging Face](https://huggingface.co/papers/2612.03907), paper of the day for December 4, 2026 · [code](https://github.com/zgcagi/Recurloop)

A looped language model runs the same block of itself several times on every token. That buys deeper thinking without a bigger model, but once the next word is chosen, all of that thinking is thrown away. The Recurloop paper, from a group at ZGCAGI, passes it along as a note to the next token. The catch, and the most interesting part of the paper, is that in its small 113M test the two earlier ways of passing the note made the model slightly worse. What fixes it is keeping one clean copy of the token.

### Thinking that gets thrown away

A looped model runs one shared stack of layers eight times on each token, picks the next word, and forgets what it worked out. Two earlier designs, called Recycler and Full-bandwidth, hand that finished state to the next token, one by adding it and one by multiplying it in after a filter set by the token.

{% viz scene="books/notes-between-tokens/chapter-1" section="chapter-1" cue="0" from="0.000" to="100.905" title="Thinking That Gets Thrown Away" %}
{% endviz %}

The authors attached each of them to a 113M-parameter looped model and gave every model the same arithmetic budget (FLOPs, the count of additions and multiplications). Both trailed the looped model with no note at every loss checkpoint and ended behind it: loss 2.102 and 2.118 against 2.098, and worse on a question-answering score too (1.338 and 1.370 against 1.321 bits per byte, where lower is better). The paper ran each of these ablations once (single-seed 113M runs), so treat the gaps, 0.004 and 0.020, as small.

### Run it twice

Training can't pass notes strictly one token at a time without losing the parallelism that makes it fast. So it reads each sentence twice, usually. The first read has no notes, and the second gives each token the finished state of the token before it.

{% viz scene="books/notes-between-tokens/chapter-2" section="chapter-2" cue="0" from="0.000" to="90.162" title="Run It Twice" %}
{% endviz %}

The note is filtered by a gate set by the current token, resized to the token's own scale, and mixed in at three tenths. In the released code that is one line: the token plus 0.3 times the gated, rescaled note. Two reads is the main setting, which the paper calls one-hop feedback.

### Two copies of every token

To see why single-stream versions fail, the authors trained linear probes on a 113M model's internal state to read back the token and the note. Adding the note onto the token scored 58.8, multiplying scored 48.5, and the final two-copy design (Recurloop) scored 82.8 on the token and 56.4 on the note. These are R-squared scores, the share of variation the probe recovers, not the percent of tokens guessed right. They describe that one model, and the paper's design ablations are single-seed runs.

{% viz scene="books/notes-between-tokens/chapter-3" section="chapter-3" cue="0" from="0.000" to="110.046" title="Two Copies of Every Token" %}
{% endviz %}

In the final design the clean copy is the token alone and the note copy is the token plus 0.3 times the note. The note read-back of 56.4 is the highest of the designs compared (equal split 49.3, note alone on the second copy 45.3, the additive design 5.7 points lower); the note-alone design reads the token better, at 89.4. The authors also checked the popular explanation, that the clean copy helps gradients flow. The clean-copy design carries about twice the two-hop gradient of the equal split (3.69% against 1.88%), but the multiplicative design had the largest (4.80%) and still the worst loss. Their reading is that what matters is how cleanly the token and the note go in.

### What it buys, and what it costs

At 1.3 billion parameters, with the same arithmetic budget, Recurloop and the looped model tie on loss at 1.30. On grade-school math Recurloop scores 73.24 against 59.67 (GSM8K, 1,319 problems), and on changed boxes in an object-tracking test (5,012 box queries) it gets 24.1 against 4.9. Back on the small test from the first chapter, with the same budget, Recurloop's loss is 2.080 against 2.098 for the looped model, while both earlier designs finish behind it. In a separate single-pass test at the smallest size, with no repeated data, it reaches the looped model's final loss with half the arithmetic.

{% viz scene="books/notes-between-tokens/chapter-4" section="chapter-4" cue="0" from="0.000" to="115.663" title="Same Compute, More Reasoning" %}
{% endviz %}

The costs are real. Training throughput at 1.3B is 8.2 thousand tokens a second against 24.0 thousand for looped, though at 400M it reached equal loss in 0.54 of the time (1.85 times faster), a figure worked out from its FLOPs and measured utilization, not a timed race. Decoding with the best accuracy keeps twice the stored memory of earlier tokens, and the comparison with public models such as Qwen3.5-2B-Base mixes in different training data, so it measures whole systems and not the architecture alone.

### Where this comes from

The paper is "Recurloop Transformer: Superposition Across Depth and Tokens" by Wenjun Feng, Yifei Shen, Hao Liu, Jinbo Sun, Haoxiang Guan, Guang Liang, Xiaoqian Cheng, Zhouchen Lin, Bin Shao and Jiyan He (arXiv 2612.03907). The authors release four models from 113M to 1.3B parameters, the training data and the code at github.com/zgcagi/Recurloop. What is still open: whether the gain holds past 1.3 billion parameters, whether more than two streams help (a four-stream test looked slightly better and was left as future work), and how to cut the extra decoding memory without giving back the accuracy.
