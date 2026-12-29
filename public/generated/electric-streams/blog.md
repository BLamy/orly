# Electric Streams

A live stream is fragile. An agent streams its answer to your browser over one connection. You refresh the page, the connection dies with the tab, and every token still in flight is gone. The only way back is to run the whole request again and pay the model a second time.

Durable Streams, the protocol behind Electric's streams, fixes this by giving the stream a memory. The model writes every token onto an append-only tape that lives at its own URL. The browser reads from the tape and keeps one bookmark. This article follows the book's five chapters and adds the details the narration had no time for.

### 1. The stream that survives

Server-sent events and WebSockets are both ephemeral: when the connection drops, the data in flight is lost. The wire remembers nothing, so a refresh means re-running the request and re-billing the model.

{% viz scene="books/electric-streams/chapter-1" section="chapter-1" cue="0" from="0.000" to="106.468" title="The Stream That Survives" %}
{% endviz %}

The tape fixes that. The writer appends first, the reader reads from the tape, and the reader's only state is one bookmark. The bookmark is the next offset to read from, which points just past the last item it saw. Because the server keeps no per-client session state, the writer never notices that a reader left. A returning tab hands back its bookmark and replays only what it missed, so the meter does not move. Acknowledged bytes are kept until the stream is deleted or expires.

### 2. An address for every byte

A durable stream is a URL. A PUT creates it and the server answers 201 Created. Each POST appends to the end, and each response carries a Stream-Next-Offset header: the offset where the tape now ends.

{% viz scene="books/electric-streams/chapter-2" section="chapter-2" cue="0" from="0.000" to="110.444" title="An Address for Every Byte" %}
{% endviz %}

Offsets are opaque, lexicographically sortable tokens. Clients must not parse them. The reference server happens to write two zero-padded 16-digit numbers joined by an underscore, but another server may write something else, such as a ULID-style string. A GET with an offset returns bytes from that point, plus the next offset to ask from. The sentinel -1 means the start of the stream and now means the current tail, so a new reader can skip history. Bytes at an offset never change. But the tape is not forever. A server may drop old data under a retention policy, and a read from before the oldest kept byte gets 410 Gone. A stream created with a TTL also expires after sitting idle for that long.

### 3. Live at the tail

Once a reader is caught up, the server marks the response up to date. That does not mean the stream is over, only that there is nothing more yet. Polling every second would cost 3,600 requests an hour just to learn that nothing happened.

{% viz scene="books/electric-streams/chapter-3" section="chapter-3" cue="0" from="0.000" to="130.204" title="Live at the Tail" %}
{% endviz %}

Long polling parks one request at the tail. If data arrives, the server answers 200 with it. If the timeout passes first, it answers 204 No Content and the reader asks again. Server-sent events keep one response open instead, and send a control event after every data event with the next offset in streamNextOffset. Because these are ordinary requests, a CDN can collapse many waiting readers into one request to the origin, though how many reach the origin depends on the CDN. Servers cut time into 20-second intervals and hand out a cursor. A reader that echoes the current cursor gets a later one, with 1 to 3,600 seconds of random jitter, so cached empty waits cannot loop forever. When the writer closes the stream, a long poll gets 204 with Stream-Closed: true. That is the real end of the stream; up to date alone is not.

### 4. Exactly once

Reads can repeat safely. Appends cannot: retry one over a bad connection and the message can land twice. So each producer signs its batches with Producer-Id, Producer-Epoch and Producer-Seq, and the server keeps one register per producer.

{% viz scene="books/electric-streams/chapter-4" section="chapter-4" cue="0" from="0.000" to="110.018" title="Exactly Once" %}
{% endviz %}

A batch exactly one ahead of the register is accepted. A repeat gets 204 No Content and nothing is appended. A gap gets 409 with Producer-Expected-Seq and Producer-Received-Seq, so the producer backfills. A stale epoch gets 403 with the current Producer-Epoch, which fences a zombie twin after a restart. The spec calls the result exactly once within an epoch. Two limits matter. If the store does not commit the batch and the producer state together, a retry after a crash can be accepted twice, and the fix is to bump the epoch. And the server only fences what it remembers: the spec recommends forgetting producer state after seven days, after which an old writer is treated as new.

### 5. Replay is the platform

Many readers can attach to one stream, each with its own offset. A latecomer replays from -1 and arrives at the same state, so catching up is the join protocol. Everyone reads one ordered record, so there is no second source of truth.

{% viz scene="books/electric-streams/chapter-5" section="chapter-5" cue="0" from="0.000" to="144.987" title="Replay Is the Platform" %}
{% endviz %}

A fork is a PUT with Stream-Forked-From and Stream-Fork-Offset. It inherits the source's data before that offset without copying it, and the server may implement that however it likes. Reads on the fork return the inherited data followed by the fork's own appends, with no offset translation. A fork must set up its own producer state, typically by bumping its epoch. If the source is deleted while forks still use it, its URL answers 410 Gone and the server keeps its data until the last fork is deleted. Above the base protocol the project defines JSON mode, Durable State (typed insert, update and delete events) and StreamDB, a reactive database in a durable stream.

### Where this comes from

This article rests on the Durable Streams protocol specification (PROTOCOL.md) and its docs, the Electric announcement post for Durable Streams, and the Electric streams page. The book's messages, tokens and numbers like "order-service-1" are examples, not measurements, and the "millions of clients" figure is the project's own claim, not something we tested. The book leaves out the subscription and webhook layer, the client libraries, and how to run a server.

**Main sources:** [3. Durable State](https://electric.ax/streams.md) · [Building a composable ecosystem](https://electric-sql.com/blog/2025/12/09/announcing-durable-streams) · [durable-streams/durable-streams](https://github.com/durable-streams/durable-streams/tree/461b40267aabd644558f9b19dbb9507dd5f691cf)
