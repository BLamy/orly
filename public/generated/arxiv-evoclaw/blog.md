# Skills From Their Own Runs

A common idea in agent engineering: an agent finishes a task, reads back its own run, and writes down what it learned as a reusable skill, so the next run starts smarter. EvoClawBench, a benchmark of 100 tasks and 502 graded sub-problems, asks whether that really works, and measures it instead of arguing for it.

The short answer is that it depends on which model is looping and which runtime it runs inside. This article follows the book chapter by chapter and adds what the narration had no time for.

### What a skill is, and how the test is set up

A skill here is a small procedural document in the standard SKILL.md format: a name, a trigger, numbered steps, and optionally scripts, templates and references. It is put into the model's context. The model is not retrained.

{% viz scene="books/arxiv-evoclaw/chapter-1" section="chapter-1" cue="0" from="0.000" to="107.361" title="The Compounding Dream" %}
{% endviz %}

Three modes. Baseline solves with no skills; its prompt forbids creating, editing or deleting them. PreSkill has the agent write a task-specific skill first, from the task prompt and input files, then solve in a fresh copy. PostSkill has it solve once, receive a compact summary of that run, write skills from it, and run again in a fresh workspace. Skill files are hashed before and after, and a change is recorded as a skill_mutation_violation. The skill loop is the main change, but the reuse prompt and context reset change too, and the paper says they can move scores by themselves.

### A toy version of the loop

To see how one run's evidence can lead two ways, the book simulates a toy agent. Everything in this chapter is our own made-up example, not a result from the paper.

{% viz scene="books/arxiv-evoclaw/chapter-2" section="chapter-2" cue="0" from="0.000" to="94.039" title="The Loop, on a Toy Agent" %}
{% endviz %}

From one failed parsing run, a skill can capture the general lesson (sniff the format, validate every row) or memorize the fixture (14 columns, semicolons, header on line 3). In the simulation, 100 toy tasks per arm gave 74 successes with no skill, 95 with the general skill, and 64 with the memorizing one, because its assumptions held in only about 60 percent of fresh workspaces. The paper names the same risk: a skill may keep an incidental assumption or skip checks the second run still needs. Its fresh run repeats the same task with the same fixtures, so transfer to unseen tasks is untested.

### What the paper measured

On the nanobot runtime, the five models start between 56.45 (Qwen3.6-Plus) and 96.13 (GPT-5.4) with no skills. These are the paper's numbers, replotted. The paper says its runtimes are not a leaderboard.

{% viz scene="books/arxiv-evoclaw/chapter-3" section="chapter-3" cue="0" from="0.000" to="99.496" title="The Measured Answer" %}
{% endviz %}

For most models, skills move the score by a few points either way. MiniMax-M2.7 goes from 90.97 to 94.50 with PostSkill, but each task ran once and the paper warns that run-to-run variance can explain some gains. In a four-task check, an empty-skill scaffold gained 19.84 points, real PreSkill skills 4.05. DeepSeek-V4-Pro fell from 77.77 to 4.80 with the 27 skills it wrote first; its PostSkill run, at 0.99, wrote none. On OpenClaw every model stays below 20: GPT-5.4 scores 18.63 there against 96.13 on nanobot, a gap about as big as DeepSeek's drop.

### Failure modes and the bill

The paper points to three things that shape the outcome: the runtime, over-specific skills, and the number of skills written.

{% viz scene="books/arxiv-evoclaw/chapter-4" section="chapter-4" cue="0" from="0.000" to="82.167" title="Failure Modes and the Bill" %}
{% endviz %}

The runtime also sets prompt wrapping, workspace setup, tool invocation and usage extraction. A skill built from one run can bake in assumptions the next run breaks. Skill counts are not enough to predict gains: OpenClaw rows wrote 21 to 26 PreSkill skills, with scores from 15.06 to 19.42. End-to-end token-efficiency ratios were 0.21 to 0.40, which the book reads as 2.5 to 5 times a direct run's tokens. On a 12-task hybrid subset (OpenClaw, GPT-5.4 mini), neither workflow breaks even on tokens or provider cost; wall-clock time breaks even after 14 PreSkill or 9 PostSkill executions. That is one model on one runtime: a case, not a law.

### Verified, not remembered

Taken together, the data says that self-written skills can help, and that they can also hurt, with no free lunch on cost.

{% viz scene="books/arxiv-evoclaw/chapter-5" section="chapter-5" cue="0" from="0.000" to="96.731" title="Verified, Not Remembered" %}
{% endviz %}

The paper's conclusion is that skill creation should be selective and validated before reuse. In practice that means checking a skill the way the benchmark does: in a fresh workspace, with frozen files, graded by checks that inspect output rather than trust the agent. The paper also says the benchmark is a research tool, not a deployment recipe, and that systems with self-authored skills should include human review, privacy checks and provenance tracking.

### Where this comes from

This rests on one paper, EvoClawBench: Can Agents Learn Reusable Skills from Their Own Runs? (arXiv 2607.09711), and on the code in its repository, pzy2000/EvoClawBench. Every score here comes from one run per task and mode, with no repeated seeds or confidence intervals. The 12-task cost study uses one model on one runtime. The book leaves out the regrading with alternate judges, the task-by-task results, and any test of skills on tasks they were not written for, which the paper says it does not yet do.

**Main sources:** [Limitations](https://arxiv.org/abs/2607.09711) · [pzy2000/EvoClawBench](https://github.com/pzy2000/EvoClawBench/tree/73d827a41e1799a8f1e45c621a56216a6d0ffe35)
