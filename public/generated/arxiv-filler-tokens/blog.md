# Reading Between the Dots

Ask a language model a two-step question, and put a row of dots before its answer instead of letting it write out its reasoning. You might expect nothing to change. For some models and tasks, accuracy goes up. On one set of arithmetic questions DeepSeek V3 went from 54% to 72% correct. On small systems of equations it went from 31% to 61%.

The dots say nothing, so where does the work happen? The paper “Reading Between the Dots” argues it happens in the model's hidden states at the dot positions, and that on open models you can read it back out. This article follows the video: a toy, two tests, and the real results at their honest size.

### Do the dots do work?

The prompt is a question, then filler, then “Answer:”. In the main experiments the experimenters put the filler there; the model doesn't write it. If the dots were inert, accuracy would not move.

{% viz scene="books/arxiv-filler-tokens/chapter-1" section="chapter-1" cue="0" from="0.000" to="84.149" title="The question: do the dots do work?" %}
{% endviz %}

One task is 1-fact addition: “What is the age at which Mozart died plus 93?” DeepSeek V3 climbs from 54% to about 72% with 100 to 500 filler tokens. On the system of equations it climbs from 31.1% to 61.0%. Dots, counting and alphabet filler help about equally; scrambled sequences do about 10% worse.

It isn't universal. DeepSeek's gain on two-fact addition is small, 21.1% to 24.1% with 50 dots. Qwen 3 480B gains a little on letter position but not on addition. Filler placed before the question does nothing.

### A toy where the answer is known

Before probing a huge model, build a small one where you know what a correct reading looks like: two operands, three dots and a question. It is the book's own example, with made-up numbers.

{% viz scene="books/arxiv-filler-tokens/chapter-2" section="chapter-2" cue="0" from="0.000" to="92.323" title="Build the machine, then probe it" %}
{% endviz %}

In layer one the first dot copies 7 from operand A and the second copies 6 from B. In layer two the question splits its attention evenly across those dots and adds what they hold, giving 13. The instrument is the logit lens: pass a hidden state through the model's final normalization and unembedding to get a distribution over tokens. The toy uses a simpler linear readout of the same idea.

### Relay or scenery?

Two models can both answer 13, and only one may compute through the dots. Attention, the lens, and two interventions tell them apart.

{% viz scene="books/arxiv-filler-tokens/chapter-3" section="chapter-3" cue="0" from="0.000" to="113.329" title="Relay or scenery?" %}
{% endviz %}

In DeepSeek V3, attention from the answer position to the question peaks at 15.8% at layer 40. With filler it falls to 3–4%, and the filler positions take over: a relay from question to filler to answer.

The causal test is a KV-cache transplant. On 500 pairs of 1-fact examples, copying the donor's saved states at only the filler positions into the target moved the donor's answer from rank 96 to rank 11 with 100 dots. It gave the donor's answer outright 13% of the time.

### The findings, at their honest size

The pipeline saves the hidden states at every layer and dot, reads them through the lens, adds the scores across positions, and gives the top 50 tokens to a language model that names the likely intermediate.

{% viz scene="books/arxiv-filler-tokens/chapter-4" section="chapter-4" cue="0" from="0.000" to="112.396" title="The findings, at their honest size" %}
{% endviz %}

With the best LLM judge the hidden value is recovered 82–94% of the time across both models and all four tasks, on correct answers. Without a judge it is among the top 2 tokens 35–85% of the time. For two-fact addition on DeepSeek that is 35.2% without a judge and 82.3% with Sonnet.

The judge selects from the list rather than inventing: with the true addends swapped for random integers, it falls to 39.2% and 28.2%. In wrong answers the sum is often absent while both facts are present. The runs used 3 to 4 H200 GPUs, about a terabyte of cached hidden states, and around ten thousand judge calls per task.

### You can't verify what you can't see

Compare two routes to 76 for “the atomic number of silicon plus 62”: write that silicon is 14 and add 62, or emit dots and answer. The first can be audited by reading it.

{% viz scene="books/arxiv-filler-tokens/chapter-5" section="chapter-5" cue="0" from="0.000" to="93.772" title="You can't verify what you can't see" %}
{% endviz %}

The claim is limited. The tasks have a discrete, nameable middle value and are not adversarial. The lens reads only what projects onto vocabulary tokens, so computation in attention patterns is invisible to it. Whether it reaches harder intermediates, or a model trained to hide its work, is open. It needs full hidden states, so it cannot be tested on closed models such as Claude, Gemini or GPT. The authors conclude that the gap is at least partially closable by reading the residual stream.

### Where this comes from

This rests on the paper “Reading Between the Dots: Decoding Hidden Computation across Filler Tokens” (arXiv 2607.03502), the LessWrong write-up of the logit lens, and Wikipedia for silicon's atomic number. The paper's numbers are reported here, not re-run, and its authors tested their own pipeline on two open models. The book leaves out which attention heads form the relay and the Kimi K2.5 results.

**Main sources:** [Section 8](https://arxiv.org/abs/2607.03502) · [overview](https://www.lesswrong.com/posts/AcKRB8wDpdaN6v6ru/interpreting-gpt-the-logit-lens) · [Silicon](https://en.wikipedia.org/wiki/Silicon)
