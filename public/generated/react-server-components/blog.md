# React Server Components

A React app is one tree of components. React Server Components let that one program run in two places: some components run on a server, the rest in the browser. Only text can travel between the two machines, so everything that crosses has to survive being turned into text and rebuilt in another memory.

This article follows one example page through that journey. It comes from React's own Flight test fixture, which renders a container, a list of todos fetched from data, a counter and a form.

### One tree, two computers

Some components want to sit next to the data. Others, like a counter, need the browser, where the clicks are. Shipping everything to the browser bloats the bundle. Rendering plain markup on the server leaves the counter unable to count.

{% viz scene="books/react-server-components/chapter-1" section="chapter-1" cue="0" from="0.000" to="131.054" title="Two Computers, One Tree" %}
{% endviz %}

React's docs put a number on the first cost: fetching markdown in the browser with `marked` (11.2K gzipped) and `sanitize-html` (63.3K) adds about 75K, plus a second request. As Server Components, neither library ships. Server Components run once at build time or once per request, and they do not stay in memory afterwards. They cannot use `useState`; for that you add a Client Component with the `'use client'` directive. In the fixture, `App` fetches the todos and renders them, and its code never reaches the browser. `Counter` starts with `'use client'`, so on the server it is a reference that throws if called.

### Rows on a tape

What crosses the wire is neither HTML nor the program. It is a stream React calls Flight: rows of text, one per line, each with an address.

{% viz scene="books/react-server-components/chapter-2" section="chapter-2" cue="0" from="0.000" to="136.538" title="Rows on a Tape" %}
{% endviz %}

Each row starts with its id in hex, a colon, an optional one-letter tag and a body. Row 0 is the root. An element is a four-item array: a marker, a type, a key and the props. Text rows give their length in hex, as in `3:T11,Hello from server`, where `11` is 17. Other tags are `I` (an import), `E` (an error), `H` (a hint such as a preload), and `R` and `C` (open and close a stream). In a body, `$L2` is a lazy reference to row 2 and `$@5` is a promise kept by row 5; a real string that starts with `$` gets a second one. The server remembers objects it has written, so a shared object crosses once. The client can start as soon as row 0 arrives.

### The gate

Because the wire carries text, every value that crosses is searched first. Strings and numbers pass as they are. Dates, maps, sets and promises each get a marker. Functions are the problem.

{% viz scene="books/react-server-components/chapter-3" section="chapter-3" cue="0" from="0.000" to="138.078" title="The Customs Gate" %}
{% endviz %}

A date is written as `$D` plus its time, a map as `$Q` plus a row id, a set as `$W` plus a row id, and a promise as `$@` plus a row id. Props must be plain objects or a few built-ins; classes and null prototypes are not supported. A click handler is refused with 'Event handlers cannot be passed to Client Component props.' A function exported from a client module is the exception: it crosses as a client reference. So does a function marked `'use server'`. On the server, importing a client component gives a proxy holding a module id and an export name. The script file list comes from the bundler's manifest and goes into the import row.

### Chunks that wake up

In the browser, every address on the tape gets a cell. React calls them chunks, and each is a promise with a few extra states.

{% viz scene="books/react-server-components/chapter-4" section="chapter-4" cue="0" from="0.000" to="140.412" title="Chunks That Wake Up" %}
{% endviz %}

When a row arrives, its cell stores the raw text in the `resolved_model` state. It is parsed only when something reads it. A read of a pending cell suspends, so a hole shows its fallback until the cell settles. When an import row lands, React starts preloading its script files at once, since the module will probably be needed. A promise sent as `$@5` settles when row 5 lands. If the server fails, an `E` row rejects the cell and the nearest error boundary catches it. In production the error carries only a digest, not the message.

### The wire runs backwards

Interfaces talk back. A file that starts with `'use server'` marks its exports as server functions. The function never leaves the server; the browser only gets a reference to it.

{% viz scene="books/react-server-components/chapter-5" section="chapter-5" cue="0" from="0.000" to="130.214" title="The Wire Runs Backwards" %}
{% endviz %}

The reference travels as `$h` plus an id. Calling the stub runs `callServer(id, args)`, which sends the id in an `rsc-action` header and the encoded arguments in the body. Arguments pass the same gate in reverse, so a client function is refused with 'Client Functions cannot be passed directly to Server Functions.' On the server the arguments are decoded, the id is looked up in the manifest, and the real function runs. In the fixture, `increment(n)` returns `n + 1`, so 42 becomes 43. The answer returns as another Flight stream, parsed with `createFromFetch` into its own chunk table; the returned root is swapped into the tree. Forms work without JavaScript: a hidden field named from `$ACTION_ID_` carries the id. React's docs say forms can be submitted before the JavaScript bundle has loaded.

### Where this comes from

This rests on React's own source (the Flight server and client, and the fixture app) and on three react.dev reference pages: Server Components, `'use client'` and `'use server'`. React's docs say the bundler-facing APIs may change between minor versions of React 19. The example values, such as 42, the file names and the error digest, are made up. The book leaves out much of the format, including debug rows, context, and how bundlers build the manifest. You can open `ReactFlightServer.js` and read the tape for yourself.

**Main sources:** [Async components with Server Components](https://react.dev/reference/rsc/server-components) · [facebook/react](https://github.com/facebook/react/tree/599f5cd016e136d27f191af4312be13d20284397) · [Serializable types returned by Server Components](https://react.dev/reference/rsc/use-client) · [Server Functions in forms](https://react.dev/reference/rsc/use-server)
