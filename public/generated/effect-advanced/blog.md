# Effect

Effect is a TypeScript library for building programs out of small, composable pieces. This article covers five of its parts that deal with values moving between concurrent tasks (Effect calls them fibers), and with the wiring that puts them together: streams, queues, hubs, transactions and layers.

The question running through all of it: when many fibers need to share values and state, how do you stop them from stepping on each other? The answer is a different tool for each shape of problem.

### Streams pull

An Effect stream is only a description of a workflow. Building one, and bolting on a map stage, runs nothing. It waits for a consumer such as `Stream.runCollect` to start pulling.

{% viz scene="books/effect-advanced/chapter-1" section="chapter-1" cue="0" from="0.000" to="130.147" title="Pull, Don't Push" %}
{% endviz %}

The pulling is what gives you backpressure: the consumer asks, the source answers with a chunk, and a busy consumer simply means the source waits. The docs describe streams as pull-based with backpressure that emit chunks to amortize the cost of running effects. Inside, a `Stream` wraps a `Channel` that emits non-empty arrays, and at the bottom sits `Pull`, whose type extends `Effect<A, E | Cause.Done<Done>, R>`. The end of input rides as a `Done` signal, so a normal finish is never confused with a failure. One caveat: `map`, `filter` and `take` are single stations on the line, but operators that run inner streams, such as `flatMap` and `concat`, may give each inner stream a child scope.

### Queues hand off

A queue passes values between fibers. Each value goes to exactly one consumer, in the order it was offered, so there are no locks and nothing is shared.

{% viz scene="books/effect-advanced/chapter-2" section="chapter-2" cue="0" from="0.000" to="129.272" title="One Value, One Owner" %}
{% endviz %}

A queue has to decide what to do when it is full, and you choose that when you create it. `Queue.bounded` suspends the producer until a slot frees up, so nothing is lost but producers may slow down. `Queue.dropping` rejects new values, and the offer returns false. `Queue.sliding` evicts the oldest value to make room. In the example, offers arrive every 0.55 seconds and takes are slow: the first value to find all four slots taken is the seventh, at about 3.75 seconds. Dropping loses values 7 and 8; sliding loses 3 and 4. Calling `Queue.end` stops new offers, lets consumers drain what is left, and then every taker gets `Done`.

### Hubs broadcast

When an event such as an order being placed must reach email, billing and analytics, a queue is the wrong tool, because the listeners would compete. A `PubSub` broadcasts: every subscriber receives its own copy of every accepted message.

{% viz scene="books/effect-advanced/chapter-3" section="chapter-3" cue="0" from="0.000" to="136.428" title="Everyone Gets a Copy" %}
{% endviz %}

The docs build an `OrderEvents` service on `PubSub.bounded` with a capacity of 256 and an optional replay of 50, then expose subscriptions as `Stream.fromPubSub`. The replay buffer lets a late subscriber catch up on the most recent events before it sees new ones. The price of a bounded hub is that a slow subscriber can slow down publishers and other subscribers: once 256 events are held for the slowest reader, the next publish waits. If that is unacceptable, the dropping and sliding variants trade loss for speed.

### Transactions commit all or nothing

Moving money between two balances takes two writes, and a fiber that looks in between sees a wrong total. Effect's answer is transactional references, `TxRef`, used inside `Effect.tx`.

{% viz scene="books/effect-advanced/chapter-4" section="chapter-4" cue="0" from="0.000" to="140.589" title="All or Nothing" %}
{% endviz %}

Each `TxRef` stores a value and a version. Inside a transaction, reads and writes go to a private journal, and the journal records the version it saw. At commit, if every reference is still at the version that was read, all the writes land together. If not, as when another fiber deposited into savings first, the journal is thrown away and the body runs again. That is optimistic concurrency, and it means a transaction body can run twice, so keep real side effects out of it. A transaction can also wait: `Effect.txRetry` parks the fiber, with no polling, until something it read changes. The transactional queues, hubs, chunks and semaphores are built on `TxRef`.

### Layers wire it together

A `Layer<ROut, E, RIn>` describes how to build a service: what it provides, what can fail while building it, and what it still requires.

{% viz scene="books/effect-advanced/chapter-5" section="chapter-5" cue="0" from="0.000" to="137.246" title="The Composition Graph" %}
{% endviz %}

In the docs' example, `UserRepository.layerNoDeps` provides a repository but requires a `SqlClient`. `Layer.provide(SqlClientLayer)` plugs the client in and hides it from callers; `Layer.provideMerge` keeps both services visible. When two branches ask for the same layer it is built once, because layers are memoized. Building runs bottom up inside a scope, and `Layer.launch` turns the finished graph into a long-running `Effect<never>` that runs until it is interrupted. Closing a scope runs finalizers by default one at a time, most recently registered first, so the app stops first and its connections close last. A scope with the parallel strategy runs them concurrently instead.

### Where this comes from

This article rests on the Effect source repository: the module docs for `Stream`, `Queue`, `PubSub`, `TxRef`, `Layer` and `Scope`, and the `ai-docs` examples for `OrderEvents`, layer composition and `Layer.launch`. The example numbers, such as the 0.55-second offer interval, the balances 100 and 20, and the three-event backlog, are made up for the pictures, but the capacity of 256 and the replay of 50 come from the docs. It leaves out a lot: the other stream operators, the unbounded queue and hub variants, the transactional collections in detail, and how to test layers.

**Main sources:** [Effect-TS/effect](https://github.com/Effect-TS/effect/tree/ca5495d5670a1a870b9bfc1cf25c9460d181016a)
