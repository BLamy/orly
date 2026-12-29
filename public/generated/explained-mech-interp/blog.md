# Mechanistic Interpretability

A neural network is a pile of numbers that nobody wrote by hand. You can run it, but you cannot open it and read its rules. Mechanistic interpretability tries to work out what those numbers compute.

This article follows five steps: find a concept inside the numbers, see why concepts get crowded together, pull them apart, read a small algorithm, and test whether the model really uses it. The examples are small ones built for the book.

### Features are directions

Every input becomes a list of numbers called an activation vector. The idea is that a concept corresponds to a direction in that space. To test it, you train a linear probe: a classifier that scores each vector with one dot product.

{% viz scene="books/explained-mech-interp/chapter-1" section="chapter-1" cue="0" from="0.000" to="119.453" title="Opening the Black Box: Features as Directions" %}
{% endviz %}

In our example, half of 240 vectors (8 numbers each) carry a hidden attribute along one planted direction. A probe, p = σ(w·x + b), recovered that direction at cosine 0.993 and got 227 of 240 right, scored on the vectors it learned from. That shows the information is readable, not that the model uses it. A good probe also scores low on control tasks with random outputs (Designing and Interpreting Probes with Control Tasks).

### More features than neurons

A model often has more features to store than it has neurons. Toy Models of Superposition studies the smallest case: a few features squeezed through a layer that is too small.

{% viz scene="books/explained-mech-interp/chapter-2" section="chapter-2" cue="0" from="0.000" to="117.629" title="Superposition: More Features than Neurons" %}
{% endviz %}

In our run, five features pass through two numbers. When each is active 80% of the time, the model keeps two at right angles and crushes the other three, to lengths 0.20, 0.29 and 0.07. At 5% all five survive, 360 ÷ 5 = 72° apart, in a pentagon. The paper reports that as sparsity increases, superposition emerges. The price is interference: neighbours in an ideal pentagon overlap by cos 72° ≈ 0.31.

### Unmixing with a sparse autoencoder

If features share directions, you cannot read a network neuron by neuron. A sparse autoencoder learns a dictionary of directions and must rebuild each activation from as few of them as possible.

{% viz scene="books/explained-mech-interp/chapter-3" section="chapter-3" cue="0" from="0.000" to="111.621" title="Sparse Autoencoders: Unmixing the Stream" %}
{% endviz %}

Our example has 400 activations built from five hidden directions, each firing 12% of the time, and a ten-slot dictionary. In our run every hidden direction got an entry with cosine 0.961 or better, and nine slots stayed in use. The sparse autoencoder paper says an L1 penalty can recover the ground-truth features, but compressed sensing needs an 'incoherent' structure, meaning features that are not too alike. On a real model, Scaling Monosemanticity reports features for legal terms, the Golden Gate Bridge, and deception and power seeking. One feature splits into two in a 4M dictionary and eleven in a 34M one, so a dictionary is not a fixed list.

### Reading a circuit

A circuit is a small part of a network that does one job. The best known is the induction head, which continues a repeated sequence: after A then B, when A returns, predict B.

{% viz scene="books/explained-mech-interp/chapter-4" section="chapter-4" cue="0" from="0.000" to="119.135" title="Circuits: Algorithms You Can Read" %}
{% endviz %}

Our circuit is hand-wired, not trained, on 20 letters: ten different ones, then the same ten again. Head 1 leaves each token a note about the one before it. Head 2 finds the note that matches its own token and copies what sits there: nine predictions, nine correct, at softmax weight about 0.997. In real transformers the circuit needs two layers of attention heads composing, and induction heads form in a short phase change early in training, when in-context learning improves sharply.

### Proof by removal

Reading a circuit off attention patterns is easy. Showing that it causes the behaviour is harder. The test is ablation: delete a part and see what breaks.

{% viz scene="books/explained-mech-interp/chapter-5" section="chapter-5" cue="0" from="0.000" to="123.574" title="Ablation: Proof by Removal" %}
{% endviz %}

In our circuit, zeroing head 1 drops copying from 9 of 9 to 0 of 9, and zeroing head 2 does the same, while head 1's attention pattern stays identical. That is good evidence here, not proof in general. Zero is arbitrary, so the GPT-2 small circuit work uses mean ablation, replacing an output with its average over a reference set. A single knockout can also understate a head. The Hydra Effect found that ablating one attention layer can make another compensate, and the GPT-2 work ablated the backup name movers together with the others.

### Where this comes from

This rests on Toy Models of Superposition, Towards Monosemanticity, Scaling Monosemanticity, Sparse Autoencoders Find Highly Interpretable Features in Language Models, In-context Learning and Induction Heads, Interpretability in the Wild, The Hydra Effect, and Designing and Interpreting Probes with Control Tasks. All numbers on the pictures come from small models built for the book, not from those papers. The book leaves out the rest of a transformer, how dictionaries scale, and how circuits are found in large models.

**Main sources:** [Induction heads](https://transformer-circuits.pub/2021/framework/index.html) · [Related work](https://transformer-circuits.pub/2022/toy_model/index.html) · [Introduction](https://arxiv.org/abs/2311.03658) · [Introduction](https://arxiv.org/abs/1610.01644) · [Results](https://arxiv.org/abs/1909.03368) · [Section 2](https://arxiv.org/abs/2309.08600)
