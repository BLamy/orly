# The Key-Value Store

A key-value store does two things: put a value under a key, and get it back, fast. On one machine that is just a hash table. The primer's own `HashTable` computes `key % self.size` to pick a bucket, then looks through that bucket's short list. For the integer 42 and eight buckets, that is bucket 2.

The trouble starts when one machine is not enough, either because the data no longer fits or because the machine can die. This article follows one key, `user:42`, through the standard answer: split the data up, copy it, and let the reader choose how much certainty to buy.

### One big hash table

A hash table in memory on one machine really is a key-value store, with reads and writes that cost constant time on average.

{% viz scene="books/key-value-store/chapter-1" section="chapter-1" cue="0" from="0.000" to="105.516" title="One Big Hash Table: the first answer" %}
{% endviz %}

The primer's `get` loops over the items in the key's bucket, so a read does search, but only one short list. The limits are plain. The whole keyspace has to fit in one machine, and that machine is a single point of failure. The primer's replication section notes the data can be lost if the master fails before newly written data reaches other nodes. So there are two jobs: partition the data, and replicate it.

### Consistent hashing

The obvious way to split keys is `hash(key) % N` nodes. It breaks when N changes.

{% viz scene="books/key-value-store/chapter-2" section="chapter-2" cue="0" from="0.000" to="87.796" title="Consistent Hashing: slicing the keyspace" %}
{% endviz %}

Take keys 0 to 11 and grow from 3 nodes to 4. Only keys 0, 1 and 2 keep their node, so 9 of 12 move: about three in four. Consistent hashing avoids this with a fixed circular space. Dynamo takes a 128-bit MD5 hash of the key, lets the largest hash value wrap around to the smallest, and walks clockwise to the first node with a larger position. When a node arrives, only its immediate neighbours are affected. In the book's example the new node takes 0.23 of the ring, so about 9 of 40 keys move.

### Replication

One home per key is one copy. The ring gives a natural place for more: the nodes just past it.

{% viz scene="books/key-value-store/chapter-3" section="chapter-3" cue="0" from="0.000" to="107.316" title="Replication: three copies or it didn't happen" %}
{% endviz %}

Dynamo's coordinator stores the key and replicates it at the N-1 clockwise successor nodes; N = 3 is typical. The list of nodes responsible for a key is its preference list. It starts at the key's own node: B, C, D for `user:42`. The primer gives 8 hours 45 minutes 57 seconds of downtime a year for 99.9%. Three such machines in parallel give 1 − 0.001³, nine nines, about 0.03 seconds a year, but only if they fail independently. A returning node catches up through anti-entropy, which Dynamo does with Merkle trees.

### Quorums

With three copies that can disagree, two numbers decide how much has to answer: W for writes and R for reads.

{% viz scene="books/key-value-store/chapter-4" section="chapter-4" cue="0" from="0.000" to="149.810" title="Quorums: two dials on the front panel" %}
{% endviz %}

Usually the first of the top N nodes coordinates a request. A write goes to all N reachable nodes and succeeds when W confirm. A read asks all N and returns once R reply; Dynamo's vector clocks show when one version is an ancestor of another, so it can be forgotten. With R + W > N the sets overlap, which Dynamo calls quorum-like. Raising W makes a write wait for the slowest replica. A common (N, R, W) in Dynamo is (3, 2, 2). This is the CAP trade in miniature, though not every store leaves it open: etcd commits only with a majority.

### Death mid-write

A strict quorum would reject the write when a replica is down. Dynamo chooses to stay available.

{% viz scene="books/key-value-store/chapter-5" section="chapter-5" cue="0" from="0.000" to="136.226" title="Death Mid-Write: hinted handoff" %}
{% endviz %}

Dynamo's sloppy quorum uses the first N healthy nodes in the preference list, which may not be the first N on the ring. The copy meant for the dead node goes to the next healthy one, with a hint naming its intended recipient. That node keeps hinted replicas in a separate local database and delivers them once the owner recovers. The price is that R + W > N no longer guarantees overlap. Hinted handoff also works best when failures are short; if a hint holder is lost first, anti-entropy repairs the replicas. Setting W to 1 makes a write succeed as long as one node has stored it.

### Where this comes from

This rests on the system design primer's key-value store, hash table, sharding and availability sections, and above all on the Amazon Dynamo paper (SOSP 2007), with its sections on partitioning, replication, versioning, quorums, hinted handoff and replica synchronization. Wikipedia's articles on consistent hashing and the CAP theorem fill in the general picture, and the etcd FAQ describes a store that chooses consistency. The book leaves out virtual nodes, which give each machine many arcs, how applications merge conflicting versions, and whole data-centre failures. The 12-key and 40-key examples are illustrations, not measurements.

**Main sources:** [donnemartin/system-design-primer](https://github.com/donnemartin/system-design-primer/tree/ae9bbd7b02d90b9866215de185217d33f39ab733) · [Dynamo §4.6](https://www.allthingsdistributed.com/2007/10/amazons_dynamo.html) · [Consistent hashing](https://en.wikipedia.org/wiki/Consistent_hashing) · [CAP theorem](https://en.wikipedia.org/wiki/CAP_theorem)
