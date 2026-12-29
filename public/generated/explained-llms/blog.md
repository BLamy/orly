# Language Models

A language model is trained to do one small thing: look at some text and guess what comes next. Everything people notice about it, from writing code to following instructions, is built on that guess. This article follows the same five steps as the animation: how text is cut into pieces, why guessing the next piece is a kind of compression, how the guessing improves in a predictable way as you spend more, how a trained model can pick up a new task from a few examples, and how people's choices turn a text guesser into something more helpful.

The numbers below come from the papers named at the end. Where the animation uses a made-up example, such as the cat-and-bat sentence or the eight answers, it says so, and this article does too.

### 1. Cutting text into tokens

Most language models do not read letters, and they do not read whole words either. Their text is first cut into tokens. Characters give a tiny vocabulary but very long sequences. Whole words give short sequences but a huge vocabulary that still fails on a word it has never seen.

{% viz scene="books/explained-llms/chapter-1" section="chapter-1" cue="0" from="0.000" to="130.442" title="Tokenization: Byte Pair Encoding" %}
{% endviz %}

Byte pair encoding is the compromise. It is a data-compression trick: find the most frequent pair of adjacent symbols and replace it with one new symbol, then repeat. On the sentence in the animation, 'the cat sat on the mat and the bat sat on the cat', a-t occurs six times, so it is merged first, and 49 characters become 13 tokens after 11 merges. The cost is that the merges are only as good as the text they were counted on. A byte-level vocabulary, as in GPT-2, starts from the 256 possible byte values, so any text can be encoded, even a word the model has never seen. Not every model tokenizes: ByT5 feeds in raw bytes and pays for it with longer sequences.

### 2. Predicting the next token is compressing

Training such a model means giving it the text so far and asking for the next token. This is the pretraining step, and later steps build on it. A good guesser is also a good compressor, because a likely next piece needs few bits to write down.

{% viz scene="books/explained-llms/chapter-2" section="chapter-2" cue="0" from="0.000" to="131.744" title="Next-Token Prediction as Compression" %}
{% endviz %}

The cost of a correct guess is minus the base-two logarithm of the probability it gave. In the example, a model that only counts which character follows which gives the letter e a probability of 37/73 = 0.51 after an h, which costs −log₂ 0.51 = 0.98 bits. It gives the b of 'brown' about 0.02, which costs about 5.6 bits. Across the 25 guesses it pays 2.3 bits per character, against 4.8 (log₂ 28) for a blind guess. That figure flatters the model, because the test sentence is close to its training text. The paper 'Language Modeling Is Compression' makes the general point: compressing optimally is equivalent to predicting optimally.

### 3. What happens when you spend more

How much does the guessing improve with more compute, data and parameters? Plotted the ordinary way, the curve of loss against compute bends into what looks like a wall.

{% viz scene="books/explained-llms/chapter-3" section="chapter-3" cue="0" from="0.000" to="124.666" title="Scaling Laws" %}
{% endviz %}

On logarithmic axes the same curve is a straight line, which means a power law. Kaplan and coworkers (2020) fit the loss as (3.1×10⁸ / C)^0.050, with compute C in petaflop/s-days, over more than six orders of magnitude. The exponent is small, but each tenfold increase in compute multiplies the loss by 10^−0.05, about 0.89, so the loss falls by the same fraction each time, about 11 percent, and the absolute gain gets smaller. The line has limits. The paper says performance must flatten out eventually, and that once data is the bottleneck the loss scales as compute to the power −0.03, which meets the main line at about 10⁴ petaflop/s-days and a loss near 1.7 nats per token. The authors expect their laws to break down at or before that point.

### 4. Learning from the prompt

A trained model can be given a few examples in its prompt and carry out the task with its weights unchanged. GPT-3 was shown up to 32 examples per task this way, with no gradient updates.

{% viz scene="books/explained-llms/chapter-4" section="chapter-4" cue="0" from="0.000" to="122.590" title="In-Context Learning" %}
{% endviz %}

The animation uses a made-up task, y = 2x + 1, and an ordinary least-squares line, to show how a prediction improves as examples arrive: off by 6 with one example, 0.4 with five. A study by Akyürek and colleagues found that, on linear regression, transformers with enough layers and hidden size behave like ordinary least squares, and that a transformer can implement a gradient-descent step. It also warns that trained on real data, in-context learners might implement other algorithms, and that with noisy data a learner cannot be certain at any number of examples. So it does not work the same for every task or model size.

### 5. Learning from human feedback

A model trained only to predict text can produce rude, wrong or useless text. Writing down a formula for 'good' is hard, so labelers are asked which of several answers they prefer.

{% viz scene="books/explained-llms/chapter-5" section="chapter-5" cue="0" from="0.000" to="143.859" title="RLHF: Learning from Human Feedback" %}
{% endviz %}

Labelers also gave each answer a 1-to-7 score, but the reward model learns from the rankings only. InstructGPT used three steps: supervised fine-tuning, training a reward model on the rankings, and reinforcement learning against that reward model with PPO. The reward model scores a pair by the sigmoid of the difference between the scores. Real reward models agreed with held-out labelers 69.6 percent of the time, and labelers agreed with each other about 72.6 percent, so the judge is noisy. The toy in the animation reaches far higher accuracy because it has clean, made-up preferences. Pushed too far, the policy games its proxy: Gao and colleagues found the true score first rises and later falls. InstructGPT's RL step also lowered scores on several public NLP datasets, and mixing in pretraining updates (PPO-ptx) reduced that drop.

### Where this comes from

This rests on: Sennrich et al., 'Neural Machine Translation of Rare Words with Subword Units' (byte pair encoding); the GPT-2 paper, 'Language Models are Unsupervised Multitask Learners' (byte-level BPE); Xue et al., ByT5; Jurafsky and Martin, 'Speech and Language Processing', chapter 3 (n-gram models, smoothing); Delétang et al., 'Language Modeling Is Compression'; Kaplan et al., 'Scaling Laws for Neural Language Models'; Brown et al., 'Language Models are Few-Shot Learners'; Akyürek et al., 'What learning algorithm is in-context learning?'; Ouyang et al., the InstructGPT paper; and Gao et al., on scaling laws for reward model overoptimization. The book leaves out how the network itself works inside, what any of these models cost to train, and other ways to align a model than the one shown.

**Main sources:** [ByT5 experiments](https://arxiv.org/abs/2105.13626) · [discussion of unknown symbols at test time](https://arxiv.org/abs/1508.07909) · [input representation](https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf#page=4) · [figure 2](https://arxiv.org/abs/2203.02155) · [section 1](https://arxiv.org/abs/2001.08361) · [section 2](https://arxiv.org/abs/2309.10668)
