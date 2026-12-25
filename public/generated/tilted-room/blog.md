# The Tilted Room

**Paper:** [360°-JEPA: Latent Prediction Is All You Need](https://arxiv.org/abs/2612.22573) by Yao Zhang, Shijie Lian, Bin Yu and 12 others · [Hugging Face](https://huggingface.co/papers/2612.22573), paper of the day for December 16, 2026 · [code](https://github.com/DeepCybo-PhysAI/360-JEPA)

A 360-degree photo is stored as a flat rectangle, like a world map. Tilt the camera and the room doesn't change at all, but the rectangle does: things near the middle get dragged up to the edge and smeared. An ordinary image model reads the rectangle, so a tilted room looks like a different place to it. This book follows one 2026 paper that fixes that without using any labels, in one pass that takes about 25 minutes on a single graphics card.

### The window that smears

Start with the room. A camera at the center of a room sees a sphere of directions. To save it as an image, that sphere has to be unrolled, and unrolling stretches the top and bottom rows across the whole width. So when the camera tilts, the window in the middle of the picture slides to the top edge and turns into a long smear.

{% viz scene="books/tilted-room/chapter-1" section="chapter-1" cue="0" from="0.000" to="108.365" title="The Window That Smears" %}
{% endviz %}

That costs real accuracy. V-JEPA 2.1 (the large version), a video model run on single pictures, outlines the parts of a room. Its match score is the overlap between its outlines and the dataset's labels, out of 100 (mean intersection over union, on 373 test panoramas): 43 when the room is upright, and 29 on average over rotated versions. In the top and bottom strips of the map, under quarter-turn tilts, it scores 4. The question for the rest of the book: can a model learn, with no labels, that a tilted room is still the same room?

### Ask an upright teacher

The trick is that a camera that only turns hides nothing and reveals nothing, so the match between two views is exact. For any spot on a tilted picture, a rotation matrix says where the same direction sits on an upright one. No depth is needed. The method keeps two copies of a pretrained model: a teacher that sees the whole room upright, and a student that sees it tilted with half the patches hidden.

{% viz scene="books/tilted-room/chapter-2" section="chapter-2" cue="0" from="0.000" to="96.409" title="Ask an Upright Teacher" %}
{% endviz %}

The student's job is to predict the teacher's feature vector for the same direction. The teacher is a slow-moving average of the student, as in other self-distillation methods, and the tilt is drawn at random up to a quarter turn each step. After training, the teacher and the small predictor are thrown away.

### Grade the part you can see

The obvious thing to grade is the hidden half, where the student has to guess. The authors tested every combination of hidden and visible patches against a tilted or an upright teacher, on V-JEPA 2.1-L, averaging three training runs.

{% viz scene="books/tilted-room/chapter-3" section="chapter-3" cue="0" from="0.000" to="107.659" title="Grade the Part You Can See" %}
{% endviz %}

Starting from a baseline of 33 with a tilted teacher, moving only the visible patches to the upright teacher raised the tilted score to 46. Moving only the hidden patches got it to 42. Doing both reached 47, and the hidden half's share on top of the visible one was about half a point, give or take 0.4. The reason, they argue, is that a visible patch that the tilt has smeared still gets a different description from an upright teacher, and closing that gap is what removes feature drift. The kind of turn matters: over the baseline where the teacher is tilted too, moving the target upright gained about 3 points for a sideways spin and about 34 for a pure quarter-turn tilt, against about 14 on average across random turns.

### What one pass buys

On the same model, the drop between upright and tilted fell from 33.24 percent to 3.09 percent, and the polar score went from 3.66 to 38.65. One pass over 85 thousand panoramas takes about 25 minutes on one RTX PRO 6000 card, and the deployed model has exactly the cost it had before.

{% viz scene="books/tilted-room/chapter-4" section="chapter-4" cue="0" from="0.000" to="112.464" title="What One Pass Buys" %}
{% endviz %}

The recipe raised the tilted score on 15 of 16 pretrained models, and the exception, Depth Anything 3 Large, slipped a little on tilted rooms and lost much more on upright rooms and on depth. With a 6.7-billion-parameter model the gap between upright and tilted fell to under half a point. The authors list their limits themselves: the method is built for a camera that only turns in place, and walking or moving scenes are left for later work. On a second model, ten passes over the indoor-heavy pool cost about ten points on a 100-image street-scene test unless the updates were kept gentle.

### Where this comes from

The paper is "360°-JEPA: Latent Prediction Is All You Need" by Yao Zhang, Shijie Lian, Bin Yu, Haishan Liu, Changti Wu, Hang Phung, Zheng Hu, Ruoqi Yang, Tao Luo, Kai Hu, Yichao Du, Zhirui Zhang, Zhaoyang Zeng, Yu Wu and Kai Chen (arXiv 2612.22573). The code is at github.com/DeepCybo-PhysAI/360-JEPA. Still open: video and moving cameras, where views no longer match exactly; the fine, sub-patch detail that image restoration needs; and training on broader indoor and outdoor data without drift.
