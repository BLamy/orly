# Electric Internals

A model is streaming you an answer. Then the tab dies, or the network drops. On an ordinary connection, whatever was in flight is gone, and resuming means re-running the request and paying the model again.

Electric's durable streams treat the answer as a tape instead of a wire: an append-only sequence of bytes that lives at a URL. Everything else in the platform is built on that one idea. This article walks through the tape, the proxy that puts a model endpoint on it, the state protocol that gives it typed rows, the database that queries those rows, and the filesystem that grows out of them.

### The tape

A durable stream is a URL-addressable, append-only, durable sequence of bytes. Every position in it has an offset. Offsets are opaque to clients but lexicographically sortable, so a client can tell the order and resume from any point.

{% viz scene="books/electric-internals/chapter-1" section="chapter-1" cue="0" from="0.000" to="111.568" title="The Tape" %}
{% endviz %}

Every read response carries a `Stream-Next-Offset` value. Store it, and use it for your next request to resume where you left off. Two special offsets exist: `-1` means the beginning of the stream (the same as leaving the offset out), and `now` skips all existing data and reads only new messages. Once a consumer has caught up it can subscribe to new data in real time using one of two live modes. All of this runs over plain HTTP: if your runtime can speak HTTP, it can read and write a stream.

### Durable Proxy

The proxy is for the case where you already have an SSE or streaming AI endpoint and want resumability without changing the upstream protocol. The client calls a durable fetch, which sends the real destination and method in headers and relabels the user's `Authorization` as `Upstream-Authorization`.

{% viz scene="books/electric-internals/chapter-2" section="chapter-2" cue="0" from="0.000" to="107.426" title="Durable Proxy" %}
{% endviz %}

The proxy checks the upstream URL against an allowlist and rejects anything else before a byte leaves. For an allowed host it creates a stream on the durable streams server, starts piping the provider's response into it in the background, and returns a pre-signed, expiring read URL. As bytes arrive it batches them: a batch is flushed at 4 KB, or when a chunk arrives and 50 ms have passed since the batch began. The check runs only when a chunk arrives, so a quiet upstream can hold a batch longer than 50 ms. When the upstream ends, the proxy marks the stream closed. The default time-to-live is 24 hours (86,400 seconds), and it counts idle time: the stream expires after that long with no reads or writes.

One caveat from the code we read: the client saves its credentials, but the saved offset stays at -1. A resumed read therefore replays the response from the start, even though the proxy's README describes the offset as persisted.

### Durable State

Most of what agents share is state, not prose. The state protocol runs on streams created in structured mode, so every append is a typed change message: an entity type, a key, a value, and an operation of insert, update or delete.

{% viz scene="books/electric-internals/chapter-3" section="chapter-3" cue="0" from="0.000" to="105.867" title="Durable State" %}
{% endviz %}

Different types can share one stream, such as users, messages and reactions, and their order is strict. To get current state, a client materializes it by applying change messages sequentially in stream order. The result is a map from type to key to latest value. Nothing writes that map back to the tape. Each reader builds it in memory, so two readers of the same tape get the same map. Control messages manage the stream: snapshot markers bracket a complete dump of current state so late joiners can skip the history, and a reset tells readers to clear their state and restart from a given offset.

### StreamDB

On top of the protocol sits a database layer. A schema maps each entity type to a validator and a primary key. Creating the database wires an event dispatcher to the stream, which routes each event by type into a typed collection.

{% viz scene="books/electric-internals/chapter-4" section="chapter-4" cue="0" from="0.000" to="97.226" title="StreamDB" %}
{% endviz %}

Preload reads the stream from the beginning and materializes the current state. Writes are buffered until the stream reports it is up to date, and then the database is ready. Queries are built on TanStack DB, which uses differential dataflow, so queries update incrementally instead of recomputing everything from scratch. The first run still reads all the data.

Writes go through optimistic actions. The change shows in the interface right away and is appended to the stream in the background with a transaction id (a random UUID). When an event with the awaited id comes back through the dispatcher, the write is confirmed. If the append fails, TanStack DB rolls the optimistic update back.

### StreamFS

StreamFS is a shared filesystem for AI agents built on Durable Streams. It stores state in a metadata stream at `/_metadata` and in content streams at `/_content/{id}`, one per file.

{% viz scene="books/electric-internals/chapter-5" section="chapter-5" cue="0" from="0.000" to="106.092" title="StreamFS & the Stack" %}
{% endviz %}

Creating a file writes bytes to a content stream and a metadata event announces the path. Folding the metadata stream gives the directory tree. A watcher emits chokidar-style events: `add`, `change`, `unlink`, `addDir` and `unlinkDir`, in the order they were written. Stale writes are detected and rejected with `PreconditionFailedError`, and the loser re-reads and retries. The docs describe the model as eventual consistency over durable streams, so a second agent sees changes shortly after they land, not instantly.

### Where this comes from

This article rests on the Durable Streams repository and its protocol and concept docs, the Electric repository (the state, stream database and proxy packages), and the Electric streams documentation at electric.ax. It leaves out the other client languages, the details of the live modes, compaction, and fork. The proxy resume behaviour above describes the code as read, and may change.

**Main sources:** [durable-streams/durable-streams](https://github.com/durable-streams/durable-streams/tree/461b40267aabd644558f9b19dbb9507dd5f691cf) · [It's just HTTP](https://electric.ax/streams.md) · [Streams overview](https://electric.ax/docs/streams.md)
