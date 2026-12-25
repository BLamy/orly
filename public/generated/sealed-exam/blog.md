# The Sealed Exam

**Paper:** [RSI-Exam 1.0: Benchmarking Recursive Self-Improvement through Executable Research](https://arxiv.org/abs/2612.12838) by Xinyu Ye, Kaiwen Xiong, Haoqin Tu and 143 others · [Hugging Face](https://huggingface.co/papers/2612.12838), paper of the day for December 9, 2026 · [code](https://github.com/aiming-lab/RSI-Exam)

An AI agent can edit code, run it and check the result for hours without stopping. That loop can look like progress even when it isn't. In one task from RSI-Exam, an agent's score on the cases it could see rose from 0.865 to 0.916 while its score on cases it never saw slipped from 0.857 to 0.848. This book is about the exam that was built to catch that.

### Better where you look

The story starts with a power company whose line records contain errors. An agent is asked to build a method that corrects them from smart-meter voltage readings, and it can score every attempt on a set of practice cases.

{% viz scene="books/sealed-exam/chapter-1" section="chapter-1" cue="0" from="0.000" to="99.335" title="Better Where You Look" %}
{% endviz %}

The practice score went up and the unseen score went down. The agent had improved at what it could see, and the question is how anyone would know.

### A test it can't see

RSI-Exam (RSI is short for recursive self-improvement) has 80 research tasks. It gives an agent a working method and up to 12 hours to improve it. Then a separate verifier runs the final method once on hidden cases: new instances, data or seeds that overlap none of the practice cases.

{% viz scene="books/sealed-exam/chapter-2" section="chapter-2" cue="0" from="0.000" to="109.956" title="A Test It Can't See" %}
{% endviz %}

The score never goes back to the agent, the method can't carry answers in with it, and reviewers tried to cheat the test before it was used. The audit flagged one run that broke a rule, on a different task, and it scored zero. The power-line run was not flagged, yet it still tuned on the cases it could see.

### How the good ones check

On the same power-line task, Claude Fable 5.2 built harder cases from the practice ones and kept a change only after it held up on them. Its two scores stayed within 0.02 of each other from the third version on and ended at 0.883 and 0.892, less than 0.01 apart. Gemini 4 Argon's ended at 0.916 and 0.848, about 0.07 apart.

{% viz scene="books/sealed-exam/chapter-3" section="chapter-3" cue="0" from="0.000" to="109.730" title="How the Good Ones Check" %}
{% endviz %}

A model read all 152 runs of 19 agents on eight tasks without seeing any scores. The five strongest agents built their own held-out check in 35 of 40 runs. The five weakest did that check and two like it in only 8 to 11 of 40. The authors say this is a pattern across agents, not proof that adopting it would raise a score. Over all 1,520 runs, a practice score of at least 20 fell to half or less on unseen cases in 129, and every agent had some.

### What the exam found

Nineteen agents took the exam, each a model paired with the harness that drives it. The best averaged 48.7 on a scale where each task's own score is mapped so that 0 is the starting method, 60 a reference (the better of the task author's solution and the best AI agent's) and 100 the task's ceiling.

{% viz scene="books/sealed-exam/chapter-4" section="chapter-4" cue="0" from="0.000" to="102.325" title="What the Exam Found" %}
{% endviz %}

Averaged over the 80 tasks, every agent scored lower on unseen cases than on practice cases, by 8.1 to 20.4 percent of the practice score. None came out even. Each agent ran each task once; when one agent repeated all 80 tasks twice more, its three averages differed by 0.15 at most.

### Where this comes from

The paper is RSI-Exam 1.0: Benchmarking Recursive Self-Improvement through Executable Research, by Xinyu Ye, Huaxiu Yao and a long list of co-authors, posted to arXiv as 2612.12838. The code and the 35 public tasks are at github.com/aiming-lab/RSI-Exam, and the other 45 tasks are private. Still open: every run is capped at 12 hours with one agent in one container, each model was tried in a single harness, and each system got one run per task. The authors plan an RSI-Exam 2.0 with harder problems, longer runs, more compute, and each model tested across several harnesses.
