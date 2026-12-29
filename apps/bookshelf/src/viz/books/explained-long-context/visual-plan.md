# Long Context: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark background, big and calm. One large object fills most of the stage in each chapter. Numbers are large and sit right next to the thing they measure. At most three short labels on screen at once. Nothing tiny: no axis ticks, no footnotes on the stage. Motion is slow and always follows the spoken word. The last frame of every chapter is one clean picture with the rest faded out.

- **Clock hand**: A thick rounded line from the centre of a thin circular dial. One dial per pair of numbers in a head. Fast hands sit on the left, slow hands on the right. (#1f6fb2)
- **Query marker**: A solid orange hand or dot, with the letter Q beside it (#f2a33a)
- **Key marker**: A thinner teal hand or dot, with the letter K beside it (#2fb5a5)
- **Sink token**: A gold block at the very left end of a row of token blocks, always the first block (#e8c547)
- **Danger**: Anything the model never saw, or that was thrown away: red fill, red number (#e05a4f)

## 1. Positions as Rotations

Four big clock dials in a row, fast to slow, each with an orange query hand and a thinner teal key hand. They start as a row of six word chips, then turn as the tokens slide along. In the last third the dials slide away and the same computation becomes one curve: score against the gap between two tokens.

0. “Attention by itself is order-blind: shuffle the tokens and the scores would not change. Long context starts with the question of how a model even knows where a token is.”
   Six word chips sit in a row: I, saw, a, red, fox, run. The chips [shuffle] into a new order and a score readout under them stays the same number. Then a big question mark rises over each chip: [where] is each token?
1. “The modern answer is rotary position embedding. Split the head into pairs of dimensions, and treat each pair as a tiny clock hand. Moving one token later in the sequence rotates every hand — each at its own fixed speed.”
   The chips fade to six numbered slots 0 to 5. A single head appears as a bar of numbers and [Split the head into pairs]; each pair becomes one small circular dial with a clock hand. The first four dials line up in a row. When the line says [moving one token later], an arrow steps one slot to the right and all four hands [rotates] at once, each by its own fixed amount.
2. “Here are four hands, from fast to slow: one full radian per token down to about three hundredths. Watch them turn as the token slides from position zero to position five.”
   The four dials get their speed labels, [from fast to slow]: the left hand is marked 1, the next 0.32, then 0.1, and the right-most 0.03. A token marker slides along the slot strip from [position zero to position five] and every query hand turns with it. The fast hand swings far, the slow hand barely moves.
3. “Now score a query at position five against a key at position two — the actual dot product of the rotated vectors. It comes out at zero point three nine.”
   A teal key marker appears at slot two while the orange query stays at slot five. Both sets of hands are drawn on every dial. A big score box slides in under the dials: when the line says [dot product], the two hands on each dial are compared and the box fills in [zero point three nine].
4. “Here is the trick. Slide both tokens fifteen steps later — positions twenty and seventeen. Every hand turns, and the score comes out at zero point three nine again. Exactly. The rotations cancel down to the gap between the tokens.”
   Both markers slide [fifteen steps later] along the strip: query to 20, key to 17. Every hand on every dial turns a long way, but the gap between the orange and teal hands on each dial stays the same, and it is drawn in as a small wedge. The score box stays at [zero point three nine again]. A short equation fades in: the rotations [cancel] down to the gap.
5. “Push them to eighty and seventy seven — same number a third time. Position is gone from the score; only the offset survives. That is the algebra on screen.”
   The markers [Push them] on to 80 and 77. The dials spin again, the wedge between the hands stays the same size, and the score box shows 0.39 as the [same number a third time]. Three small ticks stack up beside it: 5 and 2, 20 and 17, 80 and 77, all with the same 0.39. A bracket marks the gap of 3 as the only thing that [survives].
6. “So sweep the offset itself. Identical tokens score one when they sit together, point eight seven one step apart, point three nine at four steps, and nearly nothing at sixteen.”
   The dials slide off to the left and the same computation is drawn as one big blue curve: gap on the bottom, score up the side. A dot runs along it. At the line's [together] the dot sits at 1; at [one step apart] it reads 0.87; at [four steps] 0.39; at [sixteen] it is flat near zero, 0.06.
7. “The fast hands make nearby positions sharply distinguishable; the slow hands keep a faint sense of distance alive across dozens of tokens. Rotary models carry a fingerprint like this, set by their base.”
   On the curve, the steep first part, the [fast hands], glows blue with the label neighbors. The long flat tail, the [slow hands], glows paler with the label faint far-away sense of distance, over dozens of tokens. At the end a stamp lands on the curve: the [fingerprint] of this example head.
8. “Notice what the design promises: the score depends only on relative offset, so in principle any context length should work. The next chapter is about why that promise breaks in practice.”
   The curve flattens into a single long horizontal ruler that runs off both sides of the screen: the score depends only on the gap, so [any context length] looks fine. At the right end the ruler begins to crack and a red question mark appears at the break, [why that promise breaks]. All else fades.

## 2. Stretching the Ruler

One huge clock dial: the slowest hand of a bigger example head. A green wedge shows the arc it swept in training. The hand is pushed past it, then pulled back by two different tricks, and a pair of bars shows what each trick costs.

0. “A rotary model trained on sixty four tokens has a secret limit. Its slowest clock hand — the one that measures long distances — only ever swept this small arc during training.”
   Eight small dials shrink into a row at the top; the [slowest] one swells to fill the stage. The hand sweeps from 0 to position 64 and leaves a green wedge behind it: the [small arc] it ever swept in training. The wedge is labelled with its size.
1. “Now hand it a two hundred fifty six token document. The slow hand swings to about four and a half radians, an angle it never saw. Every weight downstream reads an unfamiliar value.”
   A counter runs from 64 up to [two hundred fifty six] and the slow hand follows it far past the green wedge. The part of the dial beyond the wedge turns red, and the hand turns red as it leaves the green. The number [about four and a half radians] sits beside the hand with its sum. A red tag says it was never seen.
2. “Meanwhile the fastest hand has wrapped around more than forty times, and about ten times in training. What breaks is the slow hand, which never completes a turn.”
   A second, smaller dial for the [fastest hand] appears beside the big one and spins fast: a counter reads 40 turns at 256 tokens, and a second counter reads 10 turns in the 64-token training run, both in green: familiar. The big slow dial stays red at its unseen angle, and a bracket shows it [never completes a turn]. The red slow dial is the one that glows.
3. “The first fix is position interpolation: divide every position by four before rotating. The slow hand lands back inside its trained arc — same document, familiar angles.”
   A big label appears over the position counter: [divide every position by four]. 256 becomes 64. The slow hand slides back and its tip [lands back inside its trained arc] at 1.14 radians. The red turns green. The label reads position interpolation.
4. “But squeezing the ruler costs resolution. The score contrast between a token and its neighbor falls from zero point zero nine to zero point zero zero six, about fifteen times weaker. Adjacent tokens blur.”
   The dial shrinks to a corner. Two big bars take over the stage: a tall blue bar for the contrast between neighbors, [zero point zero nine], and next to it a thin orange bar [zero point zero zero six], drawn truly to scale. A bracket between them reads about 15 times weaker. As the line says [adjacent tokens blur], two neighbor dots on a strip merge into one smear.
5. “The second fix is smarter: change the rotation base from one hundred to about four hundred ninety. That slows the slow hands into range, not the fastest. The neighbor contrast survives at zero point zero seven.”
   The big dial returns. Its rate is relabelled by [change the rotation base]: 100 becomes about 490 and the hands slow down, the fastest not at all, the slow one a lot. The slow hand at position 256 lands back on the edge of the green wedge. A third bar joins the other two: [zero point zero seven]. 'NTK-aware' is written beside it as the name of this trick.
6. “Stretched Llama models lost a little on standard benchmarks inside the old 2048 tokens. A very short finetune on longer data adapts them.”
   The three bars shrink into the corner. A short strip of 2048 tokens appears under the big dial, labelled [the old 2048 tokens], with a slightly lower mark beside it: a little worse. Then a thin strip marked [very short finetune] extends it to a longer strip, longer data, and the mark comes back up. No numbers beyond the 2048.
7. “So the ruler can be stretched — by squeezing positions or by retuning the clock speeds — and each stretch trades precision for reach. Next: a stranger thing models do with their first few tokens.”
   The big dial turns once more into the closing image: the slow hand rests inside its green wedge, and next to it two small labels sit on the dial rim: [squeezing positions] and [retuning the clock speeds]. A short scale reads precision for a lot of reach. Everything else fades.

## 3. Attention Sinks

One long row of token blocks, the same row for the whole chapter: the model's past, with a gold sink block at the left end. Bars over the blocks show how much attention each gets. The row first shows a pattern with a big gold bar on the left, then a softmax budget bar underneath, then loses its first block and the freed attention sprays over the rest, and finally keeps four pinned blocks while the rest slide.

0. “Stare at the attention maps of a trained transformer and a strange pattern shows up: in most of the deeper layers, a huge share of attention lands on the very first tokens — whatever those tokens are.”
   A row of token blocks appears with [attention] bars above them. In the deeper layers a stack of tall gold bars rises over the [very first tokens], whatever the words are: the first blocks show different words and the tall bars stay. The row is labelled with a layer number that steps from shallow to deep.
1. “The streaming attention papers measured it layer by layer; this replot is a schematic of that reported shape. The first tokens act as a sink.”
   A stamp reads schematic: redrawn shape, not data. The bars for the first blocks [layer by layer] step across eight layers: low in the first two, tall for the rest. A gold halo grows around the first blocks and the label [sink] lands on them.
2. “Why would a model do that? Because softmax is a budget: the weights must sum to one. When no token deserves attention, the mass still has to go somewhere — so training parks it on a token that is always there.”
   Below the row a single wide bar appears: the [budget], labelled 1. Every block's attention bar is poured into it and it always fills to exactly the same width. When the line says [no token deserves attention] the content bars shrink to almost nothing and the bar still stays full: the extra fills the gold [token that is always there].
3. “Here is the toy version: forty tokens with weak, noisy scores, and one learned sink logit at the front. Softmax hands the sink forty three percent of the entire budget.”
   The row becomes a toy of forty blocks, with small noisy bars and a very tall gold bar at the front. The budget bar below splits: the [sink] takes [forty three percent] in gold and the other thirty nine blocks share the rest in blue.
4. “Now stream. A sliding window keeps the newest tokens and drops the oldest — and the very first thing it drops is the sink. Watch the freed mass spray across thirty nine tokens that never deserved it.”
   A window frame slides along the row and the first block, the gold sink, [drops] off the left edge and turns red. The 43% it held is freed and begins to [spray] into the other thirty nine blocks: every blue bar grows by the same factor at once. The budget bar is now all blue and labelled 39 tokens now share all of it.
5. “Measure the damage on this toy's layer output. Renormalizing without the sink swings the output vector by more than ninety nine percent of its own length. The next layer would read a very different vector.”
   The row steps back. A big arrow appears: the layer's output vector with the sink, in grey. A red arrow, the output without the sink, starts on the grey one and [swings] away. A dashed bar between the tips is almost as long as the grey arrow itself: ninety nine percent of its own length.
6. “The fix costs four slots: pin the first few tokens in the cache forever, and slide the window over everything else. The sink keeps absorbing its share, and the output barely moves.”
   The row returns. The first [four] blocks turn gold and get a pin icon; a small label says the cache holds the past tokens' stored keys and values. A window frame slides over the rest. The grey and red output arrows now sit close together, as the output [barely moves]. The label shows the real setting: 4 pinned + 1020 recent.
7. “Attention sinks are a warning label for anyone who edits a cache: some entries matter not for what they say, but for the mass they quietly absorb. Next, what actually happens to retrieval as documents get deep.”
   Everything fades to one gold block with a sticky warning label on it, [matter not for what they say]. A small pile of attention [mass] sits on top of the block. Nothing else. The block is the same one that was pinned.

## 4. Context Rot

One long document strip of a hundred token cells, with a needle marker that slides from the first cell to the last. Under it, the bump pattern is drawn as two soft hills at the ends, and a big U-shaped curve is traced as the needle moves.

0. “A long context window is a promise: put a fact anywhere in here and I will find it. The classic way to audit that promise is a needle test — hide one fact in a document and ask for it back.”
   A long page of text lines, drawn as a strip. A gold needle is placed in one line to [hide one fact]. A question box above it asks for the fact back, with a check mark when the model gets it. A big heading says a promise: put a fact anywhere.
1. “Here is a hundred-token toy of that game. We give it the bias that long-context papers report: retrieval scores get a bump near the start of the document and another near the end, with noisy distractors everywhere.”
   The page becomes a hundred small cells in a strip. Two soft hills rise under the strip: a [bump near the start] and [another near the end], both fading toward the middle. Many grey distractor cells have noisy random bars. The needle cell is gold.
2. “Now run it properly: five hundred trials at every depth, sliding the needle from the first token to the last, counting how often the needle outscores all ninety nine distractors.”
   The needle moves from the first cell to the last, [sliding the needle] along the strip. At each stop a small counter ticks to 500 trials and a bar fills with how often the needle beats all ninety nine others. The counter reads 500 trials at every depth. A trail of dots starts building under the strip.
3. “Out comes a U, because we put those two bumps in. Papers report a U in real models too. In our toy, recall is ninety eight percent at the very start, seventy six a tenth of the way in, thirty one in the middle.”
   The dots join into a big blue [U]. The heading says that these are the toy's numbers, not a real model's, and a smaller line under it that [Papers report] a U in real models. Three dots light up with big numbers in order: the start [ninety eight percent], a tenth of the way in [seventy six], the bottom of the middle [thirty one].
4. “Then the end recovers to ninety six, on the recency bump. Inside its window there is no wall. Context rots in the middle, where neither bias helps.”
   The right arm of the U climbs to [ninety six] at the last cell. The bottom of the U is shaded as it [rots], and a bracket under the whole U reads inside the window. Outside the right edge a small red cliff is drawn where the trained window ends, labelled past it: a wall.
5. “A big window is not equal memory: where a fact sits can change how well a model uses it. Putting the best retrieved documents first is one suggested fix.”
   The U-curve fills the stage. A stack of three document cards beside it is rearranged, [Putting the best retrieved documents first] by sending the best card to the front, the left high end of the U. The label reads one suggested fix.
6. “If you want this game run as a real evaluation harness — with confidence intervals and regressions over time — the durable evals book on this shelf does exactly that. Here, one question remains: what does all this context cost?”
   The U-curve shrinks and slides to the left. In its place a big coin stack grows, with a question mark above it: [what does all this context cost?]. A small tag on the left says a longer, real version of this game is the durable evals book on this shelf.

## 5. The Bill

One large right triangle: every token (down the side) looking at every earlier token (across). Its left edge is the cache, one slab of 192 KiB per token. The triangle grows from 8,192 tokens to 1M: the edge gets 128 times longer, the area 16,384 times bigger. Then a read-sweep runs the length of the edge for every new token, and finally the triangle is cut into a band (window) or has its edge thinned to an eighth (hybrid).

0. “Time to pay for all of it. Take the same reference model as before — forty eight layers, a hundred ninety two kibibytes of cache per token — and slide the context from eight thousand tokens to a million.”
   A small triangle appears with its left edge made of thin slabs, one per token. A tag on a slab reads [a hundred ninety two kibibytes]. The sum is written beside it. A slider under it runs from [eight thousand tokens] to a million, and the triangle starts to grow with it.
1. “The cache is a straight tax: 1.5 GiB at eight thousand tokens, 24 GiB at a hundred twenty eight thousand, 192 GiB at a million. It fits on one accelerator with 288 gigabytes, and leaves 82 for the model itself.”
   The left edge of the triangle becomes a straight growing bar as the slider moves: [1.5 GiB] at 8k, [24 GiB] at 128k, [192 GiB] at 1M, with a dot for each. At the end a second bar appears next to it, the memory of [one accelerator], the AMD MI355X, with its [288 gigabytes], taller than the cache bar: the cache fits, with [82] gigabytes left for the model itself. Both bars are in gigabytes, the cache converted: 192 GiB = 206 GB.
2. “Memory is the gentle part. Reading a prompt, every token attends to every earlier token, so the attention work grows with the square of the length.”
   The camera moves from the edge to the whole triangle. It fills cell by cell from top to bottom: each new token [attends to every earlier token], one full row of cells per token. The row labelled with the area shows work growing like the square of the length. The tag n² is written inside the triangle.
3. “Grow the context one hundred twenty eight times and the attention bill grows sixteen thousand three hundred eighty four times. That is the quadratic curve, and it is why million-token prompts are measured in minutes and dollars.”
   The slider runs from 8k to 1M while the triangle grows: its edge gets [one hundred twenty eight times] longer and a counter beside the area spins up to [sixteen thousand three hundred eighty four times]. A small tag on the triangle says million-token prompts cost minutes and dollars.
4. “Generation pays per token: each one streams the whole cache. At a million that is 192 GiB. This accelerator's memory peaks at 8 terabytes a second, so you top out near thirty nine tokens a second.”
   A bright sweep runs along the full edge of the triangle every time a new token is generated: [192 GiB] per token. The chip is the same one as before, the AMD MI355X, now with its [8 terabytes a second], and it pushes that through, as each token [streams the whole cache]. A big counter reads [thirty nine] tokens per second, at best: only the cache is counted.
5. “A sliding window flattens the line. Keep the sinks and the model stays stable, but it cannot extend the context: what it dropped stays out of reach.”
   A band is cut out of the triangle along the bottom: a [sliding window] of fixed width. The cache edge stops growing and the bar goes flat at 1.5 GiB. The part of the triangle left of the band is [dropped]: it is drawn pale with red hatching and cannot be reached.
6. “And the hybrid from the previous book divides that line by eight: twenty four gibibytes at a million tokens instead of one hundred ninety two. Full recall where it counts, a fixed state everywhere else.”
   The window band fades and the full triangle returns. Its cache edge is thinned: the hybrid [divides that line by eight], the rest drawn as a small fixed-size box that does not grow. The bar drops to [twenty four gibibytes] at a million tokens, beside the old [one hundred ninety two] ghost bar. The two lines run side by side.
7. “That is the story: a stretched ruler, sinks you keep, a middle that rots, a bill that outgrows the window. Hybrids are one way out, as in the book on hybrid attention.”
   Everything fades except four small icons in a row, one per piece of the story: a [stretched ruler], a gold block for [sinks you keep], a shaded [middle that rots], and a cache bar for the [bill that outgrows the window]. Under them two roads fork: one marked hybrid, the other marked dense, raise the base.
