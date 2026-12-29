# The Progress Judge

Most agent loops pair a builder with a critic. The builder claims the work is done, and the critic tries to break the claim. That pairing catches a bad attempt. It does not catch a task that comes back refuted again and again, with fair findings every time, and never gets closer to done. Each verdict is reasonable. The trouble is only visible when you look at the sequence.

This book follows one answer, written down in the electric-forest repository's loop spec and work queue: a third role, called the progress critic here and the judge in the video, that reads the sequence. It also covers what the loop does when it must stop, and what the design does not yet do.

### A loop that reworks forever

Picture each refuted run as a dot: how many findings it raised, and how deep they reach. A healthy rework narrows. Old findings are closed or narrowed by a general invariant, tests and evidence pile up, and newly found failures move to deeper or more compositional cases. An orbit looks different: the same kind of failure, repainted.

{% viz scene="books/the-progress-judge/chapter-1" section="chapter-1" cue="0" from="0.000" to="124.282" title="The Loop That Lies to Itself" %}
{% endviz %}

Verified does not mean zero findings. The critic's verdict rule is that a task is verified when no blocking item stands, and follow-ups are logged as non-refuting. Nor is the trajectory invisible. A rework builder is told to read the task readme's Verification log, where every verdict is kept. What nobody is asked to do is plot them, and the loop's progress critic reads only three runs at a time.

### Rounds of three, and the progress critic

The work queue meters rework in rounds of three, with audits after failed runs 3, 6 and 9. At each audit a fresh session, one that never built or judged any run in its window, receives the complete reports of those three runs, oldest first, and rules on whether the rework is converging.

{% viz scene="books/the-progress-judge/chapter-2" section="chapter-2" cue="0" from="0.000" to="133.417" title="Rounds of Three, and the Judge" %}
{% endviz %}

The repo calls this role the progress critic. Its ruling has a fixed shape: an assessment that is one of progressing, death-spiral or insufficient-evidence, plus a rationale, cited evidence and at least one actionable next focus. Only progressing allows another run. Reworded findings, one-off exceptions, weakened gates, a surviving identical counterexample and regressions are all named as not progress. A progressing ruling has to cite evidence selected from a catalog resolved at a commit, and an uncertain audit stops the loop. Only a person can open a recovery window, and it ends at most three runs after the recorded stop.

### The planned thrash check, and the ceiling

One further stop is described but not built. A pending task, E6-T10, specifies a fingerprint for each refutation. If a second refutation has the same fingerprint, the loop would stop at once with the reason repeated-finding, even with retries left. Changing only prose or order would not evade it, while a materially different cited location would not collide.

{% viz scene="books/the-progress-judge/chapter-3" section="chapter-3" cue="0" from="0.000" to="125.097" title="Thrash, the Cap, and the Loud Stop" %}
{% endviz %}

What runs today is the audit schedule and a ceiling. Ten is the absolute ceiling for one task shape. A non-verified verdict at run ten starts a decomposition probation: one global budget of three runs across all the children, not three per child. If no child is verified by the third probation run, the loop records invalid_loop. A human can authorize a recovery window instead; one task in the repo ran under such a ceiling of 13.

### When to stop honestly

A loop with no limit turns a hard bug into an open-ended bill. A bare small cap kills work that needed more attempts. With a reader on the trajectory, the cap can be generous, because circling is caught at the first audit instead of at the cap.

{% viz scene="books/the-progress-judge/chapter-4" section="chapter-4" cue="0" from="0.000" to="118.243" title="When to Stop Honestly" %}
{% endviz %}

The stop itself is a first-class result. A project is in one of four states: building, complete, paused or invalid_loop. Invalid_loop is a loud stop: the loop writes the reason into statusReason in .eforest/project.json, commits it and waits for a human. It must not resume itself, and the spec says routing around it is itself a refutation of the loop.

### Where this comes from

This rests on the electric-forest repository (BLamy/electric-forest): the loop spec .eforest/loop.md, the work-queue.js, implement-task.js and verify-task.js workflows, and the pending task E6-T10 for the fingerprint plan. It leaves out how the evidence catalog is built, the many one-off recovery bridges for individual tasks, and any measure of how well the audits catch real orbits. The numbers in the pictures about findings and attempts are made-up examples.

**Main sources:** [BLamy/electric-forest](https://github.com/BLamy/electric-forest/tree/2809917b2c554adafcc8c273f7db65d9ca79ded4)
