# The Room Around the Model

**Paper:** [AI4AI at Test-Time: Strong-to-Weak Capability Transfer via Harnesses](https://arxiv.org/abs/2608.12307) by Cheng Qian, Wenting Zhao, Liangwei Yang and 6 others · [Hugging Face](https://huggingface.co/papers/2608.12307), paper of the day for August 13, 2026

Small models are cheap, and they often fail on tasks that need a little care. The usual fix is to train them on a bigger model's answers. This paper tries something else: leave the small model alone, and let a bigger model write the code that surrounds it. The test is theory of mind, which means tracking what someone else believes. There are four chapters, and each one builds on the last.

### A coin flip with extra steps

A small model, GPT-5.4-mini, scores 49 out of 100 across four theory-of-mind tests: BigToM, Hi-ToM, MMToM-QA and MuMA-ToM, 3,900 questions in all. On the two with yes-or-no questions, BigToM and MMToM-QA, its scores are 50 and 41, and a coin flip would get 50. The bigger GPT-5.4 gets 62. The usual fix is distillation, which changes the small model. The question here is whether a strong model can help without changing it at all.

{% viz scene="books/the-room-around-the-model/chapter-1" section="chapter-1" cue="0" from="0.000" to="88.766" title="A Coin Flip With Extra Steps" %}
{% endviz %}

The card with the keys is made up for this book. The scores are from the paper.

### The builder's workshop

A strong builder model gets a rulebook, a way to call the small model, and 195 practice questions with answers. It writes code, runs it on the practice questions, reads the misses, and revises. What it hands in is a harness: code around the model that decides how a question is asked and how the answer is read. A person then runs it once on the hidden test. The authors ran 72 builds this way, 57 of them for the small model and the rest for Gemini-3.5-flash, and repeated each setup three times.

{% viz scene="books/the-room-around-the-model/chapter-2" section="chapter-2" cue="0" from="0.000" to="74.547" title="The Builder's Workshop" %}
{% endviz %}

The builder never sees the hidden questions, so a harness that only memorized answers would fail.

### Code takes the load

Nearly all the harnesses sort questions by which of the four tests they come from and clean answers down to a single option, and the strongest add plain code that answers some questions on its own. On BigToM code answers about 94 percent of the questions on average, and on MuMA-ToM about 36. Across the 18 runs that logged this, the share answered by code went with the score closely (a correlation of 0.72, on a scale from -1 to 1 where 0 is no straight-line link). Code length (0.22) and the number of practice checks barely did. These are associations, not controlled tests.

{% viz scene="books/the-room-around-the-model/chapter-3" section="chapter-3" cue="0" from="0.000" to="105.707" title="Code Takes the Load" %}
{% endviz %}

What did help, in a controlled test, was the builder's own thinking effort. For one builder, Opus-4.7, six builds at each effort step averaged 71 out of 100 at the lowest and 86 at the highest. The authors read the whole picture this way: the builder pays once, in thinking, and writes the method down as code. The keys card in the animation is an example made up for this book.

### What it buys

Across all 57 harnesses built for the small model, the average score was 76, up from 49. The best run, built by GPT-5.5, reached 91. Many harnessed small models beat the unharnessed GPT-5.4. A harness designed by people in earlier work (UserHarness) averaged 94. The best machine-built one edged it on BigToM and trailed on the other three tests, reaching 84 against 98 on MMToM-QA, where the small model alone had scored 41.

{% viz scene="books/the-room-around-the-model/chapter-4" section="chapter-4" cue="0" from="0.000" to="110.790" title="What It Buys" %}
{% endviz %}

The limits are real. Builds mostly repeat, but repeats of one setup were up to 20 points apart. On GPT Codex, the small model building for itself gained about half as much as stronger builders. On Hi-ToM, the eight strongest harnesses scored about 100 with no nesting and 70 at four levels of nested belief. All four tests are about theory of mind. And on MuMA-ToM, Gemini-3.5-flash already scored 98 alone and 96 on average with harnesses, so a harness can break answers that were already right.

### Where this comes from

The paper is AI4AI at Test-Time: Strong-to-Weak Capability Transfer via Harnesses, by Cheng Qian, Wenting Zhao, Liangwei Yang, Heng Wang, Jielin Qiu, Heng Ji, Silvio Savarese, Huan Wang and Shelby Heinecke, from Salesforce AI Research and the University of Illinois Urbana-Champaign (arXiv 2608.12307). We found no code repository linked from the paper. What is still open: whether this holds outside theory-of-mind tests, how to make builds repeatable, and how to close the gap on deep nested beliefs and goal inference, where the authors say the reasoning can't yet be compiled into rules.
