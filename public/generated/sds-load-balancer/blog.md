# The Load Balancer

A single server can only take so much traffic, and the moment you run two, something has to decide which one handles each request. That something is a load balancer. This book follows one request from a browser to your code and asks what stands in its way, and what each helper costs you.

The cost is the part people skip. Every layer in front of your servers buys you something real, and every one of them also adds a place to fail, a limit to hit, or a copy that can go stale.

### A traffic cop with options

A load balancer sits at the door and hands each request to one of several servers. The simplest rule is round robin, which deals requests out in turn and ignores how busy each server is.

{% viz scene="books/sds-load-balancer/chapter-1" section="chapter-1" cue="0" from="0.000" to="100.779" title="Meet the Traffic Cop" %}
{% endviz %}

The other rules are smarter. HAProxy's `leastconn` sends each new connection to the server with the fewest open connections, which steers traffic around a busy machine. Health checks are the second job. The balancer probes each server, and HAProxy's `fall` setting marks one dead after a number of consecutive failed checks, three by default. Requests sent in the gap before that can still fail, which is why the check interval has to be short. The balancer can also end encryption at the door, so backends that receive plain traffic skip that work and certificates can live in one place. You can instead re-encrypt to the backend, and then they cost the backend again. To keep a client on one server it can issue a cookie, but the pin only lasts while that server is up, and the twelve-factor guide calls sticky sessions a violation and says to put session state in a shared store. Finally, one box that every request passes through is itself a single point of failure, so it runs as a pair. VRRP, defined in RFC 5798, lets a backup router take over when the master fails.

### Reading the envelope, or the letter

Every request has an outside, the addresses and ports, and an inside, the message. A layer four balancer reads only the outside. A layer seven balancer opens the letter first.

{% viz scene="books/sds-load-balancer/chapter-2" section="chapter-2" cue="0" from="0.000" to="115.591" title="Layer Four, Layer Seven" %}
{% endviz %}

HAProxy's own introduction describes the trade. Packet-level balancing can be very cheap and extremely fast, and is often done in hardware. In some setups it rewrites the destination address, and with direct server return it leaves the packet unmodified. Layer seven balancing is done by a proxy that holds two separate connections, one to the client and one to the server. Its extra processing comes with a cost, so it can't always keep up at line rate with small packets, but in return it can route by URL, sending video to video servers and billing to hardened ones. A reverse proxy is the balancer's twin and earns its keep even with one server behind it. nginx can hide backends, deny addresses, limit connections per client, end TLS, cache, compress with gzip and serve static files: seven small jobs. nginx and HAProxy both do reverse proxying and balancing.

### The edge of the earth

Distance is a bottleneck no machine can fix. A signal in fiber takes about 28 ms to cross from New York to London, and a request pays that going and coming back.

{% viz scene="books/sds-load-balancer/chapter-3" section="chapter-3" cue="0" from="0.000" to="120.366" title="The Edge of the Earth" %}
{% endviz %}

The round trip is 56 ms over 5,585 km, and 160 ms from New York to Sydney, before any server does anything. Two tools shorten it. DNS turns a name into an address by climbing from the root to the top level to an authoritative server, and every answer carries a time to live, in RFC 1035 a time limit on how long it may be cached. Managed services such as Route 53 can also route by the user's location. A content delivery network keeps copies near the user. In pull mode the first request for a file goes to your origin and the edge keeps a copy. Each edge caches separately, so a viewer routed to another edge pays that first trip too. While a copy is fresh, RFC 9111 lets a cache serve it without contacting the origin, which also means it can serve a file the origin has since changed. Push mode has you upload files to the edge yourself. Vultr's guidance is that it suits large static files, typically over 100 MB, that rarely change. Scaling out has its own bill: servers must be stateless, sessions go to a shared store, and every server opens its own database connections. PostgreSQL's `max_connections` is typically 100 by default.

### Where this comes from

This book rests on the HAProxy configuration manual and its introduction, nginx's documentation for its proxy, upstream, ssl, gzip and limit_conn modules, RFC 5798 (VRRP), RFC 1034 and 1035 (DNS), RFC 9111 (HTTP caching), Amazon's CloudFront and Route 53 documentation, Vultr's CDN guidance, the twelve-factor app, the PostgreSQL manual, and the Latency and Bandwidth chapter of High Performance Browser Networking. The addresses, paths and connection counts in the pictures are made up. It leaves out health-check tuning, load-balancing algorithms beyond the three named, TLS details, anycast, and what any of this costs in money.

**Main sources:** [Introduction](https://nginx.org/en/docs/http/load_balancing.html) · [Reverse proxy mode](https://docs.haproxy.org/3.0/configuration.html) · [Proxy-based load balancers](https://www.haproxy.org/download/1.9/doc/intro.txt) · [Module ngx_http_ssl_module](https://nginx.org/en/docs/http/ngx_http_ssl_module.html) · [VI. Processes](https://12factor.net/processes) · [Section 1](https://www.rfc-editor.org/rfc/rfc5798.txt)
