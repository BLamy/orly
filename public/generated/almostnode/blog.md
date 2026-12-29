# almostnode

almostnode runs Node-style JavaScript inside a browser tab. It has a filesystem, a module system, a dev server and hot reload, and there is no server behind any of it. The browser gives a page no disk to write to and no sockets to listen on, so every one of those has to be faked.

The book follows one question: how does an ordinary request from a preview iframe end up inside your own code? The answer comes in four layers, a filesystem, a runtime, a dev server and a service worker that acts as a doorman, and each takes one chapter.

### One tab, whole stack

When the preview asks for a page, it asks for a path that starts with `/__virtual__/3000/`, not for a port. A service worker in the tab catches the request before any network is involved, reads the port number with a regular expression, and passes the request down a private message channel to the main thread. There a server bridge looks up port 3000 in a plain map and hands the request to whatever registered it.

{% viz scene="books/almostnode/chapter-1" section="chapter-1" cue="0" from="0.000" to="110.809" title="One Tab, Whole Stack" %}
{% endviz %}

The address is built by `getServerUrl`, as the base URL plus `/__virtual__/` plus the port. The worker's pattern is `^/__virtual__/(\d+)(/.*)?$`. The reply travels the same way back, with its body turned into base64 text to avoid problems with structured cloning, and the worker rebuilds an ordinary response from it. The README is plain about the price. Against WebContainers it lists about 250KB gzipped against about 2MB, an instant start against two to five seconds, virtual ports against real TCP/IP, and a POSIX-subset shell against a full Linux kernel. Native modules are stubs only. It is aimed at lightweight playgrounds and demos, where WebContainers is aimed at full development environments.

### A filesystem in RAM

The disk is a value. A node is either a file holding bytes or a directory holding a map from names to more nodes. Making a directory adds an entry to its parent's map, writing a file stores its bytes as a typed array, and reading walks from the root, looking up one path segment at a time.

{% viz scene="books/almostnode/chapter-2" section="chapter-2" cue="0" from="0.000" to="104.808" title="A Filesystem in RAM" %}
{% endviz %}

A string you write is encoded to bytes, and `readFileSync` returns the stored bytes, or an empty one if there are none. `toSnapshot()` flattens the whole tree in one call and `VirtualFS.fromSnapshot` regrows it, which is how a web worker gets its own copy. Using a worker is opt-in: `useWorker` is false by default. After the copy, files that are written or deleted are sent across one at a time, but a rename only notifies watchers and a new folder is not sent, so the copy can drift. Watchers matter later. A non-recursive watch hears only direct children, and the dev server watches `src` recursively.

### Doing a Node impression

Node code expects `require`, `module`, `__filename` and a `process` that a browser does not have. So every module is wrapped in a function that receives them as arguments. A `require` call is answered from a table of more than forty hand-written stand-ins, called shims, and the `fs` shim reads from the in-memory tree. When code listens on port 3000, no socket is opened. The server is put in the bridge's map.

{% viz scene="books/almostnode/chapter-3" section="chapter-3" cue="0" from="0.000" to="113.138" title="Doing a Node Impression" %}
{% endviz %}

Node's own wrapper takes `exports`, `require`, `module`, `__filename` and `__dirname`. almostnode's takes nine arguments, adding `$process`, `$console`, `$importMeta` and `$dynamicImport`. Modern `import` statements are rewritten by a syntax-tree pass, and dynamic `import()` becomes `__dynamicImport()`. On registration the service worker is told, and it keeps the port in a set, but it forwards every virtual request anyway. A port with nobody listening gets a 503 from the bridge. Where the code runs is a security choice. Only a cross-origin sandbox is for untrusted code, and it blocks cookies, localStorage, IndexedDB and DOM access, though network requests from it are still possible. A worker or the main thread shares the page's origin and is for trusted code. `createRuntime` throws if you pick neither. Real command-line tools such as vitest, eslint and tsc can run on it.

### A dev server with no port

The project's own dev server turns a raw `.tsx` file into something a browser can run in two steps. First esbuild, built to run in the tab as esbuild-wasm, strips the types and turns the markup into function calls. Then a wrapper adds what hot reload needs. When you save, the write into the virtual filesystem rings the watcher, and the iframe re-imports only that file, so a component keeps its state.

{% viz scene="books/almostnode/chapter-4" section="chapter-4" cue="0" from="0.000" to="111.934" title="A Dev Server With No Port" %}
{% endviz %}

The JSX transform is set to the automatic runtime. The wrapper adds `import.meta.hot` at the top and a `$RefreshReg$` call for each top-level function whose name starts with a capital letter. The Vite-style server does not rewrite bare imports: it injects an import map that sends React to esm.sh, a public CDN. A stylesheet imported from code is served as a small script that sets a style element's text and exports it. After a save, the server posts a message on the `vite-hmr` channel. Only `.jsx` and `.tsx` files keep component state through React Refresh. `.js` and `.ts` reload the module, `.css` is injected without a reload, and `.json` reloads the whole page.

### The doorman

Every request the page makes falls through one fetch listener in the service worker. Virtual ones are relayed to the bridge. A link click is bounced back with a redirect so it keeps its virtual prefix. Requests for dependencies get their prefix back from the referrer. Everything else goes to the real network as it is.

{% viz scene="books/almostnode/chapter-5" section="chapter-5" cue="0" from="0.000" to="140.503" title="The Doorman" %}
{% endviz %}

The redirect is a 302. Responses from virtual servers get `Cross-Origin-Embedder-Policy: credentialless` and lose `X-Frame-Options`, so the preview can load inside a page that sets its own COEP. They do not make that page isolated: its host has to set the headers. The weak point is that a browser may stop an idle service worker at any time; the specification gives no number, and the thirty seconds sometimes quoted is Chrome's figure for extension workers. When the worker is gone, its port dies. The next request makes it send `sw-needs-init`, and the bridge hands it a fresh port. The worker waits up to five seconds for that, and a request still open after thirty seconds fails with a timeout. To make this rare the bridge sends a keepalive ping every twenty seconds.

### Where this comes from

This rests on the almostnode repository itself (its README, source files and `public/__sw__.js`, read at one commit), the W3C Service Workers specification, the Node.js documentation of the module wrapper, Chrome's extension service worker lifecycle page and the React documentation on JSX. The book leaves out npm package installation, the Next.js server, the `just-bash` shell and how to deploy the sandbox. The file sizes in the chapter 2 picture and the second port in chapter 3 are examples, not measurements.

**Main sources:** [macaly/almostnode](https://github.com/macaly/almostnode/tree/6ab61f3129093ea240a199c34bd69368628aaff9) · [The module wrapper](https://nodejs.org/api/modules.html) · [Writing markup with JSX](https://react.dev/learn/writing-markup-with-jsx) · [Service Workers](https://www.w3.org/TR/2025/CRD-service-workers-20250306/) · [Extension service worker lifecycle](https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle)
