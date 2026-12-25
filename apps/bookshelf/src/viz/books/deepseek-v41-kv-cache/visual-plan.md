# A Token to Remember: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark, calm stage. Big shapes, very few words: a name, a number, a few words, never smaller than a caption. One large object per chapter (ch1: the window ring with the global strip beside it; ch2: the global strip; ch3: one row of positions being searched; ch4: the conversation tape with memory above and below). Amber always means local/window, indigo always means global, pink always means the query. Changes are slow enough to read; nothing sits still for long. Any number that is made up for the example says so on screen.

- **Our token**: a bright round bead with its position number inside (143). It is the same bead in every chapter and it always travels left to right along a faint tape of earlier tokens. (#198a8a)
- **Window**: a ring of 128 small slots, warm amber. Lit slots hold recent tokens; the newest slot glows. Always called 'window' on screen. (#e0a030)
- **Global memory**: a long strip of square entries, indigo. Each square is one memory entry; filled squares are kept, hollow ones are not yet written. Always called 'global memory'. (#5b6ee1)
- **Query**: a pink arrow-headed bead that reaches out and touches the entries it reads. A question mark sits on it when it has not chosen yet. (#e879b9)

## 1. One Token, Two Memories

The window ring: a big amber ring of 128 slots in the middle of the stage, with a long indigo global-memory strip wrapped along the ring's outer side and the pink query waiting at the right. It begins empty beside a tape of tokens, fills as token 143 arrives, overwrites one slot and stops growing, gains the global strip that reaches past it, is read together with it by the query, is shown layer by layer along a 40-cell ruler, and ends as the small ring beside the strip that the next chapter will shrink.

0. “Follow one token. To help predict what comes next, it leaves a memory that later tokens can read.”
   A faint tape of earlier tokens runs across the stage and our [token] bead (143) slides onto its end; as it [leaves a memory] a small square lights behind it, and three hollow beads further right reach back toward that square, labelled 'later tokens'.
1. “Each attention layer asks its own question, using a query built from that layer's current hidden state.”
   A tile for one layer ('layer 5', an example) appears at the left of the ring and, as each layer [asks its own question], a pink query bead leaves it; three small steps wq_a, q_norm, wq_b light along the arrow to show the query is [built from that layer's current hidden state].
2. “Nearby history goes into a sliding window with room for one hundred twenty-eight positions.”
   The tape's newest stretch is [nearby history]: an amber ring of slots draws itself around the centre and the latest tokens 16 to 143 drop into it; as the words [sliding window] are spoken the number 128 appears in the ring's centre.
3. “When the ring fills, the new token overwrites one old slot. The local memory stops growing.”
   The [ring fills]: every slot is lit. Token 143 arrives and [overwrites] one slot: slot 15, where position 15 was, which dims and is replaced by the bead. The tape to the right keeps growing while the ring [stops growing], and a label beside it stays at 128.
4. “Older history can still matter. A separate global memory reaches beyond that moving window.”
   The tape positions 0 to 15 fall [older history] behind the ring and turn grey. Then a long indigo strip unrolls [global memory] along the ring's outer side, far longer than the ring, reaching back past the window's edge to the oldest entries.
5. “Attention is the step where a query reads memory. Here the query reads selected global entries together with its local window in one sparse attention operation.”
   The pink query sits at the right. Four entries on the strip light as the [selected global entries] and thin lines run from them to the query; a line from the whole ring joins them as [local window]; the lines merge into one bar as [one sparse attention operation].
6. “The first two layers use only the window. Later layers add the global branch.”
   A 40-cell ruler of layers slides in under the ring. Cells 0 and 1, [the first two layers], light amber only. Then the remaining cells [later layers] each gain an indigo half beside the amber one.
7. “Every layer keeps its own local window, even when several layers share their global memory.”
   Each cell of the ruler shows its [own local window]: its own small amber ring. Then layers 3 to 7 draw an indigo line up to one strip at layer 2 and read it: they [share their global memory] while each keeps its own ring.
8. “Our token now has two roles: nearby detail in the window, and a contribution to longer-lived memory.”
   Our token bead splits into [two roles]: an amber chip drops into slot 15 of the ring as [nearby detail], and an indigo chip joins an entry on the strip, which gets a tag [longer-lived memory]: kept at least 72 hours.
9. “Keep the window small. Next, we'll shrink the global memory without giving every layer its own copy.”
   The ring pulses and stays small: [keep the window small], 128. The indigo strip next to it glows and an inward squeeze arrow presses on it as the line says [shrink the global memory]. Last frame: one small amber ring beside one long indigo strip, with the arrow on the strip.

## 2. Squeeze the Global Memory

The global-memory strip, large across the stage. It starts as 40 stacked copies, one per layer; then a single strip shrinks three ways in turn: tokens pooled in pairs into fewer entries, each entry rounded to fewer bits, and the 40 copies merged into four sources. The final frame is one strip of entries with its 890-byte price tag and three lit tags: fewer entries, fewer bits, fewer copies.

0. “A long history gets expensive when every layer stores another copy. Watch three different kinds of shrinking.”
   A big indigo strip appears and [every layer stores another copy]: it stacks into 40 identical faded strips, one per layer, labelled 'imagined: one full copy per layer'. Then [three different kinds of shrinking] light in turn as three tags, one for each change coming.
1. “In the encoder, each completed pair of tokens becomes one memory entry, with learned weights choosing each channel's mixture.”
   One strip, big. Two token bars (A and B, four channels each) sit side by side in the [encoder]. As a [completed pair] they merge into one entry; above each channel a pair of [learned weights] appears (a share for A, the rest for B), and the entry shows the [mixture] channel by channel.
2. “An unfinished pair waits. Our token completes the pair, and only then can its compressed entry appear.”
   Token 142 arrives and sits in a half-filled slot: the [unfinished pair waits], and the strip shows no new entry. Then our token 143 [completes the pair], the two merge, and entry number 71 pops into the strip with a glow.
3. “The indexer, a small scorer that picks what to read, takes its key from this latent before rotation, which stamps in position. The main cache is rotated and quantized afterward.”
   The new entry (the latent) sits at the centre. A copy peels off upward as the indexer's key [before rotation]. The other copy goes through two steps: a small dial turns as it is [rotated] (a position stamp), then its values snap onto a coarse grid as it is [quantized] afterward.
4. “Main memory stores four-bit values, with one scale for each sixteen channels. The local window stays at eight-bit precision.”
   A row of 16 channel values appears as bars. Each snaps to the nearest of a few allowed levels as [four-bit values], and a bracket around all 16 carries a single [scale for each sixteen channels]. Beside it the amber ring is drawn bigger and sharper, [window stays at eight-bit].
5. “Sharing removes another kind of duplication: only four backbone layers produce the global caches that other layers read.”
   The 40-cell layer ruler under the strip. [only four backbone layers] light up: layers 2, 8, 14 and 20 become big indigo sources. Every other layer from 2 to 39 draws a thin line to the nearest source before it and [read]s it, so the 40 faded copies collapse into four.
6. “The decoder's global memory comes from the encoder's final hidden states. Here, one token makes one entry, with no pair pooling.”
   The ruler splits at layer 20: encoder (0 to 19) on the left, decoder (20 to 39) on the right. An arrow carries the [encoder's final hidden states] from layer 19 across to layer 20. There [one token makes one entry]: tokens line up one under each entry, [no pair pooling], against the pairs on the encoder side.
7. “Count the packed values and their scales, including the indexer's keys. An entry is three hundred fifty-six bytes; a token has two and a half. The global footprint comes to eight hundred ninety bytes per token.”
   A stack of bytes is built for one entry as you [count the packed values and their scales]: the main entry = 256 + 32 = 288; the indexer key = 64 + 4 = 68; together 356. Then the number of entries [per token] appears: 3 pair-entries at half a token each plus 1 = 2.5, and 2.5 x 356 slides to [eight hundred ninety bytes per token]. A second, 4x taller faded stack stands beside it for the earlier model.
8. “The reference code simulates quantization in place. Those packed byte counts describe the paper's storage format, not its allocated tensors.”
   Split screen. On the left a slot in the code: the rounded values are rounded as the code [simulates quantization in place], written back into a full-size slot, with the label 'same size'. On the right the 890-byte stack with its tag [packed byte counts] 'the paper's storage format'. A thin line says they are two different things.
9. “Our token's memory now occupies fewer entries, fewer bits in the paper's format, and fewer copies. Next, which entries should a query actually read?”
   Our token's entry sits in the strip. Three tags light in turn: [fewer entries], [fewer bits], [fewer copies]. Then a pink query bead appears at the right facing the strip with a question mark: [which entries should a query actually read]. Last frame: one short strip, three lit tags, the query with its question mark.

## 3. Search Once, Refine, Reuse

One row of positions (a small made-up toy of 27 visible positions, 120 to 146, in four blocks of eight) that a pink query searches. It is scored position by position, then grouped into blocks, the newest block is pinned, the survivors form a fixed pool, and three later layers each pick different entries inside that same pool. The layer ruler runs along the bottom and its cells light as each mode appears.

0. “A smaller memory can still be costly to search. Our next query needs a useful selection from the token's growing history.”
   The row of positions glows: 27 positions, 120 to 146, with our token at 143 marked. The pink query stands at 146. A scanning beam sweeps leftward across every position, [costly to search], and a counter ticks up to 27. Then a question mark: a [useful selection] of how few?
1. “A full layer creates the global memory and runs the indexer to choose entries for attention.”
   On the layer ruler, layer 20 lights as a blue FULL cell: the [full layer] writes the global row (its squares fill in) and [runs the indexer]: bars rise over each position (made-up scores) and the four tallest are lifted as the [choose entries for attention] picks.
2. “A reindexing layer keeps that memory, but asks its own question and chooses a fresh selection.”
   Layer 24 lights green on the ruler: a [reindexing layer] reads the same row, [keeps that memory] (the row stays), brings its own new pink query as it [asks its own question], and four different positions lift as its [fresh selection].
3. “A reuse layer keeps both the memory and the latest selection. Its attention query and local window are still its own.”
   Layer 25 lights pink on the ruler and simply inherits layer 24's four lit picks: it [keeps both the memory] and [the latest selection], with no beam sweeping. Its own small pink query and small amber window ring sit beside it: [attention query and local window] stay [its own].
4. “The decoder's first full layer also scores blocks of eight positions, using each block's highest score.”
   Back on layer 20, the [first full layer]: brackets group the row into [blocks of eight] positions. Over each block one bar rises to [each block's highest score]: 9.5, 0.15, 9.7, and 0.26 for the partly filled last block.
5. “In this toy, the reference implementation always keeps the newest reachable block, even when older blocks score higher.”
   The last block (144 to 151, only three positions filled, the rest hatched) is the [newest]. Its low bar is replaced by a big plus-infinity marker: the reference [always keeps] it, even though [older blocks score higher]. The block with 128-135 is the one that loses out and fades.
6. “The published configuration keeps up to sixteen thousand three hundred eighty-four candidate positions. Later indexers choose five hundred twelve entries within that pool.”
   The toy zooms out. The kept blocks of eight become a stack of 2,048 blocks of eight each, which multiply to [sixteen thousand three hundred eighty-four] positions: the pool. Inside the pool, [five hundred twelve] entries are picked and lit, a thin sliver of the whole.
7. “The pool stays fixed for this query, while later reindexing layers can choose different entries from it.”
   Back to the toy row: a bracket around the kept blocks makes the [pool stays fixed]. Three reindex layers (24, 28, 32) each light their own four picks inside it, so [different entries] show in three colours. A high-scoring position outside the pool (130) is struck out with a cross: masked.
8. “This bounds later searches in the paper's deployment design. The first search still scans the visible history; the reference code, at every indexer, scores everything before masking.”
   Two counters side by side. On the left the first search [scans the visible history]: the whole row, and it keeps growing with the context. On the right the later searches [bounds later searches] stay inside the pool and their counter stops. Under it a small code tag says the reference [scores everything before masking].
9. “Our token remains available through shared memory and reusable selections. What happens when a returning conversation has lost its local window?”
   The row stands with our token 143 lit inside the pool and the picks lit. Then at the right a small amber ring appears, [lost its local window]: its slots drop out one by one until it is empty with a question mark. Last frame: lit row, lit picks, one empty ring.

## 4. Replay Only the Recent Tail

The conversation tape, long and horizontal, 192 tokens of an example conversation. Above it the indigo global strip, below it the amber local memory. It starts with the local memory missing, then only the last 128 tokens of the cached part are replayed (rebuilding local memory, never touching the global strip), new tokens extend the tape, the decoder gets its own replay, and a small before/after bar shows the persistent size drop to about an eighth. The last frame is our token's path with its four stops.

0. “The conversation returns. Its global memory survives, but the encoder's short-lived local cache is missing.”
   The tape of 160 cached tokens slides in as the [conversation returns]. The strip above it stays solid indigo: [global memory survives] and says 'kept at least 72 hours'. The amber row below is dashed and empty, the [short-lived local cache is missing]: it lasts only minutes.
1. “Local dependencies spread backward across layers. Exactly rebuilding the encoder's twenty layers would mean replaying twenty windows of tokens, far more than one.”
   A cone from token 159 widens downward layer by layer: the [dependencies spread backward across layers], each layer reaching one more window back. A bracket labels [far more than] one window and shows a single window (128) next to the whole cone.
2. “Bounded replay makes a deliberate approximation: replay only the most recent one hundred twenty-eight tokens of the cached prefix.”
   On the tape of 160 cached tokens a bright bracket closes on the last stretch: the [most recent one hundred twenty-eight tokens] (32 to 159). Only that stretch lights; the older part stays dark. A badge says [deliberate approximation] 'approximate, on purpose'.
3. “Inside that replay, local attention cannot look behind the replay boundary. The missing dependencies stay missing.”
   A zoom on token 40, the first replayed stretch. Normally its window would reach back to token 0; a bar shows 0 to 40. With replay the bar is cut at a boundary line at 32 and only 32 to 40 stays: it [cannot look behind the replay boundary], and the cut-off part is marked [missing dependencies stay missing].
4. “Replayed prefix tokens rebuild only local memory. Their cached global entries are reused, without recomputing or overwriting them.”
   The 128 replayed tokens run through and the amber cells below them refill: only [local memory] is rebuilt. The indigo entries above them stay put with small lock marks, [cached global entries are reused], not recomputed and not overwritten.
5. “New suffix tokens then build both kinds of memory. Their states can depend on where the cache hit occurred.”
   The tape grows by 32 new tokens, 160 to 191: each [new suffix tokens] bead leaves both an amber cell and an indigo entry, [both kinds of memory]. A marker at 160 says where the cache hit, with a faint second marker at 96 showing the cache could have hit elsewhere and shifted the starting point.
6. “The decoder has its own replay: pass the prompt's final window of encoder outputs through the decoder layers.”
   A tall stack of 20 decoder layers rises at the right. The last 128 tokens of the prompt (64 to 191) send their [final window of encoder outputs] up the side of the stack, and the stack's amber cells fill: this is the decoder's [own replay] through the [decoder layers].
7. “This rebuilds the decoder's local memory for generation. The reconstructed states are approximate, not identical to a full forward pass.”
   The decoder's amber window ring fills ([rebuilds the decoder's local memory]) and a new token is generated from it. Beside it a fainter twin ring, the full forward pass, differs slightly in shade: [approximate, not identical]. A tag says it is used for decoding only, not saved.
8. “Together with global compression, dropping local caches from persistent storage brings the reported persistent footprint to roughly one eighth of the earlier model's.”
   Two tall bars: the earlier model's persistent cache (V4-Flash) as a full bar made of a lower local half and an upper global part. The [dropping local caches] part slides away, leaving about half; the [global compression] shrinks the rest to a quarter; the small bar left is [one eighth].
9. “Follow our token once more: build its cache, compress and share its global memory, reuse the search, then replay the recent tail when local state is missing.”
   Our token bead runs along one path with four stops lighting in turn: [build its cache], [compress and share] its global memory, [reuse the search], then [replay the recent tail]. Last frame: the whole path lit, the bead at the last stop, the four stop names big.
