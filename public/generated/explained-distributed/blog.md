# Distributed Systems

Spread data over many machines and three questions come up straight away. Which machine holds a given item? Have we seen this thing before, without keeping all of it? And when the machines disagree, who is right? This book follows one thread through six small ideas: no machine is in charge, and each idea is a rule that lets machines get along without asking one.

The ideas are consistent hashing, Bloom filters, conflict-free counters, Raft, PageRank and differential dataflow. Each takes about a minute to watch. The notes below add the exact names and numbers, and where each idea stops working.

### Consistent hashing: a ring keeps keys where they are

The obvious way to spread keys over servers is server = hash(key) mod N. It works until N changes. Going from three servers to four moves nine of twelve example keys, three in four, because almost every key's remainder changes.

{% viz scene="books/explained-distributed/chapter-1" section="chapter-1" cue="0" from="0.000" to="95.839" title="Consistent Hashing: the ring that keeps its keys" %}
{% endviz %}

Karger and colleagues' 1997 paper describes exactly this problem: when the range of the hash function changes, almost every item would be moved. The ring fixes it. Servers and keys are hashed onto the same circle, and each key belongs to the first server clockwise from it. Adding a server only takes over one slice, so only that slice's keys move. The weakness is that a few dots on a ring give lopsided slices, and Dynamo's paper says so: random positions lead to non-uniform data and load. The fix is virtual nodes, many dots per server. Dynamo also copies each key to the next N−1 servers clockwise, so a dead server's neighbours still hold its data. Dynamo hashes keys with MD5 into a 128-bit space treated as a ring.

### Bloom filters: definitely not, probably yes

A Bloom filter is an array of bits and a few hash functions. To add a word, hash it k times and set those bits to 1. To ask about a word, hash it the same way and look. One dark bit means the word was never added.

{% viz scene="books/explained-distributed/chapter-2" section="chapter-2" cue="0" from="0.000" to="82.768" title="Bloom Filters: definitely not, probably yes" %}
{% endviz %}

The guarantee is one-sided. A Bloom filter allows no false negatives, but it can say yes for a word that was never added, because other words lit its bits. The chance is about (1 − e^(−kn/m))^k for m bits, n words and k hashes. The best k is about ln 2 times m/n, and with m = 8n the false-positive chance is just over 0.02, as Broder and Mitzenmacher's survey puts it. The little grid in the animation has only three bits per word at eight words, so its chance is about a quarter. You also cannot take a word back out of a plain filter, because clearing one bit might erase a bit another word needs. A counting filter keeps a small counter in each slot instead of a bit, so a removal just decrements it.

### Conflict-free counting: merging without a referee

Two phones count likes while offline. Each only writes to its own slot of a small tally, and the total is the sum of the slots. When they reconnect, each sends its whole tally and every slot keeps the bigger number. Both phones end with the same answer, 5.

{% viz scene="books/explained-distributed/chapter-3" section="chapter-3" cue="0" from="0.000" to="101.177" title="Conflict-free Counting: merging without a referee" %}
{% endviz %}

This is the grow-only counter from Shapiro et al.'s 2011 study of conflict-free replicated data types (CRDTs): one entry per replica, and the merge takes the maximum of each slot. The merge is commutative, associative and idempotent, so order and repeats do not matter. The register works differently. Concurrent updates do not commute, so one takes precedence, and a last-writer-wins register uses timestamps to pick. The losing edit is dropped, which is the price. The same paper notes that some designs grow without bound, and that collecting the garbage needs a weak form of synchronisation. Kleppmann and colleagues' local-first essay explains why people want this: edit on your own device, sync later.

### Raft: five servers, one leader

Five servers start as followers, each with a randomised election clock. The first to run out becomes a candidate, votes for itself and asks the others. A majority, three of five, makes it leader for that term. It then sends heartbeats so no one else starts an election.

{% viz scene="books/explained-distributed/chapter-4" section="chapter-4" cue="0" from="0.000" to="131.932" title="Raft: five servers elect a leader" %}
{% endviz %}

The Raft paper's example clock range is 150 to 300 milliseconds. A write goes only to the leader, and it is committed once the leader has copied it to a majority. That is why the cut-off leader S3 cannot commit its x = 7: two of five is not a majority. On the other side S4 wins term 3 with three of five, commits x = 8, and when the network heals S3 sees the bigger term, steps down and has its uncommitted entry replaced. The majority rule ensures at most one candidate can win an election for a particular term. Reads need care too: with no extra measures a cut-off leader could return stale data, so Raft has the leader exchange heartbeats with a majority before answering a read.

### PageRank: the random surfer settles down

Brin and Page's 1998 idea is to let links vote. A surfer clicks random links forever, and the share of time spent on a page is its rank. Pushing probability along every link at once reaches the same answer without simulating clicks.

{% viz scene="books/explained-distributed/chapter-5" section="chapter-5" cue="0" from="0.000" to="70.115" title="PageRank: the random surfer settles down" %}
{% endviz %}

Each pass multiplies the ranks by the link matrix, and the result corresponds to its principal eigenvector. Plain iteration can get stuck, so the surfer sometimes gets bored and jumps to a random page. The paper usually sets the damping factor d to 0.85, so the surfer follows a link 85% of the time. In the five-page example the ranks end at about 0.29 for home, 0.29 for blog, 0.16 for wiki, 0.15 for docs and 0.11 for shop. The paper reports link maps with as many as 518 million hyperlinks, and says the PageRank of 26 million pages could be computed in a few hours on a medium-size workstation.

### Differential dataflow: ship the change, not the world

A batch job answers a changed row by running the whole query again. Differential dataflow sends only the change through the pipeline, as an update with data, a time and a diff of +1 or −1. A cancelled order is just a −1.

{% viz scene="books/explained-distributed/chapter-6" section="chapter-6" cue="0" from="0.000" to="121.063" title="Differential Dataflow: ship the change, not the world" %}
{% endviz %}

The join keeps an arrangement, an index of the updates it has seen, so a new update is joined against stored history instead of rescanning it. Old history is consolidated once no earlier update can arrive, and a frontier says which times can no longer change. In the project's README, a degree-counting query over 10 million nodes and 50 million edges took about fifteen seconds to load, then took about 230 microseconds to absorb a single change, roughly a hundred thousand times faster. With batches of 100,000 changes the average was about five microseconds per update. The paper says the work is usually proportional to the size of the change, not to the data, but a join still keeps its input in memory.

### Where this comes from

This rests on Karger et al. (1997) and the Dynamo paper (SOSP 2007) for the ring; Broder and Mitzenmacher's Bloom filter survey; Shapiro et al.'s 2011 CRDT study and the Ink & Switch local-first essay; the Raft paper; Brin and Page's 1998 PageRank paper; and the differential dataflow paper (CIDR 2013), its README and the timely dataflow book. The examples, such as the twelve hash numbers, the 40 keys, the likes counts and the order counts, are the book's own and not measurements. The book leaves out virtual-node tuning, log compaction and membership changes in Raft, how PageRank is combined with other signals, and how differential dataflow handles loops.

**Main sources:** [Karger et al.](https://www.cs.princeton.edu/courses/archive/fall09/cos518/papers/chash.pdf#page=5) · [Dynamo](https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf#page=5) · [Dynamo](https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf#page=6) · [Karger et al.](https://www.cs.princeton.edu/courses/archive/fall09/cos518/papers/chash.pdf#page=6) · [Broder & Mitzenmacher](https://www.eecs.harvard.edu/~michaelm/postscripts/im2005b.pdf#page=2) · [Broder & Mitzenmacher](https://www.eecs.harvard.edu/~michaelm/postscripts/im2005b.pdf#page=3)
