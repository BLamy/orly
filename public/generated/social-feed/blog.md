# The Social Feed

Open a social app and your feed is just there. It was not made the moment you looked. A tweet is written once, and then it is read again and again by everyone who follows the author. That imbalance shapes the whole design of a timeline, and it is the one idea this book is about.

The design here is the Twitter timeline exercise from the System Design Primer, plus Twitter's own 2013 filing for how many tweets a day there were. It is a teaching design, not a map of Twitter's production system. The question to carry through it: if every tweet is written once but read over and over, who should do the work, the writer or the reader?

### Written once, read relentlessly

Start with the numbers. Twitter's 2013 annual report says users created approximately 500 million tweets every day. That is about six thousand writes a second, which is also what the Primer works out from 15 billion tweets a month.

{% viz scene="books/social-feed/chapter-1" section="chapter-1" cue="0" from="0.000" to="68.898" title="Written Once, Read Relentlessly" %}
{% endviz %}

The Primer then assumes 250 billion read requests a month, about 100,000 a second. That is an assumption of the exercise, not a count from Twitter. Divide the two monthly figures and you get roughly 17 reads for every write: 250 billion over 15 billion. The Primer's conclusion is plain: the system is read heavy, so optimize for fast reads. The averages also hide a skew: a tweet from a very large account is read far more often than that, and it was still written once. That one trade, doing the costly work at write time so reads are cheap, is called fan-out.

### Fan-out on write

When you post, your phone sends the tweet to a web server, which hands it to the Write API. The API stores the tweet once in a SQL database, as part of your own user timeline. Then it calls the Fan Out Service.

{% viz scene="books/social-feed/chapter-2" section="chapter-2" cue="0" from="0.000" to="85.440" title="Fan-Out on Write" %}
{% endviz %}

The fan-out service asks the User Graph Service who follows you, with the answer coming from a memory cache. It then stores the tweet in the home timeline of each follower, and each home timeline is a list in the same cache. The Primer suggests a native Redis list where each entry is a tweet id (8 bytes), an author id (8 bytes) and one byte of metadata: 17 bytes, with the text kept elsewhere. The cost is linear: 1,000 followers means 1,000 lookups and inserts. The same write also feeds a search index, an object store for media, and a queue for push notifications. Only active users' home timelines are kept in the cache, so the tweet is already waiting in every active follower's list.

### The home-timeline cache

Building a feed from scratch on every refresh would mean querying everyone you follow, collecting their recent tweets, then merging and sorting them. At 100,000 reads a second that work would be repeated without end.

{% viz scene="books/social-feed/chapter-3" section="chapter-3" cue="0" from="0.000" to="86.033" title="The Home-Timeline Cache" %}
{% endviz %}

Instead the Timeline Service reads your list of tweet ids and user ids from the memory cache, one constant-time lookup (the Primer writes O(1)). Two multigets then swap those ids for tweet text and for author names, one each from the Tweet Info Service and the User Info Service; each is O(n). So reads do not grow with the number of people you follow, though they are not free. The cache keeps only several hundred tweets per feed and only active users. If a user has been inactive for 30 days, the Primer rebuilds the timeline from the SQL database when they return.

### The celebrity problem

The Primer assumes each tweet averages a fan-out of 10 deliveries. That is an assumption, and it is the weak point: it fails for accounts with millions of followers.

{% viz scene="books/social-feed/chapter-4" section="chapter-4" cue="0" from="0.000" to="79.583" title="The Celebrity Problem" %}
{% endviz %}

The Primer says such accounts could take several minutes to fan out, which could cause race conditions with replies, mitigated by re-ordering tweets at serve time. Its other suggestion is to avoid fanning out tweets from highly followed users at all. Their tweets are found by search, merged with the home timeline results, and re-ordered at serve time. Everyone else still fans out on write. The Primer is clear that scaling is an iterative process, and it still calls the Fanout Service a potential bottleneck. It does not say where the line between ordinary and highly followed should sit, or what the merge costs at read time.

### Where this comes from

This rests on two sources: the System Design Primer's 'Design the Twitter timeline and search' solution (donnemartin/system-design-primer), and Twitter's Form 10-K for 2013, which gives the 500 million tweets a day. Every other number is the exercise's own assumption. The book leaves out search, push notifications, sharding the SQL database, and whether Twitter ever worked exactly this way. One question stays open: where would you draw the line for a highly followed account, and what would you measure to decide?

**Main sources:** [donnemartin/system-design-primer](https://github.com/donnemartin/system-design-primer/tree/ae9bbd7b02d90b9866215de185217d33f39ab733) · [Form 10-K 2013](https://www.sec.gov/Archives/edgar/data/1418091/000095012314003031/twtr-10k_20131231.htm)
