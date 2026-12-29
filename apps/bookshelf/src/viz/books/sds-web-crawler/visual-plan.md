# The Web Crawler: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Near-black stage, big flat shapes, one green accent. Words on screen are big and few. Every chapter's large object keeps its position and changes in place, and the last frame of a chapter is the first frame of the next. Numbers are written the way the source writes them, and assumed numbers say 'assumed' beside them.

- **Link chip**: a small rounded pill with a short address on it, like 'foo.com/a'; bigger and brighter the higher its rank (pale green)
- **Page card**: a white card with three grey text lines and a barcode strip along its bottom edge; the barcode is the page's signature (white and grey)
- **Crawler**: a solid green ring that moves from place to place; it always carries one chip or card (#3a8b3a)
- **Host**: a small server box with a thin load meter on its side: green when calm, red when flooded (slate blue)

## 1. The Frontier: a billion links, one loop

One tall ranked ladder of link chips, the frontier, fills the middle of the stage, with a short strip under it for the second table, crawled links. The green crawler ring takes the top chip, fetches it into a page card, drops the page's child links back into the ladder at their ranks, and stamps a row in the strip. The loop runs once slowly, once faster, then blurs. Last frame: ladder, ring and strip held still, labelled 'one ranked list, one loop, two tables'.

0. “You are asked to design a web crawler. A billion links to visit, and behind every one of them, pages linking to pages linking to more pages.”
   Black stage. A drifting cloud of tiny dots, each one a link, [a billion links] swells until it fills the frame beside one big counter. Thin lines join dot to dot as [pages linking to pages linking to more pages] spreads, and the cloud starts pulling itself into one column down the middle.
1. “The design starts with one list: links to crawl, ranked by overall site popularity. This ranked list is the frontier, everything the crawler still owes a visit.”
   The column becomes the ladder: eight link chips stacked by rank, the top one biggest. A bracket on the ladder names it [the frontier]. A small tag beside it reads what ranks the chips: [ranked by overall site popularity].
2. “You can seed it with big portals that link outward, and keep it in a sorted set, so the most promising link is always sitting on top.”
   Two big chips, yahoo.com and dmoz.org, glow at the top of the ladder: [big portals that link outward] seed it. A chip from the cloud is dropped in and slides to its rank slot; the ladder is a [sorted set] that keeps itself in order, so [the most promising link is always sitting on top] and the top chip pulses.
3. “The crawler service runs one loop. First move: take the top ranked link off the frontier.”
   The green crawler ring appears beside the ladder. [take the top ranked link] The top chip lifts out of the ladder and the others slide up one rung. Step label '1' lights beside the ring.
4. “It fetches that page and reads two things out of it: the content itself, and every child link the page points to.”
   The chip rides the ring and [fetches that page]: it unfolds into a page card. Two things peel off the card: a block labelled content, and a fan of three small child chips [every child link the page points to]. Step label '2'.
5. “Each child link is added back to the frontier and slotted in by rank. The web feeds the crawler the rest of the web.”
   The three child chips fly back [added back to the frontier] and each slides into the ladder at its own rank slot, flashing green as it lands, so the ladder grows. A caption rides the arrows: [The web feeds the crawler the rest of the web.] Step label '3'.
6. “Then the bookkeeping: the link comes off the to do list, and the page is stamped into a second table, crawled links, together with a signature of its address and content.”
   The strip under the ladder is the second table. The fetched link's old slot [comes off the to do list] and fades. A new row is [stamped] into the strip: the address plus a small barcode. A tag on the barcode: signature = a fingerprint of the page. Step label '4'.
7. “That signature matters later. Hold that thought.”
   The barcode in the newest strip row pulses green with a question mark and a thread of light runs from it off toward the right edge, [Hold that thought]; it stays lit as the frame freezes.
8. “And the loop repeats. Pop the next winner, fetch it, harvest the children, stamp the record.”
   The four steps become a ring around the ladder: pop, fetch, harvest, stamp. Each lights in turn as the loop [repeats], a second whole lap this time: a new top chip: [Pop the next winner]; a new card: [fetch it]; its children: [harvest the children]; a new strip row: [stamp the record].
9. “From here the machine takes over. Watch the frontier churn as the graph lights up.”
   The ring speeds up: laps of the loop run [the machine takes over]. Chips drop out of the top and fall into the ladder at new slots, the strip fills row by row, and a small web map in the left corner lights node by node as the [graph lights up]. The ladder churns.
10. “Notice what never happens: nobody plans a route through the web. The frontier's ranking is the route.”
   A dotted line labelled 'planned route' is drawn across the web map, then crossed out [nobody plans a route]. In its place the top rung of the ladder glows round after round, and a trail on the web map follows whichever chip was on top. [The frontier's ranking is the route.]
11. “Run this loop across a fleet of crawler machines and the numbers get big: sixteen hundred pages written every second, four billion fetches a month.”
   The ladder thins to a narrow column and the camera pulls back: [a fleet of crawler machines] shows as a row of small green rings feeding it. Two big counters rise: [sixteen hundred pages written every second] and [four billion fetches a month]. Under them the sum 4,000,000,000 ÷ 2,500,000 = 1,600. A grey side tag compares: the first Google crawler peaked at over 100 pages a second, with four crawlers.
12. “One ranked list, one loop, two tables. That is the whole skeleton. Everything else in this design is keeping this loop honest.”
   The camera returns to the ladder. Last frame: the full ladder in the middle with the green ring around it and the strip beneath, still. Three labels pop in as [one ranked list], [one loop], [two tables]: one on the ladder, one on the ring, and two on the strip ('to do' and 'crawled links').

## 2. Politeness: never hammer one host

One small website, drawn as a single server box with a load meter, sits large in the middle. Requests from the crawler hit it in a burst, then arrive spaced out on a clock. Then the camera pulls back and the box becomes one tile in a field of hosts, each dripped slowly, with the crawler's data stream running fat through the whole field. Last frame: a wide field of hosts, a thin timer ring on each, one thick green stream across them all.

0. “Here is the failure mode nobody sketches on the whiteboard: your crawl loop, pointed at one small website, is indistinguishable from an attack.”
   Opens with the ladder as chapter 1 left it; it slides to the left edge and shrinks. In the middle a single server box appears with a load meter at zero, labelled one small site. The crawler ring faces it and [your crawl loop, pointed at one small website] is drawn as a stream of requests. Beside the box a red outline of an attack stream is laid over the crawler's stream and the two are [indistinguishable from an attack].
1. “When one site fills the top of the frontier, the loop fires those fetches back to back. To the server on the other end, that is a flood.”
   The ladder's top six chips all carry the same host name. [One site fills the top of the frontier], so the loop pops them [back to back]: six requests hit the box with no gap, arrows pile on the box, the meter climbs to red. [That is a flood.]
2. “A small host can be overloaded by a fast crawl, and its webmaster will write in. The crawler's owners have to answer that mail.”
   The box flickers and dims [overloaded]. An envelope pops out and a stack of them grows beside the box: [its webmaster will write in]. At the right a small desk labelled the crawler's owners takes the stack: [have to answer that mail].
3. “So the crawler adopts a manner: politeness. Never hammer one host, no matter how eager the frontier is to hand you its links.”
   A green turnstile with one slot closes in front of the box. [Politeness] is written across it. Only one request passes; the rest wait in a short queue behind it, however long the line [no matter how eager the frontier is]. The meter drops back to green.
4. “The design supports the robots file, where a webmaster sets the terms: which pages are off limits. How often a crawler may knock is not in the standard.”
   A card labelled robots file pins onto the box. On it, two example paths: one crossed out [off limits], one open. Beside it, a grey empty slot with the words 'how often' and a question mark; a line across it says [not in the standard].
5. “Same six fetches, spread out on the clock, a timer counting down between visits. The site barely notices the crawler was ever there.”
   The same six requests, [spread out on the clock]: a horizontal time strip below the box with six ticks, and between each pair a ring [timer counting down]. The meter stays low and green; the box shows only a ripple per visit. Label on the timer: wait = 10 × the last download time. [The site barely notices]
6. “Per host you are deliberately slow. The crawler stays fast the other way: thousands of hosts, each politely dripped, all in parallel.”
   The camera pulls back. The single box becomes one tile in a field of hosts that runs off every edge of the frame, each with its own drip timer, all dripping at once. [Per host you are deliberately slow]: each tile's ring turns slowly. But [thousands of hosts] together make the green stream into the field fat. Label: one fetch at a time per host, many hosts at once.
7. “There is a quieter bottleneck: every fetch starts by resolving a name to an address. So the crawler keeps its own lookup table, refreshed on a schedule, instead of asking the network every time.”
   One chip from the stream pauses at a small lookup chip: [resolving a name to an address]. Beside the field sits a notebook, [the crawler keeps its own lookup table], with a clock arrow showing it [refreshed on a schedule]. Hits skip the network. A side gauge compares thread time: 87% waiting on name lookups before Mercator's own parallel resolver, 25% after.
8. “It also holds connections open and reuses them, pooling instead of paying the handshake tax on every single page.”
   Between the crawler and the field, a bundle of open pipes lights up, about 300 of them, [holds connections open]. A request slides down a pipe, comes back, and the pipe stays lit: [reuses them]. A ghost sequence shows the alternative, a new pipe built before every request, with a tollbooth sign reading handshake. That is the [handshake tax] the pool avoids.
9. “Politeness slows each host. The crawler stays fast only while other hosts are waiting. So politeness decides where the firehose is allowed to point.”
   In one corner the field is cut to a single host: its timer ring turns and the crawler ring sits idle beside it, [politeness slows each host]. Back in the full field, a fat green firehose swings across tile after tile, [other hosts are waiting], each gets a short drip. Last frame: the wide field of hosts with a thin timer ring on each and one thick green stream running through them all, where the firehose is allowed to point.

## 3. Duplicates: the signature says stop

The crawled-links ledger from chapter 1 grows into a tall wall of barcode rows, each row one page's signature. The cycle plays out on it: a green dot circles three rows and writes them again every lap. Then a new page's barcode scans down the wall, finds a match, and its chip is pushed to the bottom of the ladder. Last frame: the wall of barcodes with two pages at different addresses matched by their identical content barcodes, the address stripped from both.

0. “The web graph has cycles. This page links to that one, that one links onward, and three hops later you are right back where you started.”
   Opens with the strip of crawled-links rows as chapter 1 left it; it grows upward into a tall wall of barcode rows. Three rows light up as pages A, B, C, drawn as three cards in a triangle. [This page links to that one], [that one links onward], and the third arrow [right back where you started] closes the triangle. A green dot rides the arrows.
1. “Follow links naively and the crawler orbits forever, burning fetch after fetch on pages it has already read. With a cycle in the graph, the loop never terminates.”
   The dot [orbits forever]: lap after lap it fetches A, B, C and the wall grows three identical rows every lap. A fetch counter spins: 3, 6, 9, 12... A banner across the triangle: [the loop never terminates].
2. “Repeated addresses are the easy half. The harder half is repeated content: the same page body living at many different addresses.”
   The triangle slides off. Two cases split the stage. Left, [repeated addresses are the easy half]: the same address string twice, a green tick. Right, [repeated content]: five different address strings all pointing at one identical page body, a question mark, labelled the harder half.
3. “So every fetched page gets a signature: a fingerprint computed from its address and its contents.”
   A page card gets a barcode stamped on it: [a signature]. Two threads, one from the address and one from the body text, are twisted together into the barcode, [computed from its address and its contents]. The barcode tag: signature = a fingerprint.
4. “Before crawling a link, the loop asks the crawled links table one question: have we already seen something with a similar signature?”
   A new page card arrives at the top of the wall. Its barcode scans down the rows [before crawling a link, the loop asks the crawled links table] and a question bubble hangs above it: seen anything like this?
5. “If the answer is yes, the page is not fetched again. Its link is pushed down the frontier instead, demoted below everything fresher.”
   A row lights amber: [the answer is yes]. A cross strikes the fetch arrow: [not fetched again]. The page's link chip slides down the ladder at the side and lands at the bottom [pushed down the frontier], under all the fresher chips: [demoted below everything fresher].
6. “That demotion keeps the orbit from crowding out fresher links. It starves while anything fresher is waiting.”
   The demoted chip sits at the bottom of the ladder. Fresher chips above it are taken one by one, [fresher links] each leaving the top first, while the demoted chip stays put: [crowding out fresher links]: [It starves] while [anything fresher is waiting]. A tag on it: still in the list, just last.
7. “For addresses in bulk, a billion links are cleaned offline: a map step tags every address with a one, and a reduce step keeps only the addresses seen exactly once.”
   The wall slides aside and a pipeline fills the stage: a billion address lines pour in on the left, [a billion links are cleaned offline]. The map station stamps every address with a 1 [tags every address with a one]; the stamped lines fall into buckets by address. At the reduce station, a bucket with total 1 passes through [only the addresses seen exactly once]; a bucket with total 3 is dropped. Addresses are made-up examples.
8. “For content, similar is a spectrum, so signatures are compared with similarity measures: the Jaccard index, or cosine similarity.”
   Two page cards overlap like two circles; a gauge from 0 to 1 sits underneath, [similar is a spectrum]. The overlap fills and a pointer slides along the gauge. Two names label how it is measured: [the Jaccard index] with shared ÷ all, and [cosine similarity]. Example with made-up word sets: A = {a, b, c, d}, B = {b, c, d, e}, shared 3 ÷ all 5 = 0.6.
9. “To match the same body at two addresses, compare only the content part of the signature. One early study ignored formatting and kept addresses in a separate table.”
   The wall returns. Two page cards at different addresses, foo.com/a and bar.com/b, carry the same body. The address strand is [compare only the content part] stripped from each barcode, and bold, spacing and capital letters are wiped off the text: [ignored formatting]. The two body barcodes now match and a green line joins them. The addresses move into a small side table, [a separate table], address → page number. Last frame: the wall with that green match line.

## 4. Freshness: re-crawled by popularity

A wall of stored page copies, six by eight tiles, one tile per crawled page: each barcode row of chapter 3's wall becomes a tile. Bright means fresh and each tile dims with age. A week clock sweeps the wall, tiles flash and their links fly back to the frontier; then popular rows get shorter rings. For the study, the wall condenses to two tiles. Last frame: the wall with clocks feeding chips into the ladder.

0. “A crawled page starts going stale the moment you store it. The web keeps editing itself; your copy just sits there.”
   Opens with chapter 3's wall of barcode rows; each row turns into a bright tile, a [crawled page] stored as a copy. Real pages behind the tiles flicker as they change; the tiles do not, and slowly dim: [starts going stale]. One tile splits in two: left your copy, old; right the live page, new. [The web keeps editing itself; your copy just sits there.]
1. “Every entry in crawled links carries a timestamp: the last time the crawler saw this page. Age is measurable, so freshness can be a policy.”
   One tile grows to the middle. A row appears under it: address, signature and a [timestamp], the last time the crawler saw this page. A bar under the tile grows with the clock: [age is measurable]. Beside it the words: freshness can be a policy.
2. “The baseline policy is blunt: after a default period, say one week, every page is due again, and its link goes back onto the frontier.”
   The wall returns. A big one-week dial sweeps once around. When it closes, [after a default period, say one week] every tile flashes at once and its link chip flies back [onto the frontier] into the ladder at the right edge.
3. “At this scale even routine is enormous. A billion links refreshed about weekly means four billion fetches a month, most of them revisits.”
   Two counters beside the wall. [A billion links refreshed about weekly] reads as 1,000,000,000 links × about 4 weeks a month = 4,000,000,000 fetches a month. A bar is split to show [most of them revisits]: nearly all of it is the bright colour of a repeat visit, a thin sliver is new pages.
4. “But pages do not age at the same speed, and the popular ones are exactly where a stale copy hurts the most searches.”
   The tiles stop dimming together: some flicker fast, some barely, [pages do not age at the same speed]. The top row gets a badge, searched often. A bright red mark appears on a stale tile in that row: [the popular ones are exactly where a stale copy hurts the most searches].
5. “So the refresh loop becomes rank aware: popular sites come due in shorter intervals, quiet ones can wait out the full week.”
   The single week dial splits into one ring per row. The top, popular rows get short rings, [popular sites come due in shorter intervals], and the bottom, quiet rows keep the full ring, [quiet ones can wait out the full week]. Tiles in the top rows flash more often.
6. “You can go further with a little data mining: measure the mean time between changes for each page, and re crawl on that rhythm.”
   One tile's history shows as a row of tick marks across days, each a time its page changed. Arrows measure the gaps between ticks, [mean time between changes], and the average gap is marked. A new timer ring on the tile is set to that gap: [re crawl on that rhythm]. Example with made-up days: changes on day 1, 3, 5, 7, so the mean gap is 2 days.
7. “Careful: an even schedule always keeps more copies fresh than one that matches each page's pace of change.”
   The wall condenses to two big tiles from the study: one page that changes 9 times a day and one that changes once a day. Under them, two schedules for the same visit budget. [An even schedule] gives each tile the same share; [one that matches each page's pace of change] gives the fast tile nine of every ten visits. Two freshness bars rise: even schedule at the baseline mark, 1.00, and the matched schedule stops below it. [keeps more copies fresh]: the even bar is the taller.
8. “One simplification keeps the bookkeeping honest: a changed page is simply counted as a new page.”
   The wall returns. One tile whose page changed is swapped for a new tile and the page counter goes up by one: [a changed page is simply counted as a new page]. The two tiles, old and new, are drawn as the same size and weight.
9. “The site owner still gets a say: the robots file can keep the crawler out of named paths. A requested pause is not a rule: Google ignores the crawl delay field.”
   A robots file card pins onto the wall. A whole column of tiles on it is struck out with a path label, [keep the crawler out of named paths], and the week dials skip it. A sticky note beside the card reads crawl-delay: 10 (an example) and is greyed out and crossed: [a requested pause is not a rule], and [Google ignores] it.
10. “Freshness is just the frontier again, fed by clocks instead of links. The loop never runs dry; it only changes what it is hungry for.”
   The wall slides left and the ladder from chapter 1 returns on the right. Chips drop into it from two sources: from above, link chips found in pages; from the wall, chips pushed by the week clocks, [fed by clocks instead of links]. The ladder never empties: [it only changes what it is hungry for]. Last frame: the wall of tiles with clock arrows feeding chips into the ladder.

## 5. The Index: where search fits

The reverse index: one large table with a row per word and, along the row, the pages that contain that word. It is built from fetched pages, then a search for hello world runs through it, and in the end the whole crawl loop closes around it as a ring. Last frame: the ring of five stations around the search box, with 1,600 pages a second going in and 40,000 searches a second coming out, both assumed.

0. “The crawler was never the product. Every page it fetches is fuel for the thing users actually touch: search.”
   Opens with chapter 4's wall of tiles, its ladder beside it. The pages flow off the wall along a conveyor into a huge glowing search box at the right. The crawler ring shrinks to a small dot on the left. [The crawler was never the product]: the search box takes the frame. [Every page it fetches is fuel].
1. “Inside the crawl step there are two hand offs: every fetched page adds one job to the reverse index queue, and one to the document queue.”
   One fetched page card stops at the crawl step. It splits into two copies, each on its own chute: one down to a box labelled reverse index queue, one to a box labelled document queue. [every fetched page adds one job]: a job tag drops into each queue.
2. “The reverse index service builds the heart of search: for every word, the list of pages that contain it.”
   The big table appears: one row per word. A row for hello holds a short list of page chips (pages 2, 7, 9, 12), a row for world holds pages 7, 9, 15. [For every word, the list of pages that contain it] fills in as page cards arrive. Tag on the table: reverse index = word → pages. Words and page numbers are made-up examples.
3. “It is the ordinary index turned inside out. Pages list their words; this lists, for each word, its pages.”
   The table flips over like a page being turned. Before: each page card lists its words, arrows going from page to words, [pages list their words]. After: the arrows reverse, from each word to its pages, [for each word, its pages]. The ordinary index is turned inside out.
4. “The document service stores the static parts: each page's title and a snippet, generated once at crawl time, not once per query.”
   A shelf of small cards appears next to the table, one card per page, each showing a title line and a snippet. The tag on the shelf: made once, when the page is crawled. A crossed-out query box makes the point: [not once per query]. The title and snippet do not change with the search.
5. “Now a user searches for hello world. The request rides through the web server to the query service.”
   A search box at the left types hello world. A request chip leaves it, [rides through the web server] station, and reaches a station named the query service. Three stations are lined up on the path: client, web server, query service.
6. “The query service tidies the query first: strip the markup, split the text into terms, fix the typos, normalize the case.”
   The query chip passes four stations on the query service. Station 1 [strip the markup]: <b>Hello</b> loses its tags. Station 2, [split the text into terms]: two chips, Hello and Wrold. Station 3, [fix the typos]: Wrold becomes world. Station 4, [normalize the case]: Hello becomes hello. The messy query is a made-up example.
7. “The reverse index service finds the pages matching both terms, ranks them, and returns the winners.”
   Both term chips drop onto the index table: the rows for hello and world light up and the pages that appear in both, 7 and 9, glow, [pages matching both terms]. Ranking bars grow beside them, [ranks them], page 7 taller, and the winners lift out of the table, [returns the winners].
8. “The document service attaches each winner's title and snippet, and the results page assembles itself.”
   The winning page chips fly to the shelf of title and snippet cards and each [attaches each winner]. The results page assembles itself: two result rows, page 7 and page 9, each with a title, a snippet and a link, [the results page assembles itself].
9. “Popular queries never travel that far again: a memory cache serves repeats straight from memory, which matters when forty thousand searches arrive every second.”
   A memory box slides in between the web server and the query service. A repeat hello world stops at the box and the answer [straight from memory] comes back; the trip through the table and shelf is skipped, [never travel that far again]. A counter climbs: 40,000 searches / second (assumed), and a comparison under it: 1 MB from memory about 250 microseconds; from SSD 4× longer; from disk 80× longer.
10. “Step back, and run the whole machine end to end one more time.”
   The camera pulls back from the table. Every part seen so far slides onto a ring around the search box: ladder, host field, barcode wall, tile wall, index table. [Step back, and run the whole machine end to end one more time]: a green dot starts at the top of the ring.
11. “A ranked frontier chooses the next link. The fetch is polite to its host. The signature check refuses duplicates. The clock brings pages back before they rot. And every fetch feeds the index that answers the next search.”
   The dot visits five stations, one for each phrase. [A ranked frontier chooses the next link]: ladder lights. [The fetch is polite to its host]: a host with a timer ring lights. [The signature check refuses duplicates]: a barcode row lights with a cross. [The clock brings pages back before they rot]: the week dial lights. [Every fetch feeds the index]: an arrow runs into the index table, which lights.
12. “That is the web crawler, solved: one loop, kept honest, at planetary scale.”
   The ring slows to a stop with the search box in the middle, the green dot back at the top. Last frame: the five stations around the box, with two numbers either side: 1,600 pages a second in on the left and 40,000 searches a second out on the right, both marked assumed. Words under the box: [one loop, kept honest].
