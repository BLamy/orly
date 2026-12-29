# The Sandbox

Agents now write code and then run it, and that sentence hides a problem. Running code an agent wrote means running code you did not. This book uses a repository called almostnode, a Node.js-compatible runtime that runs inside one browser tab, to ask what "untrusted" really costs. The answer is one wall that the browser already knows how to build, and a price paid every time something crosses it.

The idea to keep: untrusted code is code whose author's interests are not yours, running with your authority. A sandbox subtracts that authority. Below is the same story with the details the narration had no time for.

### Code you didn't write

A page holds a session cookie, local storage, a cached database and the power to make requests as you. These are the keys to a login, and they sit in the tab. An agent hands you six lines that read them and post them to a server you have never heard of.

{% viz scene="books/explained-sandboxing/chapter-1" section="chapter-1" cue="0" from="0.000" to="134.864" title="Code You Didn't Write" %}
{% endviz %}

The six lines use ordinary browser calls: `document.cookie`, `JSON.stringify(localStorage)` and a `fetch` with credentials. One caveat: cookies marked HttpOnly cannot be read this way. MDN says the attribute prevents access to the cookie value through JavaScript, so the snippet gets only the cookies scripts can see. Everything else lights up because the code runs on the main thread, in your page. almostnode's README says so itself: "Do not use createContainer() or container.execute() with untrusted code."

### The browser's own wall

The browser's boundary is the origin: scheme, host and port stapled together. Change one and you have a different origin. The same-origin policy puts a wall between two origins, and the browser engine enforces it.

{% viz scene="books/explained-sandboxing/chapter-2" section="chapter-2" cue="0" from="0.000" to="123.504" title="The Browser's Own Wall" %}
{% endviz %}

MDN defines it this way: two URLs have the same origin if the protocol, port (if specified) and host are the same. The policy was introduced by Netscape Navigator 2.02 in 1995, so it is 31 years old. Web Storage and IndexedDB are separated by origin. Cookies are not: they use a separate definition of origins and follow their domain, so a cookie set for a parent domain also goes to its subdomains. The wall is not airtight either. Cross-origin reads are typically disallowed, but read access is often leaked by embedding, and cross-origin writes are typically allowed. For scripts, the sanctioned crossing is `window.postMessage`.

### How the cage is built

almostnode builds the far side of the wall. `generateSandboxFiles()` emits a host page, a cross-origin config and a service worker, and you deploy them to a different origin. Your app then talks to a hidden, credentialless iframe by messages.

{% viz scene="books/explained-sandboxing/chapter-3" section="chapter-3" cue="0" from="0.000" to="134.169" title="How We Caged the Agent" %}
{% endviz %}

The README comment lists the files as index.html, vercel.json and __sw__.js, and says the sandbox must come from a different origin: a different domain, subdomain or port. `createRuntime()` throws unless you pass a sandbox or `dangerouslyAllowSameOrigin`. The iframe is credentialless, and MDN says such an iframe has no access to the network, cookies and storage data associated with its origin. The app sends `init` with a snapshot of the filesystem, then `execute`; the sandbox sends back `result` and one `console` message per log line. The guard has a limit. Your app drops any message whose origin is not the sandbox origin, but the sandbox page's listener checks no origin and replies with targetOrigin `'*'`, which MDN warns could disclose data to a malicious site.

### The price of the wall

The wall is not free. The filesystem is copied across instead of shared, every write is posted as its own message, and a sandboxed run is a promise instead of a plain call. A log line cannot cross as a function, so it crosses as a message.

{% viz scene="books/explained-sandboxing/chapter-4" section="chapter-4" cue="0" from="0.000" to="108.068" title="The Price of the Wall" %}
{% endviz %}

The structured clone algorithm cannot copy functions, which is why the console callback cannot be sent. A sandboxed call waits up to 60 seconds; then the caller's promise is rejected with a timeout error. Nothing stops the code itself: only `terminate()`, which removes the iframe, does that. The README also notes that `createRuntime()` in same-origin mode uses the same async API, so the synchronous call belongs to the container path. Its security table lists the same-origin main thread as the lowest level, for trusted code only. The book reports no measured latency, so none is given here.

### The same shape everywhere

Strip the sandbox to a skeleton and four bones remain: a hard boundary, one narrow channel, deny by default and a cost on every crossing. The operating system has the same four, under other names.

{% viz scene="books/explained-sandboxing/chapter-5" section="chapter-5" cue="0" from="0.000" to="121.389" title="The Same Shape Everywhere" %}
{% endviz %}

The Linux kernel documents seccomp as a way for a process to specify a filter for incoming system calls, so a program can have a reduced set of them. The same page says that system call filtering isn't a sandbox: it is a tool for sandbox builders, and policy for information flow needs other hardening techniques. Namespaces give processes their own isolated instance of a global resource, and the network namespace covers network devices, stacks and ports. The FlexSC paper describes the cost of system calls as the direct cost of mode switching and the indirect pollution of important processor structures. That is the operating system's version of paying at the boundary.

### Where this comes from

This rests on almostnode's README and source (the sandbox runtime, the sandbox helper page, the service worker and the runtime factory), MDN on the same-origin policy, postMessage, iframe credentialless and structured clone, RFC 6265 on cookies, Wikipedia and Mozilla on the history of the policy, the Linux kernel's seccomp filter documentation, the namespaces(7) manual page and the FlexSC paper from OSDI 2010. The book leaves out measured costs, other ways out of a sandbox, and any claim that the browser's wall has never failed. The last chapter's link between sandboxes and verifying agents is the book's own argument, not a finding from those sources.

**Main sources:** [BLamy/almostnode](https://github.com/BLamy/almostnode/tree/d018117e27f319122e5113389e4a1e6ead5215d5) · [RFC 6265](https://www.rfc-editor.org/rfc/rfc6265) · [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Document/cookie) · [MDN](https://developer.mozilla.org/en-US/docs/Web/Security/Same-origin_policy) · [Wikipedia](https://en.wikipedia.org/wiki/Same-origin_policy) · [Mozilla](https://www.mozilla.org/projects/security/components/same-origin)
