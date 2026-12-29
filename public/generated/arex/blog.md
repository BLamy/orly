# The Answer Audits Itself

**Paper:** *AREX: Towards a Recursively Self-Improving Agent for Deep Research*<br>
**Authors (as listed by arXiv):** Shuqi Lu, Chaofan Li, Kun Luo, Zhang Zhang, Hui Wang, Hongwang Xiao, Zheng Liu, Lei Xiong, Jiahao Wang, Sen Wang, Xiyan Jiang, Wanli Li, Yuyang Hu, Hongjin Qian, Bingyu Yan, Ziyi Xia, Yingxia Shao, Kang Liu, Zhicheng Dou, Di He, Chaozhuo Li, Qiwei Ye, Zhongyuan Wang, Zheng Liu<br>
**Stable identifier:** arXiv:2607.21461<br>
**Hugging Face:** https://huggingface.co/papers/2607.21461<br>
**Canonical paper:** https://arxiv.org/abs/2607.21461<br>
**PDF:** https://arxiv.org/pdf/2607.21461<br>
**Project page:** https://vectorspacelab.github.io/arex-model/<br>
**Official code:** https://github.com/VectorSpaceLab/arex-model

Deep-research agents have an awkward imbalance. Finding one answer that
satisfies several constraints at once can require a wide and expensive search.
Once a candidate exists, however, checking its date, location, provenance, and
relationships can be much more direct. AREX builds a recursive control loop
around that discovery–verification asymmetry: research produces a provisional
answer, verification diagnoses it, and the diagnosis determines whether to
accept, refine, or restart.

The paper describes the full recursive system and its training recipe. The
public repository exposes a narrower but concrete quickstart: a ReAct-style
inner loop, XML tool-call parsing, web and scholarly search, page visits,
evidence extraction, and a growing message history. The outer
accept/refine/restart controller and the learned `update_context` mechanism are
paper mechanisms; they are not implemented by the released quickstart. This
explainer keeps that boundary visible throughout.

### 1. The Expensive Guess

A difficult research question often asks for a joint fit rather than an
isolated fact. Imagine that a candidate must satisfy a time constraint, a
place constraint, a source-quality requirement, and a specific relationship.
Each constraint admits many possibilities, but their intersection can be
small. The first chapter renders that situation as a large field of candidates
covered by four overlapping lenses.

{% viz scene="books/arex/chapter-1" section="chapter-1" cue="0" from="0.000" to="65.614" title="The Expensive Guess" %}
{% endviz %}

Longer search is not automatically better search. An early mistaken premise
can persist, a depleted direction can be revisited, and a long trajectory can
accumulate evidence without closing the actual gaps. AREX instead treats the
first answer as provisional. That changes the problem from “search everywhere”
to a set of answer-specific checks.

The unresolved checks are useful state, not merely failure labels. They specify
what the next round should investigate while the supported claims remain
available. This is the paper’s central asymmetry: discovery is costly, but
constraint-wise verification can turn partial correctness into a focused
research objective.

### 2. Evidence on a Tape

The released repository makes the core of the inner loop inspectable. In
`src/arex_client.py`, the run begins with a system research policy and the user
question. The model may answer with one or more tagged function calls.
`extract_fn_call_multi` in `src/arex_tool_schema.py` extracts the function name
and parameter payloads instead of treating the call as ordinary prose.

{% viz scene="books/arex/chapter-2" section="chapter-2" cue="0" from="0.000" to="74.797" title="Evidence on a Tape" %}
{% endviz %}

`src/arex_http_tools.py` dispatches those actions to configured HTTP services.
Search and scholarly search issue queries; a visit action retrieves page
content. Returned material is formatted as a `<tool_response>` observation and
appended to the same message list. The next model call therefore sees the
question, prior reasoning, actions, and evidence as one growing tape.

Page visits have an additional guard. The client bounds long page content and
can call a separate extractor so the observation retains material relevant to
the current goal. This is the quickstart’s page-summary path; it should not be
confused with the paper’s learned cross-round `update_context` tool.

The loop repeats after every observation. The default `AREX_MAX_ROUNDS` is
600, which is a ceiling rather than a promise that every question should use
600 actions. The runner does not check the tape's length against the model's context window, so a long run can fail before it gets there. When the model response contains no tool call, the runner removes
hidden reasoning tags and returns the remaining plain-text answer.

### 3. The Confidence Gate

The paper adds an outer control loop beyond that public quickstart. A completed
research trajectory emits a structured finish containing a provisional answer,
supporting evidence, and a confidence score. The score is intended to reflect
whether the answer is complete, internally consistent, grounded in suitable
sources, and current enough for the question.

{% viz scene="books/arex/chapter-3" section="chapter-3" cue="0" from="0.000" to="72.299" title="The Confidence Gate" %}
{% endviz %}

If confidence clears the acceptance threshold, the outer loop returns the
answer. If it does not, the controller evaluates the trajectory’s
recoverability. A run with reliable findings and identifiable gaps is worth
refining; a noisy or misleading trajectory may be safer to restart from the
original problem.

Recursive rounds are bounded. When no round clears the threshold, the paper’s
controller keeps the strongest completed candidate instead of recursing
forever. Verification is therefore a control signal with three meanings:
accept when the evidence is strong, refine when progress is recoverable, and
restart when the current state is more liability than help. The score can still be wrong: in the paper, 39 to 45 percent of wrong answers scored 60 or higher, and the threshold is never given a value.

### 4. Keep the State, Lose the Clutter

A long trajectory carries both valuable state and accumulated debris. Verified
findings, source identifiers, open constraints, candidate rejections, and the
current plan can all matter later. Duplicate observations, superseded
conclusions, and obsolete plans usually do not. Keeping everything can bury
the next useful action; blindly truncating by age can erase the evidence that
made the trajectory recoverable.

{% viz scene="books/arex/chapter-4" section="chapter-4" cue="0" from="0.000" to="73.829" title="Keep the State, Lose the Clutter" %}
{% endviz %}

The paper introduces a learned `update_context` action. Rather than applying a
fixed sliding window, the agent invokes the tool when the research state has
meaningfully changed. The update folds history by semantic role. Verified
facts stay attached to their provenance, while unresolved requirements,
current candidates, concerns, rejections, and the next plan become an explicit
compact state.

The discarded material is not selected merely because it is old. Repeated
observations, conclusions replaced by stronger evidence, and plans for already
resolved subproblems can disappear. New actions then append after the compact
state, allowing the next round to continue without reconstructing progress
from the entire transcript.

The paper describes updates after events such as resolving a subproblem,
rejecting a candidate, reconciling conflicting evidence, or changing the plan.
This full learned mechanism is not present in the official quickstart. The
released code has a separate page-extraction summary used to bound a visited
document before appending it to the inner loop.

### 5. Reward the Turning Point

Training a long-horizon research agent requires more than rewarding the final
answer. The paper begins with teacher trajectories that include analysis,
tool calls, observations, and a structured finish. Its quality-control process
filters trajectories with invalid tool use, ignored observations,
evidence-inconsistent answers, or claims that cannot be reconstructed from the
record.

{% viz scene="books/arex/chapter-5" section="chapter-5" cue="0" from="0.000" to="76.593" title="Reward the Turning Point" %}
{% endviz %}

An outcome reward can tell the learner whether the completed trajectory
succeeded. It cannot identify which intermediate turn found decisive evidence,
repaired a bad hypothesis, or chose the productive next query. AREX marks a
small set of these key turning points and replays them during mid-training so
the learner sees the local decisions that made the successful path work.

During reinforcement learning, successful trajectories receive a bounded
auxiliary bonus at those marked steps. The shaping signal is not allowed to
replace the outcome objective; it adds localized credit while remaining tied
to a trajectory that ultimately worked.

The paper aggregates first across steps and then across trajectories. That
hierarchical normalization prevents a long run from collecting more influence
merely because it contains more tokens or actions. The training recipe produces
a dense four-billion-parameter model and a sparse model with ten billion active
parameters, connecting the recursive inference design to concrete trained
agents. One limit stays open: key-step labels need a verifiable reference answer, and the paper leaves research with no answer key to future work.
