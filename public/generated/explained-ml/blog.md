# Machine Learning

How does a program with no idea what a cat is get better at telling one from a dog? It makes a guess, measures how wrong it was, and nudges its settings a little. Repeat that millions of times and something useful comes out. This book follows four ideas that sit under most of modern machine learning, each with a tiny example you can check by hand.

One question runs through all four: how can a machine improve when no single step of it ever sees the whole problem? A ball rolls downhill using only the slope under it. A network gives blame to each knob using only local slopes. A word picks up context by comparing itself with the others. A generator makes a picture by undoing one small bit of noise at a time.

### Gradient descent: rolling downhill

Training means making a number called the loss as small as possible. It says how wrong the model is. Picture the loss as a landscape: every setting of the model is a place, and the height there is the loss. Gradient descent looks at the slope under its feet and takes a step downhill. It cannot see farther than that, and it can stop in a shallow valley rather than the deepest one.

{% viz scene="books/explained-ml/chapter-1" section="chapter-1" cue="0" from="0.000" to="67.050" title="Gradient Descent: rolling downhill, three ways" %}
{% endviz %}

The step is θ ← θ − η∇L, where η is the step size. In a narrow ravine a plain step overshoots across the walls and creeps along the floor. Momentum keeps a running velocity, so the sideways pushes cancel and the speed along the floor builds. Adam keeps two running averages for each parameter and gives every direction its own step size. In the book's picture the ravine lines up with the axes, the easy case for Adam; later analysis showed that Adam does not converge for all convex objectives. The step sizes in the race were tuned for that one made-up landscape. Gradient descent is guaranteed only to reach a local minimum. In very high dimensions, most stuck points are saddle points, not valleys, and Dauphin and colleagues found that high-error plateaus around them can dramatically slow learning. Their saddle-free Newton method is a second-order method that escapes them quickly.

### Backpropagation: blame, passed backward

A network is a chain of small steps. To train it, you need to know for each knob whether turning it up would raise or lower the loss. Backpropagation answers that for every knob in a single pass backward, using the chain rule from calculus.

{% viz scene="books/explained-ml/chapter-2" section="chapter-2" cue="0" from="0.000" to="106.570" title="Backpropagation: blame, passed backward" %}
{% endviz %}

The book's example is made up: x = 1.5, w₁ = 0.8, b = −0.2, w₂ = 1.2, target 1. Forward: 0.8 × 1.5 − 0.2 = 1.0, ReLU (the non-negative part of its argument) keeps 1.0, times 1.2 gives 1.2, and the loss ½ × 0.2² is 0.02. Backward: the error is 0.20; the gradient for w₂ is 0.20 × 1.0 = 0.20; the gradient into the clamp is 0.20 × 1.2 = 0.24, and the gradient for w₁ is 0.24 × 1.5 = 0.36. With a learning rate of 0.4, w₁ becomes 0.66 and w₂ becomes 1.12 (the bias is held fixed), and the loss falls to 0.007, then 0.001. Going from the output layer to the input layer, layer by layer, avoids redundant chain-rule calculations. A real model has far more steps: the base Transformer in the paper below took about 0.4 seconds per step and 100,000 steps, about 12 hours.

### Attention: every token asks every other

A sentence arrives as tokens, each turned into a vector. Attention lets each token pull in information from the others. It asks a question, compares it with a label on every other word, and takes a weighted blend of their contents.

{% viz scene="books/explained-ml/chapter-3" section="chapter-3" cue="0" from="0.000" to="71.021" title="Attention: every token asks every other" %}
{% endviz %}

The question, the label and the content are the Query, the Key and the Value: the word's vector multiplied by three different learned matrices. The paper's formula is softmax(QKᵀ/√d_k)V. The dot products are divided by √d_k because, for random inputs, their variance grows with d_k; the base model uses d_k = 64 and 8 heads. Softmax makes the weights positive and sum to 1. The scores in the picture are made up. The cost is the catch: self-attention takes O(n²·d) work per layer, because every word looks at every other. It also has no sense of order on its own, so the paper adds sine and cosine positional encodings to the input vectors. In a decoder, a word may attend only to itself and the words before it.

### Diffusion: drown it in noise, learn the way back

Imagine photographs as points in an enormous space. Real ones cluster close to a thin sheet inside it, and most random points look like static. Diffusion uses that: destroy the data with noise in tiny steps, then train a network to undo each step.

{% viz scene="books/explained-ml/chapter-4" section="chapter-4" cue="0" from="0.000" to="61.521" title="Diffusion: drown it in noise, learn the way back" %}
{% endviz %}

Ho and colleagues use T = 1000 steps with a linear noise schedule from 0.0001 to 0.02. Any noise level can be reached in one move: x_t = √ᾱ_t · x₀ + √(1 − ᾱ_t) · ε. The network learns the direction toward cleaner data, which Song and Ermon describe as a vector field pointing where the log data density grows the most. Making one picture means one network run per step, so a thousand runs; DDIM produced good samples 10 to 50 times faster in wall-clock time. And the model can copy: Carlini and colleagues extracted over a hundred near-identical replicas of training images from Stable Diffusion and Imagen. The moons here are a two-dimensional stand-in, with 2,200 points.

### Where this comes from

This rests on the Distill article "Why Momentum Really Works", the Adam paper and the Wikipedia pages on Adam, backpropagation, the artificial neuron, ReLU and softmax, Dauphin et al. (2014) on saddle points, Vaswani et al. (2017) "Attention Is All You Need", Ho et al. (2020) on denoising diffusion, Song and Ermon (2019) on score matching, the DDIM paper (2020) and Carlini et al. (2023) on memorization. The book leaves out a lot: batches and the real cost of training, multi-head attention beyond a mention, layer normalization, how text prompts steer a diffusion model, and why large networks generalize at all.

**Main sources:** [Backpropagation](https://en.wikipedia.org/wiki/Backpropagation) · [Why Momentum Really Works](https://distill.pub/2017/momentum/) · [Sutskever et al. 2013](https://proceedings.mlr.press/v28/sutskever13.pdf#page=2) · [Adam](https://en.wikipedia.org/wiki/Adam_(optimizer)) · [Section 8.5.3](https://www.deeplearningbook.org/contents/optimization.html) · [Artificial neuron](https://en.wikipedia.org/wiki/Artificial_neuron)
