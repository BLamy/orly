# Distributed Systems: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark navy stage, one huge object filling most of it, white text at least 40 px for words and 72 px for the one number that matters. Never more than three labels on screen at once. Things move slowly along clear lines; every change has a soft pulse on the thing that changed. No tiny labels: if a label would be smaller than 28 px, leave it out and say it in the article.

- **Server**: a rounded square, dark slate fill, thick outline, its name large inside (A, B, S3…). A server that has died gets a red cross and a dashed outline (#34d399)
- **Item**: a plain circle for one key, word, row or log entry; before anyone owns it it is near-white; once owned it takes its owner's colour. The same circle is used in every chapter (#e2e8f0)
- **Message**: a small pink dot with a short tail that travels along a thin line from one thing to another; it is the only thing that ever moves between machines (#f472b6)
- **Owner colours**: server A green, B sky blue, C violet, D amber; used wherever servers own things (chapter 1) so the colour of an item says who has it (#38bdf8)
- **Lost or overruled**: dashed red outline with the content struck through; always shows something that was dropped, rolled back or wrong (#f87171)

## 1. Consistent Hashing: the ring that keeps its keys

The hash space itself. It starts as a board of three tall bucket columns holding twelve keys; a fourth column shoves most keys sideways; then the whole board melts into one line, 0 to 2³², and bends into a big ring that fills the stage. On the ring servers and 40 keys settle, ownership turns into coloured arcs, a server is added and one slice flips colour, a server dies and its slice flips again, and finally each server's one dot splits into four so twelve small arcs of three colours go all the way round. Last frame: the ring with twelve small arcs, and next to it the load bars 12 / 14 / 14 where they used to be 8 / 10 / 22.

0. “The obvious plan: server = hash(key) mod N. Three servers, twelve keys, and everybody knows exactly where home is.”
   Three tall bucket columns labelled 0, 1, 2 fill the stage. The formula [hash(key) mod N] is written big across the top with N = 3. Twelve key circles [twelve keys] drop in one after another; each shows its hash number and lands in the column given by that number mod 3. Servers here are caches, so the columns are headed “servers (caches)”.
1. “Then you add one server. N becomes 4 — and three keys in four suddenly hash somewhere else.”
   A fourth column [add one server] slides in from the right, the formula's N flips from 3 to 4, the old columns shuffle left to make room. Then keys hop to their new column (hash mod 4): nine of the twelve [hash somewhere else] arc across, three (14, 36, 49) stay put and sit still.
2. “One new server moved 9 of 12 keys — a cache stampede, courtesy of arithmetic.”
   The nine keys that moved flash red while the three that stayed stay calm; a huge “9 of 12” appears over the columns with “= 3 in 4” under it. The new server's column fills with moved keys [cache stampede]. Beside it a few plain words: stampede = all those keys are misses at once.
3. “Consistent hashing bends the line into a ring: hash servers and keys onto the same circle, 0 to 2³² and around again.”
   The columns [bends the line into a ring]: they melt into a single horizontal line marked 0 on the left and 2³² on the right, then the two ends curve round and meet at the top, so the line becomes a huge ring with “0 = 2³²” at twelve o'clock. Three server badges A, B, C drop onto the rim at the spots their names hash to, and the faded keys follow them onto the rim.
4. “The keys land wherever they hash. Each one walks clockwise and belongs to the first server it meets.”
   Forty small near-white key circles [land wherever they hash] scatter around the rim. Then for each key a short arrow runs [clockwise] along the rim to the first server badge it reaches; three or four of these arrows draw slowly so the rule is plain, the rest follow quickly.
5. “That's the entire rule. Color each key by the server it walks into, and ownership settles into arcs.”
   Each key circle [color] takes the colour of the server it walked to: A green, B sky blue, C violet. The rim tints in three solid arcs. A short label points at one arc: “arc = what one server owns”. A small note says each server owns the stretch just before it.
6. “Add server D. It claims one slice of the ring — and only the keys inside that slice change hands.”
   A fourth badge D, amber, lands in the middle of the widest arc [claims one slice]. Only the keys inside that slice flip to amber; every other key stays its colour. The slice is outlined and the rest of the ring dims slightly.
7. “13 of 40 keys moved; the other 27 never noticed. Growth touches one slice, not the world.”
   Two big counters appear: “13 moved” in amber and “27 stayed” in white. Under them, small, the earlier mod-N figure kept for comparison: “mod N: 9 of 12 = 3 in 4” next to “ring: 13 of 40 ≈ 1 in 3”. The 13 pulse once [13 of 40 keys moved]; the 27 unchanged keys glow softly [27 never noticed].
8. “Now server B dies. Its keys just keep walking clockwise to the next server still standing.”
   Server B takes a red cross and its dashed outline [dies]. Its nine sky-blue keys each [keep walking clockwise] past the dead badge, arrow by arrow, to the next server still standing, and turn amber because that server is D.
9. “9 keys moved, everyone else stayed put. And each key also has copies on the next servers clockwise.”
   Counters “9 moved” and “31 stayed”. Then [copies]: faint hollow duplicates of a few of B's former keys appear on the next two servers clockwise from B's dead badge, joined by thin arrows going clockwise, with a label “copies on the next servers clockwise”. A small note says N = how many copies a key has.
10. “Single dots carve lopsided arcs: poor D ends up with more than half the keys. So give each server four virtual nodes.”
   With B gone the ring is A, C, D. D's amber arc is huge, and a bar panel shows A 8, C 10, D 22 [more than half] with D's bar towering. Then each server's single dot [four virtual nodes] splits into four small dots of its own colour that fly out to scattered spots, twelve dots in all. A tag: virtual node = one of a server's many dots on the ring.
11. “Twelve small arcs instead of three big ones: the load evens out — and any change still moves only about K/n keys.”
   The ring is now twelve small arcs in alternating green, violet and amber [twelve small arcs instead of three big ones]. The key circles recolour. The bar panel morphs from the old 8 / 10 / 22, kept as faint ghosts, to the new 12 / 14 / 14, so both are on screen together. At the end a small note: when one of the n servers leaves, about K ÷ n keys move, here 40 ÷ 3 ≈ 13.

## 2. Bloom Filters: definitely not, probably yes

One big grid of 24 bits, six columns by four rows, each cell a large square numbered 0 to 23, filling the stage. It starts dark. Words arrive above it, throw three arrows into three cells and light them; later words are only checked against it. The last frame is the same grid with cat, dog and fish's eight lit cells and cow's three bits ringed, beside the two leak figures, 25% and 2%.

0. “24 bits — that's the whole database. It'll answer “have I seen this?” almost for free.”
   The grid of 24 dark cells builds in row by row [24 bits], each with its number 0 to 23 and a 0 inside. A bracket round the whole grid says “the whole database”. A question mark chip floats above: “have I seen this?”.
1. “Insert cat: three hash functions each pick a bit. Flip all three to 1.”
   A chip “cat” drops in above the grid. Three arrows labelled h1, h2, h3 [three hash functions] fan from it to bits 2, 9 and 17; as each arrow lands the cell flips from 0 to 1 and fills green [flip all three to 1]. A tag: hash = scramble a word into a bit number.
2. “Three hashes, three bits — that's the entire write. No copy of “cat” is stored anywhere.”
   The chip “cat” fades away [no copy of “cat” is stored] while the three lit cells stay. A big “3 hashes → 3 bits” caption. The word is crossed out with a dashed red outline to show it is not kept anywhere.
3. “dog and fish check in the same way. But keep an eye on bit 9.”
   Chips “dog” and “fish” drop in one after the other [check in the same way] and fire three arrows each, lighting more cells. Bit 9, which is already lit, is ringed amber [bit 9] and pulses once as dog's second arrow reaches it.
4. “dog also hashed to bit 9 — cat had already lit it. Bits get shared between words. Remember that.”
   Bit 9 gets two coloured badges, one for cat and one for dog [shared between words], both pointing into the same cell, with a big “2 words, 1 bit”. The bit stays at 1; it doesn't become 2.
5. “Query cat: run the same three hashes and just look.”
   The grid keeps the eight lit cells. A fresh chip “cat?” arrives and its three arrows [same three hashes] point at 2, 9, 17 and just touch them: nothing is flipped, only looked at. A magnifying outline sits on each cell.
6. “All three lit — probably seen it. That “probably” is doing honest work.”
   All three touched cells ring green [all three lit]. A verdict chip “probably yes” appears; the word “probably” is bigger than “yes” and pulses.
7. “Query fox: bit 17 checks out… but bits 4 and 11 are still 0.”
   Chip “fox?” fires three arrows to bits 4, 11 and 17. Bit 17 [checks out] rings green; bits 4 and 11 [still 0] ring red and wobble.
8. “One dark bit is proof — fox was never inserted. Bloom filters never lie about absence. That’s the killer feature.”
   A dark ring glows around the dark cells and a big “1 dark bit = NO” verdict stamps in red. Fox gets a dashed outline to show it was never inserted. A second banner says “never a false no” [never lie about absence].
9. “Query cow: bits 2, 5, 13 — all lit. Nobody ever inserted cow.”
   Chip “cow?” fires three arrows to bits 2, 5 and 13; all three cells ring green [all lit] and the verdict says yes. A ghost row reads “inserted: cat, dog, fish — not cow” [Nobody ever inserted cow].
10. “A false positive. cat, dog and fish each lit one of cow’s bits — together they happen to spell “yes”.”
   A verdict “probably yes” turns red with a red cross over it [a false positive]. Three coloured ghost chips fly in: cat to bit 2, dog to bit 5, fish to bit 13 [each lit one of cow's bits], so cow's three cells carry a cat, a dog and a fish badge.
11. “That’s the deal: tune m and k. Eight bits per word keeps the leak near two in a hundred, while “no” stays certain.”
   The grid shrinks to the left and, as [tune m and k] is said, two big figures appear on the right [Eight bits per word keeps the leak near two in a hundred], each with its name: “3 bits per word (8 words in 24 bits): 25%” and “8 bits per word: about 2%”, 25% in red and 2% in green. Small tags: m = bits, k = hashes. The grid ends with “no = certain” in green underneath [“no” stays certain].

## 3. Conflict-free Counting: merging without a referee

Two big phone screens side by side, each showing a huge likes number and under it a two-slot tally sheet, one slot for each device. A thin link joins them, then breaks, then heals; the tally sheets are the thing that changes. Late in the chapter the same two screens switch to a “title” field. The last frame: both screens showing 5 beside the register's “Final”, with “Draft” struck out in red.

0. “Two devices, one likes counter — and no server in the middle to referee.”
   Two large phone screens appear [Two devices], A and B, with “likes 0” in huge digits. A thin dashed link runs between them with nothing in the middle; above the link a small crossed-out cloud box says “no server in the middle” [no server in the middle to referee]. A tag: all the work happens on the phones.
1. “Each keeps a tiny per-device tally — my taps, your taps. The score is just the sum.”
   Under each total a sheet with two slots appears, labelled “A” and “B” [per-device tally], both 0. The total is drawn as the sum: “likes = A + B”.
2. “Then the plane takes off. No signal, no sync — each counter is on its own.”
   A little plane icon takes off between the phones [takes off]; the link snaps in the middle and both halves retract; a label “offline” appears on each phone.
3. “You tap twice; your friend taps three times.”
   Two thumb-taps hit phone A [you tap twice] and A's own slot counts up to 2 and the total to 2. Three taps hit phone B [your friend taps three times] and B's own slot counts up to 3, total 3.
4. “A says 2. B says 3. Both are right — just right about different taps.”
   A big “2” and a big “3” sit on the phones [A says 2. B says 3], each with its sheet; a green tick on both. Between them the words “both right” and under each tick the taps it counted, so each total is shown as right about different taps.
5. “Back online. No apologies, no locks — each side simply mails its whole tally sheet.”
   The link redraws and the plane lands [back online]. Each phone sends a pink message [mails its whole tally sheet] carrying a copy of its whole sheet to the other: “2 0” goes right and “0 3” goes left. A tag: tally sheet = the whole row of slots.
6. “The merge rule, in full: for every slot, keep the bigger number. That’s the whole algorithm.”
   On each phone the incoming sheet slides under its own and the two slots are compared one column at a time; in each column the bigger number [keep the bigger number] lights green and drops into the result row, the smaller fades. The rule is written large: “each slot: max”.
7. “Likes: 5 on both screens — and nobody held a conflict-resolution meeting.”
   Both phones show a huge “5” [Likes: 5 on both screens] and tally sheets (2, 3); a crossed-out meeting-room icon sits between them [nobody held a conflict-resolution meeting]. A small tag: this kind of data = a CRDT, it merges itself.
8. “Suspicious? Replay it. Swap who merges into whom. Merge the same thing twice, even.”
   A replay strip appears in the middle with three rows. Row 1: A (2,0) merged with B (0,3) gives (2,3). Row 2: [Swap who merges into whom] the same pair the other way gives (2,3) too. Row 3: [Merge the same thing twice], (2,3) merged with (0,3) gives (2,3) again. Each row ends with a green tick.
9. “Identical, every time. The three magic words: commutative, associative, idempotent.”
   Three big word cards come up, one at a time as they are said: [commutative], [associative], [idempotent], each with a few plain words and a mini picture: order doesn't matter, grouping doesn't matter, doing it twice doesn't matter. All three get a tick and the three rows of the replay strip glow.
10. “Counters aren’t the only flavor. Meet the register: one “title” field, last write wins.”
   The tally sheets fade and each phone shows a single text box labelled “title” [one “title” field] with a small tag “last write wins”. A clock icon sits beside each box. Both boxes start empty and synced.
11. “Offline again: A titles it “Draft” at t=10. B overrules with “Final” at t=12.”
   The plane takes off again [offline again]. On A the title types in “Draft” with a clock stamp “t=10”; on B it types “Final” with “t=12”. The two are plainly different.
12. “Merge compares clocks: t=12 beats t=10. “Draft” bows out, dashed. The later write wins, and the other is lost.”
   The link heals and the phones swap their title and stamp. The two clocks are compared [compares clocks]: 12 > 10 is written big. “Draft” is struck through in dashed red and slides away; “Final” stays on both phones.
13. “That's the local-first bargain: edit anywhere, sync whenever, and nobody is asked to settle a conflict. The price: now and then, one edit is dropped.”
   Both phones show “likes 5” and “Final” [edit anywhere, sync whenever], with the dashed red “Draft” still faintly visible between them labelled “dropped”. A tag: local-first = works on your device first, syncs later. A second note [nobody is asked to settle a conflict]: same-field edits are the exception.

## 4. Raft: five servers elect a leader

The five-server cluster, large, in a wide ring across the whole stage, each server a big card with its name, its election clock as a big ring, and a log of big labelled boxes beneath it. We stay with this cluster for the whole chapter: clocks drain, one becomes leader, a write fans out and commits, a wall tears the ring in two, a second leader appears on the big side, the wall comes down and the loser's entry is replaced. Last frame: five identical cards each with the log [x=5, x=8] and one gold leader S4 in term 3.

0. “Five servers boot up as followers — each with a clock, each a little nervous.”
   Five server cards S1 to S5 fade up around the ring, each labelled “follower”. Each has a big ring clock around its name [each with a clock] that drains [a little nervous]. A tag beside the first card: follower = waits for a leader's messages.
1. “First clock to hit zero gets ambitious.”
   S3's clock drains a little faster than the others and is the first to reach zero [first clock to hit zero]; its card turns amber and pulses while the other clocks are still part full.
2. “S3 wakes first, votes for itself, and calls an election. Term 2.”
   S3 turns into “candidate”, a “1 vote” badge appears on it [votes for itself] and the counter reads “term 2”. Pink messages “vote for me?” fly from S3 to all four others [calls an election].
3. “Three of five — a majority. S3 leads term 2. (S5's vote arrives late; democracy has moved on.)”
   Vote messages return to S3 and its badge counts 1, 2, 3 [three of five]; when it reaches 3 the card turns gold and says “leader, term 2”. S5's vote arrives afterwards as a faint late dot [democracy has moved on] and changes nothing.
4. “Heartbeats now reset every clock before it runs out. No more elections — for now.”
   Thin pink heartbeat pulses leave S3 and reach each follower; as each lands that follower's clock refills to full [reset every clock]. All four clocks stay topped up. A tag: heartbeat = “I'm still here”.
5. “A client shows up: set x = 5. Writes go to the leader — nobody else.”
   A client box on the left sends a message “set x = 5” [a client shows up]; the arrow goes straight to S3's card only, and arrows to the others are crossed out [nobody else].
6. “Appended is not committed. S3 fans it out and counts acks.”
   On S3 a box “x=5” appears in its log, grey and dashed [appended is not committed]. Pink copies fan out to the other four and return as acks; an “acks” counter ticks up. Big text: appended ≠ committed.
7. “Two acks plus its own copy: three of five. Committed — it's safely on a majority.”
   The acks counter reaches “2 acks + its own = 3 of 5” [three of five]; the box turns solid green, [Committed], on S3 and on the followers that hold a copy. A shield icon says “safe on a majority”.
8. “The next heartbeat spreads the news; followers mark it committed too.”
   The next heartbeat pulse carries a small “committed” flag to every follower [followers mark it committed too]; on all five cards the box x=5 turns solid green.
9. “Then the network tears. The leader lands on the small side, with only S1 for company.”
   A jagged wall tears down the middle of the stage [the network tears]. S1 and S3 end up on the left, S2, S4 and S5 on the right; S3's card keeps its gold leader badge with S1 beside it. Labels “2 servers” and “3 servers” appear on the sides.
10. “A client asks S3: set x = 7. S3 appends it, but replication dies at the wall. Two copies is not a majority — nothing commits.”
   A client write “x=7” reaches S3. S3's log gets a dashed grey “x=7” box; its pink copy reaches S1 across the wall's left side and the box on S1 appears dashed too, while the copies to the other three hit the wall and shatter [replication dies at the wall]. A counter “2 of 5” in red [two copies is not a majority] with “nothing commits”.
11. “The big side hears no heartbeats. S4's clock expires first: candidate, term 3.”
   On the big side the clocks of S2, S4 and S5 drain because no heartbeats arrive; S4's reaches zero first [S4's clock expires first]. S4 turns amber, “candidate”, and the term counter beside it reads “term 3”.
12. “Three of five again. Two leaders exist right now — but only one of them can commit.”
   S4's votes come in from S2 and S5 and its own: “3 of 5” [Three of five again] and S4 turns gold, “leader, term 3”. So two gold cards are on screen. A banner says “two leaders” [Two leaders exist right now]; S3's card has a red outline and a “can't commit” stamp, S4's has a green “can commit” [only one of them can commit].
13. “The partition split the servers, not the client. It retries and finds S4: set x = 8.”
   The client box [partition split the servers, not the client] tries S3's side first, an arrow bounces off; it retries and the arrow reaches S4: “set x = 8”. A dashed box x=8 appears on S4's log at index 2.
14. “Three copies on this side — so it commits. The small side is stuck in the past.”
   S4's x=8 copies fan to S2 and S5; “3 copies of 3 needed” counts up and x=8 turns solid green on all three of S2, S4, S5 [it commits]. On the left side the x=7 boxes stay grey and dashed, with a clock stamp “stuck in the past”.
15. “Could S3 still answer reads? Not alone: it must hear from a majority first. Now the network heals.”
   A client asks S3 “read x?” and S3's card shows a question mark; its heartbeat arrows toward the majority bounce off the wall and a counter reads “2 of 5: no answer” in red [must hear from a majority]. Then the wall [heals] fades and cracks out of existence.
16. “S3 hears term 3 and steps down on the spot. A bigger term always wins the argument.”
   A message from S4 carrying “term 3” reaches S3 [S3 hears term 3]; S3's gold badge drops and it shows “follower” [steps down]. A big “3 > 2” appears between them: the bigger term wins.
17. “The uncommitted scribble rolls back; the real log flows in. No client was ever promised x = 7.”
   On S3 and S1 the dashed “x=7” box is struck out in red and fades away [rolls back]; S4's log flows into them as “x=8” green boxes in the same slot [the real log flows in]. A caption: x=7 was never promised to any client.
18. “One leader per term, one log everyone agrees on. That's Raft.”
   Final frame: the five server cards in a ring, S4 gold with “leader, term 3”, S1, S2, S3, S5 as followers, and all five logs identical, x=5 then x=8, in green [one log everyone agrees on]. A short caption under: one leader per term, one log.

## 5. PageRank: the random surfer settles down

A five-page web drawn very large: five page circles with nine arrows between them, where the size of each circle is its rank. The surfer, the pushed probability and the damping all happen on this graph, and circle sizes grow, shrink and settle. Last frame: the graph with sizes frozen and each page showing its share, home 29%, blog 29%, wiki 16%, docs 15%, shop 11%.

0. “Five pages, nine links. Which matters most? Google's 1998 answer: ask the links themselves.”
   Five big page circles appear [Five pages]: home, docs, blog, shop, wiki, all the same size, and nine arrows draw between them one by one [nine links]. Counters “5 pages” and “9 links”. Then the links glow [ask the links themselves]. A small “1998” tag with “Brin & Page” beside a magnifier.
1. “A link is a vote — but votes from important pages weigh more. Circular? Watch.”
   The arrows into a page thicken as votes [a link is a vote]: the biggest circles' outgoing arrows are drawn heavier than the small ones' [votes from important pages weigh more]. A loop icon with “circular?” sits in the middle.
2. “Drop a surfer on a page and let them click random links, forever.”
   A small pink surfer dot appears on docs [drop a surfer on a page] and starts hopping along the arrows, one click every beat [random links, forever]; the page it is on glows, and a faint trail marks the path.
3. “Count where they spend their time — busy corners of the web emerge on their own.”
   As the walk continues each page [count where they spend their time] gets a visit count and its circle grows with its share; after the 16 stops: blog 5, home 4, docs 3, shop 2, wiki 2 and the circles are those sizes.
4. “Too slow? Ship all the probability at once: every page pushes its share down every link.”
   The circles reset to the same size, each carrying 0.2. Now every page at once [ship all the probability at once] sends little pink dots down every outgoing arrow, each page splitting its amount equally among its links. After the first pass the circles show: home 0.37, docs 0.10, blog 0.30, shop 0.07, wiki 0.17.
5. “Each pass is one matrix multiply: rank flows until it stops changing.”
   A 5×5 grid of the link shares slides in beside the graph [one matrix multiply] and the row of five numbers multiplies through it, pass after pass, with a pass counter. After pass 2: home 0.30, docs 0.18, blog 0.28, shop 0.10, wiki 0.13. The circles wobble less and less until they stop changing.
6. “One fix from reality: sometimes the surfer gets bored and jumps anywhere at random.”
   The surfer dot, mid-click, suddenly [gets bored] lifts off its page as a dashed pink arc and lands on a random other page, anywhere on the graph. A small “15%” dial lights up beside it.
7. “An 85/15 blend — follow links, or teleport. No dead end or trap can hold you.”
   A split bar fills the top of the stage: 85% “follow a link” and 15% “teleport” [an 85/15 blend]. Under it the working for one page: 0.15 ÷ 5 = 0.03, plus 0.85 × the links' shares. A small inset shows a made-up two-page trap whose pages only link to each other, with a pink dashed arc jumping out [no dead end or trap can hold you].
8. “Iterate with damping and the bars freeze: the stationary distribution.”
   Passes run again with damping and the circles ease to their final sizes and then [bars freeze] stop; each circle gets a number and a lock icon: home 0.29, blog 0.29, wiki 0.16, docs 0.15, shop 0.11. A tag: stationary = no longer changing.
9. “Start anywhere — you land in the same place. Rank = the time the eternal surfer spends there.”
   Two ghost runs play side by side on the graph: one starts with everything on docs, the other with 0.2 on every page [start anywhere]; both reach the same final circle sizes [you land in the same place]. The circle sizes end with the ranks and each rank is relabelled “share of the surfer's time”.

## 6. Differential Dataflow: ship the change, not the world

One long dataflow pipeline drawn huge across the stage: orders → map → join → count → dashboard, with a live count on the dashboard. A row of orders feeds it. Through the chapter a single tiny change travels along it; we zoom into the join to see the stored index, then watch a cancel go through, then a frontier sweep along a row of timestamps. Last frame: the pipeline with the frontier past t=6, the count 43, and everything behind the frontier sealed.

0. “One query, drawn as a dataflow: orders stream in, a live count falls out.”
   The five boxes of the pipeline fade up left to right, each with a plain-word name: orders (rows in), map, join, count, dashboard. The dashboard shows a live count [a live count falls out]. A tag: dataflow = a pipeline of small steps.
1. “Now one row changes. Just the one.”
   One new order from alice drops into the orders box [one row changes]; a ring marks that single row among the stack of rows. The count still reads 41.
2. “The batch answer: run the whole thing again. Ten million rows, for one edit.”
   The orders box swells into a giant stack labelled “10,000,000 rows” and a sweeping scan line runs across the whole stack and through every box [run the whole thing again]. A tag says the sizes here are the book's example, not a measurement.
3. “The clock keeps running. The change was one row; the effort was the whole table.”
   A big timer next to the sweep runs [The clock keeps running], with the single ringed row beside it and the whole stack glowing. When it stops, the dashboard count changes from 41 to 42. A small caption: one row of change, the whole table of effort.
4. “Differential dataflow changes the unit of work: not the data — the change. (data, time, diff).”
   The giant stack shrinks to a single small triple in the middle of the stage [the change] written large: ((3, 1), 1, −1), with its three parts labelled: data, time, diff. The row of 10,000,000 rows fades behind it.
5. “diff +1 means this row appeared. −1 means it went away. That is the entire vocabulary.”
   Two chips: (“alice”, t=4, +1) in green marked “appeared” [diff +1 means this row appeared] and (“carol”, t=5, −1) in red marked “went away” [−1 means it went away]. The big word “diff” sits above them with just two choices, +1 and −1: that is the entire vocabulary.
6. “Same query. This time, only the delta enters the pipeline.”
   The pipeline comes back and the count is set back to 41 [same query]. Only one small chip (“alice”, t=4, +1) enters the orders box [only the delta enters]; the stack of 10,000,000 rows stays dark.
7. “Each operator transforms the update and hands it on. The other 9,999,999 rows sleep through it.”
   The chip travels along the pipeline and each box rewrites it [each operator transforms the update]: (“alice”, t=4, +1) → (alice, +1) → (alice ⋈ EU, +1) → (total, +1), landing in the count, which ticks from 41 to 42. The rest of the stack is dark with a “9,999,999 rows asleep” tag.
8. “Microseconds for one update in a measured run. Work is roughly proportional to the change, not to all the data.”
   A stopwatch beside the pipeline reads “≈ 230 µs” for the one-row change [microseconds for one update in a measured run], tagged “README run: 10 million nodes, 50 million edges” and beside it the stopwatch “≈ 15 s” for the first full load. A balance scale shows work ∝ change, not all the data.
9. “Zoom into the join. It keeps an arrangement: every update it has seen, indexed by key, until old history is consolidated.”
   The camera pushes in on the join box [zoom into the join] until it fills the stage. Under it a big index appears: rows alice, bob, carol, with stored entries as small squares beside each key. A tag: arrangement = the join's indexed memory. A thin note: old history gets squashed into a summary.
10. “A new +1 for bob? Ask the index: two stored matches, two output deltas. Nothing gets re-scanned.”
   A new chip (“bob”, +1) arrives at the join and a lookup arrow [ask the index] goes down to the bob row, which has two squares. Two output chips (bob ⋈ match 1, +1) and (bob ⋈ match 2, +1) leave the join on the right [two output deltas]. The count goes 42 → 44.
11. “Joins never re-scan the past. They remember it.”
   The whole stack of past rows beyond the index stays dark and a “no rescan” sign is drawn over it [never re-scan the past]; the index glows as the memory. The caption in big letters: remember, not re-scan.
12. “Now the fun one: alice cancels her order. No special case — a −1 rides the same rails.”
   The camera pulls back. A red chip (“alice”, t=6, −1) [alice cancels her order] enters the orders box and rides the same three hops as before, rewritten at each box: (alice, −1) → (alice ⋈ EU, −1) → (total, −1). A tag: same rails, only the sign changes.
13. “The count ticks back down. The dashboard never saw a 'recompute' — subtraction is just another update.”
   The dashboard count ticks down from 44 to 43 [the count ticks back down]. Beside it a struck-out sign “recompute” and the equation “44 − 1 = 43” [subtraction is just another update].
14. “One more piece: every update carries its timestamp, and a frontier sweeps along behind them.”
   A timeline of timestamps t=1 to t=7 appears under the pipeline, and a bright vertical line, the frontier [a frontier sweeps along], moves along it behind the updates. Each chip shows its stamp: alice at t=4, alice's cancel at t=6. A tag: frontier = no older time can still arrive.
15. “Past the frontier, nothing older can ever change. That is how you trust an answer you never recomputed.”
   Everything left of the frontier turns solid green and locked, with the dashboard count 43 pinned [past the frontier, nothing older can ever change]. The row of ten million rows is dark and lies far behind. Final frame: pipeline, count 43, sealed past.
