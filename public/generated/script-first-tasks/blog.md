# Script First

**Paper:** [Recursive Synthesis for Long-Horizon Terminal Tasks](https://arxiv.org/abs/2608.05466) by Zhongzhi Li, Yucheng Shi, Zongxia Li and 11 others · [Hugging Face](https://huggingface.co/papers/2608.05466), paper of the day for August 6, 2026

A practice job for an AI that works at a command line has four parts: an instruction, a starting folder, a script that solves it, and a hidden test. All four have to agree, and earlier work often puts the cost of writing them by hand at hundreds to thousands of dollars a job. This post follows one small job through the method in "Recursive Synthesis for Long-Horizon Terminal Tasks", which grows its practice jobs by lengthening a script that already works and then proving the result by running it.

### Four parts that must agree

Start with a ten-line script that compares pairs of JSON files in three output formats and saves the reports. To turn that into a training job you need three more pieces, and the hidden test must demand only what the agent could know.

{% viz scene="books/script-first-tasks/chapter-1" section="chapter-1" cue="0" from="0.000" to="106.040" title="Four Parts That Must Agree" %}
{% endviz %}

Ask a language model to write all four directly and, the paper says, they often come out inconsistent with each other. A job can read fine and still be impossible, and in our reading, the longer the job, the more places it can break. By the last round a typical job runs about six times as many commands as in the first.

### Grow the answer first

The method begins with a seed, a job already known to work. A model lengthens the script, the folder is changed to support it, the verifier is rewritten to grade what the script produces, and the instruction is written last.

{% viz scene="books/script-first-tasks/chapter-2" section="chapter-2" cue="0" from="0.000" to="110.065" title="Grow the Answer First" %}
{% endviz %}

The result runs in a fresh sandbox. If the script passes its own verifier, the job is solvable by construction. Jobs that pass become seeds for the next round.

### Why the script comes first

In a small experiment the authors crossed two choices: instruction first or script first, and seeding from the originals or from jobs that had already passed. Starting from the original seeds and averaged over the pilot's three rounds, script first passed about two in three of its candidates, against about two in five.

{% viz scene="books/script-first-tasks/chapter-3" section="chapter-3" cue="0" from="0.000" to="108.199" title="Why the Script Comes First" %}
{% endviz %}

Seeding from passed jobs added about eight points, and the two choices together averaged about three in four, a bigger gain than either alone. It is a three-round pilot, and the paper does not give its candidate counts, so the gaps are rough. In the example lineage the script grows from 10 lines, at its bootstrap seed before round 1, to 347 while the goal stays the same. The typical job is already 67 lines in round 1, so the two counts are not the same measure. Across all jobs, the typical script grows about five and a half times from the first round to the last, and the instruction about one and a half.

### What fifteen rounds buy

With the solver held fixed, DeepSeek-V4-Pro completes 90 percent of a sample of first-round jobs within four attempts and 2.5 percent of a sample of last-round jobs. Since only the jobs changed, they got harder. The paper ties this to the jobs' structural growth, longer scripts and more commands, but does not separate script length from the other changes. In the paper's Figure 1 a second solver, GPT-5.6-sol, also falls, from 72.2 percent on the seed jobs to 7 percent in round fifteen under the paper's strictest criterion. Meanwhile the share of candidates that pass validation stays steady, and about half the seeds tried become accepted jobs in every round.

{% viz scene="books/script-first-tasks/chapter-4" section="chapter-4" cue="0" from="0.000" to="112.432" title="What Fifteen Rounds Buy" %}
{% endviz %}

After supervised fine-tuning on examples from three rounds, Qwen3.5-27B goes from 41.2 to 47.9 percent on Terminal-Bench 2, a set of 89 tasks (the mean of its evaluation runs). Under a matched training budget the paper's data beats the best public set by about four points on Terminal-Bench 2, and by smaller margins on the other two tests, Terminal-Bench Hard and Long-Horizon Terminal Bench. A Qwen3.5-27B model trained with reinforcement learning from its untuned base reaches 49.44 percent, about two points behind DeepSeek-V4-Pro, which wrote the jobs, on Terminal-Bench 2. It is 4 and 7.9 points behind on Terminal-Bench Hard and Long-Horizon Terminal Bench, and the paper reads that remaining gap as headroom. The authors ran only fifteen rounds, and a tail of near-copies will need deduplicating as the pool grows. The ten-line comparison script from the start ends the example lineage at 347 lines, and like every accepted job it passed its own verifier in a fresh sandbox.

### Where this comes from

The paper is "Recursive Synthesis for Long-Horizon Terminal Tasks" by Zhongzhi Li, Yucheng Shi, Zongxia Li and colleagues at Tencent HY LLM Frontier and several universities (arXiv 2608.05466). It links a Hugging Face dataset of the synthesized tasks and a project website; I found no separate code repository. Still open: whether the process keeps going past fifteen rounds, how much the tail of near-copies matters as the pool grows, and how large the samples were behind the three-round pilot and the per-round difficulty test, which the paper does not state.
