# Graph Learning

A lot of data has no natural grid. A molecule, a friendship network, a road map and the web all come down to the same thing: which things touch which. Graph learning is the set of tools for working with data like that, and this book builds it from a ten-node example: two groups of five joined by one bridge edge.

The idea you should leave with is simple to state. A graph network learns by letting each node average what its neighbors know. One round of that gives each node its one-hop neighborhood, and a few rounds give it more. Too many rounds and every node ends up the same. Everything else in the book hangs from those three facts.

### One matrix

A graph is a set of nodes and a set of edges. The same graph can be written as a table with a row and a column for every node, holding a 1 where two nodes touch and a 0 where they do not. That table is the adjacency matrix.

{% viz scene="books/explained-graphs/chapter-1" section="chapter-1" cue="0" from="0.000" to="94.955" title="One Matrix" %}
{% endviz %}

In our example, ten nodes allow 45 pairs and the graph uses 15 of them, so only 30 of the 100 cells hold a 1, since each edge fills two mirrored cells. Summing a row gives that node's degree. The full grid has a cell for every pair of nodes, but the work scales with the edges, because the matrix is sparse and a sparse product is cheap. The GCN paper writes this as a product of a sparse matrix with a dense matrix, costing time in proportion to the number of edges.

### Trading messages

A neural network wants inputs in a fixed order, and a graph has none. A graph network gives each node a feature vector, a short list of numbers, and updates it by averaging with its neighbors.

{% viz scene="books/explained-graphs/chapter-2" section="chapter-2" cue="0" from="0.000" to="111.156" title="Trading Messages" %}
{% endviz %}

On the bridge node, three red votes and one blue vote average to 0.75 red and 0.25 blue. After one layer only the bridge and its neighbor across it change. A real layer, as the GCN paper writes it, also multiplies by a learned weight matrix and applies a non-linear activation. Message passing also has a limit: such networks are at most as powerful as the Weisfeiler-Lehman test at telling graph structures apart, so some different places look identical to them.

### Depth that erases

If one layer reaches one hop, more layers should reach further. They do, but each layer is also an average, and averaging flattens differences.

{% viz scene="books/explained-graphs/chapter-3" section="chapter-3" cue="0" from="0.000" to="111.996" title="Depth That Erases" %}
{% endviz %}

In our example, the gap between the two community averages falls to about half of its starting size after eight layers and about a quarter after sixteen. The reason is that repeated smoothing makes the features within each connected component converge to the same values. This is called over-smoothing. The GCN paper found that two or three layers worked best on its datasets. Plain residual connections only slow the blur; the GCNII paper adds the initial input features back at every layer for a deep model that resolves it.

### Label and link

Two common questions are what kind of node each one is, and which edges are missing. Both can be answered by letting evidence flow along edges.

{% viz scene="books/explained-graphs/chapter-4" section="chapter-4" cue="0" from="0.000" to="92.418" title="Label and Link" %}
{% endviz %}

For labels, we fix two known nodes and let every other node take the average of its neighbors until it settles. This is the harmonic property from the semi-supervised learning literature. The bridge node settles at exactly 5/7, about 71% red, because it is pulled by both sides; node 3, two hops away, reaches 6/7. For links, we count shared neighbors for each of the 30 absent edges. Nodes 0 and 3 share three neighbors, as do 5 and 8, while no pair across the bridge shares more than one. Real systems go further and learn how much each neighbor counts.

### The graph as a drum

A graph can also be studied through its vibration modes. The tool is the graph Laplacian, L = D − A, with each node's degree on the diagonal and a −1 for every edge.

{% viz scene="books/explained-graphs/chapter-5" section="chapter-5" cue="0" from="0.000" to="115.389" title="The Graph as a Drum" %}
{% endviz %}

The flat mode, with every node at the same height, has eigenvalue zero. The second mode is the Fiedler vector. In our example, it is negative on all five nodes of one community and positive on the other five, so thresholding at zero recovers the communities. Its eigenvalue, the algebraic connectivity, is about 0.24 here, and it falls to exactly zero if the graph is cut into two pieces. Sorting nodes by their Fiedler value is spectral clustering.

### Where this comes from

This rests on a few papers and references: Kipf and Welling on graph convolutional networks, Li, Han and Wu and Chen et al. (GCNII) on over-smoothing, Xu et al. on what message passing can tell apart, Zhu, Ghahramani and Lafferty on label propagation, Liben-Nowell and Kleinberg on link prediction, and von Luxburg's tutorial on spectral clustering. The ten-node graph is the book's own example, so every number on a picture is computed from it, not measured on real data. What the book leaves out: attention weights, directed and weighted graphs, large-scale training, and how deployed systems choose their weights.

**Main sources:** [Newman](https://arxiv.org/abs/cond-mat/0303516) · [Graph](https://en.wikipedia.org/wiki/Graph_(discrete_mathematics)) · [Adjacency matrix](https://en.wikipedia.org/wiki/Adjacency_matrix) · [Kipf and Welling](https://arxiv.org/abs/1609.02907) · [Gilmer et al.](https://arxiv.org/abs/1704.01212) · [Li](https://arxiv.org/abs/1801.07606)
