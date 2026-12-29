# The Loop That Went Deep: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark background, very few things at a time, big shapes and big type. Every chapter keeps one large object centre stage and changes it; any text is a name, a number or a few words, at least as big as a chapter title's second line. Anything computed by the book itself is tagged 'toy, computed' and anything taken from the paper is tagged 'reported by the paper'. Nothing sits still for long: something always moves with the voice.

- **The signal**: a warm orange dot that travels through the blocks, leaving a thin trail (orange)
- **Block 1, 2, 3**: three rounded rectangles stacked bottom to top; whenever a block returns it keeps its colour, so the same colour means the same weights (teal, blue, green)
- **Shared weights box**: one heavy-outlined rounded box labelled 'shared W', the place where all arrows land (orange outline)
- **Gradient arrow**: a plain arrow with an arrowhead; aligned arrows are solid green, random-control arrows are dashed grey (green and grey)
- **Shock**: a small red dot dropped onto a block's weights (red)
- **Old rule / DeepLoop rule**: the fourth-root curve and numbers are red; the square-root curve and numbers are teal; the baseline in the results is grey (red, teal, grey)

## 1. Around the Block

One tall tower of twelve layers, each its own hue, fills the middle of the stage. It first shows depth costing weights (twelve slabs), then folds down into a compact stack of three blocks with a return arrow that the signal circles four times, then unrolls into a row of twelve blocks whose three colours repeat. The last frame is that three-block loop alone and large with a crack through it and the book's question under it.

0. “A transformer gets its power from depth. Token representations flow up a residual stream, and every layer adds its own small refinement.”
   A tall tower of twelve layers, each a different hue, fills the stage. An orange dot at the base [flow up] rises through the tower, trailing a thin line. As [residual stream] is said the trail is labelled. At every layer the dot passes, a small tick [adds its own small refinement] to the trail, so the ticks pile up on the way to the top.
1. “But every one of those layers is its own set of weights. Twelve layers means twelve blocks of parameters. Depth is paid for in memory.”
   Beside each layer a slab in that layer's hue slides out, [its own set of weights], one slab per layer. A bracket closes round all twelve slabs when [twelve blocks of parameters] is said, and a memory bar under the tower fills to full as [paid for in memory] is said.
2. “A looped transformer makes a thrifty bet. Keep only a compact stack of blocks, and run the signal through that same stack again and again.”
   The slabs fall away except three, and the tower folds [a compact stack] down to three blocks in the middle of the stage (teal, blue, green). The orange dot rises through the stack and a dashed return arrow bends from the top back to the bottom, so the dot goes round [again and again], twice.
3. “Three physical blocks, visited four times. The computation is twelve layers deep, but it owns only a quarter of the parameters.”
   A lap counter beside the loop ticks 1, 2, 3, 4 as the dot makes [visited four times] laps. A row of twelve small cells under the loop fills in the block colours in turn as [twelve layers deep] is said. Then the old twelve-slab bar and a short three-slab bar appear side by side, the short one marked as [a quarter] of the long one.
4. “Unroll it in time and it looks like an ordinary deep network, except the same colors keep coming back. The same weights, visited again and again.”
   The loop, [Unroll it in time]: the return arrow straightens and the three blocks lay out as a row of twelve along the stage, the colours teal, blue, green repeating four times. As [the same colors keep coming back] is said, blocks of the same colour get joined by thin curved lines.
5. “And the loop genuinely computes. Here is a tiny weight-tied block applied eight times: the hidden state keeps moving, each visit refining the last one.”
   The row of twelve slides to the top of the stage. Below it a large plane opens with a dot for the [hidden state], the signal's current numbers, at its start point h₀. Each time [applied eight times] counts one, the dot jumps to a new place along a path, the new segment drawn, the current dot ringed, and a counter reads 'visit 3 of 8' and so on. The dot never stalls: it [keeps moving], [each visit refining the last one].
6. “The depth the signal experiences is the unrolled depth. This paper calls it N: physical blocks times the number of loops.”
   The plane fades and the row of twelve returns to the middle. A brace spans all twelve and is labelled [unrolled depth]; then three blocks and four laps in it light up one after the other as [physical blocks times the number of loops] is said, and the formula forms below.
7. “That one change, revisiting parameters, quietly breaks the rules deep networks are trained by. Gradients stop behaving like they do in a standard stack.”
   The three-block loop returns to the middle. A stream of arrows [revisiting parameters] from all four laps runs down into the same three blocks. A card beside it reads the usual assumption, with a crack opening across it as [breaks the rules] is said, and small arrows labelled [Gradients] point back out of the blocks, doubled up, as [stop behaving like they do in a standard stack].
8. “This book is about exactly what breaks when depth loops back on itself, and the one line fix that repairs it.”
   Everything clears except the three-block loop, now large in the middle with a crack through it [what breaks]. A small bright mark appears on the crack as [one line fix] is said. Last frame: the cracked loop with the book's question beneath it.

## 2. Gradients That Compound

One block drawn large as a 'shared W' box. Eight gradient arrows, one per visit, land in it, then lift out and lay head to tail as a chain whose end-to-end length is the update. The chain is shown for random directions (short, zig-zag) and for the toy loop's directions (long, leaning), ending on the formula that bounds how far the output moves.

0. “Train a standard network and each layer owns its gradient. Train a loop and something new happens: every visit sends a gradient back to the same shared weights.”
   Opens on the cracked loop from the last frame, which narrows to one block labelled 'shared W' in the middle of the stage. At the left a small ordinary stack: each layer has its own box and one arrow into it, [each layer owns its gradient]. At the right the looped block: arrows from every lap [every visit] run back into the [same shared weights] box.
1. “The update to the block is the sum of all its visits. Eight visits, eight contributions, one parameter box.”
   The standard stack fades. Eight small arrows labelled g₁ to g₈ drop into the shared box one by one as [eight visits] is counted, and the label in the box counts 'Σ of 1 visit', 'Σ of 2 visits' up to 'Σ of 8 visits' as [eight contributions] is said. The box is ringed at [one parameter box].
2. “So the key question is geometric. Do those eight contributions point in the same direction, or in random ones?”
   The eight arrows lift out of the box and fan from one common point. On the left they bunch tightly, pointing the [same direction]; on the right they scatter [in random ones]. A question mark sits between the two fans.
3. “If visits were uncorrelated, the contributions would partly cancel, and the summed update would only grow like the square root of the visit count.”
   The scattered arrows lay themselves head to tail. The chain zig-zags and ends near where it started, and a ruler under it grows only to a short length, [grow like the square root of the visit count]. A tag reads the length. Where the arrows [partly cancel], the zig-zag folds back.
4. “But they are not uncorrelated. On our toy loop, computed exactly, the visits keep an average pairwise cosine around one half. They lean the same way.”
   A dial of cosine from 0 to 1 appears; its needle swings to [around one half] while [average pairwise cosine] is said, stopping at 0.53. The toy's eight arrows fan out and visibly [lean the same way], all in the upper right.
5. “Lay them head to tail and there is barely any cancellation. The shared update ends up more than double the size of the random-direction baseline.”
   The toy's eight arrows swing round and lay [head to tail] into a long chain that bends slightly. The random chain from before sits beside it, dashed, at the same scale. A ruler under each reads its length: 6.1 and 2.8, and a bracket joins them as [more than double] with '× 2.2'.
6. “The paper compresses this into one number, the visit-alignment coefficient. Zero means perfect cancellation. A value near the loop count means the visits compound.”
   A scale bar from 0 to R = 8 appears under the chains. [Zero] is marked 'perfect cancellation' at the left end and 'near the loop count' at the right end [the visits compound]. A marker named κ sits low for the random chain and high for the toy chain, and the whole bar is titled with the [visit-alignment coefficient].
7. “And it controls stability directly. To first order, the shift in the whole network output is bounded by depth, times alignment, times the squared update-to-residual ratio.”
   The chains slide aside. A large formula builds word by word: ‖ΔF‖ ≲ M · κ · (β/α)². As [depth] is said M lights up, as [alignment] κ lights up, and as [squared update-to-residual ratio] (β/α)² lights up. Each factor gets a two-word gloss beside it.
8. “Keep that product bounded and the first-order shift stays bounded. The paper never measured real alignment, so this is a worst case. The fix lives in that ratio.”
   The three factors slide together into one box: 'M · κ · (β/α)² = O(1)', and a green tick says the first-order shift stays [bounded]. As [never measured real alignment] is said, κ gets a hatched fill and a tag 'never measured in a real model'. As [worst case] is said a dashed stamp lands. As [the fix lives in that ratio] is said the (β/α)² factor is circled. Last frame: the box with κ hatched and (β/α)² circled.

## 3. From Fourth Root to Square Root

One long residual lane crosses the stage with blocks on it and a needle at its right end that reads how far the output has moved. First the lane is an ordinary network where every block is different and the needle stays bounded; then it folds into a loop of shared blocks where the same shock is dropped again and again; then the needle's readings become a curve over loop count, first the fourth-root rule (red, rising) and then the square-root rule (teal, flat), and finally a grid of training runs for each exponent.

0. “Deep post-layer-norm transformers hit this wall once before. Deep Norm fixed them by scaling the residual up and the update down, both by the fourth root of depth.”
   A long residual lane crosses the stage, with a row of differently coloured blocks sitting on it. Above the lane, [Deep Norm] appears as two knobs: a thick arrow on the skip path grows, [scaling the residual up], and each block's weight slab shrinks, [the update down]. A formula strip shows [the fourth root of depth].
1. “That fourth root was tuned for a network where every layer is different. Each layer perturbs the output once, so depth many small shocks stay bounded.”
   Every block on the lane is a different hue, [every layer is different]. A red shock dot drops onto each block's weights once, one after another, [perturbs the output once]. Each shock adds a small bump in a bar at the needle; the bumps stack but the bar stops under a dashed ceiling line labelled 'bounded' after [depth many small shocks].
2. “In a loop, the same shock enters at every visit. If the visits align, the shocks add up. Watch what that does on the toy network.”
   [In a loop] the differently coloured blocks turn one hue as the lane folds into a loop of shared blocks. The same red shock lands at the same place [at every visit], lap after lap. [If the visits align] the bumps all lean the same way and [add up] into a tall bar that rises past the ceiling line.
3. “Perturb the shared weights slightly and measure how far the output moves as the loop count grows. With the fourth root scaling, the shift keeps growing, nearly doubling by eight loops.”
   The loop shrinks into the top-left corner as a thumbnail. Centre stage becomes a chart: the horizontal axis is [loop count], 1 to 8, the vertical axis is 'output shift'. A red curve is drawn left to right, rising from 0.076 at 1 loop to 0.136 at 8 loops, [nearly doubling by eight loops], ending in the label '0.136 and climbing'.
4. “Deep Loop changes the exponent. It becomes one half, and depth is counted as unrolled depth — physical blocks times the number of loops.”
   Under the chart two formula rows: the old row 'α = (2N)^¼, β = (8N)^−¼', in red, and a new row in teal where each ¼ [becomes one half]: 'α = (2N)^½, β = (8N)^−½'. Beside it N is built from the toy, [physical blocks times the number of loops], with 4 and 8 lit: N = 4 × 8 = 32.
5. “Same perturbation, same loop, stronger anchor. Now the output shift stays flat no matter how many times the blocks are revisited.”
   On the same chart, with the same nudges to the weights, [same perturbation, same loop], a teal curve is drawn that lies almost flat near 0.025 from 1 to 8 loops, [stays flat]. Its label reads 'square-root rule ≈ 0.025'. A tag below reads 'toy network, loops 1 to 8' and 'proof: the bound stays O(1) at a fixed block count'.
6. “And the exponent is not arbitrary. Sweeping it at loop count three, the paper finds that at point four five and below, at least three seeds in five fail. Every seed trains from point five five up.”
   The chart slides away. A grid takes the stage: seven columns for p = 0.30 to 0.60, each with five circles, one per training run. As [sweeping it at loop count three] is said the circles fill, a green dot for a run that trained and a red cross for one that did not. A bracket over 0.30 to 0.45 reads [at least three seeds in five fail]; a bracket over 0.55 and 0.60 reads [every seed trains from point five five up].
7. “Push past one half and stability stays, but the loss slowly creeps upward. The theory puts one half at the smallest exponent that keeps aligned visits bounded.”
   Under the columns for 0.45 to 0.60 a row of loss values climbs, 3.70, 3.73, 3.76, 3.80, as [the loss slowly creeps upward] is said. The 0.50 column gets a marker at [one half] with a tag 'theory: the smallest exponent that keeps aligned visits bounded'.
8. “One exponent, moved from a fourth root to a square root, with depth counted in unrolled blocks. The branch input also gets a norm. That is the method.”
   The grid clears. The lane with blocks returns in the middle with the line 'p: ¼ → ½' in large warm type, [one exponent moved]. N is spelled out as [unrolled blocks], blocks × loops. A small 'norm' chip slides onto the input of one block as [the branch input also gets a norm] is said. Last frame: the lane, the rule α = (2N)^½, β = (8N)^−½, N = blocks × loops, and the norm chip.

## 4. What Looping Buys

Two large loss charts side by side, GPT-2 small and GPT-2 medium, each with a grey baseline curve and a teal DeepLoop curve over loop counts 1, 3, 5 and 7. The curves start on top of each other and open into a gap, the gap is measured, a bar chart of eight tasks replaces the plots for the downstream result, and the plots return with a question mark over the gap in the last frame.

0. “So does Deep Loop pay off at real scale? The authors trained G P T two small and medium on fifty billion tokens, at loop counts one, three, five, and seven. These are their reported numbers, not ours.”
   Two large empty chart panels side by side, labelled [G P T two] 'small' and 'medium'. Their horizontal axes carry the loop counts [one, three, five, and seven]; the vertical axis is the loss in nats. Grey baseline points and a curve are drawn in each, then the teal DeepLoop points and curve. A banner reads [their reported numbers, not ours].
1. “At loop count one, where no block is revisited, the two curves are indistinguishable. Deep Loop costs about four ten-thousandths of a nat on small, one thousandth on medium. Neutral when there is nothing to fix.”
   The view zooms into the loop-count-1 column of both panels. The two curves sit on top of each other, [indistinguishable]. A tiny gap bracket appears on each, with the sums written out, [four ten-thousandths of a nat on small, one thousandth on medium]. A one-lap icon is tagged [no block is revisited]. The caption says DeepLoop is a hair worse here, [neutral when there is nothing to fix].
2. “Turn the loop on and the gap opens. At seven loops, Deep Loop is about point zero one nine nats better on small, and point zero two eight better on medium.”
   The zoom moves to the right edge of each panel. At loop count seven the grey and teal dots pull apart. A vertical gap bar is drawn on each panel, small [point zero one nine nats better], medium [point zero two eight better], each with its sum.
3. “And on medium the gap keeps widening with loop count. The aligned-visit bound is a worst case, not a forecast.”
   Both panels return to full view. On the medium panel gap bars stand at every loop count and grow taller from left to right as [keeps widening] is said: 0.0153, 0.0196, 0.0278. On the small panel the bars are dimmer: 0.0160, 0.0231, 0.0186, so the gap peaks at 5 loops. As [worst case] is said a tag appears on the bound: 'worst case, not a forecast'.
4. “It shows up downstream too. On an eight-task suite at seven loops, Deep Loop lifts the zero-shot average by nearly a full point, winning on seven of the eight tasks.”
   The loss panels dim and slide up. Eight pairs of bars appear, one pair for each task (ARC-C, ARC-E, HellaSwag, OBQA, PIQA, SciQ, SIQA, WinoGrande): grey baseline, teal DeepLoop. Teal is taller on seven pairs, [winning on seven of the eight tasks]; only PIQA is lower. A large pair for the [zero-shot average] reads 52.95 and 53.88.
5. “One-shot, the average climbs from fifty-four point six to fifty-five point two.”
   The same bar pairs redraw with one-shot values. A large pair for the average reads [fifty-four point six to fifty-five point two].
6. “The scaling rule adds no gates or learned scalars. But against the pre-norm baseline, Deep Loop also changes the block layout, and its scale constants are set before training.”
   The loss panels return. Each teal point gets a small tag 'DeepLoop block + scaling rule', each grey point 'pre-norm block'. Two small layout cards appear beside the panels as [changes the block layout] is said: pre-norm 'x + f(Norm(x))' and DeepLoop 'Norm(α·x + f(Norm(x)))'. A tag [adds no gates or learned scalars] sits on the DeepLoop card and a stamp 'constants set once, before training' as [set before training] is said.
7. “So this table cannot separate the square root from the new layout. Only the loop-three sweep changes the exponent alone.”
   On the medium panel the 0.0278 gap bar is split by a question mark into two unknown pieces, [the square root] on one piece and [the new layout] on the other. A thumbnail of the chapter 3 grid slides in with the tag [the loop-three sweep], 'only the exponent changes here'. Last frame: the medium panel with the split 0.0278 bar and the thumbnail beside it.

## 5. Depth You Can Dial

A large dial: a knob on a track marked loops R = 1 to 8, with a short fixed 'stored blocks' bar and a 'blocks applied' bar that grows as the knob turns. The same dial then carries a small example of precision bought by looping, labels for two neighbouring ideas, a tested range, and finally the stored bar against the applied bar.

0. “Step back, and the loop is really a dial. The parameters stay fixed. You choose at run time how deep the computation goes.”
   A big dial in the middle: a knob on a track marked 'loops R'. Two bars sit under it: 'stored blocks', a short bar that [parameters stay fixed], and 'blocks applied', a bar that grows as the knob turns from R = 1 to R = 8 [you choose at run time how deep]. Both bars use the same unit, one stack of K blocks.
1. “And iteration genuinely buys precision. Here a single tied update hunts the square root of two. Watch the error on a logarithmic axis as the visits tick by.”
   The dial moves left and shrinks. On the right a number line from 1.2 to 2.1 opens with a mark at [the square root of two], 1.414. A dot sits at the start value 2 and the rule 'x ← x − 0.3(x² − 2)' is written, tagged 'same rule every visit'. Below the line a log-scale error plot opens, its vertical axis from 10⁰ down to 10⁻⁸ and horizontal axis the visits 0 to 8. As [the visits tick by] the dot hops towards √2 and a point is added to the error curve on the [logarithmic axis].
2. “Every visit runs the same rule, and the error collapses from around point six to a few parts in a hundred million after eight visits. Depth did that — not new weights.”
   The error curve falls steeply: first point 0.586 at visit 0 [around point six], then 0.014 and 0.0022 at visits 1 and 2, and the last point at visit 8 is ringed with the callout 'error 2.7 × 10⁻⁸', [a few parts in a hundred million]. The dial's stored bar stays the same size [not new weights], tagged 'same rule, same weights, eight visits'.
3. “That is the same trade the reasoning models make: spend more compute at test time to earn more accuracy, without touching a single weight.”
   The error plot fades and the dial returns to the centre. A tag hangs off it, [spend more compute at test time], reading 'more thinking per answer, same weights', with an accuracy gauge beside it that rises [more accuracy] as the knob turns up. The tag [without touching a single weight] points at the fixed stored bar.
4. “Recurrent state machines make the mirror-image trade: a fixed-size state, updated in place by the same rule, carrying the whole history.”
   A second tag appears on the other side of the dial: [recurrent state machines], a single box 'one fixed-size state' with a loop arrow labelled 'same rule, [updated in place]'. A tape of past words feeds into the box, [carrying the whole history].
5. “Looped transformers sit between the two: attention keeps its exact memory, recurrence lends its parameter thrift — but only if training survives the revisits.”
   The dial is relabelled 'looped transformer' and sits between the two tags. From the left 'attention: every word can look at every word' slides in [attention keeps its exact memory]; from the right 'recurrence: reuse the same weights' slides in [recurrence lends its parameter thrift]. A dashed band under the dial reads [only if training survives the revisits].
6. “That is what Deep Loop supplies. Count depth in unrolled blocks, anchor the residual by the square root of that count, and the dial trained at every loop count tested, up to seven, in single runs.”
   Along the dial's track the ticks at 1, 3, 5 and 7 turn green as [the dial trained at every loop count tested] is said, tagged 'tested, GPT-2 small and medium'; past 7 the track continues dashed and grey, 'not tested'. Under the dial the rule is written, [anchor the residual by the square root], with N spelled out as [unrolled blocks].
7. “Depth is not how many weights you own. It is how many times the signal gets transformed.”
   The dial returns to centre at R = 8. Two bars side by side: 'weights owned' a short bar of 3 blocks, [how many weights you own], and 'times the signal is transformed' a long bar of 24 blocks, [how many times the signal gets transformed]. Last frame: the two bars with 3 and 24 written on them.
