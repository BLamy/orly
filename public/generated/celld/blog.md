# Celld — self-hosted Durable Objects, coordinated by a bucket

celld is Deno's open-source daemon that runs Cloudflare Workers and Durable Objects on your own machines. There is no leader election and no membership list: every node embeds V8, executes Wrangler bundles, and agrees on who owns what through an S3-compatible bucket that you own. This book follows one cell — one durable object — from its single-threaded execution model, through the atomic write that decides who runs it, the gate that makes its writes durable, the calendar that wakes it from hibernation, and finally the one pure function that makes every one of those decisions.

### Chapter 1 — One Cell, One Thread

An application on celld does not share one database. It divides into cells from the start: one small server for each user, each document, each chat room, each agent. A cell is a Durable Object in the Cloudflare sense — it has a name, it serves HTTP and WebSockets, and it owns a private SQLite database that no other cell can touch.

{% viz scene="books/celld/chapter-1" section="chapter-1" cue="0" from="0.000" to="92.670" title="One Cell, One Thread" %}
{% endviz %}

The concurrency model is the whole trick. Every cell runs on exactly one thread, so two requests to the same cell never execute at the same instant. A second request can interleave only while the first one awaits something slow — an outbound fetch, a call to another service.

Storage never yields. The Durable Object storage API looks asynchronous in your worker code, but underneath each call is a synchronous Rust operation writing straight into the cell's own SQLite file — so a storage operation never interleaves at all, and the data in a cell stays consistent without locks or transactions in your application code.

### Chapter 2 — The Bucket Is the Coordinator

What celld leaves out is the point: no leader election and no membership list. The nodes share one bucket, which holds deployments, cell state, and small ownership records. They also send each write to one or two peers before answering, so a write is durable before it is acknowledged.

{% viz scene="books/celld/chapter-2" section="chapter-2" cue="0" from="0.000" to="91.784" title="The Bucket Is the Coordinator" %}
{% endviz %}

Ownership is a compare-and-swap on the cell's owner record. If two nodes race, exactly one write lands; the bucket's conditional-put semantics guarantee it. The loser gets a clean rejection — bucket.rs is explicit that a clean rejection is the only answer that means "no" (anything else is ambiguous and treated as a failure) — reads who won, and proxies the request to the owner.

Liveness comes from leases, not from peers watching each other. Each node heartbeats its own lease record; if it cannot renew in time, it fences itself and stops its cells, and a stale owner cannot get a write acknowledged — main.rs arranges the actor so monotonic lease ticks fence the node even while a storage operation hangs. When a node dies, its lease expires, another node swaps itself into the owner record, and the epoch advances.

### Chapter 3 — Durable Before Acknowledged

celld's hardest promise: an acknowledged write is durable. Recovery point zero — if the node dies a millisecond after saying yes, the data is already safe.

{% viz scene="books/celld/chapter-3" section="chapter-3" cue="0" from="0.000" to="84.560" title="Durable Before Acknowledged" %}
{% endviz %}

The mechanism is a gate. When your code writes, the response takes a numbered durability ticket and waits at the output gate. A background sync captures the committed pages and uploads them to the bucket. By default the response leaves as soon as one or two other nodes hold the write on disk, or when the upload lands, whichever comes first.

The path the pages take is itself the fence: pages replicate to a prefix that embeds the cell's epoch. A stale owner that somehow keeps writing is writing into a dead prefix that no future owner will ever read — replication.rs calls epoch-in-prefix the data-path fence.

### Chapter 4 — Sleep Cheap, Wake on Time

Residency is the cost. An idle cell hibernates to the bucket, where it is only an object; one eight-gigabyte node holds a thousand resident cells, which is what makes a cell for every user affordable.

{% viz scene="books/celld/chapter-4" section="chapter-4" cue="0" from="0.000" to="91.633" title="Sleep Cheap, Wake on Time" %}
{% endviz %}

The hard case is the appointment: a hibernated cell's alarm must fire even if the node that put it to sleep is gone. So committed alarm state is mirrored into the bucket as a wake entry, filed under the minute it comes due (wake.rs / logic/wake.rs key the entries by minute bucket so a sweep can list the armed minutes and read only the due ones).

The invariant is deliberately asymmetric. A stale entry costs one spurious wake — cheap. A missing entry costs a lost alarm — never acceptable. So only a completed activation or a durable consume may delete an entry.

### Chapter 5 — One Function Decides

The dangerous bugs live in the coordination: a crash mid-handoff, a lease renewal racing a takeover, an alarm firing against a half-restored cell. The windows are nanoseconds wide and open rarely, so no test can wait for one.

{% viz scene="books/celld/chapter-5" section="chapter-5" cue="0" from="0.000" to="98.413" title="One Function Decides" %}
{% endviz %}

celld's answer is architectural. Every behavioral decision flows through one pure function in the celld-logic crate — on_event is the only way state advances, and no adapter may mutate state directly. One actor serializes the mailbox, the timers, and the in-flight effect futures in a single loop, which is why a hung storage operation cannot stop the clock: the lease tick still reaches the core, and the core can still decide to fence the node.

Purity buys testability. A deterministic simulator drives the very same function through adversarial schedules — crash at publish, partition at renew, alarm at restore — and replays any failure it finds exactly. Compatibility gets the differential treatment: programs in the conformance corpus run on both workerd and celld, and the outputs must match.
