# The Fighter Stays Down

**Paper:** [Video Models as Generative Renderers: Foundations, Interfaces, Systems, and Beyond](https://arxiv.org/abs/2612.02428) by Xinye Li, Liuzhou Zhang, Te Sun and 39 others · [Hugging Face](https://huggingface.co/papers/2612.02428), paper of the day for December 2, 2026 · [code](https://github.com/GenRender-Hub/Awesome-Generative-Renderers)

Early text-to-video models had to invent everything at once: who is in the shot, where they stand, what they do and when, and what it all looks like. A recent survey argues that frontier video generation is moving the other way. The decisions go to an artist, a program, a game engine or a simulator, and the video model is asked to paint what they decided. This book follows one scene through that idea: two fighters in a courtyard, and red has to stay down.

### The fighter who gets up

The scene is a duel in a courtyard. At four seconds the fighter in red is knocked down and has to stay down. A text prompt can name all of that and still get it wrong.

{% viz scene="books/the-fighter-stays-down/chapter-1" section="chapter-1" cue="0" from="0.000" to="99.123" title="Knocked Down at Four Seconds" %}
{% endviz %}

Adding portraits fixes faces but copies their poses. Adding a clip, audio and a timed note brings swapped outfits and stray actors. At all three of these rungs the video model may override the prompt, the portraits and the clip, so none of them settles who falls.

### Build it, then paint it

Traditional computer graphics builds a scene first and renders it second. The survey says video models are being used that way again, and calls them generative renderers.

{% viz scene="books/the-fighter-stays-down/chapter-2" section="chapter-2" cue="0" from="0.000" to="108.357" title="Build It, Then Paint It" %}
{% endviz %}

The engine holds the facts as plain boxes with tags, drawn as a picture for every frame of the shot, and the model supplies the surfaces, cloth and light. The survey's rule for the top rung is that the structure must be built upstream, not extracted from footage, so it can be edited and run again.

### Each side keeps its lane

A rough stand-in is useful only if the model follows it without copying it. In one study, letting the stand-in guide only the first few denoising steps scored higher than giving it the same number of steps at the end (86 against 74), and higher than leaving it on throughout (81), though the longer run also gave it more exposure.

{% viz scene="books/the-fighter-stays-down/chapter-3" section="chapter-3" cue="0" from="0.000" to="102.914" title="Each Side Keeps Its Lane" %}
{% endviz %}

In live play the model's own memory can contradict the engine. The survey's line is that the engine's state governs what exists and what happens, and visual memory governs only how things look.

### What the split buys

The survey collects benchmark results. One shows a large gap in whether a fighter stays down (98 percent against 8, on 50 clips), but the survey itself notes that such benchmarks are built around external state, which favors this approach.

{% viz scene="books/the-fighter-stays-down/chapter-4" section="chapter-4" cue="0" from="0.000" to="106.243" title="What the Split Buys" %}
{% endviz %}

The limits are specific: low rates of keeping everything the stand-in fixes at once, and memory that no system yet describes dropping for destroyed objects. A plain video model is still the right choice when nothing has to persist, be edited selectively or be verified.

### Where this comes from

The paper is "Video Models as Generative Renderers: Foundations, Interfaces, Systems, and Beyond" (arXiv 2612.02428), by Xinye Li, Liuzhou Zhang, Te Sun and 39 co-authors, from the Chinese University of Hong Kong and other institutions. It is a survey, so most numbers here come from the works it cites. Its repository, GenRender-Hub/Awesome-Generative-Renderers, is a reading list of those works and a data folder, not an implementation. What is still open is whether the split lasts: the authors say it would fold back if plain models keep a fight consistent on their own, if text and references alone become enough, or if building the stand-ins costs more than sampling a stronger model. They say current readings favor the split on the first two, and that the cost question is still open.
