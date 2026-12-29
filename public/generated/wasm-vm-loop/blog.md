# The wasm-vm Proof Loop

wasm-vm is a from-scratch virtual machine written in Rust. Agents build it one task at a time, from a single ordered queue. At the time of writing, the queue file reads 559 of 760 tasks verified. The emulator is not the interesting part. The interesting part is the rule that decides when a task counts as done.

The rule is short. An implementer being satisfied is a claim. A deterministic recording of the run that satisfied them is evidence. No task reaches verified on claims. A separate, adversarial session has to interrogate the evidence, hold it against the diff, and fail to refute it. If you take one idea away, take this one: ask for something a skeptic can check, not for the author's confidence.

### A claim is not evidence

Every task lives in one queue, tasks/QUEUE.md. A worker takes the highest-priority task whose dependencies are all verified, reads the task file, builds it and runs it. When it says it works, that is a claim and nothing more.

{% viz scene="books/wasm-vm-loop/chapter-1" section="chapter-1" cue="0" from="0.000" to="98.078" title="A Claim Is Not Evidence" %}
{% endviz %}

A task moves from pending to in-progress to implemented. Verified is terminal, and only the verifier can set it. Only one task is in flight at a time. Landed work that has no current proof is called verification-debt. It is parked outside the active lane, neither active nor verified. So a task that has landed is not automatically a task that has been verified.

### The worker records the run

The worker picks gates by risk and runs them in ascending cost. A failure at any stage returns it to the top. Then it can run the code however it likes, and none of that counts. When it is satisfied, it runs the final validation once more under recording.

{% viz scene="books/wasm-vm-loop/chapter-2" section="chapter-2" cue="0" from="0.000" to="111.998" title="The Worker Records the Run" %}
{% endviz %}

The full gate order is cargo fmt --check, then cargo clippy -- -D warnings, then native tests, then the wasm32 build. The recording is the guest layer: every retired guest instruction and architectural state digests. On 2026-09-01 the repository waived the older host layer, rr, so no rr trace is required for any task. The evidence of record is the guest layer, with instruction traces, state digests and Spike or QEMU differentials. The E3-T15 task froze one native run as trace fnv64=2055fdb40425bcb7, trace retired=4125455605, a state sha256 and outcome=Exited(0).

### The critic attacks the tape

The critic is a fresh session and never the one that wrote the code. It attacks in two ways. It looks for one point where the program contradicts the claim, and it predicts the value before it looks. It also looks for changed code that the recording never ran.

{% viz scene="books/wasm-vm-loop/chapter-3" section="chapter-3" cue="0" from="0.000" to="121.544" title="The Critic Attacks the Tape" %}
{% endviz %}

The verdict's first line is VERDICT: verified, refuted or needs-evidence, and each finding gives a prediction, an observed value, a citation and a demand. The charter's example is an addiw that should have sign-extended x5 to 0xffff_ffff_ffff_ff00 but showed 0x0000_0000_ffff_ff00 at trace line 91442. That entry is an example in the charter, not a real log. A verdict does not last forever. Predictions that HELD are carried forward only while the code, its dependency boundary and the evidence digest are unchanged. If runtime semantics change, the task goes back to in-progress and the gates chosen by its risk run again.

### Refuted means start over

A refutation sends the task back to in-progress with the critic's report as new context. The worker starts again from the top, because a fix applied halfway never re-earned the earlier gates. The status change is written into the queue file, so everyone sees the task.

{% viz scene="books/wasm-vm-loop/chapter-4" section="chapter-4" cue="0" from="0.000" to="117.817" title="Refuted Means Start Over" %}
{% endviz %}

The networking task E3-T14 shows it. Its log records an implementation at 01f901a that was refuted, a rework at 6bbbe9c that was refuted again, and a rework at a74a46c that was verified. When a task is verified, the critic promotes what it checked into committed tests, golden traces, fuzz seeds or verify targets. It may also discard an artifact with a one-line reason, so the suite keeps what earlier critics kept, not every trap. A refuted task promotes nothing.

### Why the critic beats a reviewer

A reviewer reads the diff, which is the author's account of the change. It cannot see a register that failed to sign-extend, a buffer that grew without bound or a branch that never ran. The critic holds the recording and checks it at a numbered line, by digest.

{% viz scene="books/wasm-vm-loop/chapter-5" section="chapter-5" cue="0" from="0.000" to="110.861" title="Why the Critic Beats a Reviewer" %}
{% endviz %}

The critic also goes further, in proportion to risk. Low-risk work gets no automatic cold clone, sabotage check or novel attack. High-risk work gets the full charter: independent seeds, a clean clone and a sabotage check of the new tests. For concurrency, since the rr waiver, repeated chaos and stress runs of the deterministic harnesses over varied seeds and schedules stand in for rr chaos recordings. The price is that a recording has to exist, which is why the worker is told to make the recorded run count.

### Where this comes from

This rests on the wasm-vm repository's AGENTS.md (the one rule, the worker protocol, the verifier charter and the 2026-09-01 policy update), tasks/README.md, tasks/QUEUE.md, the evidence folders for E3-T15 and E3-T14, and the E3-T14 task file. The project page for rr supports what rr records. The book does not say how the emulator works inside. It does not show that this process finds more bugs than plain review, because the sources make no such measurement. The counts change as the queue moves, and the chapter 3 example comes from the charter, not from a real task.

**Main sources:** [BLamy/wasm-vm](https://github.com/BLamy/wasm-vm/tree/24e2a1a639993394f6dbddc74970eeeac8c0f054) · [rr project page](https://rr-project.org/) · [riscv/riscv-isa-manual](https://github.com/riscv/riscv-isa-manual/tree/2c955229b05f39d2dd4762eb2d96d3b7e4051f75)
