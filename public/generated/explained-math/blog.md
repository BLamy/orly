# The Math

Three ideas keep turning up wherever code touches sound, graphics or machine learning: the Fourier series, the eigenvector and the convolution. Each answers one question. What simple piece is hiding inside a complicated thing, and can you add the pieces back up?

This article follows the short book "The Math". It builds a wave from spinning arrows, finds the two directions a matrix can only stretch, and reads an image through a small sliding window. No calculus needed.

### Circles that add up to a square wave

Take an arrow of length 1 that spins at a steady speed and watch only its height. Traced over time, that height is a sine wave: one circle, one frequency.

{% viz scene="books/explained-math/chapter-1" section="chapter-1" cue="0" from="0.000" to="66.388" title="Fourier Series: circles that draw anything" %}
{% endviz %}

The standard example is the square wave. Its Fourier series contains only odd harmonics: sin(ωt) + (1/3) sin(3ωt) + (1/5) sin(5ωt) and so on. The nth harmonic is 1/n as long as the first and spins n times as fast. Add them tip to tail and the partial sums converge to the square wave. Plot the lengths as bars by frequency and you have the spectrum: 1, 1/3, 1/5, down to 1/25 = 0.04 at the twenty-fifth harmonic.

There is a catch, the Gibbs phenomenon. Next to a jump, the partial sum overshoots, and as you add terms the overshoot approaches a limit of about 9% of the jump (0.0895, to be exact) instead of shrinking. The bump only moves closer to the jump. Henry Wilbraham described it in 1848, long before Gibbs.

The finale uses the same idea on a drawing. The discrete Fourier transform gives the amplitude and phase of each frequency component of a set of samples. In the book, a five-pointed star becomes 128 circles, largest first.

### Eigenvectors: the directions a matrix cannot turn

A matrix is a machine that moves every point of the plane. Two arrows, î and ĵ, decide the whole move, because they land on the columns of the matrix.

{% viz scene="books/explained-math/chapter-2" section="chapter-2" cue="0" from="0.000" to="92.417" title="Eigenvectors: the directions that survive" %}
{% endviz %}

The book uses A = [[3, 1], [0, 2]]. It sends î to (3, 0) and ĵ to (1, 2). Most vectors get pushed off their line through the origin. Two do not. (1, 0) is stretched to (3, 0), a factor of 3. (1, −1) becomes (2, −2), a factor of 2. These are eigenvectors, and the factors are eigenvalues: the corresponding eigenvalue is the factor by which an eigenvector is stretched or shrunk.

The determinant is the factor by which the transformation scales every volume. The unit square becomes a parallelogram of area 6, and the determinant is the product of the eigenvalues, 3 × 2. Because the two eigenvectors form a basis, A can be written as P⁻¹AP = D, where D is the diagonal matrix with 3 and 2.

Not every matrix allows this. A square matrix that is not diagonalizable is called defective. A rotation matrix with real entries is the usual example: over the real numbers it has no such basis, although it does over the complex numbers.

### Convolution: slide, multiply, sum

An image is a grid of numbers, one brightness per pixel. A small window of weights slides over it. At each stop you multiply, add, and write one pixel of a new image.

{% viz scene="books/explained-math/chapter-3" section="chapter-3" cue="0" from="0.000" to="96.582" title="Convolution: slide, multiply, sum" %}
{% endviz %}

The example is made up: an 8 by 8 image, bright (0.9) on the left half and dark (0.1) on the right. The kernel is the box blur, with all nine weights equal to 1/9, so each output pixel is the average of its neighbours. Inside the bright half, nine products of 0.1 add up to 0.9. On the edge, six products of 0.1 and three of about 0.011 give 0.63. Each row of the output reads 0.9, 0.9, 0.63, 0.37, 0.1, 0.1. The size follows CS231n's formula (W − F + 2P)/S + 1: with width 8, window 3, no padding and stride 1, that is 6 per side, so 36 stops.

Swap in the Sobel weights [[1, 0, −1], [2, 0, −2], [1, 0, −1]] and the same slide finds the edge. Flat areas give 0. The two columns on the edge give (0.9 − 0.1) × 4 = 3.2.

Two honest notes. Pixel values are typically stored from 0 to 255; the book scales them to 0 to 1. And the sum as drawn does not flip the kernel, so strictly it is cross-correlation, which is also what convolutional networks actually compute. Sobel defined his operator as correlation kernels too. For a symmetric kernel like the blur, nothing changes.

A convolutional network learns many such windows. VGG stacks 3×3 windows, 64 per layer at first and 512 later. Zeiler and Fergus found layers that respond to edges, to textures, and to the eyes and noses of dogs.

### Where this comes from

This rests on Wikipedia's articles on the square wave, Fourier series, Gibbs phenomenon, discrete Fourier transform, eigenvalues and eigenvectors, determinant, diagonalizable matrices, box blur and the Sobel operator; the Stanford CS231n notes on convolutional networks; and two papers, Simonyan and Zisserman (2014) on very deep networks, and Zeiler and Fergus (2014) on visualizing them.

The book leaves out the proofs. It does not say why a Fourier series converges, what complex eigenvalues do, how padding and stride change a convolution, or how a network learns its windows (by stochastic gradient descent).

**Main sources:** [Sine wave](https://en.wikipedia.org/wiki/Sine_wave) · [Square wave](https://en.wikipedia.org/wiki/Square_wave_(waveform)) · [Fourier series](https://en.wikipedia.org/wiki/Fourier_series) · [Gibbs phenomenon](https://en.wikipedia.org/wiki/Gibbs_phenomenon) · [Discrete Fourier transform](https://en.wikipedia.org/wiki/Discrete_Fourier_transform) · [Linear map](https://en.wikipedia.org/wiki/Linear_map)
