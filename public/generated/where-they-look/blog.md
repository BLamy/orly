# Where They Look

**Paper:** [What Matters Right Now? Unpacking Attention Misalignment in Multi-Turn Human-AI Interaction](https://arxiv.org/abs/2612.11568) by Yang Liu, Bo Wang, Enxi Wang and 10 others · [Hugging Face](https://huggingface.co/papers/2612.11568), paper of the day for December 17, 2026 · [code](https://github.com/Linxi000/attention-misalignment)

Ask an assistant whether your fix is done and you can get back three hundred words of edits and options, with the one line you wanted somewhere inside. A team at Fudan University, the Shanghai Innovation Institute and Beijing Normal University asked how often a reply is shaped like that, what it costs a reader, and whether a model can guess which line a person will go to. This is the short version.

### A wall of report

It starts with a familiar scene: a plain question, and an answer that is correct but buried. The authors gathered over forty thousand real turns of people working with assistants, mostly on code, and for each one marked the line of the reply that the person's next message went to.

{% viz scene="books/where-they-look/chapter-1" section="chapter-1" cue="0" from="0.000" to="93.531" title="A Wall of Report" %}
{% endviz %}

In nearly half of the turns, that line is not the last one: it can sit early, in the middle or near the end. What follows it is mostly recap or closing remarks, and when it does hold something new, people rarely pick it up before the assistant repeats it: in an audit of 1,000 turns, 8 of the 351 tails with something new.

### Marking the line

These logs do not directly show a reader's eyes, but they do hold what the reader types next. The paper counts a line the follow-up answers, questions or pushes back on as a line the user attended to, a stand-in for attention rather than a measurement. A model marks the line, twice, and only turns where both runs agree are kept.

{% viz scene="books/where-they-look/chapter-2" section="chapter-2" cue="0" from="0.000" to="107.211" title="Marking the Line" %}
{% endviz %}

The test then hides the follow-up and asks a model to rank its guesses, each a group of one or more lines, by how likely the user is to go to each. The top pick counts as a hit if it includes a line the follow-up was read as answering. A guess naming every line would always hit, so the paper also scores how much of the guess is right, which penalizes broad guesses.

### Same words, new order

Does missing the line cost anything? The authors put an AI model in the user's seat and let it read only part of each reply. With cutoffs drawn from where real users' focus lands, average task success fell in all five settings, by up to 3.3 points. With only the opening greeting shown, the Telecom share solved fell from about 61 in 100 to 14.

{% viz scene="books/where-they-look/chapter-3" section="chapter-3" cue="0" from="0.000" to="115.919" title="Same Words, New Order" %}
{% endviz %}

Then, in one test of 114 troubleshooting tasks with 40 percent of each reply visible, they changed nothing but the order. Moving a model's guess to the front cut conversations from about 22 turns to 13 or 14. Shuffling at random solved one task fewer than leaving the reply alone, and moving the last line first solved fewer still. One model whose guesses named more lines crowded the window with setup lines: about 15 turns and 75 tasks solved in 100, against 13 or 14 turns and 82 for the two narrower guessers.

### Not there yet

Eight models, from six families, tried to guess the line on the whole test set and on mid-reply turns, where the user answers something before the last line. None of the eight, as tested, scored 46 in 100 on those turns. A rule that always picks the last line is right just over half the time overall and, by definition, never on mid-reply turns.

{% viz scene="books/where-they-look/chapter-4" section="chapter-4" cue="0" from="0.000" to="112.057" title="Not There Yet" %}
{% endviz %}

Fine-tuning a small model, Qwen3-8B, lifted it from 22 to 52 in 100, a score above all eight models as tested. Trained only on mid-reply turns, it almost never picked the last line of a long reply, and its valid tool calls fell to none. Most of a dozen memory systems stayed within 1.5 points of no memory, and one, OpenClaw, made it worse. The authors are clear about their limits: focus is inferred from replies, not eye tracking, and most of the data is coding.

### Where this comes from

The paper is "What Matters Right Now? Unpacking Attention Misalignment in Multi-Turn Human-AI Interaction" by Yang Liu, Bo Wang, Xipeng Qiu and ten co-authors, posted to arXiv as 2612.11568. The code and the 40,375-turn data are at github.com/Linxi000/attention-misalignment. Still open: how to predict a reader's focus without losing other skills, and whether the findings hold outside coding and without eye tracking.
