# Effect in Prod

A real service never runs one thing at a time. A single request spawns retries, timeouts and background work, and each of those can fail, hang or outlive the request. Effect is a TypeScript library built to keep that mess under control, and this book follows one request through five jobs it does: who owns the work, how to stop it, how to retry it, how to see it, and how to wire it together.

The idea running through all five is the same: the shape of the program says what happens. Fibers form a tree, scopes decide when things end, a schedule decides when to try again, and a layer decides how the service is built. Nothing is left to remember.

### 1. Fibers form a tree

Every piece of concurrent work in Effect runs on a fiber, which the Fiber module calls the unit of concurrency. A fiber is a lightweight thread that the runtime schedules, so it is cheap to start many.

{% viz scene="books/effect-in-prod/chapter-1" section="chapter-1" cue="0" from="0.000" to="106.969" title="The Fiber Tree" %}
{% endviz %}

When you fork a child, it is added to its parent's set of children, so forked fibers form a tree and the parent is responsible for them. When the parent ends, the children are interrupted with it. You can also fork a fiber into a scope with `forkIn`, which adds a finalizer that interrupts it when the scope closes. A `FiberSet` holds many fibers, removes each one when it completes, and interrupts all that are still running when its owning scope closes.

The exception is `forkDetach` (called `forkDaemon` before v4). In the code, a detached fiber skips the parent's children set, so no parent owns it and nothing built in stops it at shutdown. To stop one, keep it in a fiber set or a scope: closing that owner interrupts it.

### 2. Cancelling without corrupting

Effect lets you race two computations and cancel the loser, and a timeout is just a race against a sleeping clock. The loser is interrupted, so its resources come back.

{% viz scene="books/effect-in-prod/chapter-2" section="chapter-2" cue="0" from="0.000" to="115.009" title="Pulling the Plug Safely" %}
{% endviz %}

`raceAll` resolves with the first success. A fast failure does not end the race: it fails only once every fiber has failed. A timeout fails with a typed `TimeoutError` in the error channel.

Interruption is polite. A section marked uninterruptible (`uninterruptibleMask`) finishes first, and an interrupt that arrives meanwhile is held until it ends. The mask also hands you a restore function so a long wait inside a protected region can still be cancelled. Cleanup registered with `onInterrupt` runs when the fiber is interrupted. The limit: cleanup that was never registered does not run, and cancelling does not undo a side effect. A timeout does not mean the charge failed.

### 3. Retrying with a plan

A schedule is a policy that is stepped after each failure: it either stops or says how long to wait. `Schedule.exponential("100 millis")` doubles the wait each time: 100, 200, 400, 800, 1600 ms.

{% viz scene="books/effect-in-prod/chapter-3" section="chapter-3" cue="0" from="0.000" to="111.776" title="Failure With a Plan" %}
{% endviz %}

Backing off keeps the load on a struggling service even, but a crowd of clients that failed together will retry together. `Schedule.jittered` scales each delay by a random factor between 0.8 and 1.2. That is modest: the first retry still lands between 80 and 120 ms for every client, a 40 ms window, and the spread only grows with later delays.

A budget stops retries. `times: 5` allows five retries after the first attempt, six calls in all. The real error surfaces when it is spent. The most important limit is safety: a timeout or failure does not necessarily mean the side effect did not happen, and APIs with side effects are not safe to retry unless they are idempotent.

### 4. Seeing inside the request

A span records the lifetime of an operation: its name, its parent, when it started and ended and how it ended. Spans nest, so a request becomes a waterfall, with each retry as its own span.

{% viz scene="books/effect-in-prod/chapter-4" section="chapter-4" cue="0" from="0.000" to="122.366" title="The Request Leaves a Trace" %}
{% endviz %}

`Effect.annotateCurrentSpan("userId", "123")` attaches evidence to the current span. When the request leaves the process, the span is encoded into a W3C `traceparent` header: a 16-byte trace id, an 8-byte span id and trace flags whose lowest bit says whether the trace is sampled. The other service decodes it and parents its span under yours.

Finished spans are batched and sent to a collector over OTLP, every 5 seconds or every 1000 spans by default. If the collector stays down, the exporter retries up to three times, then drops the batch and stops exporting for 60 seconds. Those spans are gone.

### 5. Assembling the service

A dependency is a service: a typed key plus an interface. A layer is the recipe for building it, and its type says what it makes, what it needs and how it can fail.

{% viz scene="books/effect-in-prod/chapter-5" section="chapter-5" cue="0" from="0.000" to="127.184" title="The Service, Assembled" %}
{% endviz %}

`Layer<ROut, E, RIn>` carries the requirement in its type, so a repository that needs a database client cannot be built without one. The client's own layer reads its connection string with `Config.redacted("DATABASE_URL")`, so no secret is hardcoded. `provide` plugs one layer into another and returns a layer that only exposes the outer services.

A `ManagedRuntime` builds the composed layer once, dependencies first. Layers are memoized, so two parts that need the client share one instance rather than two connection pools. Closing the runtime releases resources in reverse order of registration.

### Where this comes from

This rests on the Effect source (the `effect-smol` repository, v4 code and its migration notes: the Fiber, Schedule, Layer, tracer and OTLP exporter modules), the W3C Trace Context specification for `traceparent`, and the AWS Builders' Library article on timeouts, retries and backoff with jitter. The book leaves out much: streams, structured errors, the full set of schedule combinators, sampling, and other exporters. Its request, span names and the 24 clients are an example, not a measurement.

**Main sources:** [Effect-TS/effect-smol](https://github.com/Effect-TS/effect-smol/tree/3a1128c7684e04d34d9f541f77adaac38a513056) · [Retries and backoff](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter) · [Adding Jitter](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/) · [3.2.2.1 version-format](https://www.w3.org/TR/trace-context/)
