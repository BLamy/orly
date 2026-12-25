# Holes That Follow

**Paper:** [3D Coding: Foundations, Representations, Methods, Benchmarks, and Applications](https://arxiv.org/abs/2612.17181) by Junwei He, Hongbo Ma, Qinfeng Xiao and 30 others · [Hugging Face](https://huggingface.co/papers/2612.17181), paper of the day for December 11, 2026 · [code](https://github.com/Halley-Lab/Awesome-3D-Coding)

A 3D model can look right and still be wrong in a way you only find when you try to change it. This book follows one flange, a flat plate with two bolt holes, built two ways. At the size it was drawn, nothing separates the two. Resize it, and one of them breaks. The paper behind it is a survey of 3D coding, where models write the program that builds a shape instead of the shape itself, and the question it keeps returning to is how to grade those programs fairly.

### A model that looks right

Start with the usual output of a 3D generator: a mesh, which is a skin of tiny triangles. It records the surface and nothing about how the part was built.

{% viz scene="books/holes-that-follow/chapter-1" section="chapter-1" cue="0" from="0.000" to="82.016" title="A Model That Looks Right" %}
{% endviz %}

Stretch it and the round holes shear into ovals. Two models that look the same at rest can behave completely differently once someone edits one, and that is the question of the book: how do you tell a model that understood the design from one that copied the shape?

### The part as a recipe

The alternative is to store the recipe: the steps that build the part, with the numbers inside them. Run it in CAD software and the plate comes out.

{% viz scene="books/holes-that-follow/chapter-2" section="chapter-2" cue="0" from="0.000" to="91.909" title="The Part as a Recipe" %}
{% endviz %}

Written as a rule about its length, the holes follow the plate when it grows. But many different programs build the same part, and at one size two of them are indistinguishable.

### A perfect score, broken

Grade the two flange programs by the volume each shares with the original, divided by the volume they cover together, and both get a perfect score. The score only ever sees the part at rest.

{% viz scene="books/holes-that-follow/chapter-3" section="chapter-3" cue="0" from="0.000" to="117.165" title="A Perfect Score, Broken" %}
{% endviz %}

Resize to the longer length and the program with a fixed distance puts its holes six millimeters in from where they belong, cutting into the ribs, the solid bars of metal between them. A bushing, a tube, sealed with a one millimeter wall across its bore, the paper's example, scores about 0.996 and still blocks the shaft. Counting holes is a topology check, and only six of the 71 benchmarks the survey tabulates check topology at all. The survey names a second gap in training: models learn numbers like ordinary words, so nothing punishes a millimeter of error.

### Change it, then score it

The survey's proposed test writes the design intent down first, names the numbers that may change (for the flange, its length), keeps one edit hidden from the model, and then changes one of them, runs the program again and compares the result with a reference program known to be right.

{% viz scene="books/holes-that-follow/chapter-4" section="chapter-4" cue="0" from="0.000" to="103.910" title="Change It, Then Score It" %}
{% endviz %}

Of the 71 benchmarks the survey tabulates, only one rebuilds newly written programs over a range of settings, and only in part. The test is a proposal, the survey's authors labeled which checks each benchmark runs without measuring whether a second person would label them the same, and testing a program read from a photo, which names no parameters, is still open.

### Where this comes from

The paper is 3D Coding: Foundations, Representations, Methods, Benchmarks, and Applications, by Junwei He, Hongbo Ma, Qinfeng Xiao and colleagues at Halley-Lab and partner institutions (arXiv 2612.17181). The reading list that goes with it is at github.com/Halley-Lab/Awesome-3D-Coding. What is still open: how to derive edit tests for appearance, joints and physics, how to test a program read from a photo, and which numbers a model should estimate and which it should write as formulas.
