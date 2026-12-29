# Transformers: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark navy stage (#0f1420), cream text, orange (#e07b1a) only for the thing the model is attending to or choosing. One big object per chapter, filling most of the stage. Labels are at least 28 px, and never more than four on screen at once. Everything moves with slow, eased motion and stays on screen long enough to read. Toy and made-up numbers are always marked as such in plain words.

- **Token chip**: A rounded cream tile with one word in big dark letters. A token is a word or a piece of one. (#f2ead8)
- **Vector**: A short column of thin vertical bars, one bar per number. Positive bars rise from a baseline, negative bars hang below it. (#35b8b0 for positive, #e0584c for negative)
- **Attention arc**: A curved orange arc from one chip to another. The thicker the arc, the bigger the weight. (#e07b1a)
- **Edit**: A small green bar stacked on top of a vector bar. It is what one block adds. (#6fcf6f)
- **Word bar**: A tall violet bar standing for one candidate next word, with the word under it. Its height is a probability. (#8a7cf0)

## 1. Embeddings

One big map of sixteen toy words. It starts as one token chip turning into a column of four numbers, grows into a scatter of sixteen dots, slides into a flat two-dimensional layout, and ends with the king, man, woman, queen arrows drawn on it and a meter showing how often this trick works in real embeddings.

0. “A language model never reads words. Before it can do anything, every word must become a list of numbers — a vector.”
   Center of the stage: one large cream chip reading cat. [never reads words] the chip stays as it is, with a small caption beside it fixing the word token. [every word] the chip is the word's stand-in. [must become a list of numbers] four numbers drop from the chip as a column of four bars, labelled a list of numbers.
1. “Here are sixteen toy words. Each one is hand built from just four features: gender, royalty, size, and edibility.”
   The chip moves to the lower left. [sixteen toy words] sixteen dots pop in over the stage as a loose scatter, none labelled. [four features] four feature names light up one at a time under a big vector of king: gender, royalty, size, edibility, each with its bar.
2. “Lay each vector out flat, through two directions of that little space, and watch where the words land.”
   [Lay each vector out flat] the dots glide from the scatter to their places in a flat layout; the king column fades. [two directions] two short axis arrows appear in a corner. Dots are colored by group: people, royals, animals, foods; only a few labels are drawn.
3. “Similar words settle near each other. The animals gather here, the royals over there, and the foods keep to themselves.”
   Soft halos grow around groups, one name at a time, large: [animals] the animals halo and its name, [royals] the royals halo and its name, [foods] the foods halo and its name. People stay unnamed dots.
4. “Distance is similarity, and we can measure it: the cosine of the angle between two vectors, back in all four dimensions.”
   The camera pushes in on cat, dog and apple; the rest dim. [cosine of the angle] two arrows leave a common point, from cat's direction and dog's direction, with the angle between them marked as an arc. [all four dimensions] a small tag reminds that the angle lives in four numbers, not on the flat view.
5. “Cat and dog lean the same way, a cosine of about zero point six. Cat and apple barely agree, about zero point two.”
   [Cat and dog] a teal link joins cat and dog and the number lands beside it. [cat and apple] a second link joins cat and apple and its number lands beside it. Both stay, side by side.
6. “Now for the strange part. In this space, directions carry meaning too.”
   The camera pulls back to the whole map; everything dims except man and woman. [directions carry meaning] one plain arrow draws from man to woman and stays glowing.
7. “Take king, subtract man, and add woman. That is real arithmetic on the four numbers underneath each word.”
   King, man, woman and queen are lit; the rest dim. [king] king pulses. [subtract man] an arrow from man to king is drawn: the part that makes a king. [add woman] the same arrow is copied and set down at woman, and a dot grows at its tip. Along the top the sum reads out.
8. “The result lands almost exactly on queen — the nearest word in the whole vocabulary. The gender direction carried the meaning.”
   [lands almost exactly on queen] the dot at the arrow tip settles right beside queen, and a dashed ring circles queen. [nearest word] a short line to queen reads nearest of all sixteen. [gender direction] the man-to-woman arrow glows again, parallel to the copied one.
9. “And it is not a one off. Dog minus puppy points from young to grown up.”
   The map shifts toward the animals; dog, puppy, kitten and cat are lit. [it is not a one off] the first trick fades to a whisper. [Dog minus puppy] an arrow is drawn from puppy to dog and labelled young to grown up.
10. “Add that same arrow to kitten, and you land on cat. Same direction, different animal.”
   [that same arrow] the arrow is copied. [to kitten] it is set down at kitten. [you land on cat] its tip lands beside cat and a ring circles cat. [Same direction, different animal] both arrows glow in the same color.
11. “These sixteen vectors are a toy. Real word vectors have hundreds of dimensions, and the trick is messier: on the paper's own examples, the closest word is exactly right only about sixty percent of the time.”
   The map recedes to a faint ghost on the left, marked the book's example. [These sixteen vectors are a toy] a big 4 appears with the words numbers per word. [hundreds of dimensions] on the right a tall stack of many thin bars grows, marked hundreds of numbers per word, 300 in the paper's model. [about sixty percent] a meter of one hundred small squares fills, sixty of them lit orange, labelled the closest word is exactly right.
12. “Meaning is geometry. The model never sees a single word — only these directions, and everything that follows builds on them.”
   Last frame: the map comes back, calm, with only the king, man, woman, queen arrows and the dog, puppy, kitten, cat arrows glowing; the rest of the dots are dim. [Meaning is geometry] those two parallelograms hold the center of the stage. [never sees a single word] the single cat chip from the start sits at the lower left, tied to its column of bars. The words Meaning is geometry rest at the top.

## 2. Positional Encoding

A row of six word chips for the cat sat on the mat. It starts as a loose pile, gets shuffled with nothing changing, gets one fingerprint each, and then the large object is the fingerprint table itself, a heat map of 32 rows by 24 columns, which is read by columns, then by rows, ending with a plot of how alike two rows are against their distance and the ordered row of chips again.

0. “Attention has a blind spot: it treats a sentence as a bag of tokens.”
   Six large chips for the cat sat on the mat sit tumbled in a loose pile, like letters in a bag. [Attention has a blind spot] a small tag explains attention. [a bag of tokens] a loose outline draws around the pile.
1. “Shuffle the words and every attention score comes out exactly the same. To the model, order is invisible.”
   The chips line up in order, with a grid of attention scores below them. [Shuffle the words] the chips swap into a new order, mat the on sat the cat, and the grid of scores below follows them with every cell keeping its value. [exactly the same] a big equals sign appears between the before and after grids. [order is invisible] a dim ghost of position numbers 1 to 6 is crossed out.
2. “The fix is almost cheeky: give every position its own fingerprint vector, and simply add it to the word's embedding.”
   The chips go back in order. [every position its own fingerprint] under each chip a different small strip of colored cells appears, labelled position 1, 2, up to 6 (position 0 to 5 if counting from zero is simpler to draw). [simply add it] each strip slides up onto its chip's vector and merges with it, so each chip carries one vector.
3. “This is the actual fingerprint table: one row per position, one column per dimension, sines and cosines all the way down.”
   The chips shrink away to the left edge and the fingerprint table fills the stage: a heat map, orange for +1, dark for -1, drawn row by row. [actual fingerprint table] the table is built from the paper's formula, scaled down to 24 columns. [one row per position] rows are numbered 0 to 31 on the left. [one column per dimension] columns are numbered along the top. [sines and cosines] the two formula lines write themselves on one side.
4. “Read it by columns and each column is a wave. The first columns oscillate fast, and the wavelength stretches as you move right.”
   [by columns] the first column lights up and its values ripple up and down like a wave beside the table. [oscillate fast] the first columns flicker quickly. [wavelength stretches] the highlight steps column by column to the right and the waves get longer and slower.
5. “Pull three columns out and the pattern is plain: a fast wave, a medium wave, and a slow drift.”
   [three columns] three columns slide out of the table into three stacked wave plots. [a fast wave] the top wave is quick. [a medium wave] the middle wave makes about one full swing across the rows. [a slow drift] the bottom one barely bends over all 32 rows.
6. “It works like the hands of a clock, or like binary counting: quick digits tick on every step, while slow digits mark the long haul.”
   A clock face appears beside the waves, with three hands tied by color to the three waves. [hands of a clock] the fast hand sweeps around, the slow hand barely moves. [binary counting] below it a four-digit counter steps from 0000 to 0100; the right digit flips on every step, the left only now and then. [quick digits tick on every step] the right digit and the fast wave are highlighted together. [slow digits mark the long haul] the left digit and the slow wave are highlighted together.
7. “Now read it by rows. Positions eight and twenty differ, so each row is its own fingerprint.”
   The waves fade and the table returns. [by rows] row 8 and row 20 each light up as a long strip of colored cells and slide beside each other. [Positions eight and twenty differ] the fast columns on the left of the two strips visibly disagree, marked with a bracket, while the slow columns on the right look the same. [its own fingerprint] each strip gets a name tag, row 8 and row 20.
8. “But nearby rows do look alike. Plot the similarity between two fingerprints against their distance, and it falls off smoothly.”
   The two strips shrink to a corner and a plot opens: distance between rows on the horizontal axis (0 to 23), how alike two fingerprints are on the vertical axis (1 at the top). [Plot the similarity between two fingerprints against their distance] a dot at distance 0 sits at 1.00; the curve is drawn point by point to the right. [falls off smoothly] over the first three steps it slides down to 0.74 in a smooth curve.
9. “Close rows look alike, but past three steps the similarity no longer falls smoothly: it dips, then climbs back. The paper only hypothesized the model would learn to read distance from it.”
   The plot stays. [Close rows look alike] the first three steps of the curve are lit orange. [no longer falls smoothly] past three steps the curve wobbles: it slides down to a low point at nine steps, then climbs back. [dips, then climbs back] two dots, at distance 3 and distance 12, both read 0.74; a marker at the low point reads 0.56. [The paper only hypothesized] a small box appears beside the plot, labelled the paper's guess.
10. “Add the fingerprint to the embedding, and order rides along with meaning, in the same vector.”
   The plot shrinks away. One chip, sat, returns large. [Add the fingerprint] its meaning vector and the fingerprint vector slide together. [order rides along with meaning] they merge into one vector, drawn in two shades inside the same bars. [in the same vector] a bracket joins them.
11. “That is positional encoding: no learned parameters, just sinusoids — and a bag of tokens becomes a sequence.”
   Last frame: the six chips stand in a clean ordered row, each with its own fingerprint strip below, tied by a thin line to the faded table behind. [no learned parameters, just sinusoids] the words sines and cosines sit over the table. [a bag of tokens becomes a sequence] the pile outline from the start dissolves and the numbers 1 to 6 under the chips glow.

## 3. Multi-Head Attention

The sentence the cat sat because it was so tired as eight big chips in one row. It starts with one head's arcs, splits into three stacked lanes of arcs, shows one lane as a heat map and as the formula, then weaves the three lanes back into one stream above the same chips and ends on what that costs in memory.

0. “You already know the trick: every word sends out a query, compares it with every key, and softmax turns the scores into a spotlight of weights.”
   Eight chips in a row: the, cat, sat, because, it, was, so, tired. [every word sends out a query] the chip it sends a small arrow outward. [compares it with every key] the arrow touches every other chip, each with a little tag. [softmax turns the scores into a spotlight of weights] the tags become brightness on the chips, an orange spotlight.
1. “In this hand built example, one head has found a referent: the word it spends seventy percent of its attention on cat.”
   [one head has found a referent] a thick orange arc runs from it to cat and glows. [seventy percent] the number lands on the arc. [cat] cat is circled. Other arcs from it stay faint.
2. “But a single head holds a single matrix of weights — one pattern, one relation. Position, reference, and description all compete for the same spotlight.”
   [a single head holds a single matrix of weights] the arcs from line 1 and two more ghost arcs squeeze into one lane, sharing one spotlight. [one pattern, one relation] the lane is boxed with the words one head. [Position, reference, and description] three small word tags, position, reference, description, jostle for the same spotlight.
3. “So the transformer splits its attention. The same eight tokens are handed to three heads in parallel, each with its own smaller queries and keys.”
   [splits] the lane splits into three stacked lanes, each with the same eight chips. [three heads in parallel] three lane labels, head 1, head 2, head 3, fade in. [its own smaller queries and keys] each lane gets its own small query and key tags, smaller than the original.
4. “Same sentence, three lanes — and each lane is free to learn a different conversation.”
   Camera pulls back to the three lanes. [Same sentence, three lanes] the lanes pulse together. [each lane is free to learn a different conversation] three speech bubbles, one per lane, color-coded, fill with different arc patterns.
5. “In this hand built example, head one tracks position. Every word after the first leans on the word just before it: about ninety percent of its weight lands one step back. Real models have heads like that, too.”
   The camera drops onto lane 1; lanes 2 and 3 dim. [head one] its tag glows. [Every word after the first leans on the word just before it] an arc from each chip reaches one step back; the first chip, the, has no arc and a tag, nothing before it. [about ninety percent] one arc gets the number 90%, and the others carry the same thickness.
6. “Head two is the one you already met. It resolves references: the word it locks onto cat, while every other row stays diffuse and quiet.”
   The camera drops onto lane 2. [Head two is the one you already met] its tag glows. [resolves references] the arc from it to cat returns, thick and orange. [every other row stays diffuse and quiet] the other chips' arcs are drawn as faint, spread-out lines.
7. “And head three follows description: so points at tired with seventy four percent of its weight, and tired reaches back to cat. Here words look both ways; a model that writes text hides the later ones.”
   The camera drops onto lane 3. [head three follows description] its tag glows. [so points at tired] an arc from so to tired is drawn thick. [seventy four percent] the number sits on the arc. [tired reaches back to cat] a second arc runs from tired back to cat.
8. “Each head is really just a matrix of weights. Here is head one as a heat map: one bright stripe below the diagonal. The matrix and the arcs are the same object.”
   The camera returns to lane 1. [Each head is really just a matrix of weights] an 8 by 8 grid grows beside the lane. [head one as a heat map] cells fill with orange, brightest in a single diagonal stripe just below the main diagonal. [the same object] the arcs and the stripe flicker together: each arc melts into its cell.
9. “Every head runs the usual attention formula — softmax of query times key over root d — just with its own tiny learned projections.”
   The heat map keeps its place. [the usual attention formula] the formula writes itself under it. [softmax of query times key over root d] the three parts light in turn. [its own tiny learned projections] three small boxes named Q, K, V slide in front of the formula, tinted by head.
10. “Now each head has written its own version of every word. Concatenate the three answers, then mix them with one more learned matrix.”
   The heat map clears. Each lane produces a row of eight output vectors. [Concatenate the three answers] the three vectors for one word stack side by side into one long vector. [mix them with one more learned matrix] a box labelled one more learned matrix takes the long vector in and gives back a vector of normal size.
11. “Three lanes weave back into a single stream — and every token now carries position, reference, and description at once.”
   [Three lanes weave back into a single stream] the three colored lanes braid into one thick stream above the chips. [every token now carries position, reference, and description] under each chip three colored dots appear, tagged position, reference, description.
12. “That is multi-head attention. Each head keeps its own keys and values, and every new word reads them all. Sharing them saves memory, but can lose quality.”
   The stream shrinks into a stripe along the top. [That is multi-head attention] the three lanes come back as three compact blocks, each with its own stack of key and value tiles beneath it. [Each head keeps its own keys and values] the three stacks are tinted by head. [every new word reads them all] a new chip arrives on the right and an arrow runs through all three stacks. [Sharing them saves memory] two of the stacks merge into one shared stack, which is shorter. [can lose quality] a small warning note appears beside it.

## 4. The Residual Stream

One token's state as a row of six big bars, riding along a long road. It first passes through layers that replace it and shrinks toward nothing; then the same road with a plus sign, where each block adds a small edit; then the road is the residual stream, with blocks reading from it and writing back into it, and finally three roads side by side, one per token, crossing only at attention.

0. “A transformer is dozens of layers deep. So here's a puzzle: how does anything survive a journey through that many transformations?”
   A long road of slim blocks runs off to the right, far more than fit on screen. [A transformer is dozens of layers deep] a counter on the far end reads 48 layers, GPT-2 XL. A token chip rides in on the left carrying its bars. [how does anything survive] a question mark rises above the road.
1. “Watch what happens if each layer simply replaces the state. Apply a squashing transformation over and over, and the signal shrinks toward nothing.”
   Close on one token's state, six bars. A strength gauge stands beside it. [each layer simply replaces the state] a block turns the bars into new bars and the old ones vanish, again and again. [squashing] each pass pulls every bar toward zero. [the signal shrinks toward nothing] the bars get shorter and the gauge falls.
2. “By the last layer of this toy there's almost nothing left to read. Real plain stacks had trouble too: deeper ones trained worse than shallower ones.”
   [By the last layer of this toy there's almost nothing left to read] the bars are flat slivers and the gauge sits near zero, reading about 0.02. [deeper ones trained worse than shallower ones] the first bar pattern from the start is shown faintly beside the flat one, with a gap between them.
3. “The fix is one plus sign. Each layer keeps the original and adds a small edit on top. The state is never replaced, only amended.”
   The bars come back at full height, in gray. [one plus sign] a big plus sign rises between the bars and a small green edit. [keeps the original] the gray bars stay still. [adds a small edit] a short green bar stacks on each gray bar. [never replaced, only amended] the sum is drawn as gray bars with green on top.
4. “Same squashing layers, but the strength readout no longer falls. The original signal stays in the sum, under the edits.”
   Two gauges side by side with the same start. On the left, replace: the gauge falls to about 0.02. [Same squashing layers] four blocks go by with the add-up rule on the right. [the strength readout no longer falls] the right gauge rises from about 1.6 to about 2.4. [The original signal stays in the sum, under the edits] the gray starting bars remain visible beneath the green edits.
5. “This running state is called the residual stream. Picture it as a highway: one vector per token, flowing through every block in the model.”
   The camera pulls back: the row of bars becomes a wide road that carries one vector per token, from left to right through the blocks. [This running state is called the residual stream] the road is named. [Picture it as a highway] lane markings appear. [one vector per token] a single row of bars is the car. [every block in the model] four blocks line the highway.
6. “Each block is an editor. It reads the stream, computes a small update, and adds it back in. Watch the bars literally sum.”
   The camera follows the car to the first block. [Each block is an editor] the block gets a pencil icon. [reads the stream] an arrow runs from the road into the block. [computes a small update] a small green bar column is drawn in the block. [adds it back in] the green column drops onto the road. [Watch the bars literally sum] each gray bar gets its green piece stacked on it, and the new numbers appear.
7. “Attention blocks are the editors that look around. They pull information in from earlier tokens' streams before writing their edit.”
   Two more roads appear above and below, for neighboring tokens. [Attention blocks are the editors that look around] at the first attention block, arrows from the other two roads reach into it, in orange. [pull information in from earlier tokens' streams] the arrows carry small tiles into the block. [before writing their edit] only then the green edit drops onto the middle road.
8. “Feed forward blocks edit in place. No looking around — just a computation on this one token's own vector, added back to the stream.”
   The next block, a feed forward block, on the middle road. [Feed forward blocks edit in place] the arrows from the other roads are absent, drawn as faded dotted lines that stop short. [a computation on this one token's own vector] the block reads only from its own road. [added back to the stream] the green edit drops on that road alone.
9. “Block after block, the same story: read, compute, add. The vector that arrives at the end is the sum of the input and every edit along the way.”
   The camera travels along the road through all four blocks. [Block after block, the same story] at each block the read, compute, add pulse repeats. [read, compute, add] the three words flash in turn. [the sum of the input and every edit] at the far end the final bars are drawn as the gray input bars with four green edit layers stacked on top.
10. “And it's not one highway. Every token has its own stream, all running in parallel — and attention is the only place they exchange traffic.”
   The camera pulls far back: three parallel roads, one per token, labelled the, cat, sat. [it's not one highway] the two extra roads brighten. [Every token has its own stream, all running in parallel] three cars run side by side. [attention is the only place they exchange traffic] at each attention block orange arrows cross between the roads, and between those blocks no arrows cross.
11. “So a transformer isn't a pipeline that mangles its input beyond recognition. It's a stack of editors, all writing into one shared manuscript.”
   The roads fade to a quiet strip. [a stack of editors] four editor blocks along it, each with a pencil. [all writing into one shared manuscript] each writes a colored note onto the same long strip, which now looks like a page with four layers of handwriting on top of the original line.
12. “Each later layer reads what it needs from the stream and writes its edit back there. The residual stream is the channel the layers share.”
   Last frame: one strip crosses the stage, with four blocks along it. [reads what it needs] an arrow runs from the strip into each block. [writes its edit back there] an arrow runs from each block back down onto the strip. [the channel the layers share] a bracket under the strip carries the label residual stream: the shared channel.

## 5. Sampling

One bar chart of twelve candidate next words after the cat sat on the. It starts as raw scores, turns into probabilities, is flattened and sharpened by a temperature dial, shrinks aside while a sentence branches, comes back cut down to the top three words, and ends as a tiny strip of the book's five pictures leading to one picked bar.

0. “A language model doesn't end with an answer. It ends with a score for every word it could say next.”
   On the left a box labelled the model. [doesn't end with an answer] the box stays empty of any answer. [a score for every word it could say next] twelve bars rise to the right of the box, one per candidate word, each as tall as its score. Only two or three words are named yet.
1. “For the prompt, the cat sat on the, mat scores highest — but floor, chair, and even moon get scores too.”
   The prompt the cat sat on the ___ appears above the bars. [mat scores highest] the mat bar glows orange, with its score 6.0. [floor, chair] the floor and chair bars light up with 4.4 and 4.0. [even moon] the moon bar, very short, lights up with 0.4.
2. “The softmax turns scores into probabilities: exponentiate each score, divide by the total. Every word now owns a slice of certainty.”
   The bars morph into probabilities, keeping their order. [exponentiate each score] each bar jumps up unevenly. [divide by the total] all bars shrink together by the same factor. [Every word now owns a slice] a thin strip at the side shows all twelve as slices of one bar that sums to 100%.
3. “Hiding in that formula is a dial: temperature. It divides every score before the exponential — and it changes everything.”
   A dial appears at the right, marked temperature, at 1.0. [a dial] the dial is circled. [temperature] its name is big. [divides every score before the exponential] the formula writes itself with the score divided by T inside the exponential; the bars wobble as the dial moves. [it changes everything] the dial jiggles between low and high.
4. “Turn it cold and the tallest bar takes almost everything. At temperature zero point two, mat holds nearly all of the probability.”
   [Turn it cold] the dial slides to the blue end and reads 0.2. [the tallest bar takes almost everything] the mat bar grows to the top of the chart and the others collapse to slivers. [nearly all of the probability] its label reads about 100%.
5. “Turn it hot and the bars flatten toward uniform. At temperature three, even the moon gets a real chance.”
   [Turn it hot] the dial slides to the red end and reads 3. [the bars flatten] all twelve bars even out; mat drops to about a fifth. [even the moon] the moon bar is circled and reads 3%, next to mat at 21%.
6. “Settle at a moderate temperature and you face a real choice: always take the best word, or roll the dice.”
   The dial settles at 0.7. [a moderate temperature] the bars sit in between: mat tall, floor and chair short. [a real choice] two big buttons rise below the bars: always take the best word, and roll the dice. [always take the best word] the first button points at the mat bar. [roll the dice] the second button shows a die.
7. “Greedy always picks mat. Sampling draws from the bars — watch ten real draws land: mostly mat, but not always.”
   [Greedy always picks mat] a pin drops on the mat bar and stays there. [Sampling draws from the bars] ten small balls fall one after another, each landing on a bar at random, in proportion to the bar's height. [mostly mat] eight stack up on mat. [not always] two land on floor, each one lighting the floor bar.
8. “That one difference compounds. The greedy path retells the exact same sentence, every single time.”
   The bar chart shrinks to the top left, with the pin on mat. A line of text grows to the right, built for the example: the cat sat on the. [That one difference compounds] a thread runs from the chart to the right. [The greedy path retells the exact same sentence] it adds mat and purred. three times, in three stacked rows labelled run 1, run 2, run 3, with identical text each time.
9. “The sampled path takes one different turn — and the whole continuation changes into a sentence greedy would never say.”
   At the word mat a second branch leaves the first thread. [The sampled path takes one different turn] it takes floor instead. [the whole continuation changes] it continues by the door. [a sentence greedy would never say] a gray cross sits on the greedy thread beside it with the words never says this.
10. “Top k is the compromise: keep only the three best words, cut the tail off entirely, and renormalize what survives.”
   The tree fades; the bars come back at center at T = 1.0. [Top k is the compromise] a bracket marks the top three bars. [keep only the three best words] mat, floor and chair stay bright. [cut the tail off entirely] the other nine bars are cut off and fall away. [renormalize what survives] the three left bars stretch together to fill 100%.
11. “The three survivors absorb the tail: the best word rises to about three quarters, and the silly answers are simply gone.”
   [The three survivors absorb the tail] the cut 20.6% slides into the three bars in proportion. [the best word rises to about three quarters] mat grows from 59.3% to 74.8%; floor reads 15.1% and chair 10.1%. [the silly answers are simply gone] the empty slots where the nine bars stood fade out.
12. “So one dial trades reliability for surprise. Cold for facts and code, warm for stories and brainstorms.”
   The bars shrink to the left. A sliding scale appears: cold on the left, warm on the right. [one dial] the dial returns, centered. [trades reliability for surprise] a left arrow reads reliability, a right arrow reads surprise. [Cold for facts and code] under the cold end sit two chips, facts, code. [warm for stories and brainstorms] under the warm end two more chips, stories, brainstorms.
13. “And that's the whole machine: word vectors give words directions, positions give them order, many heads read the sentence at once, each layer edits one stream — and at the very end, a choice.”
   Five small thumbnails line up across the stage, each the large object of one chapter in miniature, lit up as the words reach them. [word vectors give words directions] the word map. [positions give them order] the fingerprint waves. [many heads read the sentence at once] the three lanes. [each layer edits one stream] the highway. [at the very end, a choice] the bar chart, with the mat bar glowing orange.
14. “The next word is never looked up. It's weighed, warmed, and finally — chosen.”
   Last frame: the bar chart returns alone, large, under the prompt the cat sat on the. [weighed] the bars rise to their heights. [warmed] the dial turns a little. [chosen] one bar, mat, lifts, turns orange and moves into the blank at the end of the prompt, which now reads the cat sat on the mat.
