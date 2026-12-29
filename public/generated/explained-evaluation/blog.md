# Evaluation

A model's score went up by a point. That sounds like progress, but a score is only a number, and a number can rise for reasons that have nothing to do with the model getting better. The test may have leaked into the training data. The model may have been pushed until it learned to please the test and not the goal. A gain of one point may be luck.

This book follows one question: how do you know a model is actually good? It takes five ways of being fooled, one per chapter, and ends with a simple habit. Treat every claim that a metric went up as something to be attacked, and believe it only if it survives.

### 1. Contamination: a perfect score on questions it has read

Start with twelve points on a wave. A curve with twelve free numbers can pass through all twelve exactly, so its training error is essentially zero. That is memorizing, and the curve wiggles wildly between the points.

{% viz scene="books/explained-evaluation/chapter-1" section="chapter-1" cue="0" from="0.000" to="122.086" title="Contamination" %}
{% endviz %}

The trouble starts when the test leaks. If six of the benchmark's questions were in the training set, the memorizer scores a perfect 0.000 on them and 3.74 on fresh questions. A four-knob model scores about 0.03 on both. A gap like that is a warning sign, not proof: a harder fresh set can also cause one, and the GPT-3 paper found its model relatively insensitive to the contamination it measured. Finding contamination is itself hard. GPT-3's authors flagged test examples that shared a 13-word run with the training data, said their check was extremely conservative and would produce some false positives, and called detection a new area without established best practices. For Winograd it flagged 45% of examples and saw a 2.6% drop on the clean subset.

### 2. Goodhart's law: climbing a proxy

What you care about is quality. What you can measure is a benchmark, a stand-in. Near the best model the two agree. Further out they do not.

{% viz scene="books/explained-evaluation/chapter-2" section="chapter-2" cue="0" from="0.000" to="119.037" title="Goodhart's Law" %}
{% endviz %}

In the book's toy example, 400 steps of climbing the benchmark pushed it to 2.7 while true quality, which peaked near step 100, fell to 0.003. Gao and co-authors saw the same shape with real reward models: the gold reward first rises and then falls as the proxy is optimized. In their experiments a penalty for drifting from the start acted like early stopping, and more training data for the proxy meant less overoptimization. They also note that the penalty did not give a measurably better result for the same amount of drift. Manheim and Garrabrant give names to several kinds of Goodhart effect.

### 3. Calibration: saying ninety percent and meaning seventy six

Accuracy counts how often a model is right. Calibration asks whether its stated confidence matches its record. A model trained to convergence on a tiny sample ends up with a cliff-shaped confidence curve.

{% viz scene="books/explained-evaluation/chapter-3" section="chapter-3" cue="0" from="0.000" to="111.637" title="Calibration" %}
{% endviz %}

Sort predictions into ten bins by claimed confidence and plot how often each bin was right: that is a reliability diagram. In the book's example the top bin claims about 99% and is right 76% of the time, and the expected calibration error, the weighted average gap across bins, is 0.239. Guo and co-authors describe the fix: temperature scaling divides the scores by one number T, chosen on held-out data, and does not change which answer wins. In the book's example the error falls to 0.041. Calibration measured on a test set does not usually carry over under dataset shift, and in Ovadia and co-authors' study ensembles and dropout did best.

### 4. Variance: better, or lucky?

A hundred questions give a noisy score. Two models of true skill 70% and 71% will often swap places.

{% viz scene="books/explained-evaluation/chapter-4" section="chapter-4" cue="0" from="0.000" to="105.958" title="Variance and Significance" %}
{% endviz %}

For a score p measured on n questions the standard error is √(p(1−p)/n): 4.6 points at p = 0.7 and n = 100, and 0.46 at n = 10,000. In the book's simulation, with each model on its own questions, the better model scores worse or equal in 47% of runs at 100 questions and about 7% at 10,000. Miller's error-bar paper adds two practical points. A 95% confidence interval is the estimate plus or minus 1.96 standard errors. And if both models answer the same questions, test the difference: it is usually tighter than two separate error bars, as long as the models' scores move together.

### 5. The expensive claim: a gauntlet

Saying it might be broken is cheap: at worst you look and it is fine. Saying the metric went up is expensive. So send it through three gates.

{% viz scene="books/explained-evaluation/chapter-5" section="chapter-5" cue="0" from="0.000" to="139.432" title="The Expensive Claim" %}
{% endviz %}

Gate one is luck: rerun the 100-question benchmark and the plus one reverses in about half the reruns. Gate two is provenance: where did the questions come from? Gate three is time: a benchmark that is optimized hard turns into a proxy, and GLUE saturated within a year. The Dynabench authors propose collecting data dynamically, with humans and models in the loop, so the test keeps moving. What the gauntlet asks is that the claim survive an evaluation that is trying to break it.

### Where this comes from

This rests on the GPT-3 paper (Brown and others) for contamination, Gao and others on reward-model overoptimization, Manheim and Garrabrant on Goodhart's law, Guo and others on calibration, Ovadia and others on calibration under dataset shift, Miller's paper on error bars for language-model evals, the Dynabench paper, and the Wikipedia pages on overfitting and polynomial interpolation. The examples with exact numbers, the polynomials, the climbing dot, the classifier and the 2,000 reruns, are the book's own small simulations, not measurements of any real model. The book leaves out much: how to design a good held-out test, other metrics, and how to pick a sample size in advance.

**Main sources:** [Overfitting](https://en.wikipedia.org/wiki/Overfitting) · [Polynomial interpolation](https://en.wikipedia.org/wiki/Polynomial_interpolation) · [Section 4.1](https://arxiv.org/abs/2005.14165) · [Discussion of the gold reward term](https://arxiv.org/abs/2210.10760) · [Varieties of Goodhart effects](https://arxiv.org/abs/1803.04585) · [Discussion](https://arxiv.org/abs/2104.14337)
