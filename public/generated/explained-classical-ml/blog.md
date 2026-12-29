# Classical ML

Five old ideas still sit behind much of everyday machine learning, and each trusts something different. Nearest neighbors trusts memory, a tree trusts a good question, an ensemble trusts a crowd, a support vector machine trusts the widest margin, and clustering trusts shape.

The examples are small ones the book drew itself, with 20 to 120 dots, so its numbers show how each idea behaves, not how it performs on real data. Keep one question in mind: what does each method trust, and when does that trust break?

### Nearest neighbors: memory as a model

The laziest learner stores every labeled example and does nothing else. A new point finds its k closest stored points and they vote.

{% viz scene="books/explained-classical-ml/chapter-1" section="chapter-1" cue="0" from="0.000" to="161.482" title="k-Nearest Neighbors: Memory as a Model" %}
{% endviz %}

Small k gives a jagged boundary. Large k blurs it. In the book's 80 points, leave-one-out validation gave 9 mistakes at k = 1, 6 at k = 3, 7 at k = 7, 15 and 25, and 8 at k = 39. The best k depends on the data, so you measure it.

Two costs matter. Every question is compared with every stored example, and scikit-learn notes that this brute-force approach quickly becomes infeasible as the data grows. And Beyer and colleagues showed that as dimensionality increases, the nearest point's distance approaches the farthest's, an effect that can appear at 10 to 15 dimensions. In the book's example the gap was 243.7 times the nearest distance in one dimension and 0.29 in one hundred.

### Decision trees: twenty questions with data

A tree sorts data with yes or no questions about one feature at a time. To pick a question it scores how mixed up a group is. That score is entropy, in bits: zero for a pure group, one for a perfect 50/50 mix.

{% viz scene="books/explained-classical-ml/chapter-2" section="chapter-2" cue="0" from="0.000" to="156.913" title="Decision Trees: Twenty Questions with Data" %}
{% endviz %}

The tree tries every cut and keeps the one with the biggest information gain, the drop in entropy. On the book's 90 points the best first cut was x = 0.47, worth 0.38 bits. The messy left side was cut again at y = 0.59 for 0.62 bits, and two questions sorted 86 of 90 points.

The boundary is a staircase, because every cut runs along one axis. Left alone, a tree memorizes noise, so real trees limit depth, set a minimum leaf size, or prune. And greedy is not best: finding the optimal tree is NP-complete, so practical trees cannot promise the globally best one.

### Ensembles: the wisdom of weak learners

One tree is unstable: change the data a little and its staircase moves. Bagging fits a tree to each of many resamples and averages them. Boosting trains weak learners one at a time, each focused on the last one's mistakes.

{% viz scene="books/explained-classical-ml/chapter-3" section="chapter-3" cue="0" from="0.000" to="150.134" title="Ensembles: The Wisdom of Weak Learners" %}
{% endviz %}

At one fixed input, a single tree's prediction had a spread of 0.058 and the 30-tree average 0.011: a variance about 28 times smaller. Independent errors would give 30, but bootstrap trees share data, so their errors are correlated. Breiman's random forest lowers that correlation with a second trick: each split looks at only a random subset of features. In boosting, every wrong point grows heavier and each stump's vote grows with its accuracy.

In the XGBoost paper, 17 of the 29 winning Kaggle solutions published in 2015 used XGBoost, and most others combined it with neural nets in ensembles.

### Support vector machines: the widest street

When two classes can be separated, many lines work. The support vector machine picks the one with the widest empty street, the margin, between them.

{% viz scene="books/explained-classical-ml/chapter-4" section="chapter-4" cue="0" from="0.000" to="123.359" title="Support Vector Machines: The Widest Street" %}
{% endviz %}

On the book's 20 points the street is 1.27 wide, and just 3 points touch its edges. Those support vectors alone fix the street: the other 17 could be deleted and nothing would move.

Real data often overlaps, so a soft margin lets some points fall inside the street and charges a penalty for each. C sets that penalty, and smaller C means more regularization. For XOR no line works at all. A kernel replaces each dot product; the polynomial kernel with r = 1 and d = 2 is (x·y + 1) squared. The machine then finds a flat street in a higher dimensional space, which looks like a curve in the plane.

### Clustering: structure without labels

With no labels, k-means drops k centers, assigns each point to its nearest center, and moves each center to the mean of its points. It repeats until nothing moves.

{% viz scene="books/explained-classical-ml/chapter-5" section="chapter-5" cue="0" from="0.000" to="146.422" title="Clustering: Structure Without Labels" %}
{% endviz %}

Every step lowers the total squared distance, so it always stops, but not necessarily in the best place. In the book's example the total fell from 707 to 77, 38, 35 and 35. Scikit-learn warns that the result may be a local minimum that depends on the initial centers; k-means++ seeding and several runs help. You also choose k yourself.

K-means assumes clusters of similar size and shape. With a broad cloud of 70 points beside a tight one of 30, it gave 9 points to the wrong side. A Gaussian mixture gives each cluster its own spread and share (about 0.64 against 0.16, and 0.7 against 0.3) and got all 100 points right.

### Where this comes from

This rests on scikit-learn's user guide, Beyer and colleagues on when nearest neighbor is meaningful, Shannon's 1948 paper, Breiman's papers on bagging and random forests, Freund and Schapire on boosting, the XGBoost paper by Chen and Guestrin, and Arthur and Vassilvitskii on k-means++.

The book leaves out how to scale features, how to pick a kernel, and the math behind the SVM's dual form. Its data is small and drawn by the book, so its numbers illustrate the ideas and are not benchmarks.

**Main sources:** [1.6.2. Nearest Neighbors Classification](https://scikit-learn.org/stable/modules/neighbors.html) · [Wikipedia](https://en.wikipedia.org/wiki/K-nearest_neighbors_algorithm) · [Wikipedia](https://en.wikipedia.org/wiki/Voronoi_diagram) · [3.1.2.1.3. Leave One Out](https://scikit-learn.org/stable/modules/cross_validation.html) · [Beyer et al. 1999](https://members.loria.fr/MOBerger/Enseignement/AVR/Exposes/beyer.pdf#page=1) · [Beyer et al. 1999](https://members.loria.fr/MOBerger/Enseignement/AVR/Exposes/beyer.pdf#page=8)
