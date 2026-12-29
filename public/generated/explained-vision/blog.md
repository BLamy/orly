# Computer Vision

To a computer, a photo is only a grid of numbers. This book follows one question: how does a grid of numbers turn into 'that is a square', and how can you check what the answer rested on?

It builds a tiny version by hand: a few edge kernels, a pooling step, three layers, and a test that hides parts of the picture. Everything is a toy on a made-up image, so every number can be followed. This article says where real networks differ.

### A bank of detectors

A kernel is a 3×3 patch of weights. Slide it over the image, multiply and add at every stop, and you get a map of where its pattern appears. One convolution layer is a bank of such kernels, each drawing its own map.

{% viz scene="books/explained-vision/chapter-1" section="chapter-1" cue="0" from="0.000" to="110.206" title="A Bank of Detectors" %}
{% endviz %}

The vertical-edge kernel here is Sobel's: −1 0 1, −2 0 2, −1 0 1, with a turned copy for horizontal edges. On the book's 12×12 image, a wall of the square sums to 4 × 0.96 = 3.84. Inside the checkerboard patch both edge kernels read exactly 0.00, because the left and right pixels of every row match. At the patch's border the vertical kernel still reads 1.90, so the border shows as an edge. In a real network nobody writes these weights: they start random and training adjusts them (Goodfellow et al.). The three kernels here were written by hand. In CS231n's example, 12 filters turn a 32×32×3 input into a 32×32×12 volume, one map per filter.

### Keep what fires

Max pooling slides a 2×2 window over a map and keeps only the largest of the four numbers. A 10×10 map becomes 5×5, and three quarters of the numbers are gone.

{% viz scene="books/explained-vision/chapter-2" section="chapter-2" cue="0" from="0.000" to="100.364" title="Keep What Fires" %}
{% endviz %}

In the toy, nudging a bright bar one pixel right changes 10 of 100 map cells and none of the 25 pooled cells. Nudge it once more and 5 of 25 pooled cells change, because the edge crosses a window boundary. So pooling gives some tolerance to shifts, not invariance. Azulay and Weiss write that we cannot literally expect translation invariance from convolution and subsampling, and they measured that for some one-pixel changes the chance of a different output approaches 30% in modern networks. CS231n notes that 2×2 windows with stride 2 are the usual choice, since larger windows are too destructive.

### Edges become shapes

Stack layers of detectors and each layer reads the maps of the one below. Edges feed corners, corners feed a shape.

{% viz scene="books/explained-vision/chapter-3" section="chapter-3" cue="0" from="0.000" to="110.552" title="Edges Become Shapes" %}
{% endviz %}

Zeiler and Fergus show a trained network doing this: layer 2 responds to corners and other edge and colour conjunctions, layer 3 to textures, layer 4 to class-specific things such as dog faces. The toy's corner unit is written by hand: the strongest vertical edge times the strongest horizontal edge in a 3×3 window, then a cut at 0.6 (a ReLU, max(0, c − 0.6) ÷ 0.4). The shape unit averages four corner cells 7 apart. One shape cell sees 12 of the image's 14 pixels across, against 3 for an edge cell.

### The image becomes a sentence

A vision transformer cuts the image into patches, flattens each into a row of numbers, tags it with its position, and lets every patch attend to every other patch.

{% viz scene="books/explained-vision/chapter-4" section="chapter-4" cue="0" from="0.000" to="106.051" title="The Image Becomes a Sentence" %}
{% endviz %}

Dosovitskiy et al. reshape an image into N = HW ÷ P² flattened patches, and N is the sequence length. In the toy, 9 patches mean 9 × 9 = 81 scores. That square is why patches matter: attention over every pixel has quadratic cost in the number of pixels and does not scale, and halving the patch size quadruples the sequence length. The toy scores patches by how alike they look, with no learned weights; a trained transformer learns its scoring through projected queries and keys (Vaswani et al.). The trade: transformers lack the locality and translation equivariance built into convolutions, so they generalize poorly on too little data, but the authors find that large-scale training trumps this inductive bias.

### Where the network looks

To see what the verdict rested on, cover part of the input and watch the score. Slide the cover across every position and record each drop as a map.

{% viz scene="books/explained-vision/chapter-5" section="chapter-5" cue="0" from="0.000" to="107.792" title="Where the Network Looks" %}
{% endviz %}

Zeiler and Fergus did this with a grey square. In the toy the 4×4 patch is painted with the background's own value, so it erases rather than covers. The score falls from 1.00 to 0.75 at 32 of the 36 positions; the four middle positions read 0.00, but only because the middle is background already, so that says nothing about what the network uses. Ablation shows dependence, not a proven cause: Meyes et al. find some representations are redundant, which makes networks robust to damage, so a small drop can hide a part that is in use. Adebayo et al. add a check for saliency maps: compare against the same method run on a randomly initialised network. If the maps look alike, the map shows the picture, not what was learned.

### Where this comes from

This rests on the CS231n convolutional networks notes, the Wikipedia article on the Sobel operator, Goodfellow et al.'s Deep Learning (chapter 9), Zeiler and Fergus (2014) on visualizing convolutional networks, Azulay and Weiss (2018) on shift sensitivity, Vaswani et al. (2017) and Dosovitskiy et al. (2020) on attention and vision transformers, Meyes et al. (2019) on ablation, and Adebayo et al. (2018) on saliency checks. The book leaves out colour channels, stride and padding, how training works, and how real transformers are layered. It runs no measurement on real images; every toy number was computed on the small made-up images shown.

**Main sources:** [CS231n](https://cs231n.github.io/convolutional-networks/) · [Sobel operator](https://en.wikipedia.org/wiki/Sobel_operator) · [Goodfellow et al.](https://www.deeplearningbook.org/contents/convnets.html) · [Zeiler and Fergus 2014](https://arxiv.org/abs/1311.2901) · [Azulay and Weiss 2018](https://arxiv.org/abs/1805.12177) · [Vaswani et al. 2017](https://arxiv.org/abs/1706.03762)
