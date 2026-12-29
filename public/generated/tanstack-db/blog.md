# TanStack DB

Most apps load data one request at a time. Each component asks for what it needs, and a screen can wait on a chain of round trips before it settles. TanStack DB takes a different bet. It puts a real client store between your components and the network. You load data into it in bulk, you query it locally, and you write to it first and sync later.

The question this article follows is simple: how can an app answer instantly from memory and still end up agreeing with the server? The answer comes in four parts: collections, live queries, optimistic writes and sync. The five sections below take them in turn.

### The waterfall problem

When each component fetches for itself, the filters wait on the config, the list waits on the filters and the stats wait on both. That staircase is a network waterfall: a request can only start once the one before it has loaded. Sequential request chains slow the page down, and two components that want the same rows can send the same request twice.

{% viz scene="books/tanstack-db/chapter-1" section="chapter-1" cue="0" from="0.000" to="112.403" title="The Waterfall Problem" %}
{% endviz %}

TanStack DB loads data into normalized collections and lets components query those instead. In the default eager mode a collection loads in full, up front, and the docs suggest it for under 10k rows of mostly static data. For large datasets, over 50k rows, they recommend on-demand mode, where a component's query becomes the API call and only the rows it asks for are fetched. A third, progressive mode loads the query's subset first and syncs the full dataset in the background. The docs also say the library collapses duplicate requests automatically. Live queries usually answer in under a millisecond, but the docs say usually, and that depends on the collection being loaded.

### Live queries

A live query is written once and stays right. The builder compiles it into a dataflow pipeline, an optimizer moves filters ahead of the join, and from then on a change travels through as a small delta: a row with +1 or −1 on it.

{% viz scene="books/tanstack-db/chapter-2" section="chapter-2" cue="0" from="0.000" to="122.045" title="Live Queries" %}
{% endviz %}

The engine is d2ts, a TypeScript implementation of differential dataflow. The docs report that updating one row in a sorted 100,000-item collection takes about 0.7 ms on an M1 Pro MacBook. The paper behind it says operators take time roughly proportional to the size of the change, not the size of the data. An edit is two deltas, the old row at −1 and the new row at +1. The price is memory: the join keeps all the rows it has seen, so its state grows with the data. In on-demand mode and in ordered windows the loader sometimes has to do a full-source read, and the architecture notes call those very expensive. A live query also runs only while something subscribes to it. Its garbage collection time defaults to 5000 ms after the last subscriber leaves.

### Optimistic writes

A collection is two layers. The bottom holds the synced rows your backend has confirmed. The top holds writes that have not been confirmed yet. A read looks down through both: a row written on top wins, a row deleted on top is gone, otherwise you see the synced row.

{% viz scene="books/tanstack-db/chapter-3" section="chapter-3" cue="0" from="0.000" to="125.053" title="Optimistic Writes" %}
{% endviz %}

An insert goes into the top layer and then calls commit straight away, and commit calls your mutation function before its first await. So the request starts in the same call that updates the screen. The transaction moves from pending to persisting while the request is out. When the server accepts, the row syncs into the bottom layer and the optimistic copy is cleared. If your handler throws, the transaction is rolled back and the top layer is recomputed from the transactions still alive. Two pending transactions that touch the same row are rolled back together. The optimistic state is held until the handler resolves, so a handler that never settles leaves the optimistic row in place.

### Loading from your API

A collection can sync from a plain backend through TanStack Query. You give it a query key, a fetch function and a way to get an id from each row. When the fetch lands, the collection does not replace its contents. It compares each incoming row with the stored one.

{% viz scene="books/tanstack-db/chapter-4" section="chapter-4" cue="0" from="0.000" to="114.361" title="Loading from Your API" %}
{% endviz %}

The comparison is a deep equality check. A changed row is written as an update, a new row as an insert, and a row that no longer comes back as a delete. Only those changes reach live queries, so a refetch that changes nothing repaints nothing. Mutation handlers do not refetch by themselves, so a query collection's handler has to await a refetch. While a write is persisting, incoming sync waits, so a stale snapshot cannot erase the optimistic row. Collections can also hold purely local data: the docs list local-only collections for in-memory client data and UI state. Swapping the source, for example to a sync engine, leaves your queries alone but changes your handlers, because returning without waiting for sync drops optimistic state too early and causes UI glitches.

### Sync in production

With Electric, a sync service sits beside Postgres and reads its replication log. A collection points at a shape, a filtered slice of one table, and Electric streams that slice to the browser: first the existing rows, then every change.

{% viz scene="books/tanstack-db/chapter-5" section="chapter-5" cue="0" from="0.000" to="130.366" title="Sync in Production" %}
{% endviz %}

Your app connects to Electric over HTTP. Electric connects to your Postgres, using logical replication. For a write, your server reads the transaction id with pg_current_xact_id() inside the same transaction as the insert and returns it. The docs warn that querying it outside that transaction makes the client wait for an id that never arrives. The client keeps its optimistic row until the same id shows up in the txids header of the stream, then swaps to synced data without a blink. Every other browser subscribed to that shape receives the same change on its own stream. If the id never shows up, awaitTxId rejects after 15000 ms by default, and your handler decides whether to roll back or keep the optimistic row.

### Where this comes from

This article rests on the TanStack DB documentation and source code at the commit the research used, the Electric deployment guide, the 2013 CIDR paper on differential dataflow, and the DebugBear guide to reading request waterfalls. It leaves out much of the library: other collection types, aggregates, the framework adapters, and any measurement of its own. The numbers here are the ones those sources print. The todo names, ids and the transaction id 123 in the picture are made-up examples.

**Main sources:** [TanStack/db](https://github.com/TanStack/db/tree/a422810215c72d841ae3bca0eb7d289879597d6a) · [Sequential request chains](https://www.debugbear.com/docs/waterfall) · [Section 3.1](https://www.cidrdb.org/cidr2013/Papers/CIDR13_Paper111.pdf#page=3) · [Section 1](https://www.cidrdb.org/cidr2013/Papers/CIDR13_Paper111.pdf#page=2) · [Connecting to Postgres](https://electric-sql.com/docs/guides/deployment)
