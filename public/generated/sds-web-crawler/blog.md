# The Web Crawler

A web crawler is the program that reads the web so a search engine knows what exists. It starts with a few links, fetches a page, notes the links on it, and carries on. The idea fits in one loop. The hard part is everything the loop must not do: hammer one site, read the same page twice, or serve a copy that has gone stale.

This article follows the crawler design from the System Design Primer. Its exercise assumes 1 billion links, 4 billion fetches a month and 1,600 page writes a second. Those are the exercise's assumptions, not measurements. Where the primer is thin, I lean on the papers behind real crawlers: the Mercator paper, the first Google paper, and a survey by Olston and Najork.

### One ranked list, one loop

The crawler keeps a ranked to-do list called the frontier: every link it still owes a visit. Each round it takes the top link, fetches the page, puts the page's links back into the list by rank, and writes the page into a second table with a signature, a fingerprint of the page.

{% viz scene="books/sds-web-crawler/chapter-1" section="chapter-1" cue="0" from="0.000" to="118.802" title="The Frontier: a billion links, one loop" %}
{% endviz %}

In the primer the frontier is a Redis sorted set, and the loop is `extract_max_priority_page()` followed by `crawl_page()`. The 1,600 writes a second is 4 billion fetches a month divided by about 2.5 million seconds in a month. For scale, the first Google crawler peaked at over 100 pages a second, using four crawlers. Mercator notes that real frontiers hold hundreds of millions of URLs, so most of the list lives on disk.

### Never hammer one host

A crawl loop pointed at one small site is hard to tell from an attack. The fix is politeness: one fetch at a time per host, spaced out on the clock. A fast crawl can overload a small host, and its webmaster will write in. Per host the crawler is slow; it stays fast because thousands of hosts are dripped in parallel.

{% viz scene="books/sds-web-crawler/chapter-2" section="chapter-2" cue="0" from="0.000" to="102.079" title="Politeness: never hammer one host" %}
{% endviz %}

Mercator keeps one queue per worker thread and files each URL by its host name, so at most one thread fetches from a host at a time. Olston and Najork describe waiting a multiple, say 10 times, of the last download's duration. The robots standard, RFC 9309, lets owners say which paths automatic clients may access; it has no field for how often. Google does not support `crawl-delay`. Politeness has a cost: with a frontier of one host the crawl just waits. Mercator's second frontier assigns hosts to threads so that all threads stay busy while there are at least as many hosts as threads. Name lookups are another bottleneck. Mercator found they took 87% of each thread's elapsed time until it wrote its own parallel resolver, which cut that to 25%. Brin and Page say each crawler keeps roughly 300 connections open and keeps a DNS cache.

### The signature says stop

The web has cycles, so a naive crawler orbits forever. Each fetched page gets a signature, and before crawling a link the loop asks whether something similar was already seen. If so, the page is not fetched again and its link is pushed to the bottom of the frontier.

{% viz scene="books/sds-web-crawler/chapter-3" section="chapter-3" cue="0" from="0.000" to="97.131" title="Duplicates: the signature says stop" %}
{% endviz %}

The demotion lowers priority; it never deletes the link. The crawl ends only when the frontier is empty, so a demoted link comes back once nothing fresher is waiting. For plain addresses the primer uses MapReduce and keeps entries counted exactly once; taken literally, an address that appears twice is dropped entirely rather than kept once. For content, Broder and colleagues break a document into runs of consecutive words, called shingles, and define resemblance as a number between 0 and 1. Their canonical form ignores formatting, HTML commands and capitalization, and they pair a fingerprint of each URL with a document ID in a separate table. Endless sites, such as a calendar that links each month to the next, are a different problem. Olston and Najork say little research targets traps directly; the IRLbot crawler gives each site a budget and ranks its URLs by the budget left, combined with the domain's reputation.

### Fresh, but not proportional

A stored copy goes stale the moment it is saved. Each crawled-links entry carries a timestamp, so age is measurable. The baseline is blunt: after a default period, say one week, every page is due again, and popular sites come due sooner. A billion links refreshed about weekly means roughly four billion fetches a month.

{% viz scene="books/sds-web-crawler/chapter-4" section="chapter-4" cue="0" from="0.000" to="104.249" title="Freshness: re-crawled by popularity" %}
{% endviz %}

Following each page's own pace of change sounds smart but does worse in the Cho and Garcia-Molina model. Take one page that changes 9 times a day and one that changes once a day, with one visit a day to spend. The slow page's visit has an expected benefit of 1/4 of a day of freshness; the fast page's, 1/36. They find the even policy always beats the proportional one. With a small budget the best move is to give up on the page that changes too often; with a larger one the best split lies between even and proportional. Olston and Najork call roughly equal spacing of revisits a good rule of thumb.

### Where search fits

The crawler is not the product. Each fetched page adds a job to a reverse index queue and a document queue. The reverse index lists, for every word, the pages that contain it. The document service keeps each page's title and snippet, made once at crawl time. A search goes through a web server to a query service, which cleans the query; the index finds and ranks matching pages, and titles and snippets are attached.

{% viz scene="books/sds-web-crawler/chapter-5" section="chapter-5" cue="0" from="0.000" to="117.717" title="The Index: where search fits" %}
{% endviz %}

Brin and Page call the per-word list a doclist, and the page-to-words side the forward index. The primer's query service removes markup, splits the text into terms, fixes typos, normalizes capitalization and converts the query to boolean operations. Popular queries can be served from a memory cache such as Redis or Memcached. The primer notes that reading 1 MB from memory takes about 250 microseconds, SSD 4 times longer and disk 80 times longer. It assumes 100 billion searches a month, about 40,000 a second. A query that misses the cache still goes to the index and document services.

### Where this comes from

This rests on the web crawler exercise in the System Design Primer, the Mercator paper, Brin and Page's paper on the first Google, Broder and colleagues' 1997 study of clustering web documents, Cho and Garcia-Molina's paper on synchronizing a database to improve freshness, Olston and Najork's survey of web crawling, RFC 9309 and Google's robots.txt documentation. The primer's numbers are assumptions for a design exercise. The book leaves out ranking such as PageRank, sharding the stores, web spam, and how a real signature function is built.

**Main sources:** [donnemartin/system-design-primer](https://github.com/donnemartin/system-design-primer/tree/ae9bbd7b02d90b9866215de185217d33f39ab733) · [3.2 URL frontier](https://webpages.charlotte.edu/sakella/courses/cloud09/papers/Mercator.pdf#page=3) · [4.3 Crawling the Web](https://snap.stanford.edu/class/cs224w-readings/Brin98Anatomy.pdf#page=7) · [Crawler architecture](https://khoury.northeastern.edu/home/vip/teach/IRcourse/IR_surveys/olston-najork@web-crawling10.pdf#page=10) · [2.3 Key Design Points](https://khoury.northeastern.edu/home/vip/teach/IRcourse/IR_surveys/olston-najork@web-crawling10.pdf#page=15) · [Abstract](https://www.rfc-editor.org/rfc/rfc9309.txt)
