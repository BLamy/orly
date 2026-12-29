# The Electric Forest Loop

A coding agent finishes a task, runs its tests and reports: it works. That is two words, and nothing else. A code review can't settle it, because a reviewer reads the diff, and the diff only tells the author's story. Anything the diff leaves out, such as an edge case, a race or a path that never ran, slips under the approval.

The Electric Forest repository is built by agents under one rule. A builder being satisfied is a claim. A deterministic recording of the run that satisfied them is evidence. This is how that rule is enforced: a builder who records, a critic who tries to break the claim, a budget that stops the loop from grinding forever, and a reason this beats asking a second model for a review.

### A claim is not evidence

The loop has two agents on each attempt and a third that reviews failures. The builder implements the task and records its run. The critic is a fresh session that never wrote the code, and its job is to refute the claim. A progress critic joins only after failed runs.

{% viz scene="books/electric-forest-loop/chapter-1" section="chapter-1" cue="0" from="0.000" to="116.328" title="A Claim Is Not Evidence" %}
{% endviz %}

Evidence has two layers. For the browser it is a Replay QA journey: every action, the rrweb timeline, the console and network findings. For the system underneath it is the event log, which is append-only and offset-addressed, with canonical JSON events. A claim is tied to a point in that evidence, because a finding without a citation anyone can jump to is not a finding. Only the critic can mark a task verified; the status is terminal and nobody else sets it.

### The builder's workshop

Every task has a folder, and the folder is the workshop. The spec is its readme.md. Scratch space inside it is for throwaway scripts and dead ends, and it is never committed. The evidence folder is committed and permanent.

{% viz scene="books/electric-forest-loop/chapter-2" section="chapter-2" cue="0" from="0.000" to="120.929" title="The Builder's Workshop" %}
{% endviz %}

Before any claim the code climbs five gates in ascending cost: format, lint, type check, tests, build. A failure at any gate returns the builder to the top, because a fix applied mid-pipeline never re-earned the earlier gates. One fresh auditor runs the gates once for the candidate; the recorded evidence run is the Replay QA journeys, and it does not rerun an unchanged passing gate. The builder makes every behavior the diff changes execute during that run, then commits the event-log dumps, digest files and Playwright traces to evidence/. The claim records the commit hash, the exact commands, the evidence and one paragraph on what the run shows. Journeys run on dedicated fixtures with least privilege, and no production credentials or unrelated workspace data go to the outside service.

### The critic attacks

The critic starts with no memory of the work. One lead critic works through the attacks in turn in a single disposable worktree, and a fresh skeptic cross-examines every finding it raises. The critic can't convict on its own.

{% viz scene="books/electric-forest-loop/chapter-3" section="chapter-3" cue="0" from="0.000" to="156.234" title="The Critic Attacks" %}
{% endviz %}

For each acceptance criterion it writes a falsifiable prediction before it looks. It interrogates the recording the builder cited, evaluating expressions at any execution point rather than rerunning the app. It checks each changed hunk against the recording: unexercised code is either unproven, so record a run that reaches it, or dead, so delete it. It sabotages a scratch copy to confirm the builder's tests go red, since a measuring apparatus that survives its relevant mutation is blocking. It fuzzes with its own inputs: malformed events, out-of-order appends, concurrent writers, truncated streams. The verdict is verified, refuted or needs-evidence, and every finding cites a point.

### The budget and the loud stop

A refuted task goes back to the builder with the critic's report. That rework is metered in rounds of three, and after failed runs 3, 6 and 9 a separate progress critic decides whether the loop is converging or death-spiraling.

{% viz scene="books/electric-forest-loop/chapter-4" section="chapter-4" cue="0" from="0.000" to="133.923" title="The Budget and the Loud Stop" %}
{% endviz %}

Progress means old findings closed or narrowed by a general invariant, with new counterexamples that go deeper or more compositional. Renamed findings, narrow exceptions and repeated counterexamples are a death spiral. A progressing verdict earns only the next window of three, and uncertain means stop. Ten is the ceiling for one task shape. A failed run 10 starts one decomposition probation with a budget of three runs shared across all the children, and if that fails the project flips to invalid_loop. The flip is recorded with its reason and committed. It is a loud stop for a human: the loop never resumes itself, and routing around the stop would itself refute the loop.

### Why a critic beats a reviewer

A reviewer can only agree or disagree with the story in the diff. It can't see the hunk the evidence never ran, a test feeding on golden values computed by the code under test, or a stream server left warm from development.

{% viz scene="books/electric-forest-loop/chapter-5" section="chapter-5" cue="0" from="0.000" to="140.943" title="Why the Critic Beats a Reviewer" %}
{% endviz %}

The critic holds the run. The builder cites a Replay QA run of the final journey, with a Replay recording attached where one exists. Replay's MCP tools can read uncaught exceptions, network requests and console output, and evaluate an expression at any moment of the recording. Team recordings need an authorization header; only public recordings work without one. If Replay is unavailable, browser evidence falls back loudly to Playwright plus console and network checks, the claim says Replay: N/A with a reason, and a local recording is never swapped in.

### Where this comes from

This article rests on the Electric Forest repository (AGENTS.md, .eforest/loop.md, docs/doctrine/evidence.md, and the verify-task and work-queue workflows, at commit 2809917b) and on the Replay documentation for its MCP overview and tools. It leaves out the decomposition critic's full rules, the recovery path after a human approves a stop, and the details of the Replay recording itself. The roadmap lists broader thrash detection as planned work, so the book doesn't treat it as built.

**Main sources:** [BLamy/electric-forest](https://github.com/BLamy/electric-forest/tree/2809917b2c554adafcc8c273f7db65d9ca79ded4) · [Replay MCP tools](https://docs.replay.io/basics/replay-mcp/tools) · [Replay MCP overview](https://docs.replay.io/basics/replay-mcp/overview)
