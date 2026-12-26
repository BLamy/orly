# The Sales Rank

Sales rank sounds like a small feature: show the most popular products in each category, from the past week. At a giant store it is not. This book follows a worked example from the System Design Primer: a billion sales a month, a thousand categories, ten million products, and a list that has to be refreshed every hour.

The one idea to take away is that you do not haul a mountain of receipts to a program. You send small functions to the receipts, and the framework does the grouping and sorting. By the end you should be able to explain to a colleague how a map reduce job turns raw receipt lines into ranked lists, and how those lists are then served to a crowd.

### A river of receipts

Every sale writes one tab-separated log line: timestamp, product, category, quantity, total price, seller and buyer. Four of those fields matter for ranking: when, what, which category and how many. The raw logs sit in a managed object store such as Amazon S3 rather than in a file system you run yourself.

{% viz scene="books/sds-sales-rank/chapter-1" section="chapter-1" cue="0" from="0.000" to="97.710" title="A River of Receipts" %}
{% endviz %}

The primer sizes the problem with envelope math. About 40 bytes per transaction times a billion transactions a month is 40 GB of new data a month, or 1.44 TB over three years. A month is roughly 2.5 million seconds, so a billion transactions is about 400 writes a second. With a 100 to 1 read-to-write ratio that means 40,000 reads a second on average, and more at peak. A week of receipts is about 10 GB, and the pile grows by 40 GB a month. The MapReduce paper's answer is locality: its input sits on the cluster's own disks in 64 MB blocks, typically three copies each, and the scheduler tries to run a map task on a machine that holds a copy of its block.

### MapReduce, watched

The job here is four small functions in two passes. The first pass turns receipts into totals. The second turns totals into a sorted list. The seven receipts in the animation are samples: six from the primer, plus one old one the book made up.

{% viz scene="books/sds-sales-rank/chapter-2" section="chapter-2" cue="0" from="0.000" to="126.099" title="MapReduce, Watched" %}
{% endviz %}

In pass one, the mapper parses each line, skips anything outside the past week (the primer leaves `within_past_week` unwritten), and emits `(category_id, product_id), quantity`. The framework groups pairs with the same key, and the reducer sums each group. In the example, product1 sells 2 and then 1 in category2, so it ends at 3. In pass two, `mapper_sort` emits `(category_id, quantity), product_id`, and `reducer_identity` passes pairs through. The sorting is the framework's: the paper guarantees that within a partition, pairs are processed in increasing key order. Two details matter. The order is ascending, so each category's best seller comes out last. And the guarantee is per partition; the default partitioning is `hash(key) mod R`, though the paper lets you supply your own partitioning function. Also, every value for one key goes to one reduce call, so a very popular product is summed on a single machine. The paper's optional combiner does partial merging on each map machine before data crosses the network; the primer's job does not use one.

### Serving the leaderboard

The job writes its results into a SQL table called `sales_rank`. A read path then serves them to shoppers.

{% viz scene="books/sds-sales-rank/chapter-3" section="chapter-3" cue="0" from="0.000" to="111.731" title="Serving the Leaderboard" %}
{% endviz %}

The table has `id`, `category_id`, `total_sold` and `product_id`, with indexes so lookups take log time instead of scanning every row, and so the data can stay in memory. The primer quotes about 250 microseconds to read 1 MB from memory, with SSD 4 times and disk 80 times slower. A request goes from the client to a web server acting as a reverse proxy, then to the read API, then to the table. The answer comes back as a REST response with one record per product; for category 1234 the sample totals are 100000, 90000 and 80000. At 40,000 average reads a second, the primer serves popular leaderboards from a memory cache, which also absorbs spikes. Read replicas might not cope with the cache misses, so more SQL scaling patterns are needed: federation, sharding, denormalization and SQL tuning. Analytics goes to a warehouse such as Amazon Redshift or Google BigQuery. Because results update hourly, a sale shows up by the next run.

### Where this comes from

This rests on the System Design Primer's sales rank solution (donnemartin/system-design-primer) and on Jeffrey Dean and Sanjay Ghemawat's paper, "MapReduce: Simplified Data Processing on Large Clusters" (OSDI 2004). The primer is an interview sketch: its numbers are assumptions, not measurements, and parts of its code are stubs. The book leaves out late receipts, ties, how the cache is kept fresh, and how the cluster survives machine failures.

**Main sources:** [donnemartin/system-design-primer](https://github.com/donnemartin/system-design-primer/tree/ae9bbd7b02d90b9866215de185217d33f39ab733) · [Section 3.1](https://research.google.com/archive/mapreduce-osdi04.pdf) · [Section 4.2 Ordering Guarantees](https://research.google.com/archive/mapreduce-osdi04.pdf#page=6)
