# Same Model, New Shell

**Paper:** [DarwinX: Evolving Agent Harnesses Through Natural Selection](https://arxiv.org/abs/2608.07545) by Yifan Zhang, Yutong Dai, Juntao Tan and 9 others · [Hugging Face](https://huggingface.co/papers/2608.07545), paper of the day for August 14, 2026 · [code](https://github.com/SalesforceAIResearch/Beagle)

An AI agent is more than a model. It is also the prompts, tools and notes wrapped around the model, and those can be edited without touching the model at all. DarwinX, from Salesforce AI Research, asks how to edit them well: how to keep an agent improving without letting each fix quietly cost it something it could already do.

### The edit that breaks something

Take a browser job: add a tag to a patient record. A prompt that says make the change, take a screenshot, stop, lets an agent call it done on the strength of a picture, not on whether the change was saved. That is our reading of the prompt, not a run the paper reports. Agents get tuned the way code does: find a failure, add a fix, run the tests. The catch is that a fix aimed at one kind of task can quietly break another, and the tests you run are usually the ones you just fixed.

{% viz scene="books/same-model-new-shell/chapter-1" section="chapter-1" cue="0" from="0.000" to="112.863" title="The Edit That Breaks Something" %}
{% endviz %}

So the search needs a judge it can trust: the benchmark's own checker, run over the whole suite, and run more than once, because a single pass or fail on one run is noisy.

### An edit has to earn its place

DarwinX picks a promising harness from its archive, has a model propose one small addition aimed at one failing task, reading a failed run, a stronger solver's win or the agent's own passes and fails, and keeps it only if it solves something new without giving up more than a small tolerance of what its parent solved. On Terminal-Bench a candidate is screened on three runs per task and steers later rounds only after five runs of the full suite.

{% viz scene="books/same-model-new-shell/chapter-2" section="chapter-2" cue="0" from="0.000" to="108.016" title="An Edit Has to Earn Its Place" %}
{% endviz %}

Rejected and weaker variants stay in an archive, because one that loses overall may hold the edit another branch needs. Two specialists can be merged, and the child is kept only if it holds both sets of wins.

### Check before you say done

The evolved browser harness finishes the tag job differently: it writes down what a right result looks like, checks the screen and the saved state against it, and reloads the page before it stops. All seven skills the evolved harness added on Terminal-Bench are the same habit, and none adds domain knowledge.

{% viz scene="books/same-model-new-shell/chapter-3" section="chapter-3" cue="0" from="0.000" to="107.818" title="Check Before You Say Done" %}
{% endviz %}

The extra effort is not spread evenly. It goes where the first try fell short, and a plain harness at a higher effort setting scored about five points lower. The biggest gains were on machine learning and scientific computing tasks and on database tasks. Keeping old wins is a trend, not a promise: 9 of 88 tasks still got worse.

### The test it never saw

The paper climbs a ladder of tests that sit further and further from the tasks the search saw: the same suite, held-out terminal tasks, real browser tasks after evolving only on made-up ones, and a different benchmark.

{% viz scene="books/same-model-new-shell/chapter-4" section="chapter-4" cue="0" from="0.000" to="116.971" title="The Test It Never Saw" %}
{% endviz %}

On Terminal-Bench the original scored 75.5% (plus or minus 3.5 in the paper's table) and the evolved harness 83.2% (plus or minus 1.2); even under the strictest accounting the paper reports, the evolved score is roughly 82%. On the browser tasks, runs that took shortcuts counted as failures, and invalid runs fell from 293 to 17 while the audit-clean pass rate rose from 43.5% to 93.0%. Gains held on the rungs that have a baseline, but not equally. The merge's lead on the held-out tasks (28 of 41, on Opus 4.8) is a single task, and on SWE-bench Verified every harness lands within a few points of the others, with no original-agent baseline there.

### Where this comes from

The paper is DarwinX: Evolving Agent Harnesses Through Natural Selection, by Yifan Zhang, Yutong Dai, Juntao Tan, Luyu Yang, Rishi Mullur, Thai Hoang, Zhiyuan Hu, James Zhu, Phil Mui, Silvio Savarese, Ran Xu and Zeyuan Chen at Salesforce AI Research (arXiv 2608.07545). The code is the Beagle repository at github.com/SalesforceAIResearch/Beagle. Still open: which part of the system, the archive, the merge or the checking habit, does the work, since the experiments only test them together; in the browser run every merge was reverted. The held-out search did less well on a second base model: on GPT-5.5 it reached 56.1%, below a neutral agent's 61.0%. And the search costs many repeated runs per candidate, so it fits an offline job better than a live one.
