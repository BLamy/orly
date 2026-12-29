# Effect Internals

Effect is a TypeScript library, and its core idea is odd: writing a program does not run it. Calling Effect.succeed(2) does not give you a 2. It gives you an object, a small card that says 'Success' and holds the value. Chain a few of those and the whole program is a data structure sitting in memory, waiting for a machine to run it.

This article follows that machine through the Effect source code: the fiber that runs the program, the loop and stack inside it, the budget that lets many fibers share one thread, the way interruption reuses the failure path, and the promise that cleanup still happens. Everything below is checked against the source, and each part says where it stops being true.

### A program is a card

Every instruction in Effect has the same shape: an op name, its arguments, and an evaluate method that performs one step when a machine asks.

{% viz scene="books/effect-internals/chapter-1" section="chapter-1" cue="0" from="0.000" to="101.875" title="The Program Is a Data Structure" %}
{% endviz %}

Effect.succeed is exitSucceed, which builds a card with op: "Success". flatMap does not call your function. It allocates a new instruction, a ContImpl, holding the inner effect and your function, and returns it. Chain three of them and nothing has run: the loop's operation counter, currentOpCount, is still zero. To do work you call something like Effect.runFork, which creates a FiberImpl with a context, an interruptible flag and an empty _stack, and loads the outermost instruction into its current slot. A run starts as one fiber; each fork starts another, as the fibers guide's Fibonacci example shows.

### The loop and the stack

Inside every fiber a single loop calls evaluate on the current instruction, and whatever comes back becomes the next one.

{% viz scene="books/effect-internals/chapter-2" section="chapter-2" cue="0" from="0.000" to="122.900" title="The Runloop" %}
{% endviz %}

A wrapper like flatMap pushes itself onto the fiber's stack and hands back its inner effect. A leaf such as Success asks the stack for a success continuation (getCont(contA)). The top frame pops, runs your function, and its result becomes the new current instruction. Failure asks for a failure continuation (contE) instead, and every frame without one is popped and never run. That skipping is the error channel: nothing is thrown. The stack is an array on the heap. The repo's stack-safety test nests 100,000 steps. One limit: inline continuation calls can nest up to 32 deep, so the native stack does not stay perfectly flat.

### One thread, many fibers

JavaScript has one thread, so the fibers have to take turns. Every instruction the loop evaluates ticks a counter.

{% viz scene="books/effect-internals/chapter-3" section="chapter-3" cue="0" from="0.000" to="102.411" title="Sharing One Thread" %}
{% endviz %}

When the counter reaches 2048, the default for maxOpsBeforeYield, MixedScheduler.shouldYield says yes. The loop wraps the next instruction in a yield and queues the rest of the fiber as one task in a set of priority buckets: lower numbers first, first in first out inside a bucket. A fiber that waits on async work parks itself and registers a resume callback; when it fires, the fiber calls evaluate at once. The budget is checked only between instructions. One long Effect.sync loop is a single step, so it holds the thread until it returns, and the PreventSchedulerYield setting turns the check off. Call Effect.yieldNow inside long loops to hand the thread back.

### Interruption is a failure

To stop a fiber, another fiber hands it a cause that records who asked. If the target can be interrupted, that cause becomes its current instruction.

{% viz scene="books/effect-internals/chapter-4" section="chapter-4" cue="0" from="0.000" to="110.976" title="Interruption Is a Failure" %}
{% endviz %}

The loop then fails and walks the stack like any failure. It also skips recovery handlers while the fiber is interruptible, so a catch does not run for an interrupt, and typed failures are dropped only when a handler is skipped. Effect.uninterruptible flips the interruptible flag and pushes a restore frame. An interrupt that arrives meanwhile is kept in _interruptedCause and fires when the restore frame pops. Fiber.interrupt waits for the target's exit. The fire-and-forget interruptUnsafe sends the signal and returns without waiting for finalizers.

### The promise to clean up

A finalizer is attached to the stack as an OnExit frame, and it runs for every exit that climbs past: success, failure or interruption.

{% viz scene="books/effect-internals/chapter-5" section="chapter-5" cue="0" from="0.000" to="121.043" title="The Promise to Clean Up" %}
{% endviz %}

The frame raises the interruption shield before the finalizer runs. Effect.acquireUseRelease masks the acquire and the release, and restores interruptibility only for the use. A scope keeps finalizers in a map in the order you acquired them, and Effect.scoped closes it with one OnExit frame. The scope runs them in reverse, one at a time, and every finalizer runs even if one fails. If all succeed the original exit passes on unchanged. A failing finalizer adds its failure to the exit, or replaces a success. And the finalizers run only when their scope closes: a scope that nobody closes never runs them.

### Where this comes from

This rests on the Effect source repository (packages/effect: internal/effect.ts, internal/core.ts and Scheduler.ts) and on the project's own fibers guide and resource-management docs. The book follows one small example, with made-up names and values, rather than a measurement. It leaves out streams, layers, the many other fiber operators, other schedulers and runtime options, and any benchmark of how fast the runtime is.

**Main sources:** [Effect-TS/effect](https://github.com/Effect-TS/effect/tree/ede7357b4975c455bc9631551391854cba07c691) · [Fibers guide](https://effect.website/docs/v4/concurrency/fibers) · [Fiber API](https://effect.website/docs/v4/api/effect/Fiber) · [Resource docs](https://effect.website/docs/v4/resource-management/introduction.md)
