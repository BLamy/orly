# Synthetic Data

Large language models learn from text, and the supply of good text written by people is finite. The obvious fix is to let a model write its own training data: generate, train on it, generate again. This book asks when that works and when it quietly falls apart.

The short answer: a model that only copies itself loses its rare cases lap by lap, and a check that touches reality can stop that. A toy small enough to follow in your head makes the point.

### Training on yourself

Take the smallest model that can generate: a bell curve fitted to data. The true world is a curve centered at zero with spread one. To generate, you draw samples from the fit. To retrain, you fit a new curve to those samples. Model, generate, dataset, retrain: that is the ring.

{% viz scene="books/explained-synthetic-data/chapter-1" section="chapter-1" cue="0" from="0.000" to="108.365" title="Training on Yourself" %}
{% endviz %}

In the toy, fifty draws gave none beyond two spreads from the center. About 95% of a normal curve lies within two standard deviations, so that is not strange. The refit came out with spread 0.89 and center 0.18, from one run. Nothing is broken: fitting a normal curve to its own samples and trusting them gives a biased variance estimate, as “The Curse of Recursion” explains. Not every pipeline is a closed ring, though. Phi-1 was trained on text generated once by a separate, stronger model (GPT-3.5), plus filtered web text.

### Model collapse

Run the same ring thirty times, fifty samples per generation, never showing the model real data again. The spread falls from 1.00 to 0.73 at generation five, 0.54 at ten, and 0.24 at thirty, while the center wanders to +0.46.

{% viz scene="books/explained-synthetic-data/chapter-2" section="chapter-2" cue="0" from="0.000" to="103.713" title="Model Collapse" %}
{% endviz %}

Why does the center wander? The paper describes each generation as a new step in a random walk of the model’s parameters. It calls the effect model collapse, says it starts with the tails disappearing, and says it happens even under almost ideal conditions with no function estimation error. In the toy the tails thin but never reach zero, because a fitted normal curve always has some. This is one seed, so read 0.24 as an example, not a law.

### What filtering saves

Now add one part between generate and retrain: a filter that lets a sample into the training set only if a check anchored in reality accepts it. Then rerun the same thirty generations.

{% viz scene="books/explained-synthetic-data/chapter-3" section="chapter-3" cue="0" from="0.000" to="112.779" title="What Filtering Saves" %}
{% endviz %}

The toy’s filter is a form of rejection sampling: draw from the model, then accept a draw with a probability that compares the true density to the model’s. After thirty generations the unfiltered spread was 0.24. The filtered spread was 0.96, with the center at 0.13, after dipping to 0.68. That is one seed, and with fifty samples the fit jumps around, as the paper’s figure caption notes. The catch: the toy’s filter reads the true density, which a real pipeline never has. Real verifiers check answers or run tests.

### Curriculum and bootstrapping

Three hundred made-up problems, each with a chance that one attempt succeeds. Start at 36.6% accuracy. Each round, make four attempts per problem, keep the verified successes and train on them. In round one, 68% of the problems produced at least one keeper.

{% viz scene="books/explained-synthetic-data/chapter-4" section="chapter-4" cue="0" from="0.000" to="116.503" title="Curriculum and Bootstrapping" %}
{% endviz %}

This is the shape of the self-taught reasoner method (STaR): sample a reasoning chain, keep it only if it reaches the correct answer, fine-tune on the keepers, repeat. In the toy, six rounds took accuracy from 36.6% to 82.7%, and 29 of 300 problems stayed under five percent throughout. The paper adds a step the toy leaves out, rationalization: for a failed problem, the model is given the correct answer as a hint. Without it, the paper says, the algorithm gets no training signal from failed examples. In its experiments STaR reached 72.5% on CommonsenseQA, against 73.0% for a fine-tuned model 30 times larger.

### The data wall

Training sets have grown fast: 0.3 trillion tokens for GPT-3 in 2020, 1.4 trillion for Chinchilla in 2022, 2 trillion for Llama 2 in 2023, about 15 trillion for Llama 3 in 2024. That is fifty times more in four years, on text that was predominantly written by people.

{% viz scene="books/explained-synthetic-data/chapter-5" section="chapter-5" cue="0" from="0.000" to="131.378" title="The Data Wall" %}
{% endviz %}

The paper “Will we run out of data?” puts the effective stock of public human text at about 300 trillion tokens (90% interval: 100 to 1000 trillion), growing 0 to 10% a year. It projects training sets reaching that size between 2026 and 2032, median 2028. The dashed trend in the book is our own fit through four points: an extrapolation, not a forecast. Synthetic data has shown much promise where outputs are easy to verify, such as mathematics, programming and games. That the bottleneck becomes the cost of verification is this book’s view, not a finding.

### Where this comes from

This rests on “The Curse of Recursion” (model collapse), the STaR paper (verified reasoning), Epoch AI’s “Will we run out of data?” (the 300 trillion token stock), the GPT-3, Chinchilla, Llama 2 and Llama 3 papers (training-set sizes), “Textbooks Are All You Need” (Phi-1), and Wikipedia on rejection sampling and the 68–95–99.7 rule. It leaves out that real models are not a single bell curve, that the toy’s filter reads the true density, that every toy number comes from one seed, and what happens when real and synthetic data are mixed.

**Main sources:** [Introduction](https://arxiv.org/abs/2305.17493) · [Lead section](https://en.wikipedia.org/wiki/68%E2%80%9395%E2%80%9399.7_rule) · [Introduction and algorithm](https://en.wikipedia.org/wiki/Rejection_sampling) · [Introduction](https://arxiv.org/abs/2203.14465) · [Table 2.1 caption](https://arxiv.org/abs/2005.14165) · [Introduction](https://arxiv.org/abs/2203.15556)
