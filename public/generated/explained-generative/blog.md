# Generative Models

A generative model starts with examples and a machine you cannot see. Its job is to learn what the examples look like well enough to make more of them. This book follows that idea through four families of models, each with a small experiment you can run in your head.

The idea is the same each time: pick a family of shapes, tune it until the data is likely or hard to tell apart from the real thing, then draw new points from it.

### Fitting a distribution

Take 300 points that came from a hidden process. To learn their distribution means to give every possible point a probability, so that the points you saw are likely. The simplest family is a mixture of Gaussian bumps: here, three round ones.

{% viz scene="books/explained-generative/chapter-1" section="chapter-1" cue="0" from="0.000" to="136.155" title="Density: Learning a Distribution" %}
{% endviz %}

Each bump has a center (two numbers), a width and a share of the data. The shares must sum to one, so three bumps have 3 × (2 + 1) + 3 − 1 = 11 free numbers. Expectation maximization alternates two steps: each point votes for the bump that probably made it, then each bump moves to the average of its voters. Each iteration does not decrease the likelihood, but it can stop at a local maximum that depends on the starting values. Sampling then works backward: pick a bump by its share, then draw from it.

### Squeezing through a bottleneck

An autoencoder gets a point with two coordinates, squeezes it to one number, and rebuilds both coordinates from it. The only teacher is the gap between original and rebuilt.

{% viz scene="books/explained-generative/chapter-2" section="chapter-2" cue="0" from="0.000" to="141.620" title="The Autoencoder: Compress, Then Reconstruct" %}
{% endviz %}

With linear layers, the best one-number code is the direction of most spread, which is principal component analysis. In this run the trained line matched PCA to within a degree, and the loss went from 1.88 to 0.07. Nothing in this setup organizes the codes, so a random code may decode to a point far from the data.

### A latent space you can walk

The variational autoencoder maps each input to a small cloud, a mean and a width, and pulls every cloud toward a standard bell curve.

{% viz scene="books/explained-generative/chapter-3" section="chapter-3" cue="0" from="0.000" to="127.859" title="The VAE: a Latent Space You Can Walk" %}
{% endviz %}

The training objective is reconstruction error plus a KL penalty. In the run shown, the code means spread to about 0.82 and each cloud has a width of about 0.57, so the squares add to about one, the prior's variance. The penalty works on each cloud, so it favors the prior's modes and can leave gaps; the adversarial autoencoder fixes that by matching the whole code distribution to the prior with an adversary. The smooth walk in the animation is a feature of its straight-line decoder, not a guarantee.

### A forger and a detective

A generative adversarial network replaces the likelihood with a game. A detective learns to tell real from fake, and a forger learns to fool it.

{% viz scene="books/explained-generative/chapter-4" section="chapter-4" cue="0" from="0.000" to="141.450" title="The GAN Game: Forger versus Detective" %}
{% endviz %}

For a fixed forger, the best detective scores a point as the real density divided by the real plus fake density. A flexible forger ends up as a wide blur across both humps and is only partly fooled. A narrow one commits to a single hump: mode collapse, which the source calls the Helvetica scenario. Minibatch discrimination lets the critic look at several samples at once, which makes repeated outputs easier to catch.

### Diffusion, and the whole family

Diffusion destroys data with noise on purpose, then trains a network to undo it one small step at a time.

{% viz scene="books/explained-generative/chapter-5" section="chapter-5" cue="0" from="0.000" to="164.301" title="Diffusion, Revisited From Here" %}
{% endviz %}

The forward noising has a closed form for any step t, so training uses one random step at a time. The original method sets T = 1000 steps for sampling; a later sampler, DDIM, reaches comparable quality in 20 to 100 steps without retraining. Side by side: the VAE decodes in one pass with a likelihood bound; the GAN is also one pass but has no likelihood and can lose modes; autoregressive models give exact probabilities one piece at a time; diffusion pays at generation time.

### Where this comes from

This rests on the Wikipedia articles on expectation maximization and mixture models, the Deep Learning book's chapter on autoencoders, Kingma and Welling's variational autoencoder paper, the adversarial autoencoder paper, Goodfellow's original GAN paper and his tutorial, Salimans et al. on improved GAN training, the DDPM paper by Ho et al., and the DDIM paper. The book's simulations are its own small examples, not measurements from real image models. It leaves out how these models are scaled, how images are encoded, and how autoregressive models are trained.

**Main sources:** [Section 2](https://arxiv.org/abs/1606.05908) · [Definition](https://en.wikipedia.org/wiki/Mixture_model) · [Properties](https://en.wikipedia.org/wiki/Expectation%E2%80%93maximization_algorithm) · [Section 6](https://arxiv.org/abs/1406.2661) · [Section 2](https://arxiv.org/abs/1901.08168) · [Section 14.6](https://www.deeplearningbook.org/contents/autoencoders.html)
