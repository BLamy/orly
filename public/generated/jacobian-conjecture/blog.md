# Jacobian Conjecture

In 1939 Ott-Heinrich Keller asked a question about polynomial maps. A polynomial map sends each point of space to another using only sums and products. Near each point it stretches or shrinks volume by a factor called the Jacobian determinant. If that factor is a nonzero constant, the map never folds space. Must such a map then be reversible by another polynomial map? For eighty-seven years nobody could say.

In July 2026 Levent Alpöge posted a three-line map of complex three-space. Its Jacobian determinant is −2 everywhere, and it sends three different points to one. The book shows why that works, using a derivative, some fractions and one idea from topology.

### An eighty-seven-year question

Picture grid paper bent by a polynomial formula. The Jacobian determinant is the local stretch factor. If it never changes and is never zero, nothing folds, and every point has a local undo. Can the map be undone everywhere?

{% viz scene="books/jacobian-conjecture/chapter-1" section="chapter-1" cue="0" from="0.000" to="110.510" title="An Eighty-Seven-Year Question" %}
{% endviz %}

Wang proved that degree two is always invertible, in any dimension. Bass, Connell, Wright and Yagzhev reduced everything to maps of the form x plus a cubic. Moh checked the plane through degree 100. In 1994 Pinchuk built a non-injective real polynomial map of the plane with a nowhere-zero, nonconstant Jacobian. Smale made it problem 16 of his 18 in 1998; the Riemann hypothesis is problem 1. Gao dates the refutation July 19, 2026; Alpöge's post says July 20.

### The determinant that collapses

The map is (1+xy)³z + y²(1+xy)(4+3xy), then y + 3x(1+xy)²z + 3xy²(4+3xy), then 2x − 3x²y − x³z. Write u for 1+xy. It appears in the first two outputs but not the third.

{% viz scene="books/jacobian-conjecture/chapter-2" section="chapter-2" cue="0" from="0.000" to="99.088" title="The Determinant That Collapses" %}
{% endviz %}

The Jacobian is a three-by-three matrix of polynomials. Its bottom row is short: 2 − 6xy − 3x²z, −3x² and −x³. The schoolbook determinant is six signed products holding 82 monomials in all. Every monomial containing a variable cancels; x²y², for instance, gets +78, −42 and −36 from three products. What is left is −2. The Archive of Formal Proofs has a machine-checked proof. The cancellation is designed: the map sweeps the tangent lines of a plane curve and is conjugated by monomial maps so the Jacobian factor cancels exactly.

### Three points, one image

A map that is locally reversible everywhere can still send two places to one. Three explicit points show it.

{% viz scene="books/jacobian-conjecture/chapter-3" section="chapter-3" cue="0" from="0.000" to="109.240" title="Three Points, One Image" %}
{% endviz %}

They are (0, 0, −1/4), (1, −3/2, 13/2) and (−1, 3/2, 13/2), and all three map to (−1/4, 0, 0). For the second, u = −1/2 and the first output is (−1/2)³·13/2 + (9/4)(−1/2)(−1/2) = −13/16 + 9/16 = −1/4, with the other outputs zero. Flipping the signs of x and y gives the third point for free. A commenter on John D. Cook's blog found (0, 1, −4) and (−2, 1, 2), both going to (0, 1, 0). A theorem of Białynicki-Birula and Rosenlicht says an injective polynomial map of complex space has a polynomial inverse, so a counterexample must fail to be one-to-one.

### The crushed surfaces

The third output factors as x times (2 − 3xy − x²z). It vanishes on the plane x = 0 and on a curved surface, and both land on the plane where the third coordinate is zero.

{% viz scene="books/jacobian-conjecture/chapter-4" section="chapter-4" cue="0" from="0.000" to="120.369" title="The Crushed Surfaces" %}
{% endviz %}

Gao works out every fibre. The plane x = 0 maps one-to-one by (0, y, z) → (z + 4y², y, 0). The curved surface sends two points to each target (v₁, v₂, 0) with v₂² ≠ 16v₁, since (v₂² − 16v₁)x² = 4. In general the preimages of v solve c₃x³ + (4 − 3v₂v₃)x − 2v₃ = 0, where c₃ = 27v₁²v₃² − 18v₁v₂v₃ + 16v₁ + v₂³v₃ − v₂². A fibre has three points when c₃ ≠ 0, one when c₃ = 0, and none on one curve, never exactly two. Two roots can briefly share an x-value, yet their points stay distinct.

### The escape to infinity

Why doesn't topology forbid a three-to-one map? The rule has a condition.

{% viz scene="books/jacobian-conjecture/chapter-5" section="chapter-5" cue="0" from="0.000" to="153.071" title="The Escape to Infinity" %}
{% endviz %}

A proper map without folds would be a finite covering of complex three-space. That space is simply connected, so a connected covering has one sheet. This map is not proper. Near the surface c₃ = 0, which has degree four, two preimages run off to infinity and one is left: the target (−16/27, 0, 1) has the single preimage (1/2, −8/3, 16). Jelonek showed the non-proper set is empty or a hypersurface. Padding with identity coordinates gives every dimension from three up, and since the Dixmier conjecture for the third Weyl algebra implies the Jacobian conjecture, it falls too. The plane is still open.

### Where this comes from

This rests on Shuhong Gao's arXiv paper 2608.00222 (revised November 4, 2026), the Isabelle formalisation in the Archive of Formal Proofs, Smale's problem list, the Monash republication of The Conversation article, John D. Cook's post, NPR's World Cup report, and the arXiv paper on the Dixmier conjecture. The book leaves out how the map was found, the tangent-sweep idea behind it, the infinite family that followed, and why the plane is still open. The announcement credits Akhil Mathew with the question and the AI system Claude Fable with work leading to the example.

**Main sources:** [Abstract](https://arxiv.org/abs/2608.00222) · [The announced polynomial map](https://isa-afp.org/browser_info/current/AFP/Jacobian_Counterexample/document.pdf) · [Jacobian matrix and determinant](https://en.wikipedia.org/wiki/Jacobian_matrix_and_determinant) · [The Conversation](https://lens.monash.edu/hello-there-the-jacobian-conjecture-is-false-thanx-why-a-tiny-social-media-post-has-mathematicians-rethinking-ai/) · [Smale](https://www.fim.uni-passau.de/fileadmin/dokumente/fakultaeten/fim/lehrstuhl/muller/SmaleProblems1998.pdf) · [Introduction](https://arxiv.org/abs/2512.23614)
