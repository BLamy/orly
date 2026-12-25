# Code Plays, Video Paints

**Paper:** [Vidu S3: Real-Time Interaction, Editing, and Code-Driven Gaming](https://arxiv.org/abs/2612.05429) by Jintao Zhang, Kai Jiang, Jintao Chen and 35 others · [Hugging Face](https://huggingface.co/papers/2612.05429), paper of the day for December 8, 2026 · [code](https://github.com/shengshu-ai/Vidu-S3)

Most video generators make you wait, then hand you a finished clip. A game can't work that way: you press a key and the world has to answer. Vidu S3, from Tsinghua University and Shengshu Technology, includes a game system that tries a different split. Code defines how the game works, AI agents write that code, keep the world's state and play the characters, and a video model paints what the game shows, a slice at a time. This book follows one made-up moment, a stranger in a green coat walking into a courtyard, to show how the two halves fit and what the paper did and did not test.

### A game that can't wait

Offline video models clean up a whole clip over many passes and deliver it at the end. That is fine for a film and useless for a game. And a game needs more than pictures: it needs rules and a memory of what has happened. The question for this book is whether the video model could keep those itself, or whether they should live outside it.

{% viz scene="books/code-plays-video-paints/chapter-1" section="chapter-1" cue="0" from="0.000" to="90.079" title="A Game That Can't Wait" %}
{% endviz %}

The paper's design keeps them outside: code defines how the game works, a team of AI agents keeps the world state, and the video model only draws what the game shows. The rest of the book shows how that works, and where the evidence stops.

### Blocks first, paint second

In Vidu S3-Game a coding agent turns a plain-words description into a playable game. An engine runs the game and draws plain, flat-color blocks from the player's camera. A streaming video renderer then paints over the blocks, using one separate style picture, one chunk at a time.

{% viz scene="books/code-plays-video-paints/chapter-2" section="chapter-2" cue="0" from="0.000" to="85.369" title="Blocks First, Paint Second" %}
{% endviz %}

The blocks carry the shapes, the motion and the clothing colors; the style picture supplies the textures and lighting.

### The stranger in green

Mid-game, agents write the next plot stage and a new character, with simple 3D shapes and base outfit colors, and a coding agent patches the running game to add them without restarting. The paper describes this patching, but its tests did not check it. The painter then has to draw someone the style picture never showed.

{% viz scene="books/code-plays-video-paints/chapter-3" section="chapter-3" cue="0" from="0.000" to="98.121" title="The Stranger in Green" %}
{% endviz %}

Depth maps leave the coat's color out, and label maps give two differently dressed people the same tag. The engine's blocks keep the coat's color, so by design a green coat in the blocks should come out green; the paper reports no test of this on a character who appears mid-game. The painter learned from pairs of rough and polished clips, and from style pictures made by redrawing a polished frame as a different scene, which is meant to keep it from copying layout or character identity from the polished clip. The coat, the courtyard and the stranger are our own example, not a figure from the paper.

### What it buys, and where it stops

Human raters compared Vidu S3-Game's clips with rivals' clips, picking one or calling a tie. The first test, the 89-clip rendering track, judged the painter alone: raters preferred Vidu in 37 clips and the closest rival, SolarRenderer, in 25, with 27 ties, a close result, and Vidu also led the other two rivals on overall preference. The second test, the 35-clip world-model track, rendered a low-poly game a coding agent wrote. Not every criterion went its way: against one rival the video-quality comparison was nearly even, and another rival came out slightly ahead on temporal consistency. Against its four world-model rivals (Happy Oyster, Genie 4, Hy-Nomas and LingBot World 2.0), raters preferred Vidu in 77.1% to 91.4% of cases outright, ties not counted. Motion quality scored highest, at 91.4% to 97.1%. The rivals were given different controls: keyboard and camera for two, camera paths for one, keyboard for one, while Vidu's game was driven by WASD keys.

{% viz scene="books/code-plays-video-paints/chapter-4" section="chapter-4" cue="0" from="0.000" to="106.854" title="What It Buys, and Where It Stops" %}
{% endviz %}

The paper states that these comparisons do not test runtime code updates, whether the rules are right, or whether state persists across scenes, and the clips last five and ten seconds. The authors also report 1080p real-time output on consumer GPUs. The released repository at the pinned commit documents the Avatar and Editing models and has no game code, so the game half could not be inspected here.

### Where this comes from

The paper is Vidu S3: Real-Time Interaction, Editing, and Code-Driven Gaming (arXiv 2612.05429), by Jintao Zhang and 37 co-authors at Tsinghua University and Shengshu Technology, with Fan Bao, Jianfei Chen and Jun Zhu as advisors. Code is at github.com/shengshu-ai/Vidu-S3 and weights are on Hugging Face under GensPI/Vidu-S3. Still open: whether code patches stay correct as a game grows, whether rules and world state hold up over long sessions, and how the game system performs outside five- and ten-second clips. The paper's tests don't cover any of these.
