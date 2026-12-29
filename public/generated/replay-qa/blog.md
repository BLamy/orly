# Replay QA

Someone tells you the checkout is broken. Someone else tells you it works. The claims are opposites, but they do not cost the same to believe. One bad moment is enough for the first. The second is about every moment the app can be in, and a few green checks leave almost all of them unexamined.

Replay QA is built around that gap. You give it your app's address, an agent walks the app in a real browser, and every run produces a Replay recording. One rule follows: works, fixed and green are expensive claims, and each needs a recording behind it.

### Broken is cheap, works is expensive

Dijkstra put the asymmetry in one line in *The Humble Programmer*: testing is an effective way to show the presence of bugs, but hopelessly inadequate for showing their absence. One failing moment makes a bug report believable. A claim that nothing fails needs evidence about all of them.

{% viz scene="books/replay-qa/chapter-1" section="chapter-1" cue="0" from="0.000" to="102.229" title="The Expensive Claim" %}
{% endviz %}

Cheap is relative. Replay's pages say a flaky bug depends on network timing, and that an engineer can lose an afternoon reproducing it. So a report is cheap to start believing, not always cheap to check. For a public app, a URL is enough setup. A login wall needs test logins, and an app that runs only on your computer needs the managed reverse proxy.

### Every run is a recording

A test run executes journeys, each a named user flow written as a description. Once Replay QA has run a journey and is confident, it records concrete steps. Each journey run is backed by a Replay recording of the full browser session.

{% viz scene="books/replay-qa/chapter-2" section="chapter-2" cue="0" from="0.000" to="101.259" title="Every Run Is a Recording" %}
{% endviz %}

Replay does not film the screen. Replay Browser records the inputs to the runtime, so replaying re-runs the same execution. The docs put recording at about a Mb per second on average, with about 3% overhead. Session Replay tools replay the DOM; Runtime Replay re-runs the runtime. An HTTP 500 means the server hit an unexpected condition and could not fulfil the request. It does not promise that nothing happened on the server: Stripe's docs describe failed or partly failed work being retried to completion. Each project also has a credit budget and a bug limit. When the budget is reached, the project pauses and the chat says so.

### The agent reads the tape

After the run, the agent does not report from memory. It re-reads the recording, finds the odd request, and asks the recording what it was. The one network cell that stands out is the payment request, and it came back 500.

{% viz scene="books/replay-qa/chapter-3" section="chapter-3" cue="0" from="0.000" to="98.682" title="The Agent Reads the Tape" %}
{% endviz %}

A moment in a recording is an execution point, and a point link opens Replay DevTools at exactly that moment. A bug is filed only after Replay QA has confirmed it against the recording and checked that it is not a duplicate. The agent gathers evidence through Replay MCP, and a judge model checks that the evidence supports each conclusion and that the bug is described completely. In the book, the run is 4m00s, cut into twelve 20-second slices; those timings and ids are made up.

### A finding carries its proof

A bug report holds a title, a severity (critical, high, medium or low), steps to reproduce, each with a screenshot from the recording, expected and actual behavior, a root cause, a causal chain and a link to the recording. Critical covers crashes, data loss, security holes and complete feature failure.

{% viz scene="books/replay-qa/chapter-4" section="chapter-4" cue="0" from="0.000" to="112.597" title="A Finding Carries Its Proof" %}
{% endviz %}

A skeptic can open the recording in Replay DevTools, or hand it to a coding agent through Replay MCP. A project webhook payload carries body, referrer, callback_url, bug_id, title, severity, description and reproduction_steps. A later report that matches an open, wontfix or invalid bug is linked to it instead of filed twice. A fixed bug stays fixed: if the problem comes back, it is filed as a new bug. If a finding is really intended behavior, set it invalid and add the behavior to the design document; Replay QA judges findings against it. Replay QA does not write the patch; a developer or coding agent applies the fix from the root cause.

### Green must be proven

When someone marks the bug fixed, that sets a label and nothing more. Replay QA reruns the affected journey, and a new recording either shows the 200 where the 500 was, or shows the bug again.

{% viz scene="books/replay-qa/chapter-5" section="chapter-5" cue="0" from="0.000" to="126.703" title="Green Must Be Proven" %}
{% endviz %}

One page of the docs says a failing rerun reopens the bug; another says it files a new one. Either way the proof is a fresh recording. Coverage has the same limit. Explorations find journeys, and later explorations add coverage without replacing old ones. Test runs only execute journeys already found, so nothing tests a part nobody explored, and an exploration can end blocked by a login, an invitation, a paywall or an app that will not load. On a large app, start narrow and explore again when a new area ships. A run can also end with journeys that passed, journeys that found bugs, and journeys that were blocked, so a covered area is not a working one until you read its recording.

### Where this comes from

This rests on Replay's public pages and docs: Replay QA's concepts, bug reports and getting-good-results pages, the page on how time travel works, and Brian Hackett's post introducing Replay QA (May 2026). The opening line is from Dijkstra's EWD 340, *The Humble Programmer*. The meaning of a 500 is from RFC 9110, and the note on partial work is from Stripe's docs on idempotent requests. The Acme store, the ids, the 340 dots and the 128-tile map are made-up examples. The book leaves out what no public page describes, such as how a run is hosted and how the duplicate check works, and it skips polish passes, GitHub-triggered runs and security testing.

**Main sources:** [EWD 340](https://www.cs.utexas.edu/users/EWD/transcriptions/EWD03xx/EWD340.html) · [Bug gallery](https://www.replay.io/for-teams) · [Replay QA](https://www.replay.io/replay-qa) · [Scope the first pass](https://docs.replay.io/basics/replay-qa/getting-good-results) · [Test run](https://docs.replay.io/basics/replay-qa/concepts) · [what recording costs](https://docs.replay.io/reference/time-travel/how-does-time-travel-work)
