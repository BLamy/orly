# The URL Shortener

Every short link starts as a small puzzle: some text goes in, and a few characters come back that open it again. The System Design Primer's Pastebin and Bit.ly walkthrough turns that puzzle into a chain of small, checkable decisions, and this book follows it.

The idea to take away is that you size the load first, and the sizing decides the design. Here the workload is read-heavy: ten million pastes written a month and a hundred million read. The primer's answer is a name made from a hash, a light row of metadata, content kept somewhere else, and layers that keep the reads cheap.

### A read-heavy problem

The primer assumes 10 million users, 10 million paste writes a month and 100 million paste reads a month. That is ten reads for every write.

{% viz scene="books/url-shortener/chapter-1" section="chapter-1" cue="0" from="0.000" to="99.373" title="A Read-Heavy Problem" %}
{% endviz %}

A paste is about 1 KB of content plus metadata: a 7 byte shortlink, 4 bytes for the expiration, 5 for the created time and 255 for a path. That adds up to about 1.27 KB. Multiply by 10 million pastes and you get 12.7 GB of new content a month, roughly 450 GB in three years, and 360 million shortlinks. A month has about 2.5 million seconds, so the averages are 4 writes and 40 reads per second. They are averages: the primer notes that traffic is not evenly distributed, and peaks are higher.

### Minting the link

Each paste needs a seven character name that is unique and safe to put in a URL.

{% viz scene="books/url-shortener/chapter-2" section="chapter-2" cue="0" from="0.000" to="130.298" title="Minting the Link" %}
{% endviz %}

Counting up from one is guessable. The OWASP guidance warns that if uploads are named sequentially, an attacker can guess the filenames and download them all. So the primer hashes the writer's IP address plus a timestamp with MD5, which produces a 128-bit value (RFC 1321). It writes that number in Base 62, using 0 to 9, a to z and A to Z. Base 64 would add + and /, which RFC 3986 treats as reserved characters that must be percent-encoded. The encoder divides by 62 again and again, and each remainder picks one symbol. The primer keeps the first 7 characters. Seven characters could make 62^7 names, about 3.5 trillion. But they are the leading digits of the number, and for most hashes those stay below about 0.44 trillion (2^128 ÷ 62^15). That is still far more than the 360 million needed. A 128-bit number usually has 22 base-62 digits; the example in the book has 21. A uniform hash is not a unique one, so the service checks the database and, if the name is taken, generates another.

### Two homes for one paste

The paste needs two homes: a light row in a database and the heavy content in an object store.

{% viz scene="books/url-shortener/chapter-3" section="chapter-3" cue="0" from="0.000" to="108.468" title="Two Homes for One Paste" %}
{% endviz %}

The table is small: shortlink char(7), expiration_length_in_minutes, created_at and paste_path varchar(255), with the shortlink as the primary key. That key builds an index which enforces uniqueness and gives log-time lookups instead of scanning the whole table. A binary search over 360 million rows takes about 28 comparisons (our arithmetic; real indexes are usually shallower). The content goes to a managed object store such as Amazon S3, and paste_path ties the two together. At 4 writes a second, the primer says a single SQL write master with a standby replica should be enough.

### The read path

A click looks the link up in the database, follows the stored path to the object store and returns the paste. At 40 reads a second, with peaks, that needs help.

{% viz scene="books/url-shortener/chapter-4" section="chapter-4" cue="0" from="0.000" to="110.935" title="The Read Path" %}
{% endviz %}

Popular pastes can sit in a memory cache such as Redis or Memcached. Reading 1 MB sequentially takes about 250 µs from memory, 1 ms from an SSD (4 times memory) and 30 ms from a hard disk (120 times memory). The primer's pastebin text says 80x, but its own latency table, which it links, says 120x, and this book uses the table. The cache evicts the least recently used entry, using a doubly-linked list where a hit moves an entry to the head and the tail is removed. Cache misses go to read replicas, which can handle them as long as they are not bogged down replaying writes. A CDN can serve content from locations closer to the user, so your servers do not have to serve those requests.

### What breaks first

The primer's method is a loop: benchmark, profile for the bottleneck, fix it and repeat.

{% viz scene="books/url-shortener/chapter-5" section="chapter-5" cue="0" from="0.000" to="128.874" title="What Breaks First" %}
{% endviz %}

In its scaling sample, the first thing to strain on one box is the database, which takes more and more memory and CPU while user content fills the disk. The single web server becomes a bottleneck at peak hours after that. The fix is a load balancer with several web servers, and since a single load balancer is itself a single point of failure, you set up more than one. Reads get a memory cache and read replicas. If writes ever outgrow one master, the primer lists federation, sharding, denormalization and SQL tuning. Analytics are not realtime, so a MapReduce job over the web server logs produces monthly hit counts. Expired pastes are removed by a periodic scan. The object store can comfortably handle 12.7 GB of new content a month.

### Where this comes from

This rests on the System Design Primer's Pastebin solution and its main README (including the latency numbers table), plus RFC 1321 for MD5, RFC 3986 for URL reserved characters, and the OWASP and MDN pages on predictable identifiers. All figures are the primer's assumptions for an interview exercise, not measurements of a real service. The book leaves out how often two names collide, how a cache is kept in step with the database, how replication lag is handled, and how a real index is laid out on disk.

**Main sources:** [donnemartin/system-design-primer](https://github.com/donnemartin/system-design-primer/tree/ae9bbd7b02d90b9866215de185217d33f39ab733) · [Prevention](https://developer.mozilla.org/en-US/docs/Web/Security/Attacks/IDOR) · [Abstract](https://www.rfc-editor.org/rfc/rfc1321.txt) · [2.2 Reserved Characters](https://www.rfc-editor.org/rfc/rfc3986.txt)
