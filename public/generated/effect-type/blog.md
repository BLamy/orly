# Effect

Most JavaScript code runs the moment you write it. Call a function and it happens. Create a promise and the request is already on its way. Effect, a TypeScript library, starts from a different idea: a whole program can be a plain value. You can hold it, copy it, put it in a list and pass it to a function, and nothing happens until you hand it to a runtime.

This article follows the five-chapter book. It covers what that value looks like, what its type tells you, how small descriptions combine into large ones, how a runtime executes them, and what waiting buys you.

### A recipe, not a meal

Wrap a function in `Effect.sync` and you get an Effect back. The function inside has not run, and the console stays empty. The Effect docs describe the type as a description of a workflow or operation that is lazily executed.

{% viz scene="books/effect-type/chapter-1" section="chapter-1" cue="0" from="0.000" to="93.333" title="A Recipe, Not a Meal" %}
{% endviz %}

To make something happen you pass the description to a runtime, for example `Effect.runSync`. That starts a fiber, which is one running program. The fiber evaluates the frozen function and the console prints. Because the description survives the run, you can run it again. `Effect.sync` itself is typed `<A>(thunk: LazyArg<A>) => Effect<A>`, and `runSync` throws an `AsyncFiberException` if the effect contains async work, since a synchronous run can't wait.

### Three slots in the type

An Effect is written `Effect<A, E, R>`. A is the value it succeeds with. E is the expected errors it can fail with. R is the requirements, meaning the services that must be provided before it can run.

{% viz scene="books/effect-type/chapter-2" section="chapter-2" cue="0" from="0.000" to="106.729" title="Three Slots in the Type" %}
{% endviz %}

`Effect.succeed(42)` has the type `Effect<number, never, never>`: it can't fail and needs nothing. `Effect.fail` flips that to `Effect<never, E>`. `Effect.tryPromise` turns a rejection into a typed error, so both slots are live. Asking for a service puts it in R, and `Effect.provideService` takes it out again. The signature does not show everything. A throw inside `Effect.sync` is treated as a defect. A defect is not in E, and `Effect.die` is typed `Effect<never>`. You can handle defects with tools such as `catchAllDefect`; if you don't, the run fails with it.

### Pipes and plumbing

Big descriptions are built from small ones with `pipe`, which lists the steps left to right instead of nesting calls inside out. `map` applies a plain function to the value inside. `flatMap` chains a step that is itself an Effect.

{% viz scene="books/effect-type/chapter-3" section="chapter-3" cue="0" from="0.000" to="110.798" title="Pipes and Plumbing" %}
{% endviz %}

Under the hood, `flatMap` builds a node tagged `OnSuccess` that holds the previous step and your function, so a pipeline is linked data, not a running process. In the docs example, 100 is fetched, doubled to 200, and a 5 percent discount gives 190. With a discount rate of 0 the same pipeline ends with the error `Discount rate cannot be zero` instead.

### The run loop

A fiber is a lightweight, cooperative thread of execution. It is a small stack machine: it keeps a current node and a stack of continuations, and loops, evaluating one node at a time.

{% viz scene="books/effect-type/chapter-4" section="chapter-4" cue="0" from="0.000" to="123.227" title="The Run Loop" %}
{% endviz %}

Each `OnSuccess` node pushes its function onto the stack and hands the loop its inner effect. At the leaf, the fiber pops continuations and feeds each the value, so the answer climbs back up transformed. When an effect finishes, the loop ends in an exit: `Success` with the value or `Failure` with the cause. An effect such as `Effect.never` never finishes and has no exit. There are three ways in: `runSync` runs right here, `runPromise` gives a promise, and `runFork` gives the fiber itself. The doc example repeats a log line every 200 milliseconds and interrupts the fiber after 500.

### Why lazy wins

A promise is already running when it is created, settles once, and its type says nothing about errors. An Effect is inert until a fiber picks it up, and the gap between creating and running is where decisions can be made.

{% viz scene="books/effect-type/chapter-5" section="chapter-5" cue="0" from="0.000" to="118.058" title="Why Lazy Wins" %}
{% endviz %}

Retry hands the same description back to the runtime, as in `Effect.retry(task, { times: 5 })`. Timeout races it against a clock and fails with a `TimeoutException`; the fiber is interrupted and its abort signal fires. A promise has no cancel of its own, so the request stops only if the signal is passed on, as in `fetch(url, { signal })`. Retry also runs the whole description again, so a side effect such as a payment needs to be safe to repeat, for example with an idempotency key.

### Where this comes from

This rests on the Effect documentation (The Effect Type, Building Pipelines, Running Effects), the `Effect.ts` API docs and the `internal/core.ts` and `internal/fiberRuntime.ts` source in the `effect` 3 package, and MDN's pages on functions and Promise. The book leaves out layers, scopes, streams, the full error model with causes, and how fibers are scheduled. The numbers in the pipeline example come from the docs; the flaky server, the database and the payment are made-up examples.

**Main sources:** [MDN](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Functions) · [Effect.ts](https://unpkg.com/effect@3/src/Effect.ts) · [internal/core.ts](https://unpkg.com/effect@3/src/internal/core.ts) · [The Effect Type](https://effect.website/docs/getting-started/the-effect-type/) · [internal/fiberRuntime.ts](https://unpkg.com/effect@3/src/internal/fiberRuntime.ts) · [Effect-TS/effect](https://github.com/Effect-TS/effect/tree/ede7357b4975c455bc9631551391854cba07c691)
