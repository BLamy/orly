# The Runbook Remembers

This explainer covers **StateM: Reaching 95.3% Raw Accuracy, or a $15 Frontier Run, on Terminal-Bench 2.1 via Harness Scaling** by Ziheng Qin, Yaxin Lu, Zhangyang Atlas Wang, and Kai Wang. The stable paper identifier is **arXiv:2608.15089**. It was the #1 Hugging Face Daily Paper for 2026-08-18 with 221 visible upvotes when selected; the next two papers showed 115 and 108.

StateM is an agent-native runtime for turning a long procedure into explicit states, checked transitions, per-run durable records, and versioned practices. This book is grounded in the [paper](https://arxiv.org/abs/2608.15089), its [Hugging Face page](https://huggingface.co/papers/2608.15089), and the official [`henryqin1997/statem`](https://github.com/henryqin1997/statem) repository at commit `45b71b7d7a1942f561543f80317c4755db60de21`.

### Chapter 1 · When the Trace Forgets

A long agent run naturally accumulates commands, observations, retries, and repairs. That append-only trace is valuable evidence, but it becomes an unreliable place to hide the only copy of the plan. StateM separates the two concerns: a versioned runbook describes nodes and legal edges, while a per-run state record owns the current node, its entry identifier, and the obligations attached to leaving it.

{% viz scene="books/statem-durable-runbooks/chapter-1" section="chapter-1" cue="0" from="0.000" to="89.835" title="When the Trace Forgets" %}
{% endviz %}

In `statem/core.py`, `StatemSpec` loads and validates the shared graph. `StatemRuntime.start` creates or resumes a run whose record includes `spec_hash`, `current`, `current_entry_id`, options, and history. `cur` then returns the current prompt, entry-scoped dynamic-check summary, static exit checks, and legal next edges. The model still has broad autonomy inside a phase; the durable record becomes authoritative at the boundary.

### Chapter 2 · The Gate Before Goto

The key operation is not “advance”; it is “prove this source state is ready to leave.” `StatemRuntime.goto` resolves the target edge, executes the current node's `before_transfer` items, loads current-entry `dynamic_before_transfer` checks, evaluates the edge condition, then runs the source `out_hook` and edge hook before it commits `current = target`. The target entry hook runs only after the new state and entry identifier exist.

{% viz scene="books/statem-durable-runbooks/chapter-2" section="chapter-2" cue="0" from="0.000" to="90.899" title="The Gate Before Goto" %}
{% endviz %}

The verification guide distinguishes kinds of evidence instead of treating every shell command as equally meaningful. Static checks encode invariants known when the runbook is authored. Dynamic checks live under the current node entry, so task-specific evidence cannot silently leak into a later attempt. Freshness can prove that a receipt belongs to the current run, but the guide explicitly warns that freshness is not semantic correctness.

Hooks have a different failure boundary. An `out_hook` can persist progress before departure, and an edge hook can prepare the transfer, but arbitrary external effects are not transactional. The implementation delays its own state commit until blocking hooks pass; retry or compensation for effects outside the runtime remains the runbook author's responsibility.

### Chapter 3 · Crash, Resume, Rebind

The runbook is shared, but runtime progress is isolated by run identifier. `start` writes a distinct state record for each run, and the code updates it through a temporary file plus `os.replace`. Each phase entry receives a fresh entry ID; transition attempts and hook results accumulate in history without merging two agents' current positions.

{% viz scene="books/statem-durable-runbooks/chapter-3" section="chapter-3" cue="0" from="0.000" to="105.912" title="Crash, Resume, Rebind" %}
{% endviz %}

On resume, `start` reloads the specification, refreshes the stored spec path and hash, ensures the current entry exists, and appends a resume event. `statem cur` restores the active prompt, checks, and legal next states; `statem history` restores the recent path. The entry hook can reload a compact durable artifact such as `progress.md`, but neither the implementation nor the paper claims to recover unsaved work, hidden model thoughts, or arbitrary external side effects.

`integrations/hooks/statem_stop_hook.py` uses the same state boundary at host shutdown. It allows a stop when the current state is terminal or has no outgoing transitions. Otherwise it returns a continuation prompt containing the current phase, legal next states, and the command needed to inspect the run. This is durable control, not a promise that every effect can be replayed.

### Chapter 4 · What the Harness Learns

The paper tests harness scaling by changing procedural control around fixed models. On Terminal-Bench 2.1, the reported StateM profile lets GPT-5.5 xhigh reach 92.1%, against a published 83.1% reference that was not rerun. Frozen transfer to GPT-5.6 Sol reaches a reported 95.28% raw public submission score, while GPT-5.6 Luna moves from 76.7% to 85.4%. The 95.28% headline is explicitly pre-adjudication: the submission pull request remained open. Scoring the four review-flagged rewarded runs as zero gives 94.38%, and scoring all nine flagged runs as zero gives 93.26%.

{% viz scene="books/statem-durable-runbooks/chapter-4" section="chapter-4" cue="0" from="0.000" to="121.915" title="What the Harness Learns" %}
{% endviz %}

Exact procedural transfer is not universal. Applying the frozen GPT-oriented profile to DeepSeek-V4 Flash changes the paper's score from 82.7% to 82.0%. Retaining the runtime and failure-analysis method while adapting concrete checks under standard timeouts yields 88.09%. BusinessBench shows the same selectivity: Budget Approval and Machine Operating improve strongly, two other families got worse under the first frozen profiles, and the held-out family average rose only 0.55 points.

The reusable lesson is therefore a hierarchy. Durable state boundaries, visible routing, and failure analysis can travel broadly. Model-specific checks must be reshaped, and generic procedure that does not fit should be removed. Harness scaling complements model scaling by making procedural control explicit enough to test, version, adapt, and reuse—not by declaring one runbook universal.

### Sources

- [Hugging Face Daily Paper: StateM](https://huggingface.co/papers/2608.15089)
- [Canonical paper page: arXiv:2608.15089](https://arxiv.org/abs/2608.15089)
- [Paper PDF](https://arxiv.org/pdf/2608.15089)
- [Official project page](https://henryqin1997.github.io/statem/)
- [Official code repository](https://github.com/henryqin1997/statem), source revision `45b71b7d7a1942f561543f80317c4755db60de21`
- `statem/core.py`
- `design.md`
- `docs/verification-guide.md`
- `integrations/hooks/statem_stop_hook.py`
