# Koa.js

Koa is a small web framework for Node.js. Its readme puts its whole codebase at about 570 lines. Almost everything it does comes from one idea: a request travels inward through a stack of functions, turns around at the centre, and travels back out. The functions are called middleware, and the nesting is easiest to picture as an onion with one ring per function.

This article follows that trip. It looks at how the onion is built, why each ring runs in two halves, what the context object holds, and where an error ends up. The question to carry is: why does every Koa middleware run twice, once going in and once coming out, and where does an error end up?

### One trip through the onion

Hello Koa registers one function with `use` and calls `listen(3000)`. `listen` is only shorthand: it creates a plain Node HTTP server and gives it a single request handler built by `callback()`.

{% viz scene="books/koa/chapter-1" section="chapter-1" cue="0" from="0.000" to="121.291" title="One Trip Through the Onion" %}
{% endviz %}

When the app boots, `callback()` composes every registered middleware into one function and adds a default error listener if none exists. For each request, Koa builds a context from Node's raw request and response, stamps the status as 404, and runs the composed function. Setting `ctx.body` flips the status to 200 unless you set one yourself. Only after the whole chain resolves does Koa call `respond` to write the body. That order has a consequence for the readme's logger: its timer stops when the chain resolves, and the body is written after that, so a slow stream is not in the number.

### use, then compose

`use` checks that you passed a function and pushes it onto an array called `middleware`. Anything else throws `middleware must be a function!`. Order is the order you registered.

{% viz scene="books/koa/chapter-2" section="chapter-2" cue="0" from="0.000" to="115.147" title="use, then compose" %}
{% endviz %}

`compose` turns that array into one function. Inside it, `dispatch(i)` calls middleware `i` with the context and `dispatch.bind(null, i + 1)` as `next`, so `next` is just a doorway to the next ring in. A private `index`, which starts at -1, remembers the last index entered, so calling `next` twice rejects with `next() called multiple times`. When `i` equals the array length, nothing is left to run and `dispatch` returns an already resolved promise. The fold happens once per call to `callback()`, and every request then starts at `dispatch(0)`. `compose` picks a development version, `composeDev`, or the plain `composeSlim`.

### The double pass

Koa's own tests include a program with two middleware. The first pushes 1, awaits `next()`, then pushes 4. The second pushes 2, awaits, then pushes 3. The array ends up as `[1, 2, 3, 4]`.

{% viz scene="books/koa/chapter-3" section="chapter-3" cue="0" from="0.000" to="140.797" title="The Double Pass" %}
{% endviz %}

`await` pauses the surrounding async function until the promise settles, and the rest of the function runs when it resumes (MDN). So each middleware runs in two halves: code before `await next()` on the way in, code after it on the way out, in reverse order. The Koa readme puts it as performing actions downstream, then filtering and manipulating the response upstream. The cost shows when you forget the `await`. Nothing waits, and the response can be sent before the rest of the chain has run. `composeDev` only warns about this in development, with the message 'Middleware resolved before downstream. You are probably missing an await or return'.

### One object, four handles

For each request, `createContext` makes three new objects: a context, a request and a response. Each is created with `Object.create` from a prototype the app has held since boot, so nothing is copied.

{% viz scene="books/koa/chapter-4" section="chapter-4" cue="0" from="0.000" to="145.139" title="One Object, Four Handles" %}
{% endviz %}

The context, request and response all get `app`, `req` and `res`, and they point to each other, so any of the three reaches the others in one hop. The raw `req` and `res` have no pointer back. Koa also sets `ctx.state = {}`, a new object per request, and keeps `originalUrl`. Many names on `ctx` are delegates: `path`, `query` and `method` go to the request wrapper; `status`, `body`, `type` and `etag`, plus methods like `set` and `redirect`, go to the response wrapper. Because each context inherits from the shared `app.context`, a property you add there reaches every request, and an object stored there is shared by all of them. Keep per-request data on `ctx.state`.

### Errors ride the way back out

Say a handler has already set a body and then calls `ctx.throw(418, 'boom')`. In an async function that becomes a rejected promise, and a rejection travels up through every paused `await` like a result would. Each middleware can catch it or let it climb.

{% viz scene="books/koa/chapter-5" section="chapter-5" cue="0" from="0.000" to="165.616" title="Errors Ride the Way Back Out" %}
{% endviz %}

If nobody catches, the `.catch` that Koa chained onto the composed function sends the error to `ctx.onerror`. It first emits an `error` event on the app. If the headers were already sent it marks `err.headerSent`, then stops. Otherwise it removes every header already set, applies `err.headers` except Content-Type and Content-Length, sets the type to plain text, and uses the error's own status, or 500 if the status is unknown. The body is the error's message only when `err.expose` is true, which `ctx.throw` sets for user-level errors; any other error gets the generic text for its status, so a plain bug shows as a 500 and its details stay private. The docs call the default handler good enough for most cases. To shape the reply yourself, put a `try`/`catch` around `await next()` in the outermost middleware. If you catch an error and do not throw it again, the app's `error` event never fires.

### Where this comes from

This article rests on the Koa repository (`application.ts`, `context.ts`, its Readme and its docs on the context, error handling and the error event), the `koajs/compose` repository (`index.ts` and `dispatch.ts`), the Node.js HTTP documentation and MDN's page on `await`. The code is Koa's main branch, which its readme calls a preview of Koa v4, so details may differ in the current npm release. The book leaves out streams and body types, cookies, content negotiation, and the older generator-style middleware.

**Main sources:** [koajs/koa](https://github.com/koajs/koa/tree/9b54e65a98baee24d52a6c3b59b672b0b5f28504) · [http](https://nodejs.org/api/http.html) · [koajs/compose](https://github.com/koajs/compose/tree/6a262b259f72c0b51a83a9f432f6f4ebb86ccae7) · [await](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/await)
