# The Query Cache

Imagine you run a search service. Ten million people use it, and together they send ten billion queries a month. Spread over a month, that is about 4,000 requests every second, day and night. Each one has to be parsed, ranked and filled with titles and snippets, and doing that work from scratch every time is slow and heavy.

A cache is the shortcut: remember the answer, and hand it back the next time somebody asks the same thing. The hard part is deciding what to keep, what to throw out and when to stop trusting an answer. This article follows the design in the System Design Primer's "query cache" exercise, and it answers those three questions in order.

### Why answers should come from memory

A query arrives at a web server that acts as a reverse proxy and passes it on to the query API. Before anything else, the query is parsed: markup is removed, the text is broken into terms, typos are fixed, capitals are normalized, and the result is converted into a boolean expression. That expression works as a standard form of the question, so two differently typed versions of the same question can end up at the same cached answer.

{% viz scene="books/sds-query-cache/chapter-1" section="chapter-1" cue="0" from="0.000" to="117.149" title="Four Thousand Questions a Second" %}
{% endviz %}

Answering from scratch means a reverse index service ranks the matching results and returns the top ones, then a document service fetches titles and snippets for them. The case for a cache comes from the latency table: reading 1 MB sequentially from memory takes about 250 microseconds, SSD is about 4 times slower (around 1 ms), and disk about 80 times slower (around 20 ms). Those figures are rough estimates from about 2012, so treat the ratios as the lesson, not the exact times. Traffic is not evenly spread, so popular queries repeat, which is why a memory cache such as Redis or Memcached pays off. But memory is limited. Each entry is about 270 bytes (50 for the query, 20 for the title, 200 for the snippet). If all 10 billion monthly queries were unique and all were stored, that would be 2.7 TB a month.

### Keep what you touched last

The cache is built from two structures working together. A hash table finds any entry directly, and a doubly linked list remembers the order of use. Recently used entries sit at the head, and entries nobody asks for drift toward the tail. When a query hits, its entry jumps to the front. When a new answer arrives and the cache is full, the entry at the tail is removed from both structures and the new one goes in at the head.

{% viz scene="books/sds-query-cache/chapter-2" section="chapter-2" cue="0" from="0.000" to="131.484" title="The Least Recently Used Machine" %}
{% endviz %}

In the primer's sketch, `Cache.get` looks the query up in a dictionary and calls `move_to_front` on the node it finds. `Cache.set` checks whether the size equals `MAX_SIZE`. If so, it pops the tail's query from the lookup, calls `remove_from_tail`, then calls `append_to_front` for the new node and records it in the lookup. The hash table gives a lookup time that, in a well-dimensioned table, averages out to the same no matter how many entries are stored. That is an average, so an unlucky lookup can cost more. This policy is least recently used, or LRU: it discards the least recently used item first. It differs from least frequently used, or LFU, which counts how often an item is needed. LRU is still a bet, namely that what you used recently is what you will use again.

### Misses, stale answers and many machines

When the cache has no answer, the query API asks the reverse index service, gets titles and snippets from the document service, writes the result into the cache at the front of the list and returns it. This pattern is called cache-aside, or lazy loading, because only requested data ends up cached. A cached answer is a photograph, though: pages change, pages are removed or added, and rankings shift. The simplest defense is a time to live (TTL), a maximum age after which the entry is refreshed.

{% viz scene="books/sds-query-cache/chapter-3" section="chapter-3" cue="0" from="0.000" to="116.935" title="Stale, Missed, and Sharded" %}
{% endviz %}

The cache also has to scale out. The primer's reason is memory: with up to 2.7 TB of entries a month it will not fit on one machine. It is not request rate, since Redis's own benchmark sample shows about 180,000 SET requests a second from one instance on that test's hardware. The primer lists three options. Each machine with its own cache is simple but will likely give a low hit rate. Each machine with a full copy is an inefficient use of memory. Sharding the cache across all machines is more complex, but likely the best option, with `machine = hash(query)` choosing where an entry lives. The primer also suggests consistent hashing for this, which this article does not cover. The cache-aside pattern has costs too: each miss means three trips, which can cause a noticeable delay, and a node that fails is replaced by an empty one.

### Where this comes from

This article rests on the System Design Primer's query cache solution (donnemartin/system-design-primer) for the design, the sizes and the code sketch, and its caching section for cache-aside and TTL. The latency ratios come from "Latency Numbers Every Programmer Should Know", the hash table and doubly linked list explanations from Wikipedia, the LRU and LFU definitions from Wikipedia's cache replacement policies page, and the single-instance request rate from Redis's benchmark documentation. It leaves out several things: hot queries that overload one shard, cache stampedes when many entries expire together, write-through and refresh-ahead as alternatives to TTL, and how a cluster rebalances when a machine is added or lost. All queries and the four-entry cache in the animation are made-up examples, not measurements.

**Main sources:** [donnemartin/system-design-primer](https://github.com/donnemartin/system-design-primer/tree/ae9bbd7b02d90b9866215de185217d33f39ab733) · [Latency Numbers Every Programmer Should Know](https://gist.github.com/jboner/2841832) · [Hash table](https://en.wikipedia.org/wiki/Hash_table) · [Removing a node](https://en.wikipedia.org/wiki/Doubly_linked_list) · [Least frequently used](https://en.wikipedia.org/wiki/Cache_replacement_policies) · [Redis benchmarks](https://redis.io/docs/latest/operate/oss_and_stack/management/optimization/benchmarks/)
