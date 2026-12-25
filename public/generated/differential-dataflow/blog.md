# Differential Dataflow

Most programs answer a question about data by reading all of it. When the data changes, they read it all again. Differential dataflow, an open-source Rust library, works differently. It keeps an answer current by passing around only the changes, so adding one edge to a graph touches only the results that edge affects.

This book follows that idea through five steps. Write changes down instead of states. Pass changes from operator to operator. Remember them in an index. Know when they are final. And run loops until the changes die out. The graphs and times in the pictures are small made-up examples, not measurements.

### A ledger of changes

Take a graph whose edges keep coming and going. In the library's own cursors example, every round adds a few edges and, from round two on, removes one. You could store a full table of the graph after every round. But each table repeats only some rows of the one before it: round two has three edges and only one is repeated from round one, and round three has four edges with two repeated.

{% viz scene="books/differential-dataflow/chapter-1" section="chapter-1" cue="0" from="0.000" to="103.336" title="A Ledger of Changes" %}
{% endviz %}

Differential dataflow keeps a ledger of update triples instead: the data, the time, and a diff. The diff is an integer count of any size, positive or negative. A diff of +1 adds one copy of a record, −1 removes one, and +3 adds three copies at once. A collection is a multiset, and a record's multiplicity at a time is the sum of its diffs up to that time.

Nothing is overwritten, so summing less of the tape gives an earlier state, until compaction blurs old times together. Compaction also explains cancellation. Consolidation adds up diffs only for identical data and identical time. The edge 1→2, added at time 1 and retracted at time 2, does not cancel as stored. It cancels once compaction puts both updates at one time.

### Shipping the difference

The library's README computes an out-degree distribution: for each degree, how many nodes have that many outgoing edges. The query maps each edge to its source, counts per node, maps to the degree, and counts again. Load six edges, then add one more, from B to D.

{% viz scene="books/differential-dataflow/chapter-2" section="chapter-2" cue="0" from="0.000" to="119.567" title="Shipping the Difference" %}
{% endviz %}

A differential dataflow only acts where changes occur. The new edge enters as one difference: this edge, this time, +1. The map turns it into node B, +1. Then the count sees B's degree go from one to two, so it emits two differences: −1 for the old answer and +1 for the new one. The README makes the same point: a change to a count needs two record differences, while a record that only arrives or leaves needs one.

The last count restates just the rows those differences touch. In the example, nodes with degree one drop from two to one, and nodes with degree two rise from two to three. Nodes A, C, D and E do no work. This is not magic recomputation-free code: operators that run your own logic, such as reduce, replay the history of each key a change touches. The saving is that they do it only for the keys and times a change reaches.

### The arrangement

A join that receives a fresh difference for one key must find everything it has matched for that key before. Reading the whole input stream each time would put us back in batch computing, so the library builds an index and keeps it.

{% viz scene="books/differential-dataflow/chapter-3" section="chapter-3" cue="0" from="0.000" to="114.949" title="The Arrangement" %}
{% endviz %}

The arrange operator stages incoming update triples until the input frontier advances. Then it seals a batch: exactly the updates between the old frontier and the new one, sorted and indexed by key, and immutable. Each new batch must begin exactly where the last one ended, and the trace writer asserts it. The sequence of batches is the trace. The trace merges neighbouring batches so that only a logarithmic number of them remain.

Because the trace is shared, join, count and distinct read the same index through trace handles, and the communication, computation and memory are spent once. The Shared Arrangements paper measured this on a streaming TPC-H workload and a changing graph, and reports update latency lower by 1.3 to 3 times and memory lower by 2 to 4 times, against systems that do not share indexed state.

The history is not kept forever. When every reader advances its handle past some old times, the trace may forget the distinctions between them. In our example, eight updates over three keys collapse to three rows once everything before time 4 counts as one time.

### The frontier

An output stamped time three raises a hard question: could another update for time three still be on its way? Until you can rule that out, you can read the number but you must not act on it.

{% viz scene="books/differential-dataflow/chapter-4" section="chapter-4" cue="0" from="0.000" to="106.775" title="The Frontier" %}
{% endviz %}

Certainty starts at the input. Calling advance_to(4) promises that no update earlier than time 4 will arrive again. A frontier is the set of times that can still appear, and a time is beyond it when it is greater than or equal to some element of the frontier. Frontiers only advance.

Operators hold output back until the frontier passes its time. Timely dataflow's progress tracking works out frontiers across the whole dataflow; the caller uses a probe. In the library's examples the loop is: advance_to(t), flush, then step the worker while probe.less_than(input.time()). Inside a loop, a time becomes a pair of round and iteration, ordered only partly: (1,3) and (2,1) are not comparable. The frontier then becomes an antichain, a set of mutually incomparable times, such as (1,3), (2,1) and (3,0).

### Until the differences dissipate

Some queries feed on their own answers. Which nodes can you reach from a root? You need a loop. The iterate operator sets one up.

{% viz scene="books/differential-dataflow/chapter-5" section="chapter-5" cue="0" from="0.000" to="118.034" title="Until the Differences Dissipate" %}
{% endviz %}

The library describes iterate as an iterative timely dataflow subcomputation, in which differences circulate until they dissipate, indicating that the computation has reached fixed point. In the README's reachability fragment the edges enter the loop's scope, join with the reached set by semijoin, map to their destinations, join back with the reached set, and keep only the distinct nodes.

In our made-up 12-node graph the laps find three, four, two and then zero new nodes. A lap with no differences is a fixed point. Then one edge is added from a settled node to one nobody could reach. One lap finds one node, the next finds one more, and the loop is quiet again: two nodes touched rather than all twelve.

### Where this comes from

This book rests on the differential dataflow and timely dataflow repositories, including the README, the book chapters and the documentation inside the source, and on the paper Shared Arrangements: practical inter-query sharing for streaming dataflows (arXiv 1812.02639). The graphs, rounds and times in the pictures are invented to show the mechanism; only the 1.3 to 3 times and 2 to 4 times figures come from a measurement, and the paper made them on its own workloads. The book leaves out how work is spread across many workers and machines, how batches are built and merged internally, and the cost of keeping indexes in memory.

**Main sources:** [TimelyDataflow/differential-dataflow](https://github.com/TimelyDataflow/differential-dataflow/tree/f9ccd506f45f0802bebee17c806bcbba19c221d5) · [Shared Arrangements](https://arxiv.org/abs/1812.02639) · [TimelyDataflow/timely-dataflow](https://github.com/TimelyDataflow/timely-dataflow/tree/7e81cdeeb1588f15707e9b210b3c32c4c4fabcc1)
