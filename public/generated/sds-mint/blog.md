# The Budget App

A budgeting app asks you for the keys to your bank accounts and promises to warn you before the money runs out. That sounds simple until you ask what it has to do for ten million users: pull their transactions, work out what each one was for, add up the month and decide when to speak.

The design here comes from a well-known system design exercise, the Mint.com solution in the System Design Primer. It is a sketch, not a production system, but it shows the whole shape of the problem. The idea to carry away: do the slow work in the background, do the common case with one cheap lookup, and store only what differs from the default.

### Link once, queue the slow work

The first step is the link. The client posts the account details through the web server to the accounts service, which writes one row in the accounts table. Pulling the transactions comes next, and that is slow.

{% viz scene="books/sds-mint/chapter-1" section="chapter-1" cue="0" from="0.000" to="105.159" title="Linking the Vault" %}
{% endviz %}

The row stores `account_password_hash`, a 64-character hash, not the password. OWASP advises hashing passwords with modern, adaptive algorithms, and because hashing is one-way the stored value cannot be turned back into the password. That raises the question the sketch leaves open: if all the row holds is a hash, what does the extraction job log in to the bank with? The design does not say. OWASP's answer for such a case: encrypt a password, so that it can be read back, only when it has to be handed to another system, and wherever possible let that system grant access instead, with something like OpenID Connect. The standard for handing out such access is OAuth 2.0 (RFC 6749): the user signs in at the bank itself, and the app gets a token that is limited in what it can do and for how long, instead of the password.

Extraction could take a while, so the accounts service puts a job on a queue and returns. Jobs come from the first link, a manual refresh, and a daily run for users active in the past 30 days. The extraction service writes raw log files to an object store and categorized rows to the transactions table. The sizing explains why: 10 million users, 30 million accounts and about 5 billion transactions a month is about 2,000 writes a second against about 200 reads a second, using 2.5 million seconds in a month.

### Naming every purchase

A transaction arrives with a user, a time, a seller and an amount. What kind of spending it was is the one thing missing, so a category service fills it in.

{% viz scene="books/sds-mint/chapter-2" section="chapter-2" cue="0" from="0.000" to="114.527" title="The Categorizer" %}
{% endviz %}

The category service seeds a seller-to-category dictionary with the most popular sellers; the sketch estimates about 12 MB of memory for it. Sellers in the dictionary take one lookup. For a seller that is not seeded, the service falls back to the manual category overrides users have made, kept in a heap per seller so the top one can be read in O(1). If a seller is in neither place, the sketch returns None, so some transactions stay unnamed.

Two cautions. The sketch reads the heap with `peek_min`, and in a min-heap, as Python's `heapq` documents, the smallest element is the root. So whether that means the most-voted answer depends on how the heap is ordered, which the sketch does not spell out. And the design has no automatic re-categorization: a wrong crowd answer stays until someone overrides it by hand.

Budgets use a template scaled by income: housing 40%, food 20%, gas 10% and shopping 20%, among the categories the sketch lists, with more elided. Only a user's own changes are stored, which avoids 100 million budget rows (10 categories times 10 million users).

### The month's verdict

Once a day the raw logs are read back to answer one question: how much did this user spend in each category this month? Then the app decides whether to speak.

{% viz scene="books/sds-mint/chapter-3" section="chapter-3" cue="0" from="0.000" to="105.653" title="The Month's Verdict" %}
{% endviz %}

The job is a MapReduce, the programming model from Google's 2004 paper, in which the library groups together all intermediate values with the same intermediate key. The mapper categorizes each seller, keeps only lines from the current year and month, and emits `(user_id, period, category), amount`. The reducer sums with `sum(values)`, giving for example `(user_id, 2016-01, shopping), 125`. Running analyses on the files could significantly reduce the load on the database.

In the book's example, with a $600 income, the template gives shopping a $120 line and gas a $60 line, so shopping at 125 is over and gas at 50 is not. The reducer calls `handle_budget_notifications`, which calls the notification API when a total is nearing or has exceeded its budget. The message goes out asynchronously through a queue. Nothing in the sketch checks whether the same alert has already been sent, so a user could be told again on every run.

The totals are written to the monthly spending table, which has far fewer rows than the 5 billion transactions.

### Where this comes from

This rests on the Mint.com solution in Donne Martin's System Design Primer, plus four outside sources: Google's MapReduce paper (OSDI 2004), the OWASP Password Storage Cheat Sheet, the OAuth 2.0 standard (RFC 6749), and the Python `heapq` documentation. The book leaves out how the app actually logs in to a bank, how failed extractions are retried, and how a wrong crowd vote gets corrected. The 10 million users and 5 billion transactions are the exercise's own assumptions, and the $600 income and the seller amounts are made-up examples.

**Main sources:** [donnemartin/system-design-primer](https://github.com/donnemartin/system-design-primer/tree/ae9bbd7b02d90b9866215de185217d33f39ab733) · [Hashing vs Encryption](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) · [OAuth 2.0](https://www.rfc-editor.org/rfc/rfc6749.txt) · [Programming model](https://static.googleusercontent.com/media/research.google.com/en//archive/mapreduce-osdi04.pdf#page=2)
