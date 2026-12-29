# Training

Training a neural network is one small move repeated millions of times: measure which way the loss falls, and step that way. Almost everything people tune is about that step: how big it is, how noisy the measurement is, and what the finished model gets wrong.

This book follows four of those dials, each with a small example you can see: the shape of the loss valley, the learning-rate schedule, the batch size, and the two kinds of error. The question to carry through it is why you can't pick one setting for each and be done. Every dial trades something away.

### A stretched valley makes one step size fit badly

Picture the loss as a bowl. If it is stretched, steep one way and gentle the other, a single learning rate has to serve both. The ratio of the two curvatures is the condition number. In our example bowl it is 25.

{% viz scene="books/explained-training/chapter-1" section="chapter-1" cue="0" from="0.000" to="140.778" title="Ill-Conditioning" %}
{% endviz %}

On a bowl like this, plain gradient descent is stable only while the learning rate stays below 2 divided by the steepest curvature, here 2/25 = 0.08. The best shared rate is 2/(λ1 + λn), about 0.077. Momentum with the classical settings, α = (2/(√λ1 + √λn))² and β = ((√λn − √λ1)/(√λn + √λ1))², shrinks the effective gap from κ to √κ, from 25 to 5. Adam is different: it scales each step by the size of recent gradients, not by curvature, so it does not make the bowl round. Wilson and colleagues found adaptive methods can generalize worse than non-adaptive ones.

### A schedule lets the step size change

A schedule is the learning rate as a function of the step. A constant high rate travels fast but never settles. A constant low rate settles but takes a long time.

{% viz scene="books/explained-training/chapter-2" section="chapter-2" cue="0" from="0.000" to="138.161" title="Learning-Rate Schedules" %}
{% endviz %}

With a fixed step size, the expected gap to the best loss shrinks quickly at first and then stops at a floor that is proportional to the rate (Theorem 4.6 in Bottou, Curtis and Nocedal). Cosine annealing decays the rate along half a cosine wave. Like other schedules it has to be defined in advance, so it needs to know how long the run will be. In our example, averaged over 8 runs, the final loss was 0.063 for the high rate, 0.011 for the low one, and 0.0046 for the cosine. Warmup is the other half. Goyal and colleagues warmed up for the first 5 epochs when training ImageNet at batch sizes up to 8k, after a constant low rate proved not enough, so they ramped up gradually. Our 25-step ramp is just a small example.

### Batch size sets the noise, and the bill

A minibatch gradient is the average of a few per-example gradients. It is right on average but noisy. Bigger batches are less noisy, but each step reads more examples.

{% viz scene="books/explained-training/chapter-3" section="chapter-3" cue="0" from="0.000" to="144.413" title="Batch Size and Noise" %}
{% endviz %}

The spread of the batch gradient falls as one over the square root of the batch size. In our example, 400 batches each gave a spread of 2.72 for batch 1, 0.93 for batch 8 and 0.34 for batch 64. Counted in examples read instead of steps, the small batches win, and McCandlish and colleagues' Figure 6 says the same: small batch training is more compute-efficient, large-batch training needs fewer steps. Big runs still use big batches because, as Bottou and colleagues note, sizeable minibatches are often the only way to fully use a GPU. The turning point, the critical batch size, was roughly 64 early in their SVHN run and increased later in training.

### Error has two habits

Fit a very flexible curve to twelve noisy points and it threads them. Draw twelve new points and it changes completely. A stiff curve barely changes, but misses the bends of the truth.

{% viz scene="books/explained-training/chapter-4" section="chapter-4" cue="0" from="0.000" to="144.390" title="Bias and Variance" %}
{% endviz %}

For squared loss, expected error splits into squared bias, variance and noise. At one input in our example, the stiff parabola had bias² 0.0481, variance 0.0028 and noise 0.0169, adding to 0.0678. The flexible degree-9 fit had 0.0007, 0.0116 and 0.0169, adding to 0.0293. This is the classical trade-off. Belkin and colleagues show it is not the whole story: past the point where a model fits its training data exactly, increasing capacity can lead to decreasing risk, so very large models can beat the old best point.

### Where this comes from

This rests on Ruder's survey of gradient descent algorithms, Bottou, Curtis and Nocedal's optimization review, the Distill article on momentum, Loshchilov and Hutter on cosine schedules, Goyal and colleagues on large-minibatch training, McCandlish and colleagues on large-batch training, Wilson and colleagues on adaptive methods, Belkin and colleagues on double descent, and Domingos on bias-variance decomposition. The book leaves out second-order methods, weight decay, and anything about real networks, which are not bowls. Every picture here is a small example drawn from made-up data, not a benchmark.

**Main sources:** [Choosing a step-size](https://distill.pub/2017/momentum/) · [Section 1](https://arxiv.org/abs/1609.04747) · [Abstract](https://arxiv.org/abs/1705.08292) · [Section 3](https://arxiv.org/abs/1608.03983) · [Section 4.4](https://arxiv.org/abs/1606.04838) · [Section 2.2](https://arxiv.org/abs/1706.02677)
