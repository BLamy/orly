# Neural Networks

A neural network is, at heart, a machine that starts out wrong and is only ever told how wrong. This book follows that idea through five small experiments, each one built from scratch so that every curve you see is a real output and nothing is faked. It begins with the oldest learning machine, a single straight line, and ends with the question that matters most in practice: will it work on data it has never seen?

The story is one thread. A line learns from its mistakes. Bends let many lines act like a curve. Training is a walk across a landscape. A model can learn too well. And a penalty, or a crowd, can keep it honest.

### 1. A line that learns by being wrong

Thirty-two points fall into two families. The simplest rule that separates them is a straight line, which is two weights and a bias. The sign of the weighted sum tells you which side a point is on. The first guess is bad, and eighteen of the thirty-two points land on the wrong side.

{% viz scene="books/explained-neural-nets/chapter-1" section="chapter-1" cue="0" from="0.000" to="138.067" title="The Perceptron" %}
{% endviz %}

The perceptron comes from Frank Rosenblatt's 1958 paper. It works through the points in turn, and whenever one is wrong it adds that point, flipped by its label, to the weights: w ← w + y·x, b ← b + y. Nothing changes when a point is right. In the run shown, eight such corrections over four passes were enough, and the last pass found nothing to fix. The guarantee is exact: if the two families can be separated by a line, the perceptron converges after finitely many mistakes. The condition matters. If they cannot be separated, it never settles. The classic case is XOR, where two diagonal corners are blue and the other two are rose. A single perceptron cannot solve it. The first perceptron ran as software on an IBM 704, and was then built as a machine, the Mark I Perceptron, with a 20 by 20 grid of photocells and potentiometers for the weights.

### 2. Bending the wire

If every layer is a straight line, stacking layers buys nothing: two lines in a row are one line. The way out is a small nonlinearity between layers, the rectified linear unit.

{% viz scene="books/explained-neural-nets/chapter-2" section="chapter-2" cue="0" from="0.000" to="129.970" title="Activation Functions" %}
{% endviz %}

The composition of linear maps is linear. In the example, f1(x) = 0.7x − 0.3 followed by f2(u) = −1.4u + 0.5 gives −0.98x + 0.92, and a hundred layers would do no better. The rectified linear unit, or ReLU, is g(z) = max{0, z}: flat on one side, a straight slope on the other, with one bend. Shifted, scaled and added, such hinges build a piecewise-linear curve with a kink for each unit. The small network in the book has one input, sixteen hinges and one output, and it was trained by plain gradient descent on the squared error. The mean squared error fell from 1.058 to 0.0012. The deeper reason this works is the universal approximation theorem: a network with a linear output and at least one hidden layer with enough units can approximate any continuous function on a bounded region as closely as you like, provided the hidden units use a suitable nonlinearity.

### 3. The loss landscape

Fit y = a·sin(b·x) to forty noisy points. Every pair of knobs is one point on a plane, and the average squared miss at that point colours the plane. That coloured plane is the loss landscape.

{% viz scene="books/explained-neural-nets/chapter-3" section="chapter-3" cue="0" from="0.000" to="130.084" title="The Loss Landscape" %}
{% endviz %}

The loss is the mean squared error, the mean of the squares of the errors. Because the speed knob sits inside a sine, the surface is not a bowl. It has a deepest valley at about (a = 1.056, b = 2.000) with loss about 0.073, and a mirror twin at (−1.056, −2.000) because the sine is odd and the two settings draw the same curve. It also has a shallow dent at about (−0.088, 3.44) with loss about 0.607, and a saddle near (0, 1). Dropped into the dent, gradient descent stays there. Dropped somewhere else, the same rule reaches the deep valley. Real losses have millions of knobs, not two. Dauphin and colleagues argued that in high dimensions the harder obstacle is often saddle points surrounded by high-error plateaus, and Li and colleagues built methods for visualising such surfaces in real networks.

### 4. Learning too well

Twelve noisy measurements hide a smooth truth. A straight line is too stiff and underfits. Turn the degree up and the fit relaxes onto the shape of the data. Turn it up further and the curve starts to chase the noise.

{% viz scene="books/explained-neural-nets/chapter-4" section="chapter-4" cue="0" from="0.000" to="114.115" title="Overfitting" %}
{% endviz %}

Twelve points have exactly one polynomial of degree eleven or lower through all of them, so at degree eleven the training error collapses to 0.00003. Between the points, though, that curve swings to about 17.7, while the truth stays within about one. This is the same oscillation described as Runge's phenomenon, which appears when high-degree polynomials interpolate equally spaced points. Held-out error shows it. At degree one it is 0.081, at degree three it bottoms out at 0.022, and at degree eleven it reaches 1.80. Training error only falls with degree, so it can never warn you. Held-out error is the honest measure, which is why it is held out.

### 5. Paying for complexity

The same trap returns with a tenth-degree polynomial and no restraint. It nearly threads every training point, and the coefficients it needs are enormous. One fix is to charge a price for large weights. Another is to cripple the model at random and average the results.

{% viz scene="books/explained-neural-nets/chapter-5" section="chapter-5" cue="0" from="0.000" to="133.573" title="Regularization" %}
{% endviz %}

The first fix is ridge regression, also called Tikhonov regularization. The loss becomes the training error plus λ times the squared size of the weights, and solving it adds λ to the diagonal of the normal equations, which also improves their conditioning. In the sweep, the coefficients shrink together as λ grows. Past a point the curve flattens and underfits. Held-out error against λ is a valley, and its bottom is the best λ. The price is a slightly worse fit to the training points. The second fix is dropout, from Srivastava, Hinton and colleagues: randomly drop units during training, which samples from an exponential number of thinned networks. At test time, one unthinned network with smaller weights approximates averaging them. In the polynomial analogy, eight thinned fits are averaged. Because squared error is convex, Jensen's inequality guarantees that the average does at least as well as the typical member. It does not guarantee that it beats the best one.

### Where this comes from

The main sources are the Wikipedia articles on the perceptron, linear maps, mean squared error, saddle points, overfitting, polynomial interpolation, Runge's phenomenon, ridge regression and Jensen's inequality; the Deep Learning book by Goodfellow, Bengio and Courville; Dauphin et al., on the saddle point problem; Li et al., on visualizing loss landscapes; and Srivastava et al., on dropout. Every demonstration is a toy: tiny models, made-up or simulated data, one run each, with the seeds fixed. They show how an idea works, not how large systems behave. The book leaves out how deep networks assign blame to each weight (backpropagation), other kinds of regularization, and how to train and choose among real models in practice.

**Main sources:** [Perceptron](https://en.wikipedia.org/wiki/Perceptron) · [Linear map](https://en.wikipedia.org/wiki/Linear_map) · [6.4.1 Universal approximation and depth](https://www.deeplearningbook.org/contents/mlp.html) · [Section 1](https://arxiv.org/abs/1712.09913) · [Definition](https://en.wikipedia.org/wiki/Mean_squared_error) · [Saddle point](https://en.wikipedia.org/wiki/Saddle_point)
