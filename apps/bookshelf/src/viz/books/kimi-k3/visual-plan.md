# A Million Tokens Deep: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark stage, one big warm-amber object at a time, filling most of the screen. Few words, large type (names and numbers, never sentences). Something is always moving: slide, grow, split, fill. Every term gets a two-to-four-word gloss next to it the first time it appears. Made-up example values carry the words 'an example' on screen. Keep everything inside the stage with a margin; nothing hugs the right edge.

- **Token**: a small rounded square, one per token, always the same size (#f2e8cf)
- **State S**: a glowing amber disc with the letter S: the fixed-size memory that is carried forward (#c79100)
- **Global layer**: a wide slab with a full square of cells inside: it compares everything with everything (#7c6cf0)
- **Special diagonal path**: the diagonal cells of a tile, the slow special case (#ff7a1a)
- **Danger / overflow**: a number or bar that runs off the edge of its box, with a red outline (#e5484d)
- **Layer output chip**: a small rounded chip, one per layer output, with a tag of its layer number (#2bb3a3)
- **Expert**: a small circle in a big field; lit when used, grey when idle, red when overheated, dashed when starved (#6b7280)
- **GPU cache block**: a blue block on the upper shelf (#3b82f6)
- **CPU memory pool**: a grey-blue block on the lower shelf (#8b9bb4)
- **Sandbox**: a green box with a grid of memory pages inside (#4cb782)

## 1. Decay Without Overflow

One big square of comparison cells (row = a token, column = a token it could look at). It starts as the full everyone-with-everyone square, folds away into one amber state S riding a tape of tokens, then one 16-token tile of that square opens up: its decay curve gets a floor, its orange diagonal turns amber, and it is stamped across every tile. It ends as a stack of four layer slabs: three thin amber state strips and one full violet square.

0. “A million-token sequence is too long for every position to compare itself with every other position.”
   A big square grid fills the stage, with a row of tokens along its top and left edge. As the voice says [every position to compare itself with every other position], a line from each token sweeps across the grid and every cell lights up, until the whole square glows. A large label under it counts the cells.
1. “Kimi Delta Attention carries a recurrent state instead. Each token forgets some of it, writes new information, then reads the updated state.”
   The square folds away. Under a long tape of tokens an amber disc S [carries a recurrent state]: it slides to the next token. Then for one token, in this order: S [forgets some of it] (its old part shrinks and dims, tagged 'keep a fraction'), the token [writes new information] (a cream streak flows into S), and S [reads the updated state] (a small arrow leaves S as that token's output). The three tags light in that order.
2. “Across chunks the state remains recurrent, while every token inside one chunk can be computed in parallel.”
   The tape is cut into three chunks with boxes around them. [Across chunks] S is handed from one chunk to the next, one after another, like a baton. [Every token inside one chunk can be computed in parallel]: all the tokens of one chunk light at the same moment.
3. “But multiplying many retention factors can make the reciprocal rescaling explode beyond finite precision.”
   The decay tile multiplies retention factors: 0.1 × 0.1 × 0.1 = 0.001, and one divided by that is 1,000 ['reciprocal']. A bar on a log scale stands for that number inside a box, the range of BF16. [explode]: after 39 such steps the number is 10³⁹, the bar runs out of the box, and the stamp OVERFLOW lands on it. 1,000 itself is an ordinary number and stays white.
4. “Kimi K3 changes the gate: log-decay stops at negative five instead of falling without bound.”
   A big plot replaces the tile: log-decay g on the vertical axis. The old curve (negative Softplus) falls forever below the frame. As the voice says [changes the gate], an S-shaped curve takes its place and flattens onto a dashed floor. At [negative five] the floor is labelled in large type.
5. “Over a sixteen-token tile, that bound keeps the rescaling inside the BF16 dynamic range.”
   The 16 token cells of one tile light in a strip. Each is marked −5 at worst, and the total is added up on a number line: [sixteen-token tile] sums to a bar that stays inside (−80, 0). The reciprocal's bar stays inside a box labelled BF16. [dynamic range] is glossed beside the box.
6. “The orange diagonal special case disappears. Every causal tile becomes a dense Tensor Core multiplication.”
   The tile is a triangle of cells with its diagonal in orange. [The orange diagonal special case disappears]: the orange cells turn amber like all the others and a 'slow path' tag crosses out. Then [every causal tile becomes a dense Tensor Core multiplication]: the tile is stamped across a whole row of tiles, all amber, each pulsing once.
7. “Three delta-attention layers handle efficient sequence mixing, then one global layer reconnects distant content without restriction.”
   The tape rises and becomes a stack of layers. [Three delta-attention layers] stack up as three thin amber strips; [then one global layer] a wide violet slab with a full square inside lands on top. From its last cell an arc [reconnects distant content] back to the very first token. A tally beside the stack counts the whole network.
8. “Three of every four layers each carry a fixed-size state forward, and it favors recent tokens. The fourth compares every position with every other, so distant content stays reachable.”
   The four-layer stack fills the stage: three amber strips, one violet square. [Three of every four layers] light amber; their state S glows brightest near the newest tokens and fades toward the oldest ([favors recent tokens]). Then the violet slab lights: [compares every position with every other], its full square fills; and [distant content stays reachable]: an arc runs from the newest token back to the oldest. Last frame: the four slabs with two labels.

## 2. Every Layer Can Look Back

One tall column of layers, with the model's running total as a ribbon rising through it. The ribbon first merges everything into one stream, then breaks into one chip per layer that a query can pick from, and then those chips collapse into block summaries. It ends with the same retrieve, weight, combine picture drawn once for time and once for depth.

0. “A conventional residual stream carries one accumulated representation from layer to layer.”
   A tall column of layer bars (a sketch: 93 layers drawn as a column) fills the stage. A single thick ribbon enters at the bottom and rises through them. [One accumulated representation]: each layer drops a little of its color into the ribbon as it passes, so the ribbon is a blend.
1. “That makes depth behave like recurrence. Old detail survives only if every later merge preserves it.”
   The ribbon is followed up the column. A bright chip from layer 3 is [old detail]; at each layer it is blended with new colors and fades. [Depth behave like recurrence]: a small turned-sideways picture of a token tape with one state passing along sits beside the column, matching it. Near the top the layer-3 color is almost gone.
2. “Attention Residuals keep earlier layer outputs available as keys and values instead of flattening them into one stream.”
   The ribbon breaks apart: each layer's output stays as its own chip in a column next to the stack, each tagged with its layer number. [Earlier layer outputs available as keys and values]: every chip gets a key tag and a value tag. [Instead of flattening them into one stream]: the single ribbon is crossed out.
3. “A learned query at the next layer assigns a soft weight to each earlier representation, then mixes the useful ones.”
   At the next layer a small arrow labelled q appears ([a learned query]) and points at the chips. Each chip gets a thin bar, its weight: [a soft weight to each earlier representation] (an example: 0.50, 0.25, 0.15, 0.07, 0.03). Then [mixes the useful ones]: the chips flow into one new chip, heavy ones contributing most.
4. “Full attention over depth is affordable to compute, but keeping every layer output alive costs memory and pipeline traffic.”
   From the top layer, arcs reach back to every earlier chip: [full attention over depth is affordable to compute] gets a green check on the arcs. Then [keeping every layer output alive costs memory and pipeline traffic]: all 93 chips stay lit in a memory column that fills up and turns red, and arrows show chips being shipped between machine groups.
5. “Kimi K3 groups its layers into blocks. Inside a block, partial sums grow; across blocks, attention reads one summary per block.”
   The column is bracketed into blocks. [Groups its layers into blocks]: brackets close around consecutive layers. [Inside a block, partial sums grow]: in one block a running-total bar grows as each layer adds to it. [Across blocks, attention reads one summary per block]: each finished block collapses to a single chip, and the query's weights land only on those chips.
6. “Eight blocks, twelve layers each except a shorter last one, recover most of the benefit. The embedding stays an extra source.”
   The brackets settle on the final split of the 93 layers. [Eight blocks] light one after another: seven brackets of 12 layers, then [a shorter last one] holding 9. A tally adds up: 7 × 12 + 9 = 93. [Recover most of the benefit] gets a bar that is nearly full, not full. [The embedding stays an extra source]: a separate chip labelled embedding joins at the bottom of the chip column.
7. “The memory bill shrinks from every layer to every block. Each layer still reaches earlier history, but through block summaries that recover most of the benefit.”
   The 93 lit chips in the memory column [shrinks] to 9 chips, and the memory bar drops with them. The two bars sit side by side, each named. The query arrow from a late layer still reaches [earlier history, but through block summaries]. Beside them two bars: full residuals = all the benefit, block summaries = [most of the benefit], nearly full but not full.
8. “Kimi K3 moves information across depth the same way attention moves it across time: retrieve, weight, and combine.”
   A row of tokens appears beside the column, with arcs from the newest token back to earlier ones. The same three verbs sit between the two pictures and light in turn: [retrieve] (arcs go out), [weight] (arcs thicken and thin), [combine] (they merge into one chip). The depth column does exactly the same with its chips. Both are labelled: tokens look back, layers look back. Last frame: the two pictures side by side with the three verbs.

## 3. Sixteen Experts, No Stampede

One large field of 896 dots, the routed experts, as a 28 × 32 grid, with a token bar entering from the left. Sixteen dots light per token; the token bar halves in width before it fans out; the field zooms into a four-expert toy to show how load is balanced; and it ends as the full field, evenly warm, with the narrow bar steady.

0. “Kimi K3 owns eight hundred ninety-six routed experts, but each token wakes only sixteen of them.”
   A field of 896 grey dots fills the stage ([eight hundred ninety-six routed experts]; a 28 × 32 grid). A token arrives from the left and [each token wakes only sixteen of them]: 16 dots light amber and the rest stay grey.
1. “Routing the full model-width vector sixteen times would multiply communication and expert-weight traffic.”
   The token is a wide bar on the left. [The full model-width vector]: the bar is labelled with its width. [Sixteen times]: sixteen copies of that wide bar fly out to the sixteen lit dots, in thick streams. [Would multiply communication and expert-weight traffic]: a traffic meter climbs and turns red, with the sum shown.
2. “Latent mixture of experts compresses the routed path to width three thousand five hundred eighty-four before dispatch.”
   The token bar passes through a funnel marked down-projection. [Compresses the routed path to width three thousand five hundred eighty-four]: the bar comes out half as wide. [Before dispatch]: sixteen half-width copies now fly to the lit dots, and the traffic meter falls to half.
3. “Two shared experts keep a full-width path for common work, while the compact path handles specialization.”
   Beside the field two big blocks appear: [two shared experts], always lit, receiving the token at its full width on a separate full-width path ([a full-width path for common work]). The dots in the field keep receiving only half-width bars: [the compact path handles specialization].
4. “After the routed experts combine, root-mean-square normalization steadies their scale before projection back up.”
   The sixteen half-width answers [combine] into one bar whose height jumps around ragged. [Root-mean-square normalization steadies their scale]: a RMSNorm gate rescales that bar to an even height. [Before projection back up]: the bar then widens to the full 7,168 through an up-projection and joins the output of the shared experts.
5. “A smooth tanh cap also bounds both multiplicative branches, preventing large coordinates from exploding.”
   A plot: the input x on the horizontal axis. An old straight line climbs forever; [a smooth tanh cap] bends a new curve into a flat ceiling. [Bounds both multiplicative branches]: two small plots for the two branches, gate capped at 4 and up capped at 25, and the product box between them is bounded. [Preventing large coordinates from exploding]: a big input is cut off at the ceiling instead of running away.
6. “Stability is not enough. Ordinary routing can overheat popular experts and leave others idle.”
   The big field zooms into a small toy: 8 token dots on the left, 4 expert columns on the right, each token picking one. [Ordinary routing can overheat popular experts]: the first expert glows red with four tokens, the second three, [and leave others idle]: the third has one and the fourth faded and dashed with none. The loads are written under each expert.
7. “Quantile Balancing adjusts each expert’s next dispatch bias to the score margin that matches its target load.”
   Under each expert column the tokens' score margins stand as grey bars. [Adjusts each expert's next dispatch bias]: a dashed red line is placed on each column so that exactly 2 bars stay above it: [the score margin that matches its target load]. Tokens above a line stay, the others move, and the loads become 2, 2, 2, 2. A tag says it applies to the next step. A small caption below: at full scale the margins are counted in a histogram.
8. “The bias chooses where tokens go, but it never changes the mixture weights or the router’s learned gradients.”
   Two lanes run side by side for one token. The upper lane [the bias chooses where tokens go]: the score plus the bias picks the experts, and the bias is drawn in there. The lower lane [it never changes the mixture weights or the router's learned gradients]: the weights come from the score alone, with a padlock where the bias would have entered and the gradient arrow passing straight through.
9. “Extreme sparsity works when the narrow path stays numerically calm and the expert field shares the traffic.”
   The toy flies back into the full field of 896 dots. [The narrow path stays numerically calm]: the half-width token bar runs steady on the left. [The expert field shares the traffic]: dots across the whole field glow evenly warm as tokens keep arriving, none red and none dashed. Last frame: the field with one line of four tags.

## 4. Keep the Agent's World Alive

One long tape: the agent's trajectory, growing toward a million tokens. Its caches sit under it on two shelves (GPU above, CPU memory below) and the sandbox it works in hangs beneath its end. The camera follows the tape, then zooms into its first 6,144 tokens to show where a resume can start, and pulls back at the end to show the whole tape and sandbox kept alive.

0. “An agentic reinforcement-learning trajectory can grow toward one million tokens, with tool results and environment state attached.”
   A tape of token squares grows from the left toward the right edge, [can grow toward one million tokens], with a counter running up to 1M. Colored segments along it are the agent's steps, tagged tool result. Under its end a green sandbox box appears: [tool results and environment state attached].
1. “Partial rollouts stop unfinished trajectories between iterations, so replaying a lost prefix would be painfully expensive.”
   Several tapes run in parallel. A vertical line marks the end of an iteration: tapes that finished get a check, [stop unfinished trajectories between iterations]: the others stop at the line and go dashed. Then the next iteration starts: a ghost of one whole tape replays from token 0 with a big clock, [replaying a lost prefix would be painfully expensive], red.
2. “Active decoding blocks stay on the graphics processor. Reusable idle prefixes write back to an external pool in ordinary memory.”
   Under the tape two shelves appear: an upper one labelled GPU, a lower one CPU memory. The newest blocks of the tape sit on the GPU shelf: [active decoding blocks stay on the graphics processor]. Older idle blocks slide down to the lower shelf: [reusable idle prefixes write back to an external pool in ordinary memory]. Before the next use they slide back up.
3. “The recurrent delta state moves with its matching global-attention cache blocks, keeping both halves of the hybrid prefix aligned.”
   Next to each cached block on the shelves an amber S disc appears. As the block slides down, [the recurrent delta state moves with its matching global-attention cache blocks]: the disc slides down with it, joined by a clasp, and they come back up together. [keeping both halves of the hybrid prefix aligned]: the clasp lights.
4. “As contexts grow, a scheduler watches queued work and cache pressure, then lowers concurrency before the system overloads.”
   The tape lengthens, [as contexts grow], and a cache gauge on the GPU shelf climbs toward red. Three dials sit beside it: [watches queued work and cache pressure]: active requests, queued requests and cache use. Above them a row of parallel lanes (a sketch) narrows lane by lane, [lowers concurrency before the system overloads], as the gauge rises.
5. “The environment must persist too. AgentENV runs each task in an isolated micro virtual machine and checkpoints only dirtied pages.”
   The camera drops to the sandbox, which grows to fill the stage: a box holding a grid of memory pages. [The environment must persist too]: it is the agent's own little computer. [AgentENV runs each task in an isolated micro virtual machine]: the box is labelled one task, one microVM. [Checkpoints only dirtied pages]: the pages that changed since the last checkpoint flash and are copied out; the rest are skipped.
6. “Checkpoint takes as little as one hundred thirty-three milliseconds; resume takes forty-nine milliseconds.”
   Two stopwatches sit beside the sandbox on one common time scale. [Checkpoint takes as little as one hundred thirty-three milliseconds]: the first fills its bar to 133 ms. [Resume takes forty-nine milliseconds]: the second fills to 49 ms, about a third as long. Each is tagged best case.
7. “Pause frees resources while inference runs. Fork makes a judging branch without changing the original. Snapshot provides recovery.”
   A timeline of the sandbox's life runs along the bottom, mostly shaded grey: waiting. [Pause frees resources while inference runs]: the sandbox greys out and reads 0 memory, 0 CPU. [Fork makes a judging branch without changing the original]: a copy splits off to a judge icon while the original box keeps running. [Snapshot provides recovery]: small snapshots drop along the timeline and one is used to rewind after an error.
8. “A hit needs both caches at one boundary. Checkpoints are sparse, so it falls back to the longest boundary that has both, and later tokens are prefilled again.”
   The camera zooms into the first 6,144 tokens of the tape: one wide block cut into twelve hash blocks of 512 tokens, with the sum written on it. Each hash boundary has two markers: a blue MLA block below, and a KDA checkpoint dot above. [A hit needs both caches at one boundary]: only where both are present does a boundary light. [Checkpoints are sparse]: most boundaries show an open circle, only a few gray dots. [Falls back to the longest boundary that has both]: a pointer starts at the end of the matched part of a made-up request (3,300 tokens), hops left over boundaries with no dot, and lands on the last one with both. [Later tokens are prefilled again]: the stretch right of the landing point is marked for recomputation.
9. “At token two thousand five hundred sixty, both caches restore together, and prefill resumes with no recompute before that point.”
   The zoom stays on the same block, now with the paper's real request: its first 2,800 tokens match. [At token two thousand five hundred sixty]: an orange dot lights on the boundary 5 × 512 = 2,560. [Both caches restore together]: the five blue blocks are reused, and the checkpoint S copies into the new request's own state at the same moment. [Prefill resumes with no recompute before that point]: every token before 2,560 is greyed and crossed out as skipped, and an arrow starts at 2,560 and moves right, processing from there.
10. “Across tokens, layers, and agent time, Kimi K3 keeps the right state alive instead of rebuilding the past.”
   The stage gathers the chapter: the GPU and CPU shelves with their cache blocks and state discs, the hit point at 2,560. Three tags light up in turn: [tokens], [layers], [agent time]. A ghost bar 'replay from token 0' comes back only to be struck out [rebuilding].
