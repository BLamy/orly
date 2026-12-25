# No Foreman Needed

**Paper:** [Self-Managing Agent Teams Achieve Collective Intelligence](https://arxiv.org/abs/2612.34628) by Xinglang Zhang, Hang Li, Donglin Bai and 3 others · [Hugging Face](https://huggingface.co/papers/2612.34628), paper of the day for December 22, 2026

Most teams of AI agents have a boss. Either a designer fixes the roles and the team size before the work starts, or one lead agent hands out every job. This paper from Microsoft Research Asia and two universities asks what happens when the agents doing the work are allowed to manage the team themselves: to add teammates, retire, pause, and keep a shared set of notes honest. The authors call the result Self-Managing Agent Teams, or SMAT.

### The gap nobody filled

The authors traced three teams rebuilding the video tool FFmpeg from nothing but its manual and a working copy. All three noticed that encoders were missing.

{% viz scene="books/no-foreman-needed/chapter-1" section="chapter-1" cue="0" from="0.000" to="108.554" title="The Gap Nobody Filled" %}
{% endviz %}

Only the team whose members could add teammates built both. The fixed-size team had nobody free to claim the job, and the lead in the orchestrator-led team never assigned it.

### Four small powers

SMAT gives every member four operations over the team: recruit, retire, wait and wake. New members get the same authority as the ones who recruited them.

{% viz scene="books/no-foreman-needed/chapter-2" section="chapter-2" cue="0" from="0.000" to="110.894" title="Every Member Is a Manager" %}
{% endviz %}

Team size then follows the work. On Ctags the team grew to 19 and shrank to 5; on FFmpeg it kept recruiting well into the second hour. There is no target size; on ProgramBench the harness only caps the total at 100 members, retired ones included.

### Notes that stay true

A growing team needs a shared board, and a board that only fills up misleads its readers. In SMAT any member can edit or delete a note, so claims stay current.

{% viz scene="books/no-foreman-needed/chapter-3" section="chapter-3" cue="0" from="0.000" to="106.566" title="Notes That Stay True" %}
{% endviz %}

In the fixed team, members found outdated claims 484 times; in SMAT, never. On FFmpeg the structural change did most of the work, and the board fixes added about three to four points on top at comparable cost.

### What it bought, and where it stops

On the five hardest ProgramBench programs, SMAT averaged about nine percentage points above a fixed team of 32 at 43 percent lower cost, and it built an SMT solver from scratch in three hours.

{% viz scene="books/no-foreman-needed/chapter-4" section="chapter-4" cue="0" from="0.000" to="105.701" title="What It Bought" %}
{% endviz %}

The solver result comes from the authors' own machine, not the official contest, whose hardware and time limits they could not reproduce. Against the published winning scores, SMAT fell short on one track, Incremental, where the contest allowed up to 1,200 seconds a script and the authors' machine 10. The authors also say how well members organize depends on the underlying model, and how to teach models when to recruit is still open.

### Where this comes from

This book is based on Self-Managing Agent Teams Achieve Collective Intelligence, by Xinglang Zhang, Hang Li, Donglin Bai, Yiqiu Guo, Xueting Han and Jing Bai (arXiv 2612.34628). The authors say code will be released at github.com/microsoft/SMAT; when this book was written that repository was not yet public. Still open: benchmarks built to measure collective intelligence rather than a single agent's, and how to train models to judge when recruiting help is worth it.
