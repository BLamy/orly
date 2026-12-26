# Sequence Models

Before transformers, most language and speech models read their input one step at a time. A recurrent network keeps one running summary, the hidden state, and folds each new word or sound into it. That design has an old problem. Learning has to send blame backward through every step, and over many steps the blame fades.

This piece follows one question: how can a network remember something from far back? The answer has three parts. A memory that is added to instead of multiplied. A way to look straight back across a sentence. And, for speech, a way to add up every alignment before choosing one. Unless a paper is named, the numbers come from tiny runs made for this book, not from trained models.

### Why the blame fades

Take a small recurrent net with twenty steps. Each step squashes its memory and the next input through a tanh. To learn, you ask how much step one was to blame for a mistake at step twenty.

{% viz scene="books/explained-sequence-models/chapter-1" section="chapter-1" cue="0" from="0.000" to="121.764" title="The Vanishing Gradient" %}
{% endviz %}

The answer is a product of twenty factors, which the papers call Jacobians. In this example each factor is the recurrent weight, 0.9, times the tanh slope, 1 − h². That slope is 1 only when the state is exactly zero, so one step back keeps at most 90 percent. Twenty steps back, this run keeps 0.0082, under one percent. With the weight at 1.6, the tanh saturates, its slope collapses, and the run keeps about 2.6 × 10⁻⁹. Without the tanh, the product is the weight to the power of the steps: 0.9²⁰ is 0.12 and 1.1²⁰ is 6.7. Pascanu and colleagues propose gradient norm clipping for the exploding side: when the gradient passes a threshold, rescale it. Vanishing is the side that blocks learning.

### A belt with two doors

The classic test is a clue followed by noise. A signed clue arrives at step one, sixteen noise steps follow, and then the net must recall the clue.

{% viz scene="books/explained-sequence-models/chapter-2" section="chapter-2" cue="0" from="0.000" to="108.352" title="LSTM Gates" %}
{% endviz %}

A long short-term memory cell, or LSTM, keeps a cell state that runs straight through. A forget gate multiplies it by a number near one, and an input gate decides what to write. Here the forget gate is 0.9975, about 99.8 percent. The input gate is near 0.0025 for noise and near 0.9975 for the clue. These weights are set by hand to look like a trained cell. The memory reads 0.9925 after the clue and 0.954 after sixteen noise steps. A plain tanh net given the same input ends at −0.096. Hochreiter and Schmidhuber's 1997 abstract says LSTM can bridge time lags above 1000 steps. The forget gate came later, in the 2000 paper by Gers, Schmidhuber and Cummins, as a way for the cell to reset itself.

### Skipping the chain

Take the sentence "The keys that I left on the kitchen table yesterday were lost." To choose "were", a model has to remember the plural "keys", nine words back, past a singular word, "table".

{% viz scene="books/explained-sequence-models/chapter-3" section="chapter-3" cue="0" from="0.000" to="102.779" title="Why Attention Won" %}
{% endviz %}

Researchers call a nearby noun like that an agreement attractor. A recurrent net has to relay the keys through nine hand-offs. If each hand-off keeps 90 percent, which is this book's assumption, 39 percent arrives. After fifty words it is 0.5 percent. Self-attention connects all positions directly. Table 1 of the Transformer paper lists the maximum path length as O(n) for a recurrent layer and O(1) for self-attention, and the sequential operations the same way. How much signal crosses that path depends on a learned weight, because the output is a weighted sum of values. Attention has a cost: a layer takes O(n²·d) work against O(n·d²) for recurrence, so it is cheaper when the sequence is shorter than the representation size.

### Adding up every alignment

Speech has more audio frames than letters, and nobody marks which frame belongs to which letter. Connectionist temporal classification, or CTC, adds a blank symbol that means nothing is said here.

{% viz scene="books/explained-sequence-models/chapter-4" section="chapter-4" cue="0" from="0.000" to="110.226" title="CTC and Beam Search" %}
{% endviz %}

In the book's six-frame example the blank is the biggest dot in every frame, so greedy decoding reads silence, with probability 0.0072. But repeats merge and blanks vanish, so many of the 729 alignments, three symbols over six frames, spell the same transcript. Adding them up gives A B a probability of 0.1276, about 18 times more. Exact summation does not scale, so decoders use prefix beam search: keep the best few prefixes and add the alignments that merge. With a beam of three, A passes silence after frame two. A B takes the lead at frame five, at about 0.148 against 0.101. At frame six the beam holds 0.110 for A B, below the exact 0.128, because pruning drops some alignments.

### Where this comes from

This rests on Bengio and colleagues, 1994, for the clue-and-noise task and the vanishing gradient; Pascanu and colleagues on the difficulty of training recurrent networks; Hochreiter and Schmidhuber, 1997, and Gers, Schmidhuber and Cummins, 2000, for the LSTM and its forget gate; Vaswani and colleagues, 2017, "Attention Is All You Need"; a study of LSTMs on syntax-sensitive dependencies (arXiv 1611.01368); Graves and colleagues, 2006, for CTC; and the Distill article "Sequence Modeling with CTC". The book leaves out how attention computes its weights, which the transformers book covers, other gated designs, and how a CTC model is trained. Its numbers are from toy examples, so treat them as illustrations of the mechanism, not as measurements of real models.

**Main sources:** [Introduction](https://arxiv.org/abs/1706.03762) · [Section 2.1](https://arxiv.org/abs/1211.5063) · [Bengio et al. 1994](https://www.dlsi.ua.es/~mlf/nnafmc/papers/bengio94learning.pdf) · [Hochreiter and Schmidhuber 1997](https://pubmed.ncbi.nlm.nih.gov/9377276/) · [Gers](https://sonar.ch/global/documents/133388) · [Agreement attractors](https://arxiv.org/abs/1611.01368)
