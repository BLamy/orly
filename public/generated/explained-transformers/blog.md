# Transformers

A language model ends every step by choosing one word. This book follows that choice backwards through five ideas: how a word becomes numbers, how word order is added, how several attention heads read one sentence at once, how layers edit a single running state, and how a list of scores becomes a pick.

The examples are small and made up, so you can see every number. Where a real model or a real paper behaves differently, this article says so.

### Words become directions

A model never reads letters. Text is cut into tokens, which are words or pieces of words, and each token is looked up as a vector: a list of numbers. The book's toy has sixteen words, each built by hand from four features: gender, royalty, size and edibility.

{% viz scene="books/explained-transformers/chapter-1" section="chapter-1" cue="0" from="0.000" to="111.049" title="Embeddings" %}
{% endviz %}

Closeness is measured with the cosine of the angle between two vectors. In the toy, cat and dog score about 0.6, and cat and apple about 0.24. The famous arithmetic comes from the word-vector papers: take the vector for king, subtract man, add woman, and the nearest word is queen. It does not always work. The original paper notes that, scored by exact match, the examples in its Table 8 would reach only about 60 percent. Its model had 300 dimensions and was trained on 783 million words, and nobody names those axes. The Transformer paper learns its own embeddings, 512 numbers per token in its base model, and says its inputs are word-piece and byte-pair tokens.

### Order is added, not built in

Attention compares every word with every other word, and nothing in that comparison knows which came first. Shuffle a sentence and the scores do not change. So each position gets a fingerprint vector that is added to the word's embedding.

{% viz scene="books/explained-transformers/chapter-2" section="chapter-2" cue="0" from="0.000" to="104.427" title="Positional Encoding" %}
{% endviz %}

The paper builds the fingerprint from sines and cosines: PE(pos, 2i) = sin(pos / 10000^(2i/d_model)) and PE(pos, 2i+1) = cos of the same angle. The wavelengths form a geometric progression from 2π to 10000·2π. The authors chose it because they hypothesized it would let the model learn to attend by relative position. It is a hypothesis, not a guarantee: in the book's 24-column table, the similarity between two rows is about 0.74 at three steps apart and still about 0.74 at twelve, so the model has to learn to read distance from it. The paper also tried learned position embeddings and found the two versions produced nearly identical results. Sinusoids extrapolate poorly to text longer than training; the ALiBi paper reports very weak extrapolation and instead subtracts a penalty proportional to the distance between a word and the one it looks at.

### Many heads, one stream

One attention head makes one pattern of weights. A word has several kinds of relations to the others, so the transformer runs several heads side by side, each with its own smaller queries and keys, then joins their answers.

{% viz scene="books/explained-transformers/chapter-3" section="chapter-3" cue="0" from="0.000" to="140.456" title="Multi-Head Attention" %}
{% endviz %}

The paper's base model uses 8 heads, and its ablation table lists a single head at 24.9 BLEU against 25.8 for eight. Real heads do specialize: one study of BERT found heads that attend heavily to the next or previous token. The book's three heads are built by hand to show the idea, not taken from a model. The answers are concatenated and projected once more. The cost shows up when writing text: each head's keys and values are kept and read again at every step. Multi-query attention shares one set; grouped-query attention shares one per group of heads and reaches quality close to multi-head attention.

### One stream, many editors

A deep stack that replaces its state at every layer can lose what it started with. A transformer adds a small edit instead. The running vector, one per token, is called the residual stream.

{% viz scene="books/explained-transformers/chapter-4" section="chapter-4" cue="0" from="0.000" to="131.087" title="The Residual Stream" %}
{% endviz %}

The idea comes from residual networks. Their authors found that adding layers to a plain network could raise training error, and that shortcuts which add the input back introduce neither extra parameters nor computation complexity. The 2017 transformer stacks six identical layers; GPT-2 XL in nanoGPT has 48 layers, 25 heads and 1600 dimensions. In the circuits framework, attention heads move information from one token's stream to another's, and the feed-forward layer is applied to each position separately. The stream is a communication channel the layers share. The book's replace-versus-add demo is a toy, and in it the strength of the vector rises, from about 1.6 to about 2.4, when edits are added.

### Scores, a dial and a choice

The model ends with a score for every word it could say next. Softmax turns the scores into probabilities, and temperature divides the scores first: cold sharpens the choice, hot flattens it.

{% viz scene="books/explained-transformers/chapter-5" section="chapter-5" cue="0" from="0.000" to="136.648" title="Sampling" %}
{% endviz %}

In nanoGPT the last step is a linear layer from the embedding size to the vocabulary size; its output, the logits, is divided by the temperature, optionally cut to the top k with the rest set to minus infinity, passed through softmax, and a word is drawn with a multinomial sample. In the made-up scores, mat holds nearly all the probability at temperature 0.2 and about 21 percent at temperature 3, where the moon gets about 3 percent. Keeping the top three words lifts mat from 59.3 to 74.8 percent. The research behind it says always taking the likeliest text leads to degeneration, and that lowering the temperature improves quality at the cost of diversity. A fixed k is wrong when the model is unsure or sure; nucleus sampling keeps the fewest top words whose probabilities reach a set total.

### Where this comes from

This rests on Vaswani et al., Attention Is All You Need; Mikolov et al., Efficient Estimation of Word Representations in Vector Space; He et al., Deep Residual Learning for Image Recognition; Ainslie et al. on grouped-query attention; Press et al. on ALiBi; Clark et al., What Does BERT Look At; Holtzman et al., The Curious Case of Neural Text Degeneration; the Anthropic transformer circuits framework; and Karpathy's nanoGPT code. The book leaves out training, layer normalization, masking, the encoder and decoder split, and what the feed-forward layers compute. Its numbers for words, heads and scores are its own toy examples, not measurements.

**Main sources:** [Section 3.2.2](https://arxiv.org/abs/1706.03762) · [Table 8 caption](https://arxiv.org/abs/1301.3781) · [Attention to previous and next token](https://arxiv.org/abs/1906.04341) · [Introduction](https://arxiv.org/abs/2305.13245) · [karpathy/nanoGPT](https://github.com/karpathy/nanoGPT/tree/3adf61e154c3fe3fca428ad6bc3818b27a3b8291) · [Section 3.1](https://arxiv.org/abs/1512.03385)
