# Machine Learning: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark, quiet stage with one big thing in the middle and very little text. Labels are large and few: a name, a number, or three or four words. The same colours mean the same thing in all four chapters. Things move smoothly and slowly enough to follow; nothing stays still for more than a second or two without a small change somewhere.

- **plain descent ball**: a medium violet ball with a thin violet trail that fades behind it (#a78bfa)
- **momentum ball**: a larger, heavier green ball with a green trail and one green arrow for its speed (#4ade80)
- **Adam ball**: an amber ball with two short dashed bars across it, one along x and one along y, showing its step size in each direction (#fbbf24)
- **forward number**: a small sky-blue ticket with a number on it, sliding left to right (#38bdf8)
- **blame**: a small rose-red ticket with a number on it, sliding right to left (#fb7185)
- **word tile**: a rounded tile holding one word, with a short row of four coloured cells under it (#e5e7eb)
- **Query / Key / Value**: three bars under a tile: Query amber, Key teal, Value violet; always the same three colours (#fbbf24 / #2dd4bf / #a78bfa)
- **noise fog**: grey-blue dots that fill the space as a soft round cloud (#94a3b8)

## 1. Gradient Descent: rolling downhill, three ways

One big terrain fills the whole stage, drawn as glowing contour rings: deep = bright, high = dim. It has a narrow curved ravine, a shallow dip on the left and a deep valley on the right. It starts empty and dark, gets its slope arrows, then carries three balls (plain, momentum, Adam) that all start from the same spot and race down it. A small loss-per-step graph slides in at the right near the end. The last frame shows the terrain with the three finished trails and the three loss curves beside it.

0. “Loss is a landscape. Training looks for a low valley, and it can stop in a shallow one.”
   The dark stage fills with contour rings that grow outward until a big [landscape] covers it; the ground is bright where it is low and dim where it is high. A tag appears: height means how wrong the model is. The deep valley on the right glows when the voice says [a low valley]; then a small dip on the left is circled and tagged [a shallow one].
1. “At every point, the slope of the ground says: downhill is this way.”
   Rows of small grey arrows grow across the whole terrain, each pointing downhill and longer where the ground is steeper. When the voice says [the slope of the ground], one arrow in the middle is circled and turns teal and large; [downhill is this way] is written along it.
2. “Gradient descent follows the slope blindly, one step at a time.”
   All arrows fade except the one under a violet ball that drops in at a dashed circle on the left wall of the ravine. When the voice says [blindly], everything outside a small circle around the ball dims, so it sees only its own patch. At [one step at a time] the ball hops three or four times, each hop leaving a dot, each hop taken along the arrow under it.
3. “In this narrow ravine, with steps this big, every step overshoots the wall. It rattles — and crawls.”
   The camera moves in on the [narrow ravine]; its two walls glow. The violet ball jumps from one wall across to the other, each jump drawn as a bright bar, so every step [overshoots the wall]; the jumps get written down as a zigzag trail. The zigzag is [rattle]; the ball's progress along the valley floor is tiny, and a faint arrow along the floor shows how little it has moved: [crawls].
4. “Momentum makes the ball heavy: each step remembers the ones before.”
   The violet ball is swapped for a larger green ball at the same start: [heavy]. A green arrow grows out of it for its velocity. At [remembers the ones before] a fading comet-tail of its last few steps' arrows appears behind the ball and the arrows add together into the one green arrow.
5. “The rattle cancels out, speed builds — it overshoots the deep valley, then settles in.”
   The green path starts as a zigzag but, at [the rattle cancels out], the opposite pushes cancel and the zigzag shrinks to a straight line down the valley floor. At [speed builds] the green arrow lengthens. At [overshoots the deep valley] the ball flies past the bottom and up the far side, then swings back, with each swing smaller; at [settles in] it rests at the bottom and the arrow shrinks to nothing.
6. “Adam sizes the step for each direction from its own recent history.”
   The green ball fades back to the start and an amber ball appears there. At [Adam] two dashed bars cross it, one along x, one along y, labelled with [each direction]. At [its own recent history] a thin strip beside each bar shows the last few slopes in that direction fading out, and the bar's length is set by that strip: a steep recent past gives a short bar.
7. “Timid across the steep walls, bold along the quiet valley. When the ravine lines up with the axes, as here, it cuts straight down.”
   The y bar on the amber ball is short because the ground across the walls is steep: [timid across the steep walls]. The x bar is long because the floor is quiet: [bold along the quiet valley]. The amber ball then glides down the floor without the zigzag: [lines up with the axes, as here] a label says so, and [it cuts straight down].
8. “Same landscape, three searches. The shape of the loss and the size of the steps decide the race.”
   The camera pulls back to the whole terrain: [same landscape]. Three balls stand at the start, violet, green, amber, with their trails drawn: [three searches]. A small panel slides in at the right with a loss-per-step graph and three name tags with their step sizes: [the race].
9. “Momentum arrives fast but swings past; Adam glides in; plain descent is still crawling.”
   At [Momentum arrives fast but swings past] the green curve drops first, dips below the others and bounces back up, while the green ball overshoots the deep valley. At [Adam glides in] the amber curve slides smoothly down to the bottom. At [plain descent is still crawling] the violet curve is still high at the right edge, and the violet ball is still far from the bottom. The last frame: the terrain with three trails and balls, the graph with three curves, and the three names in their colours.

## 2. Backpropagation: blame, passed backward

One tiny network, drawn large across the stage as a chain: x → ×w₁ → +b → clamp → ×w₂ → prediction → loss, with the three knobs drawn as dials. Sky-blue tickets carry numbers left to right; rose tickets carry blame right to left; the knobs turn when the update happens. A small loss-per-step plot grows in the top-right corner. The last frame is the same network with its final knob values and the corner plot showing three dots going down.

0. “A neural network is just a chain of tiny computations — multiply, add, clamp, compare.”
   A [chain] of five small round nodes draws on from left to right: one lights and is tagged [multiply], the next [add], the third [clamp] with a small hinge sketch, the last [compare]. A note: the whole network is these four moves, repeated.
1. “Here an input of one point five flows through three knobs — two weights and a bias — to a prediction, then a score.”
   At the left [an input of one point five] appears. The three dials come in at [three knobs], two labelled weights and one bias; each dial shows its value. The chain's end nodes light up as [a prediction] and [a score].
2. “Forward: the numbers simply flow. weight times input plus bias is exactly one, and the activation waves it through.”
   Sky-blue tickets slide along the chain: the numbers [simply flow]. At the add node the sum is written out: [weight times input plus bias] makes 1.0. The ticket passes through the clamp node unchanged: [the activation waves it through].
3. “The prediction lands at one point two; the target was one. The loss scores the miss: half the error squared, about point zero two.”
   The last blue ticket lands: [the prediction lands at one point two] shows as 1.2 = 1.2 × 1.0. A target marker at 1 appears beside it: [the target was one], and a red bar shows the gap between them. At [half the error squared] the loss node writes its formula, and at [about point zero two] the number 0.02 glows big.
4. “Backward: blame flows the other way. The first piece is easy — prediction minus target, point two zero.”
   The loss node flips: a rose ticket leaves it and slides to the left along the chain. [Blame flows the other way]. On its first edge it carries the first piece, [prediction minus target], written as 1.2 − 1 = 0.20.
5. “Each edge multiplies by its own local slope. For the second weight that slope is the activation, so its gradient is point two times one.”
   Every edge gets a small chip: [each edge multiplies by its own local slope]. The second weight's dial glows; its chip reads slope = the activation, 1.0, [that slope is the activation]. Beside the dial the sum appears: [point two times one] = 0.20.
6. “No node ever sees the whole network — only its local slope. The chain rule stitches them together: the first weight's gradient comes out at point three six.”
   Everything dims except the one node under the rose ticket: [no node ever sees the whole network]. As the ticket moves left it is multiplied at each step: × 1.2 at w₂ gives 0.24, × 1 at the clamp, then × 1.5 at the input, and [the chain rule stitches them together]; [point three six] lands on the first weight's dial.
7. “Update: nudge both weights downhill by the learning rate times their gradients, here with a rate of point four. The bias stays put in this example.”
   Both weight dials turn down at [nudge both weights downhill]: the first from 0.80 to 0.66 and the second from 1.20 to 1.12, with each sum written beside it. A tag explains [the learning rate]: how big a nudge. The number [point four] sits beside the update rule.
8. “That one nudge cut the loss from point zero two to point zero zero seven. Watch the corner.”
   The blue tickets run again with the new dials: the prediction node now shows 0.88. At [cut the loss] the loss node counts down from 0.020 to 0.007. A small plot appears in the top-right corner [watch the corner]; its first two dots are 0.020 and 0.007.
9. “Again: forward, backward, nudge. Same dance — only the numbers change.”
   Three small chips light in turn around the chain: [forward] (blue tickets run), [backward] (rose tickets run), [nudge] (the dials turn a little). The dials settle at 0.74 and 1.16. [Only the numbers change]: every number on the tickets is new, the chain is the same.
10. “And faster. The miss shrinks every lap — from point zero two, to point zero zero seven, to point zero zero one.”
   The laps run faster, the tickets blurring along the chain: [and faster]. With each lap a dot drops in the corner plot and the curve [shrinks]: 0.020, 0.007, then [point zero zero one]. The third prediction shows 1.05, almost on the target.
11. “That's training — the chain rule, run once per step, over and over. The base Transformer took about 0.4 seconds per step.”
   The whole network is shown with its final dial values and the corner plot with its three falling dots: [That's training]. A counter ticks [once per step]: step 1, 2, 3, and so on, each step a lap of the chain. At [about 0.4 seconds per step] a small clock tag appears beside the chain: base Transformer, 0.4 s per step.

## 3. Attention: every token asks every other

The sentence 'the cat sat on the mat' as six large word tiles across the stage, each with a row of four coloured cells. Everything happens on these tiles: three bars appear under each, a fan of lines goes from 'sat' to the others, the lines turn into beams of different strength, one new bar forms under 'sat'. Then a 6×6 grid grows under the sentence to show that all words do this at once. The last frame is the sentence with the grid under it and the 'sat' row highlighted.

0. “Every word starts as a point in embedding space.”
   The six tiles come in one by one at [every word], each dropping a dot onto a faint 2D map below it as it [starts as a point]. The map is labelled as the place words live.
1. “Six tokens, six vectors — no context yet.”
   The six tiles are numbered 1 to 6 at [six tokens]; each tile gets its row of four coloured cells at [six vectors]. A dotted wall stands between every pair of neighbouring tiles at [no context yet]: no word knows about the others.
2. “Each word is multiplied by three learned matrices, giving a Query, a Key and a Value.”
   The 'sat' tile slides forward and three matrix blocks appear in front of it, labelled with learned numbers, at [multiplied by three learned matrices]. Three bars come out of them under the tile at [a Query, a Key and a Value]: amber, teal, violet, all different from each other and from the tile's own cells. The other five tiles do the same in a quick wave, so every tile has three bars.
3. “Queries ask; Keys answer; Values carry the content.”
   The amber bars pulse as a question at [Queries ask]. The teal bars light as answering labels at [Keys answer]. The violet bars lift off the tiles a little, as cargo, at [Values carry the content].
4. “How much should “sat” listen to each word? Compare its Query against every Key.”
   The 'sat' tile glows: [how much should sat listen]. At [compare its Query against every Key] a fan of amber lines goes from its Query bar to the teal Key bar of each of the six tiles, including itself; each line ends in a small match gauge.
5. ““sat” and “cat” line up — a big raw score.”
   The sat–cat line thickens and the two bars slide into line: [line up]. A number appears beside each tile's gauge, and the one beside cat is the biggest, [a big raw score].
6. “Softmax turns scores into a spotlight — positive weights that sum to 1.”
   At [softmax] the six numbers morph into six beams of light from sat to each tile, brighter for bigger scores. None is negative: [positive weights]. A bar stacks the six weights into one full bar at [sum to 1].
7. ““sat” spends 70% of its attention on “cat”.”
   The cat beam swells and the number [70%] blows up large over cat's tile. In the stacked bar, cat's segment lights; the other 30% is split among the other five.
8. “Now blend the Values — each scaled by its weight — into one new vector for “sat”.”
   The violet Value bars of all six tiles slide toward sat: [blend the Values]. Each bar shrinks to its beam's strength: [scaled by its weight]; cat's stays nearly full, the others become thin. They slide together and add up into one new bar under sat: [one new vector].
9. “The output for “sat” is mostly “cat”, plus a memory of the rest.”
   The 'sat' tile's cells are redrawn from the new vector, tinted with cat's colour in most of the tile: [mostly cat]. Thin slivers of the other five tiles' colours show in the tile's edge: [a memory of the rest].
10. “Every token does this at once: each row is one word looking at every word in the sentence, itself included. The work grows with the square of the length.”
   The single 'sat' row grows into a full grid under the sentence: [every token does this at once]; all six rows fill together, every cell lit, at [every word in the sentence]. The diagonal cells get outlines at [itself included]. At [the square of the length] a counter shows 6 words → 6 × 6 = 36 cells, then 12 words → 12 × 12 = 144 cells.
11. “That is self-attention: a soft, differentiable lookup table.”
   The grid is relabelled as a lookup table: a Query row finds the matching Key columns and returns the Values. At [soft] the cells are shades, not a single 1 and zeros: a blend. At [differentiable] a small rose ticket runs back through the grid: blame can flow through it. The last frame: the sentence, the grid, and the 'sat' row highlighted with 70% on cat.

## 4. Diffusion: drown it in noise, learn the way back

A cloud of about 2,200 dots shaped like two interlocking moons, filling the middle of the stage. The same dots are noised into a round fog and then denoised back into moons. A step counter runs along the bottom. The last frame is the clean two moons again with a small pair of picture frames in a corner, one training image and one near-copy.

0. “Real data is expected to sit close to a thin curve in a huge space. These two moons stand in for photographs; most random pictures are unlike natural ones.”
   A huge dark square appears, then the two [moons] light up in it as a thin bright curve: [a thin curve in a huge space]. At [stand in for photographs] a few tiny photo thumbnails sit on the moons. A handful of grey dots flash off the curve at [random pictures] and are tagged as rarely real.
1. “Now drown it on purpose. Add a little noise, then a little more, a thousand times, and watch the structure melt until the moons are just a fog.”
   Tiny jiggles run through the moons at [add a little noise]; a step counter along the bottom ticks 1, 2, 3 at [then a little more]. The counter runs fast to 1000 at [a thousand times] while the moons smear: [melt]. By the end they are one round grey-blue [fog].
2. “Here is the trick: a network watches that drowning at every stage, and learns exactly one thing — at this noise level, which direction is less noisy.”
   The fog freezes at the end of the counter. A small eye-frame sits over it: [a network watches that drowning]. A strip along the bottom scrubs through every noise level: [at every stage]. At [which direction is less noisy], grey arrows grow over the fog, each pointing toward the place where a moon would be.
3. “Generation is the same walk, run backwards: from pure fog, one network run per step, a thousand steps. A later method, DDIM, makes good samples ten to fifty times faster.”
   The counter now runs backward from 1000 to 0 along the bottom as the fog starts to move: [the same walk, run backwards], taking one arrow-step at a time from pure fog, each step labelled as one network run: [one network run per step, a thousand steps]. A small second counter, [a later method, DDIM], covers the same trip in far fewer ticks and is tagged ten to fifty times faster.
4. “The fog condenses back onto the curve, and new moons appear. Sampling is denoising, but a real model can also reproduce a training image almost exactly.”
   The fog [condenses back onto the curve] and the dots gather into two moons: [new moons appear]; the counter reaches 0. At [a real model can also reproduce a training image] a small pair of picture frames slides in at the corner: a training image and a generated one that is almost the same. The last frame: the clean two moons with the pair of frames, tagged with one line: over a hundred near-identical copies extracted.
