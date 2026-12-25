# What the Zoom Adds

**Paper:** [Demystifying Thinking With Images](https://arxiv.org/abs/2612.12272) by Bingyang Wang, Xinyan Velocity Yu, Yunjie Tian and 4 others · [Hugging Face](https://huggingface.co/papers/2612.12272), paper of the day for December 21, 2026 · [code](https://github.com/Irisicy4/DemystifyingTWI)

Ask a vision model to read a small sign in a huge photograph and it has a problem: before it reads anything, it squeezes the photo to a fixed number of pixels, and the sign becomes a smudge. A newer family of models fixes this by zooming. They draw a box, cut it out of the original and look at the sharp piece. A December 2026 paper took that zoom apart, one piece at a time, to find out what it is really doing.

### A photo too big to see

Models that read images work from a fixed budget of pixels, so a very large photograph has to be squeezed first and the detail lost in the squeeze can't be recovered from the squeezed view later. Thinking with images lets the model draw a box, cut that box from the original rather than the squeezed copy, resize it to fit the model, and reason from the sharp piece.

{% viz scene="books/what-the-zoom-adds/chapter-1" section="chapter-1" cue="0" from="0.000" to="111.610" title="A Photo Too Big to See" %}
{% endviz %}

That raises the question the paper asks. Is the zoom a way of thinking, or a way of getting pixels back?

### Take the zoom away

The authors took trained models and handed them something else where the crop should be: the whole photo, the photo with the outside of the box blacked out, or a black square.

{% viz scene="books/what-the-zoom-adds/chapter-2" section="chapter-2" cue="0" from="0.000" to="109.011" title="Take the Zoom Away" %}
{% endviz %}

On the nine general benchmarks, answering directly scored 1.38 points higher than the full zoom pipeline, averaged over three models, and swapping the crop for another image changed accuracy by 0.04 points on average. Returning no image at all scored 0.90 points higher. On the four high-resolution benchmarks, whose photos are huge, the pipeline was 6.45 points higher. Extra rounds of reasoning with no zoom added less than one point for DeepEyes and Chain-of-Focus.

### The resolution gap

To separate pixels from everything else, they kept 151 questions about huge photos fixed and changed only the size of the model's own view. In the first test the crop was always cut from the 7,680-pixel original. The resolution gap is the long side of the picture the crop is cut from divided by the long side of the model's view.

{% viz scene="books/what-the-zoom-adds/chapter-3" section="chapter-3" cue="0" from="0.000" to="113.579" title="The Resolution Gap" %}
{% endviz %}

For Chain-of-Focus the gain from zooming rose from 1.99 to 13.25 points as the gap widened from 2 to 15 times, then fell back to 7.28 when the view shrank to 256 pixels and the target could no longer be found. With the view fixed at 512 pixels and the copy the crop is cut from shrunk to 256, the gain was only 0.66 points, small but not zero. Stretching small views back up only partly helped: on the 191 questions of V*Bench, averaged over input sizes of 256, 512 and 1,024 pixels, DeepEyes reached 69.28 percent on the stretched input against 82.72 at full resolution.

### Zooming only where it helps

Models zoom whether or not they need to. DeepEyes zooms on nearly every question, and on the questions it zoomed, the same model was already right 73.97 percent of the time without a zoom.

{% viz scene="books/what-the-zoom-adds/chapter-4" section="chapter-4" cue="0" from="0.000" to="105.760" title="Zooming Only Where It Helps" %}
{% endviz %}

Shrinking the training photo only for questions that need a zoom cut Thyme's zooming from 0.88 to 0.62 steps per question. Pooled over eight benchmarks its accuracy was 70.93 against 71.50 for the original recipe, with 105 questions gained and 118 lost, a gap the authors' sign test (p = 0.422) can't separate from chance. Where the picture held no more than the model could see, a zoom still gave a small gain, though far smaller than on huge photographs.

### Where this comes from

This post follows "Demystifying Thinking With Images" by Bingyang Wang, Xinyan Velocity Yu, Yunjie Tian, Haozheng Luo, Di Fu, Nuno Vasconcelos and Yijiang Li (arXiv 2612.12272). Their code is at github.com/Irisicy4/DemystifyingTWI. Still open: everything here was measured on methods built from one base model, so whether the same holds for other models is untested, and the retrained model's small accuracy gap to the original is one the authors' sign test can't separate from chance.
