# Prompt Caching: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark navy background, big flat shapes, very little text. Everything is the tape: the same strip of cells appears in every chapter, and the camera moves along it instead of cutting to slides. Orange means work being done (a read), green means work saved (a cache read), red means a miss. Text is large; never more than three short labels at once. Cell colors never change meaning between chapters.

- **Tape**: a long strip of square cells, one per piece of the request; tools cells amber, system cells blue, message cells grey, new cells white with a bright edge (#8a94a6)
- **Read head**: a tall orange scanner bar that slides along the tape and lights each cell it passes (#e8833a)
- **Shelf**: a green rack under the tape; a prefix filed on it keeps its cell colors and gets a soft green glow (#3a8b3a)
- **Marker**: a small green flag planted on one cell, with a ribbon over every cell to its left (#3a8b3a)
- **Fuse**: a ring around the shelved prefix that burns down like a timer; it snaps back to full when the prefix is read (#d9a21b)
- **Receipt**: a white paper strip with monospaced field names and numbers, one line per meter (#f2efe6)

## 1. The Re-Read Tax

One tall transcript tape, drawn as a column of cells (1 cell = 1,000 tokens, an example). Each turn the read head sweeps the whole column from the top; each sweep is copied to the right as a bar, and the bars stack into a staircase. The tape and its staircase are the picture from the first line to the last. At the end the first cells are lifted onto a shelf.

0. “Here is an expensive secret about talking to a language model: by default, the conversation you are having does not live on the server. It lives inside your next request.”
   A server box on the right stays empty and dark. A chat transcript sits on the left. The transcript [does not live on the server]: it stays outside the box. Then it [lives inside your next request]: it folds into an envelope that flies toward the server.
1. “Every call ships the entire transcript — the system prompt and every message so far — and the model reads all of it, every token, before it says anything new.”
   The envelope opens. The transcript spills out as a column of cells: first four blue [system prompt] cells, then grey [every message so far] cells. The read head starts at the top and reads [every token] down every cell before an empty reply box at the bottom fills in.
2. “Watch turn one. The transcript flattens into a tape of tokens, a read head sweeps the whole tape, and only then does the reply stream back.”
   Turn one only: the column [flattens] into a horizontal tape of 4 cells. The orange [read head] sweeps the whole tape left to right, each cell lighting as it passes. Only when it reaches the end does the [reply] stream back as a new white cell.
3. “Turn two appends the reply and your new message — and then re-reads everything. The tokens it read a moment ago go back through the model again, at full price.”
   Turn two: three white cells [appends] to the end of the tape, so it is 7 cells long. The head goes back to the very first cell and sweeps all 7. The four old cells light a second time with a small ×2 badge, and a price tag [at full price] sits on them.
4. “The Messages interface is stateless by design. So turn after turn, the same opening tokens go back through the same machinery.”
   The tape grows to 10 cells for turn three and the head sweeps it again. A big word [stateless] stamps over the server box. The first four cells now carry ×3, then the camera shows the same four cells passing under the head again and again, [the same machinery].
5. “By turn six the head is sweeping a tape that is mostly history. Almost everything under it has been processed before — most of this bill is deja vu.”
   Fast forward to turn six: the tape is 19 cells. [Almost everything under it] is dimmed to grey with a ghost label seen before, and only the last 3 cells at the right edge glow white. The head is sweeping a tape that is [mostly history].
6. “Look at the system prompt alone. Six turns, six full reads of the exact same tokens. Nothing about them ever changed.”
   The camera zooms into the first four blue cells, the [system prompt alone]. Six translucent copies stack on top of each other as the head passes six times; a counter ticks 1 to 6. The cells are identical in every copy, and a small tag says [Nothing about them ever changed].
7. “Plot each turn of input and you get a staircase. The bill is the area under it — it grows with the square of the length of the conversation.”
   The camera pulls back. Each turn's whole sweep is copied to the right as a vertical bar: [each turn of input] adds a taller bar, 4, 7, 10, 13, 16, 19, forming a [staircase]. The area under the steps fills in orange: [the bill is the area].
8. “That is the re-read tax. Long conversations do not get linearly expensive. They get quadratically expensive.”
   The staircase runs on to ten turns and its top edge curves upward. Beside it a flat grey bar shows what reading each token only once would cost. The orange staircase towers over it. [Long conversations] do not follow a straight line: the stair curve bends up, [quadratically].
9. “Unless someone saved the work of reading that prefix, and simply picked it up where it left off. That is prompt caching — and it is next.”
   The staircase fades. The tape of old cells slides down onto a green shelf and a bookmark ribbon is [saved] at its end. The head, instead of starting at the left, [picked it up where it left off] at the bookmark and reads only the three new cells. The words [prompt caching] appear.

## 2. Byte-Identical or Bust

The request as one 32-cell tape in three bands (8 tools, 8 system, 16 messages; 1 cell = 1 block, a piece of the request), with the previous request's saved copy above it. The tape is compared, broken twice in two different places, and then kept intact while a new block is appended.

0. “The cache is not magic memory. It is the model’s saved state after reading one specific sequence of bytes — and it only helps if your next request begins with exactly those bytes.”
   The shelved prefix from the last chapter sits inside a glass case and the case is labeled [saved state]. Beside it a ghost copy of the same cells shows [exactly those bytes]. A small caption says what a prefix is: the start of the request.
1. “Every request lays out the same way: tool definitions first, then the system prompt, then the messages. The cache key is this entire prefix, in this exact order.”
   The tape lays out in three colored bands, left to right: [tool definitions] amber, [the system prompt] blue, [the messages] grey. Brackets name the bands. A long ribbon over the whole tape is [the cache key].
2. “So the server stores a hash of each cached prefix. It checks the hash at your marker and walks back up to 20 blocks. Green means identical, and only the matching part is reused.”
   A hash stamp [hash] appears at the end of the stored 26-cell tape. Today's 32-cell tape appears below it, and a green flag [your marker] is planted on its last cell. The read head starts at the flag and [walks back], one cell at a time, with a bracket "20 blocks max" over the first 20 cells it can visit. After 7 steps it reaches cell 26 where the stamps match, and cells 1 to 26 turn [green]; the 6 new cells stay white.
3. “These two requests reordered two tools. That invalidates the entire cache, so the tools, the system prompt and the whole history are all re-processed at full price.”
   Reset to a fresh pair of tapes. In today's request two amber tool cells have [reordered]: cells 4 and 5 swap places. [invalidates the entire cache] turns every cell red at once: the amber tools, the blue [system prompt] and all the grey [history] flood red, and the head sweeps it orange at [full price].
4. “The interface will even tell you why. Opt into diagnostics and the miss comes back labeled: the tools changed — and roughly this many tokens would have been read from cache instead.”
   A receipt card slides in over the red tape: with diagnostics opted in, the miss comes back [labeled]. It reads the reason tools_changed, and under it cache_missed_input_tokens with a dashed bar over the red cells showing [roughly this many tokens] that would have been read from cache.
5. “Same story one layer down. Edit a single word of the system prompt and the whole system prompt misses, and so does every message after it.”
   Reset. This time one word in the system band changes: the fourth system cell, cell 12 of the tape, blinks and turns red. The amber tools stay green, then [the whole system prompt misses] from its first cell, and [every message after it] turns red too.
6. “Notice what never mattered: how similar the requests are. One changed byte before the marker misses. The comparison is exact.”
   Two tapes are drawn side by side with a big similarity dial between them. Only one cell near the start, cell 2, differs, so [how similar] reads 31 of 32 cells. The dial swings to high, and still [one changed byte before the marker] turns everything from cell 2 red and a big MISS stamps across. A bar labeled [exact].
7. “There is exactly one safe move: append. Keep everything you already sent untouched, and add the new messages at the end.”
   The stored tape stays in place, untouched and green. Six white cells [add the new messages at the end], sliding in from the right with a plus sign. The words [keep everything you already sent untouched] sit over a padlock on the old cells.
8. “Now the match runs the entire length of the stored prefix. The only fresh work is the new suffix hanging off the end — the history itself becomes a cache read.”
   The marker flag sits on cell 32. The match [runs the entire length] of the stored prefix: all 26 old cells glow green and slide up onto the shelf as a cache read. Only the [new suffix] of 6 white cells hangs off the end and the head sweeps just those in orange. The history is [a cache read].
9. “A changed tool or system prompt throws the cache away from that level on. On models that support it, add new instructions as a system message at the end.”
   The tools band is edited and a red wave runs right from it, [from that level on], across system and messages. The tape resets. Now the amber and blue bands are locked with padlocks and stay green, and a new bright cell [at the end] slides in labeled system message: the instruction rides at the end and the whole earlier tape stays green. Last frame: locked tools and system, green history, one new cell at the end.

## 3. A Breakpoint and a Five-Minute Fuse

The green shelf with one prefix filed on it, the same 26-cell prefix and 6 new cells the last chapter ended with. A marker flag, a burning fuse ring and a receipt grow around it: the marker pins the prefix, the fuse times it out, hits reset it, and a second ring shows the one-hour option.

0. “Caching is opt in, and the unit of opting in is a marker. You attach a cache control field to one content block, and it declares: everything up to here is my stable prefix.”
   The 32-cell tape from the last chapter, locked bands and a new cell at the end. A green flag is on [one content block], the last cell of the stable prefix, and a ribbon unrolls over every cell to its left: [everything up to here is my stable prefix].
1. “On the wire it is one tiny field, type ephemeral, sitting on the last block of the prefix you want remembered.”
   The camera zooms into the flag. It unfolds into the real field as big monospaced text sitting on the last prefix block: [one tiny field, type ephemeral]. A tag explains the odd word.
2. “Pin it, and the server does the expensive read once, then files the result on a shelf. That filing is the cache write — it shows up on the receipt as cache creation tokens.”
   The head sweeps the 26 prefix cells orange, once. Then the prefix lifts onto the green shelf: [the server does the expensive read once, then files the result]. A receipt strip pops out of the shelf with its first field highlighted, the cache write on the receipt.
3. “The shelf has a fuse: five minutes of time to live. No traffic for five minutes, and the entry is gone.”
   A fuse ring wraps the shelved prefix and begins to burn down from full, counting down a clock face. [Five minutes of time to live] is written at the top; time to live is explained with a few words. [No traffic] for the whole run, and by the end the ring is almost gone and the entry flickers to the edge of being [gone].
4. “But every hit does two things at once: it reads the shelf instead of re-reading the tape, and it resets the fuse to a fresh five minutes.”
   With the ring nearly out, a new request arrives from the left as a small tape. A [hit] happens: the head reads the shelved cells in green instead of sweeping the tape orange, and at the same moment the fuse ring snaps back to [a fresh five minutes]. The two things happen together with one flash.
5. “So a busy conversation keeps itself warm. As long as requests keep landing inside the window, you wrote that prefix exactly once.”
   A timeline runs along the bottom with request dots arriving every minute or so. Each dot [keep landing inside the window], the ring snaps full again, and a green read-count ticks up. A single orange write mark at the very first dot, and no more: [you wrote that prefix exactly once].
6. “Go quiet a little too long, though, and the fuse wins. The shelf clears, and the next request starts cold — full read, full write, all over again.”
   A long gap on the timeline: the dots stop. [The fuse wins]: the ring burns out and the shelf goes empty, the prefix drops off it and fades. The next request arrives to a bare shelf: the head sweeps every cell orange, [full read], and the prefix is filed again, [full write].
7. “For slower loops there is a one hour tier. Same idea, twelve times the patience — and the write costs twice the base rate instead of a quarter more.”
   A second, much bigger ring grows around the first: [a one hour tier]. The inner ring is marked 5 min and the outer ring 1 hour, with twelve small notches on the outer ring to show it holds [twelve times] the patience. Two price tags hang on the write arrows: [twice the base rate] on the outer, a quarter more on the inner.
8. “You can pin up to four markers. The server looks back only twenty blocks for an earlier write. In a long chat, add a second marker earlier, so a write is waiting there.”
   The tape stretches to 35 cells and a marker sits on the last one. A bracket [twenty blocks] covers cells 35 down to 16 and finds nothing; the old saved entry sits on cell 15, one cell outside the bracket, and the request misses. Then a [second marker] is planted on cell 15: a second bracket starts there and finds the entry, green.
9. “And the receipt itemizes all of it — fresh input, cache writes broken out by tier, cache reads — in one usage block. Next: what those three lines actually cost.”
   The receipt strip unrolls beside the shelf into one usage block with [fresh input] on the first line, [cache writes broken out by tier] on two indented lines for the 5-minute and 1-hour entries, and [cache reads] on the last. The three kinds of line are colored orange, amber and green. This is the last frame of the chapter.

## 4. The Crossover Math

The receipt from the end of the last chapter turns into a cost chart: three meters become two lines racing over the number of requests (cost counted in units of one full-price read of the prefix). The chart is the one large object; it gains lines and zooms out from 2 requests to 100.

0. “Time to talk price. The receipt splits input into three meters: fresh tokens, tokens written into the cache, and tokens read back out of it. The total is simply the sum of the three.”
   The receipt fills the screen with three horizontal meters stacked: [fresh tokens] orange, [tokens written into the cache] amber, [tokens read back out] green. A plus sign between them and a total bar below, [simply the sum of the three].
1. “A five-minute write costs a quarter more than the base rate. A one-hour write costs twice the base rate.”
   The amber write meter splits in two. Next to a base-rate line marked ×1, the [five-minute] write sticks out a quarter past it and the [one-hour] write sticks out a full base length past it.
2. “Reading is the bargain: a tenth of the base rate on most models, and even less on some.”
   The green read meter shrinks to a sliver, [a tenth] of the base length. On it two tick marks sit even shorter, [even less] on some models, with names beside them.
3. “So here are your two futures for one long prefix. Without caching, every request pays full price again — cost climbs in a straight line.”
   The meters melt into a chart: horizontal axis requests 1 to 5, vertical axis cost. [Without caching] a grey line climbs [in a straight line], one full price per request: 1, 2, 3, 4, 5.
4. “With caching, you pay one and a quarter up front — and then the line nearly flattens, a tenth per request from there on.”
   A green line appears. It starts higher, at [one and a quarter] up front, then [nearly flattens]: each next request adds only a small tenth step.
5. “The lines cross before your second request is even done. If a prefix gets reused once, the write has already paid for itself.”
   The camera zooms to the first two requests. The two lines [cross] and a dot marks the crossing. At request one the grey line is lower; at request two it is above. A marker pair shows [the write has already paid for itself].
6. “Zoom out to a hundred requests and it is not close: one hundred units of cost against about eleven. Nine times cheaper, for not re-reading the same bytes.”
   The chart zooms way out to a hundred requests. The grey line climbs to [one hundred], the green one barely lifts to [about eleven]. A big comparison pair: both with their names, and a ratio.
7. “The write premium is lost when nothing reads the prefix before it changes or expires. Each request then pays for a write and never gets a read.”
   A third red line appears on the chart, climbing steeper than the grey one: [nothing reads the prefix], so every request pays the write. Next to it a changing tape: each request has one cell different, so the saved entry never matches, and an expired fuse ring fades beside it.
8. “Hence the rule of thumb: mark what repeats — the tools, the system prompt, the growing history — and let the crossover do the work. Next, we run a real agent on both meters.”
   [mark what repeats]: the chart shrinks to the corner. The big tape returns with its three bands and a flag on the end of [the tools], [the system prompt] and [the growing history], all green. In the last frame two empty meters wait at the right, one grey and one green.

## 5. The Agent's Bill, Before and After

Two copies of the tape stacked, an uncached run on top and a cached run on the bottom, with an odometer beside each. Both grow for ten turns. The top tape is swept orange in full every turn; the bottom tape has a green shelved part with only its tail orange. The two odometers separate and end on the two bills.

0. “Let us run the same agent twice and watch the meter. Ten turns, one tool call per turn: four thousand tokens of system prompt and tool definitions, plus about three thousand new tokens of transcript per turn.”
   The tape from the last chapter returns as one base block, and a ruler under it counts ten turns. The one block is the [four thousand tokens] of system prompt and tool definitions, and [three thousand new tokens] stack on it each turn. A label says it is the book's example agent.
1. “The top run never caches. Turn one reads four thousand tokens. By turn ten it will be hauling thirty one thousand in a single request — all at full price.”
   The top run: the tape is swept orange in full on every turn [never caches]. [Turn one reads four thousand]; the tape lengthens turn after turn up to [thirty one thousand] in one request, all [at full price].
2. “The bottom run pins a marker every turn. Its first request writes the prefix into the cache at a quarter premium — that is the one turn where caching is actually the more expensive run.”
   The bottom run: a marker flag is planted on the end of the tape. [Its first request writes the prefix] and the four cells go onto the shelf with an amber write tag. A small receipt shows the sum for this turn, and a [more expensive] stamp lands on it as the top run's 4,000 stays lower.
3. “From then on, each request reads the old prompt from the shelf at a tenth of the price, pays the quarter-more write price for the roughly three thousand new tokens, and moves the marker.”
   Turn two on the bottom run. The old cells on the shelf glow green [at a tenth of the price]. The three new cells at the end are amber, written at the [quarter-more write price]. The marker flag hops from the old end to the new end of the tape. The top run beside it is swept orange in full.
4. “Watch the meters separate. Same conversation, same replies, same tokens — different bills.”
   The turns run on. Each turn adds a bar on each side: the top bars keep growing tall and orange, the bottom bars stay short, green with a small amber cap. The two bar charts [separate]. The same tape and the same replies sit between them, [same conversation], and [different bills].
5. “By turn ten, the uncached run has billed one hundred seventy five thousand token units of input. The cached run: about fifty three thousand.”
   Two big odometers settle at turn ten. [The uncached run has billed] 175,000 token units and [the cached run] 53,150, drawn as two bars with their names, the grey one towering over the green one. The sums are written under each.
6. “In this example, that is roughly seventy percent off the input bill. And the cached turns come back faster, too — the model skips the re-read itself, not just the charge for it.”
   The green bar is [roughly seventy percent] shorter: a chunk the size of the difference is cut out of the grey bar. Then the head on the cached tape [skips] the shelved cells and sweeps only the orange tail, finishing sooner than the head on the uncached tape: the model [skips the re-read itself].
7. “The client library states the total the same way: fresh tokens plus cache writes plus cache reads, the three fields straight off the usage block.”
   A receipt for turn two of the cached run slides in with three lines, [fresh tokens], [cache writes], [cache reads], a plus sign between them and a total of 7,000. The values are the example's own and the line items are colored orange, amber and green.
8. “So that is the whole story. A stateless interface means the model re-reads your transcript on every single turn.”
   The two runs fade to one tape. The orange head sweeps it again and again as a ghost trail of ten sweeps piles on: [a stateless interface] means [the model re-reads your transcript on every single turn].
9. “A cache saves that read — but only for a byte identical prefix, only up to your marker, and only for five minutes at a time unless you keep it warm or pay for the one-hour tier.”
   A single prefix on the shelf with three tags hanging on it, one after another: [a byte identical prefix], [up to your marker] with the flag, and [five minutes at a time] with the fuse ring that renews itself when a request reads it.
10. “Writes cost a quarter more, reads cost a tenth, and a single reuse pays the difference. Keep the prefix stable, keep appending — and stop paying the model to re-read what it has already read.”
   Last frame: the shelved tape with its marker, the ring full, and an arrow of new cells appended at the right. Above it the two bills side by side, [writes cost a quarter more] and [reads cost a tenth], with the numbers 175,000 and 53,150. The final words land, [keep the prefix stable, keep appending].
