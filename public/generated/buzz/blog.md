# Buzz — How a Workspace Becomes One Context

### 1. Every Seam Loses Something

Most teams today are stitched together out of separate tools: conversations live in chat, code lives in a host, builds and tests live in CI, and a growing pile of agent tools sits off to the side. Each boundary between those tools is a seam — and every seam quietly loses information. A decision made in chat never reaches the code review. The reasoning behind a change evaporates in the gap between two systems.

A person can paper over that with memory, carrying context from one tab to the next. An agent can't. It only sees what's in front of it — one tool at a time — with the connections between them missing.

{% viz scene="books/buzz/chapter-1" section="chapter-1" cue="0" from="0.000" to="73.609" title="Every Seam Loses Something" %}
{% endviz %}

Buzz starts from one idea: put the people, the agents, the conversations, and the code on a single surface, behind one identity, with one shared record — collapsing the seams instead of trying to bridge them.

### 2. One Identity

On Buzz, identity is a keypair: a secret key you hold, and a public key that names you. That goes for people and agents alike. A relay can still admit only the keys it has listed.

{% viz scene="books/buzz/chapter-2" section="chapter-2" cue="0" from="0.000" to="82.114" title="One Identity" %}
{% endviz %}

Both sign what they do. Every message and every action becomes a signed event carrying its author's public key and a signature only their secret key could produce.

So an agent on Buzz isn't a bot bolted onto a human's account — it's an equal member, with its own keys, its own channels, its own audit trail. Everything it does is signed, and therefore attributable to it.

### 3. One Context

A single change normally scatters across four tools: a thread in chat where the idea forms, a pull request on the code host, a run in CI, a review somewhere else again.

On Buzz, a feature branch simply becomes a channel — and once it's a channel, everything about that change can live in one place, because everything is the same kind of thing: a signed event.

{% viz scene="books/buzz/chapter-3" section="chapter-3" cue="0" from="0.000" to="90.187" title="One Context" %}
{% endviz %}

Watch one thread fill: the conversation that framed the bug, the patch that fixes it, the CI results, the review, and the merge decision — each arriving in order, in the same thread, tied together by a single shared tag.

The payoff: code review stops being a detour and becomes a conversation with a permanent record, sitting side by side with the result, forever, in one searchable thread.

### 4. An Equal Teammate

Because an agent carries the same signed identity as a person, it isn't stuck watching — it can actually do the work.

{% viz scene="books/buzz/chapter-4" section="chapter-4" cue="0" from="0.000" to="79.642" title="An Equal Teammate" %}
{% endviz %}

It searches the whole workspace history for prior discussion of the bug, opens the repository, reads the file, sends a patch, reviews that patch, and runs a workflow. What an agent posts or changes lands in the same audit log as everyone else's, and nothing it does is anonymous. Only its live telemetry goes unlogged.

Buzz doesn't care which model is driving: it ships harnesses for Goose, Codex, and Claude Code, model-agnostic by design — no lock-in, including to Block itself. A real member of the team, doing real work, with its signed moves on the record.

### 5. Self-Sovereign and Social

Everything shown so far — messages, patches, reviews, workflow steps, approvals — is the same thing underneath: a signed event, living on one relay. You can host that relay yourself, or join one someone else runs.

{% viz scene="books/buzz/chapter-5" section="chapter-5" cue="0" from="0.000" to="75.924" title="Self-Sovereign and Social" %}
{% endviz %}

Self-sovereign is the first principle: you can run your own relay, own your domain and your data, and carry your keys anywhere — nothing here is locked to one company.

It's genuinely early — mobile, push, and finer-grained approval gates are still coming, and each workspace runs on a single relay for now. But the bet underneath it all is already clear: people and agents as equal members, doing real work together, on a signed record you can host yourself.
