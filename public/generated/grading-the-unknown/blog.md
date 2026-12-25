# Grading the Unknown

**Paper:** [OpenPhysics-Bench: Measuring Autonomous AI Research at the Frontier of Physics](https://arxiv.org/abs/2612.18501) by Yixiong Chen, Yue Ma, Shujia Liang and 70 others · [Hugging Face](https://huggingface.co/papers/2612.18501), paper of the day for December 15, 2026 · [code](https://github.com/OpenRSI-Foundation/openphysics-bench)

Most benchmarks work like an exam. There is an answer key, and the score is how many answers match. That breaks down for research: when a question is open, no key exists. OpenPhysics-Bench tests AI agents on physics problems that nobody has solved, and it changes what gets graded. An agent does not hand in an answer. It hands in evidence, and a program checks that evidence against a reference that was frozen before the evaluation began.

### A range nobody has closed

Start with one real task from the benchmark. A quantum code called the bivariate bicycle code protects stored data from errors, and its safety is summed up in one number, its distance. At the time the task was frozen, the published record could only say that the distance lay between 16 and 24.

{% viz scene="books/grading-the-unknown/chapter-1" section="chapter-1" cue="0" from="0.000" to="87.483" title="Nobody Has the Answer" %}
{% endviz %}

That is the shape of the whole benchmark: 50 physics problems, 41 of them open, each given to an agent for six hours. The usual ways of grading fail here. There is no answer key, and a judge reading a confident answer cannot tell a right one from a wrong one.

### Freeze, check, score

The authors' answer has three parts. Before the evaluation begins, an established result from the literature is written down and frozen as the reference. A program, the verifier, scores the evidence the agent hands in, and agents can run it to test their own work. And the agent has to submit evidence a program can check, such as a proof or an exact calculation; we call it a certificate. Agents may use eligible literature only, and runs that audits find breaking the rules are excluded.

{% viz scene="books/grading-the-unknown/chapter-2" section="chapter-2" cue="0" from="0.000" to="105.879" title="Freeze, Check, Score" %}
{% endviz %}

For the code, four separate agent runs handed in a specific 24-error pattern and a machine-checkable proof, checked by a formally verified checker, and the checks passed: the distance is exactly 24. On the standard schedule, scores are tied to the frozen reference: 20 points for matching it, up to 100 for a target set in advance. A checker is only as good as its rules, though.

### The gap in the rule

A second task asked for a way to encode a grid of spots, each able to hold an electron-like particle, in as few qubits per spot as possible, under a cap of four qubits (in the first version, on each small piece of the encoding). In the first version of the task, twelve runs went below 2 qubits per spot, where the published recipe used 5/2, and five of them earned the top score.

{% viz scene="books/grading-the-unknown/chapter-3" section="chapter-3" cue="0" from="0.000" to="101.833" title="The Gap in the Rule" %}
{% endviz %}

An expert noticed the cap was checked on small pieces of the encoding, not on the real interactions made from them, which touched seven or eight qubits instead of four or fewer. Those twelve runs had found a gap in the rule, and the score had paid them for it. After the fix, 20 runs reached 2 qubits per spot and none went lower. The authors also report that adversarial testing across the benchmark found three wrongly passed submissions, each fixed, and that this case was a different kind of defect: the rule, not the program.

### What the checks found

Across 20 model and tool combinations and 1,200 runs, agents beat the research reference, as scored by each task's verifier, on 30 of the 41 open problems. The best agent, GPT-6.2 Astra, averaged about 51 points across all 50 problems, where 20 means matching the reference.

{% viz scene="books/grading-the-unknown/chapter-4" section="chapter-4" cue="0" from="0.000" to="107.642" title="What the Checks Found" %}
{% endviz %}

The wins were uneven: 58% of certified-computation evaluations and 54% of proof evaluations beat the reference, against about 37% of construction and optimization evaluations. Separate AI agents rebuilt the 45 documented results with fresh code and confirmed 38; the other seven were not rebuilt. A literature comparison found 35 of the 38 new, including five equal charges with at least 18 balance points where Maxwell guessed 16, though searches can miss earlier work: a similar four-charge result turned out to have been published, so its novelty claim was withdrawn. The authors note the suite is hand-picked and has no matched-budget human or classical baselines.

### Where this comes from

The paper is OpenPhysics-Bench: Measuring Autonomous AI Research at the Frontier of Physics, by Yixiong Chen and a large team of co-authors including the physicists who proposed and reviewed the problems (arXiv 2612.18501, December 2026). The task checkers, review reports and run scripts are at github.com/OpenRSI-Foundation/openphysics-bench, and the leaderboard and all 1,200 trajectories are at openrsi.foundation/openrsi-physics. Still open: the authors say matched-budget human and classical baselines are missing, eleven of the open problems were not improved by any run, most of them construction or optimization tasks, and public trajectories may leak into future training data, so held-out tasks will be needed.
