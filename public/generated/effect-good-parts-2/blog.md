# Effect

Most code lies a little about what it can do. A function says it returns a number, and then it throws. A service quietly needs a database that nobody passed in. A connection opens and never closes when the program dies halfway. Effect, a TypeScript library, tries to put all three of those facts into the type of the program, so that you can read them and the compiler can check them.

The type has three slots: Effect<A, E, R>. A is what the program produces if it works, E is the errors it can fail with, and R is what it needs before it can start. This article follows the book's four steps through that type: errors, nested reasons, requirements, layers and scopes.

### Failure is a second track

A parser that turns a string into a port number promises a number. In plain TypeScript, bad input can still make it throw, and nothing in its signature warns you. TypeScript itself types a caught value as unknown or any, because any value can be thrown.

{% viz scene="books/effect-good-parts-2/chapter-1" section="chapter-1" cue="0" from="0.000" to="108.429" title="The Second Track" %}
{% endviz %}

In Effect, loadPort is typed Effect<number, ParseError | ReservedPortError>. Both errors are tagged classes: a name that says what went wrong, plus data such as the input that failed or the port that was reserved. Running loadPort("80") puts a ReservedPortError on the error track as a value. Effect.catchTag("ReservedPortError", ...) recovers from one tag, and a list of tags handles several at once. Handle both and the error slot becomes never.

What never means is narrow. The error type lists only expected errors. A defect, such as an exception nobody planned for, is not in it, and neither is an interruption. Effect.catch does not recover from them, so a program whose error type is never can still stop.

### Errors with reasons inside

A model call can fail as a rate limit, a quota problem or a safety block. If each is its own entry in E, every caller carries the whole list.

{% viz scene="books/effect-good-parts-2/chapter-2" section="chapter-2" cue="0" from="0.000" to="121.876" title="Reasons Within" %}
{% endviz %}

The fix is one wrapping error, AiError, with a reason field that is itself a union of the three causes. Effect.catchReason takes the parent tag and the reason tag, and hands the handler the inner value, for example a rate limit with retryAfter of 30 seconds. Effect.unwrapReason goes the other way and lifts the reasons into the error channel as ordinary tagged errors. The same shape fits a web service: a users error wrapping UserNotFound, which carries status 404, and SearchQueryTooShort, which carries 422.

### Needs live in the type

The third slot is R. A service starts as a key: an identifier string such as "myapp/db/Database" and an interface, here one query method that returns rows or a DatabaseError.

{% viz scene="books/effect-good-parts-2/chapter-3" section="chapter-3" cue="0" from="0.000" to="109.428" title="The Typed Map" %}
{% endviz %}

A key is itself an effect that resolves to its service, so yielding it inside Effect.gen adds it to R. A Context is a typed map from keys to implementations, and its type records which keys are present. Provide the live implementation and R becomes never, which is when Effect will agree to run the program. In tests you hand it a different map, such as a stub that returns two fixed rows.

A Reference is a key with a default, such as a feature flag that defaults to false. It never appears in R. The cost is that a forgotten setting does not fail. It just takes the default.

### Layers wire the map

Building services by hand gets hard once they need each other and construction itself can fail. A Layer<ROut, E, RIn> describes what it builds, how building can fail, and what it needs.

{% viz scene="books/effect-good-parts-2/chapter-4" section="chapter-4" cue="0" from="0.000" to="112.848" title="The Wiring Diagram" %}
{% endviz %}

Layer.provide plugs one layer into another and hides it, so the repository's need for a client disappears from its type while the client's possible ConfigError and SqlError move up to it. Layer.provideMerge keeps both surfaces exposed. Layer.unwrap can read config while the app boots and pick an in-memory or a remote store. Layer.launch runs a whole application that is itself one layer.

Within one build, a layer shared by two services is built once and reused, thanks to a memo map. Layer.fresh builds it again for each user.

### A scope keeps the promises

Opening a resource is easy. The promise to close it, even when the program dies, is the hard part. A program that acquires resources runs in a scope, and Effect.acquireRelease pairs how to build a resource with how to close it.

{% viz scene="books/effect-good-parts-2/chapter-5" section="chapter-5" cue="0" from="0.000" to="125.323" title="The Scope Closes" %}
{% endviz %}

Layers build their services in the scope, dependencies first, so a mailer is built after the transporter it needs. When the scope closes, the finalizers run in reverse order of registration: the mailer is released before the transporter. The finalizer receives the Exit value, so it can see whether the run succeeded, failed or was interrupted. If one release fails, the others still run, and the failures are collected and reported when the scope closes.

A background fiber started with Effect.forkScoped is interrupted when the scope closes. A pool map can build one database pool per tenant, each in its own child scope, and release any pool idle for one minute.

### Where this comes from

This article rests on the Effect documentation page on expected errors, the Effect-TS effect-smol repository (the Effect, Layer, Context and scope source files and the ai-docs examples), and the TypeScript 4.4 release notes for catch variables. The book leaves out interruption in detail, fiber supervision, retry schedules, and the full API for managing layers across a large application. Its examples, such as the port parser and the tenant names, are illustrations, and the source code it quotes comes from the development repository of the next major version, so names may change.

**Main sources:** [Effect-TS/effect-smol](https://github.com/Effect-TS/effect-smol/tree/3a1128c7684e04d34d9f541f77adaac38a513056) · [TypeScript 4.4 release notes](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-4.html) · [Effect.acquireRelease](https://raw.githubusercontent.com/Effect-TS/effect-smol/3a1128c7684e04d34d9f541f77adaac38a513056/packages/effect/src/Effect.ts) · [Catching Every Typed Error](https://effect.website/docs/v4/error-management/expected-errors)
