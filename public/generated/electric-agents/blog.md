# Electric Agents

You start a coding agent on your laptop. It runs for ten minutes, and then you close the lid to go to a meeting. The work is saved, but only on that laptop. You can't check on it from your phone, hand the live session to a colleague, or point a supervisor agent at it. Electric Agents, a platform from the Electric team, treats these as one problem: the agent's log is hidden in a file or guarded behind an interface, so it has no address.

This article follows the platform's answer in four steps. Put the log outside the process, as a durable stream. Turn that stream into tables. Let the agent sleep between wakes. And recover from a crash by reading the log again. The one idea to keep: the agent is the durable stream, and everything else is a projection or a subscriber.

### Turn the agent inside out

Claude Code saves each session to a transcript as you work, so you can return to it after you exit. By default that is a JSONL file under ~/.claude/projects on your machine. That is saved, but it is not shared. In 2015 Martin Kleppmann gave a talk called Turning the Database Inside-Out. His point was that a database is at its core a distributed, durable commit log, and that indexes, caches and views are things you could rebuild from the log at any time. Electric Agents makes the same move for agents.

{% viz scene="books/electric-agents/chapter-1" section="chapter-1" cue="0" from="0.000" to="119.617" title="Turning the Agent Inside Out" %}
{% endviz %}

In Electric Agents the log is a Durable Stream: an addressable, append-only log that clients can read from any position. Starting a coding session through the runtime gives it a stable entity path. The docs' example is /coder/landing-page-build, and that path can be observed or prompted again. The model is only the current subscriber doing the thinking, so you can swap models or tools mid-session and the agent persists. Your phone, a teammate or a supervisor agent each reads the same stream from its own position.

### One stream, twenty projections

A raw log is awkward to work with. Every event on an agent's stream carries a type and a key. The type routes the event to a collection, and the key says which row inside it.

{% viz scene="books/electric-agents/chapter-2" section="chapter-2" cue="0" from="0.000" to="140.217" title="One Stream, Twenty Projections" %}
{% endviz %}

StreamDB, built on TanStack DB, projects those collections over the stream as live tables. Take one tool call. Its status goes through started, args_complete, executing and completed (failed is also possible). All of those events share one key, so they update one row instead of making four. The log only grows, and the table always shows the current state. Every entity gets 20 built-in collections, including runs, steps, texts, toolCalls, errors, inbox, wakes, signals and childStatus, and you can declare your own. None of these tables holds the truth. Replay the stream and they rebuild.

### Asleep between wakes

An Electric agent is not a process that waits around. Between wakes the entity is idle: no process, no memory, no running handler. Its stream is still there, and the stream is what identifies the agent.

{% viz scene="books/electric-agents/chapter-3" section="chapter-3" cue="0" from="0.000" to="124.027" title="Asleep Between Wakes" %}
{% endviz %}

A wake is a single handler invocation triggered by something outside the handler. There are seven sources: a message, a child finishing, a change in an observed entity, a change in shared state, a schedule, a webhook source and a Postgres sync source. Before any handler code runs, the runtime writes a wake entry to the entity's stream. That write is the durability guarantee: a wake that was written will eventually be delivered. The handler receives a WakeEvent with the source, the type, fromOffset, toOffset and eventCount. Events that arrive while the entity is busy are coalesced into one wake that covers a contiguous range of offsets. Delivery is at least once, so handlers must be safe to re-run. Key writes by something stable and let the collection's primary key dedupe them. When the handler returns or calls ctx.sleep(), the runtime persists the ack offset so the next wake starts in the right place. A change wake can also take a timeoutMs, which fires it even if nothing changed.

### The crash that didn't matter

In a classic harness the context lives in process memory and the transcript in a file on one machine. Kill the process and the run stops. The saved transcript can still be resumed, but only where that file lives.

{% viz scene="books/electric-agents/chapter-4" section="chapter-4" cue="0" from="0.000" to="122.203" title="The Crash That Didn't Matter" %}
{% endviz %}

Durable Streams give every position an opaque, monotonic offset. Clients keep the last offset they processed and, after a disconnect, ask for everything after offset X. The server needs no per-client session state. Anthropic's Managed Agents post has the same shape: because the session log sits outside the harness, nothing in the harness needs to survive a crash, and a new harness can be rebooted and resume from the last event. Replay is how recovery works, but it is not the whole story. A written wake is delivered again, so writes must be idempotent. The sources do not say what happens to a tool call that was executing when the runner died, so the book stops at the rebuilt row, still showing executing.

### Where this comes from

This rests on Electric's April 2026 post introducing Electric Agents, its 0.6 release post, its Durable Streams announcement, and its docs on waking entities, built-in collections and Durable State. It also draws on Kleppmann's 2015 talk, Anthropic's engineering post on Managed Agents, and the Claude Code docs on sessions. Most of these are the vendor's own pages, and nothing here is an independent benchmark. The book leaves out how long logs are kept, compaction, ordering when several writers append at once, and how forking works beyond a single HTTP call.

**Main sources:** [Sessions](https://code.claude.com/docs/en/sessions.md) · [The agent is the durable stream](https://electric.ax/blog/2026/04/29/introducing-electric-agents) · [Turning the database inside-out](https://martin.kleppmann.com/2015/03/04/turning-the-database-inside-out.html) · [Built-in collections](https://electric.ax/docs/agents/reference/built-in-collections.md) · [What are Durable Streams?](https://electric.ax/blog/2025/12/09/announcing-durable-streams) · [Managing state](https://electric.ax/docs/agents/usage/managing-state.md)
