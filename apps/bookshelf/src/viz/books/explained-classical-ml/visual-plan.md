# Classical ML: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark navy stage. The data fills the stage: big dots, big colour fields, one big number at a time. Every chapter has one plot and it is always moving: dots appear, lines sweep, fields repaint. Words are three or four at a time, large, placed next to the thing they name. Anything the book drew itself is tagged 'our own example data'.

- **Blue dot**: a big round dot, one class, always the same blue (#41607f)
- **Amber dot**: a big round dot, the other class, always warm amber (#e0a030)
- **Question ring**: a white ring with a ? above it: the new point the model has to answer (#ffffff)
- **Boundary**: a thick white edge where the painted blue field meets the amber field, or a thick white cut line (#f2f2f2)
- **Scoreboard**: one big number in the top right corner, the only number that is always on screen (k, bits, rounds, mistakes) (#9fc4e8)

## 1. k-Nearest Neighbors: Memory as a Model

One huge scatter plot of 80 dots, 40 blue and 40 amber in two overlapping clouds, fills the stage. A white question ring moves around it. Over the dots a two-colour field is painted: it starts jagged at k = 1, softens at k = 7 and 25, then the plot slides aside for six leave-one-out bars and finally two distance bars. Last frame: the smooth map with the k dial and the six bars beneath it.

0. “Here is the laziest learning algorithm ever proposed. Training consists of doing nothing: just keep every labeled example you have ever seen, all eighty of them.”
   Eighty big dots pop onto the plot one after another as the voice says [keep every labeled example]: forty blue, forty amber, in two overlapping clouds. When it says [eighty] a big 80 lands in the top right corner.
1. “All the work happens at question time: the new point is checked against every stored example. Brute force quickly becomes infeasible as data grows.”
   A white ring with a ? appears at [question time] at the edge of the plot. Thin lines flash from it to [every stored example], one after another, until all 80 dots have been touched. At [brute force] a tally reads 1 question = 80 checks; at [infeasible as data grows] the cloud swells into a dense blob and the tally turns red.
2. “With k set to one, the rule is a single line of logic: find the closest stored example, and copy its label. One neighbor, one vote, no argument.”
   The ring slides to the nearest dot and a single line ties them. With [k set to one] a badge shows k = 1. The ring takes that dot's colour as it says [copy its label]. Under [One neighbor, one vote] a single vote chip lights up.
3. “Slide the question around and the answer flips whenever a different neighbor becomes the closest. Paint every possible question with its answer, and you get a map.”
   The ring [Slide]s along a curved path. Each time the line jumps to a different dot, the ring flips colour. Where the ring has been, it leaves a trail that will [Paint] the plot: soon the whole stage is tinted blue or amber by the label of the nearest dot, a map.
4. “This is the decision boundary for one neighbor. Look how jagged it is: every noisy point carves out its own little island of influence, because one vote is enough to win.”
   The k = 1 map is jagged. A lone amber dot deep in blue territory has a tiny amber [island] around it; zoom in on it and ring it. The edge where blue meets amber glows white and is labelled at [jagged].
5. “Now let seven neighbors vote instead of one. The islands dissolve: a lone mislabeled point gets outvoted by its surroundings, and the boundary relaxes into something smoother.”
   The scoreboard counts up to [seven neighbors]: k = 7. The ring now has seven lines to its seven closest dots and a vote bar fills by majority. The island around the lone dot [dissolve]s and the white boundary [relaxes] into a smoother curve.
6. “Push on to twenty five voters and the map keeps softening. But there is a limit: ask everyone, and every question gets the same answer, wherever it sits.”
   The scoreboard rolls on to [twenty five]: k = 25 and the field softens further, the edge nearly a gentle curve. As it says [ask everyone] the ring links to all 80 dots and the whole field washes towards a single flat tint.
7. “We can measure this trade off honestly. Hide each point in turn, ask its neighbors to classify it, and count the mistakes. This is leave one out validation, run for real on these eighty points.”
   The plot slides left and shrinks; on the right a chart frame with six empty slots opens, labelled k = 1, 3, 7, 15, 25, 39. One by one a dot on the plot turns hollow as the voice says [Hide each point], its neighbors vote, and a red flash marks each miss as it says [count the mistakes].
8. “One neighbor makes nine mistakes, too twitchy. Thirty nine neighbors make eight, too blurry. The middle values settle around six or seven. The sweet spot is real, and it lives between the extremes.”
   The six bars grow to their heights: [nine mistakes] for k = 1 (tag it 'too twitchy'), then 6, 7, 7, 7, and for [Thirty nine neighbors] a bar of [eight] (tag 'too blurry'). The [six or seven] bars in the middle turn green, with a brace under them: 'the sweet spot'.
9. “One warning before you fall in love with this model. Its whole premise is that near means similar. In high dimensions, near quietly stops existing.”
   The chart fades. On the left a small round plot with the ring in the middle and a circle around it catching three close dots, tagged 'near = similar'. As it says [high dimensions], a tag explains the word, and all the dots drift out to the same distance from the ring, so [near quietly stops existing].
10. “Take one hundred random points and measure the gap between your nearest and farthest neighbor. In one dimension the nearest is two hundred forty times closer. In one hundred dimensions the gap shrinks to twenty nine percent.”
   Two big horizontal bars. For [one dimension] a long bar ends at 243.7. For [one hundred dimensions] a tiny bar ends at 0.29, which the voice calls [twenty nine percent]. Above them, the formula and the setup: 100 dots, nearest and farthest from the ring.
11. “When everyone is roughly the same distance away, the closest voter is closest by accident. Distance based memory works beautifully in low dimensions, and dissolves in high ones.”
   A ring of dots all at the same distance around the question ring in the middle, one of them lit as the nearest, and the lit dot hops from dot to dot: it is [closest by accident]. The stage then splits: 'low dimensions' with a green tick and the smooth map, 'high dimensions' with a red cross and the dots at equal distance, as it says [dissolves in high ones].
12. “That is nearest neighbors: no training, all memory, and one dial. Small k memorizes the noise, large k blurs the signal, and validation, not intuition, tells you where to stand.”
   One clean image: the smooth k = 7 map with the ring on it, a k dial beneath it with the six leave-one-out bars (9, 6, 7, 7, 7, 8). As it says [Small k memorizes the noise] the left end of the dial lights; at [large k blurs the signal] the right end lights; at [validation] the green bars light.

## 2. Decision Trees: Twenty Questions with Data

One large square holds 90 dots, blue and amber. It is cut again and again: first a vertical cut at x = 0.47, then a horizontal cut on the left part at y = 0.59, until three rectangular rooms, each tinted by its majority colour, form a staircase boundary. A big entropy meter in the corner shows how mixed the current room is. Last frame: the square with its three rooms, the staircase edge and the three-step recipe.

0. “A decision tree plays twenty questions with your data. Ninety labeled points, two colors, and one goal: sort them with the fewest, sharpest yes or no questions.”
   Ninety dots appear on a big square, blue and amber, mixed. At [ninety labeled points] the number 90 sits in the corner; at [yes or no questions] a big 'yes / no?' bubble pulses over the square.
1. “First we need a score for how mixed up a room is. Entropy measures exactly that: this room holds both colors thoroughly shuffled, so it sits near one full bit of uncertainty.”
   A horizontal meter from 0 to 1 bit fills up to 0.93 as it says [one full bit]. A pure room would be 0, a perfect 50/50 mix is 1. The whole square is shaken as [thoroughly shuffled]. The formula sits beside the meter.
2. “A good question splits the room so the two sides, taken together, are purer than the whole. The drop in entropy is called information gain, and the tree is simply greedy for it.”
   A vertical line cuts the square; two small meters appear, one per side, both shorter than the big one. The gap between the old meter and the new ones is highlighted as [information gain]. A tag reads [greedy], with an arrow to the biggest gap.
3. “So the tree tries every possible cut. Watch it sweep a vertical line across the data, computing the true information gain at every stop. The curve below is that measurement, live.”
   A white vertical line [sweep]s left to right across the square. Below it a curve draws itself, height = information gain at the line's position, [computing the true information gain at every stop]. The line leaves a ghost trail on the curve. Label the curve [The curve below].
4. “The winner is a cut just left of the middle, at forty seven hundredths. It buys about four tenths of a bit. That single greedy choice becomes the root of the tree.”
   The sweep stops at the peak: the cut locks in as a thick white line at [forty seven hundredths] and a marker sits on the curve's top at [four tenths of a bit]. A first node, the root, appears next to the square holding the question 'x ≤ 0.47?'.
5. “The right side came out nearly pure, a quarter bit of entropy. The left side is still a mess at nine tenths of a bit. So the tree asks its next question there, and only there.”
   The two sides get meters. The right side, [nearly pure], is tinted amber with a tiny meter at 0.25 bits. The left side is [still a mess] with a big meter at 0.89 bits; it pulses. A pointer says 'ask here next'.
6. “Same search, new room: sweep a horizontal cut across just the left region. The gain peaks hard at fifty nine hundredths, worth six tenths of a bit. Cut there.”
   The right side dims. Inside the left region only, a white horizontal line [sweep]s up and down while a second curve draws gain at each height. It peaks at [fifty nine hundredths] and the line locks in at 0.59 with the value 0.62 bits as [six tenths of a bit]. A second node joins the tree.
7. “Two questions, three rooms, each answered by its majority color. Eighty six of the ninety points are now sorted correctly, and the decision boundary is an axis aligned staircase.”
   The square now has [three rooms], each flooded with its majority colour (two amber, one blue). The [decision boundary] is traced as a white staircase. The four dots that sit in the wrong colour are circled and a counter reads 86 of 90.
8. “That staircase is the signature of trees: every question slices along one axis, so the map is always rectangles. Elegant for rules like this one, clumsy for smooth diagonal truths.”
   The staircase edge glows. Beside it a thin diagonal line is drawn dashed; the staircase tries to follow it in tiny steps. Tag the steps [rectangles] and the diagonal [clumsy for smooth diagonal truths].
9. “And the four points still wrong? Keep asking questions and the tree will happily carve a private room for every one of them, memorizing noise. Perfect on training data, brittle on the future.”
   Zoom on the four circled dots. The tree will [Keep asking]: a tiny room is carved around each of them, one by one, until a counter reads 90 of 90 on the training data. Then fresh grey dots drop in and several land in the tiny rooms with the wrong colour: [brittle on the future].
10. “So real trees are kept small: limit the depth, require a minimum room size, or prune afterward. Knowing when to stop asking is most of the craft.”
   Three controls appear in a row over the tree, one lit per phrase: a ruler for [limit the depth], a small 'min room size' dial for [require a minimum room size], and scissors cutting a branch for [prune afterward].
11. “That is a decision tree: measure the mess with entropy, greedily buy the biggest drop, recurse into whatever stays messy, and stop before you start memorizing. Next: what happens when trees vote.”
   One clean image: the square with its three tinted rooms and the staircase edge, the small tree beside it with two cuts, the entropy meter dropping from 0.93 to 0.25 on the right. Three chips light at the words [measure the mess with entropy], [greedily buy the biggest drop], [stop before you start memorizing]. At [what happens when trees vote] a faint row of small trees fades in at the edge.

## 3. Ensembles: The Wisdom of Weak Learners

One wide plot. First it holds 60 noisy dots around a smooth hidden curve and a single jittery staircase of one tree; then thirty staircases pile on and a thick average line smooths out between them. At the halfway point the plot is wiped and becomes a 60-dot two-cloud picture where stump cuts accumulate and the dots swell and shrink with their weights. Last frame: two panels side by side, 'average' and 'stack', with the Kaggle bar.

0. “Sixty noisy measurements of a smooth hidden curve. Fit one decision tree and it gives you this: a jittery staircase that chases every bump in the noise.”
   A faint smooth sine-like curve is drawn, then [sixty noisy measurements] scatter around it as dots. One orange staircase line, the [jittery staircase] of a single decision tree, draws across them and visibly jerks at every bump.
1. “The tree is not wrong on average, it is unstable. Resample the data and the staircase jumps somewhere else. High variance is the disease.”
   The 60 dots reshuffle slightly [Resample the data] and the staircase [jumps somewhere else]: three snapshots of the staircase flash in different shapes. A tag next to them explains the word at [High variance].
2. “Here is the bagging cure. Draw thirty fake datasets by resampling your one real dataset with replacement, and fit a full tree to each. Thirty opinions, all plausible, all different.”
   A pile of 30 small copies of the dataset stacks up on the left as [thirty fake datasets] with a tag for [with replacement]. Thirty staircases, [all different], grow across the plot, each in a thin translucent orange.
3. “Each individual tree is as twitchy as ever. But their errors point in different directions, so when you average them, the twitches cancel.”
   At one spot on the curve the thirty staircases are seen pointing up and down in different directions: arrows. As it says [average them] a thick bright line lies over them and the twitches cancel, leaving a smooth curve.
4. “At one fixed input, one tree wobbles by nearly six hundredths. The thirty tree average wobbles by about one hundredth: variance about twenty eight times smaller.”
   A vertical line at x = 0.3 cuts through the plot. Beside it two dot-strips: for [one tree] the predictions spread wide (std 0.058); for the [thirty tree average] they bunch tight (std about 0.011). A sum underneath shows the ratio [twenty eight times smaller].
5. “Averaging independent errors divides variance by the number of voters. That single line of statistics is the heart of the random forest, though its trees are never fully independent.”
   A small forest of 30 tiny tree icons feeds one big bar chart. The bar for 'one voter' is tall; the bar for [the number of voters] equal to 30 is thirty times shorter. A formula appears at [Averaging independent errors]: variance ÷ voters. A small forest icon caps the line at [random forest].
6. “Bagging trains its voters in parallel and lets them be strong. Boosting does the opposite: train weak learners one at a time, and make each one obsess over the mistakes of the last.”
   The plot slides away. Left, a row of thirty trees side by side, big and strong, labelled [in parallel]. Right, a chain of small weak trees one after another with arrows, each with a red mark on what the last one got wrong: [one at a time] and [obsess over the mistakes].
7. “Sixty points, and the weakest learner imaginable: a stump, one axis cut. Every point starts with equal weight. Round one draws the best single cut it can, and misclassifies four points.”
   The stage is a new plot with 60 equal-sized dots in two clouds, blue and amber ([Every point starts with equal weight]). A vertical stump cut appears: one white line, [a stump]. Four dots on the wrong side flash red as it says [misclassifies four points].
8. “Now the reweighting. Every point the stump got wrong grows heavier, everything it got right shrinks. Watch the mistakes swell: the next learner has no choice but to care about them.”
   Each wrong dot [grows heavier]: they swell to big dots; every dot it got right [shrinks]. The next learner's cut line is drawn faintly, being pulled towards the swollen dots.
9. “Round two cuts where the heavy points now live. Reweight again, cut again. Each stump earns a voting weight from its accuracy, and the ensemble is their weighted vote.”
   [Round two] a second stump cuts where the big dots now are. The dots reweigh, and a third stump will [cut again]. Each stump shows a vote bar, longer for a more accurate stump, [voting weight from its accuracy], and a plus sign joins them into one [weighted vote].
10. “Six rounds of this, all computed for real. The training error falls from four mistakes to one to zero by round five. No single stump can separate these clouds; the weighted committee of six does.”
   All six stump lines sit on the plot as the rounds tick from 1 to 6; the combined boundary is drawn as a bent edge between the clouds. The counter of ensemble mistakes reads [four] after round 1, [one], then [zero] by round five, and stays at zero. Six stump icons are [the weighted committee of six].
11. “Two ways to turn weakness into strength: average errors away, or stack specialists on failures. In 2015, 17 of 29 Kaggle winners used XGBoost, a boosting system.”
   Two panels. Left, the bagged trees averaged into one smooth curve, tagged [average errors away]. Right, the stump chain stacked, tagged [stack specialists on failures]. Underneath, a bar of 29 small boxes with [17] filled in amber and the rest grey, labelled XGBoost.

## 4. Support Vector Machines: The Widest Street

One 20-dot plot, ten blue and ten amber in two clouds, with a clear gap between them. Many lines fan across it, then one line grows a wide empty street with two curbs; three dots touch the curb. The plot is then joined by the four XOR corners, and the same picture bends into curved boundaries after the kernel. Last frame: the street with three ringed support vectors, and the XOR plot with its curves.

0. “Twenty points, two classes, clearly separable. The question sounds trivial: draw the line between them. But look, infinitely many lines get every point right.”
   Twenty dots appear, ten blue, ten amber, two clouds with a gap. As the voice says [infinitely many lines], a dozen different straight lines fan through the gap, each separating the colours perfectly, each with a green tick.
1. “Some of those lines pass uncomfortably close to the data. One nudge of noise at test time and they misfire. Which line should you trust?”
   Two of the lines graze the nearest dots and pulse red. A fresh white test dot is pushed by [One nudge of noise] across one of the close lines and flips colour, [misfire]. The question [Which line should you trust?] hangs over the plot.
2. “The support vector machine gives a principled answer: pick the line with the widest empty street between the classes. Maximize the margin, the buffer of safety on both sides.”
   All the lines fade except one. It grows two parallel curbs that widen into a [widest empty street] until they touch the dots; the street is shaded. A brace across it is tagged [margin].
3. “This street is solved exactly on these twenty points, not sketched. Its width comes out to one point two seven, and no wider street exists that keeps every point outside.”
   A ruler lies across the street and reads 1.27 as the voice says [one point two seven]. Wider streets are tried and bump into dots, marked red: [no wider street exists]. The formula appears beside it.
4. “Now the strange, beautiful part. Only three points touch the curb. They are the support vectors, and they alone determine the street. Every other point could vanish without moving it.”
   [Only three points] touch the curb: three dots light up with rings and are tagged. The other seventeen dim and, one by one, fade out ([could vanish]) while the street does not move at all.
5. “Real data often overlaps. A soft margin lets points into the street for a penalty each. C sets the penalty; smaller C means more regularization.”
   Real data [overlaps]: two dots, one of each colour, are pushed across the plot so the clouds meet. The street keeps its shape but the strays that sit in it are tied to the curb by little springs labelled penalty: the [soft margin]. A slider C beside the plot: pull it to [smaller C] and the street widens and tolerates more strays.
6. “But some problems have no street at all. The exclusive or pattern: matching corners belong together, opposite corners apart. Sweep every possible line, and every one of them fails.”
   A new square plot with four corner dots: blue at two matching corners, amber at the other two. As it says [Sweep every possible line], a white line rotates and slides through every angle and position, and each time it shows a red cross [every one of them fails].
7. “The kernel trick fixes this without leaving flatland. Replace each dot product with a kernel, here the dot product plus one, squared. The machine then works in a space where a flat street exists.”
   The formula lands big: dot product plus one, squared. At [kernel] the four corner dots lift off the page into a space above it, and a flat sheet slips between the blue pair and the amber pair as a [flat street exists].
8. “Solve the same maximum margin problem through that kernel, and project the answer back down. The straight street upstairs lands here as curves: the four corners split perfectly, plus one and minus one exactly.”
   The flat sheet will [project the answer back down]: on the 2-D square the straight cut becomes [curves] that wind between the corners. Each corner shows its score: +1 on the two blue corners and −1 on the two amber ones, [plus one and minus one exactly].
9. “That is the support vector machine: demand the widest street, let a handful of boundary points carry the whole model, and when no street exists, borrow one from a higher dimension through a kernel.”
   One clean image in two halves: on the left the street with its three ringed support vectors and the width 1.27; on the right the XOR square with its curved boundaries and +1/−1 on the corners. At [widest street] the left half lights, at [borrow one from a higher dimension] the right half lights.

## 5. Clustering: Structure Without Labels

One big plot of dots. First 120 grey dots with no labels; three centers are dropped in a far corner and slide to the middle of their points as the dots change colour, until three clean blobs. Then the plot is replaced with a broad cloud of 70 dots next to a tight cluster of 30; a boundary cuts them badly, and two soft circles learn their own sizes and fix it. Last frame: five small thumbnails, one for each chapter, in a row.

0. “Every model so far was handed labels. Now take them away. One hundred twenty points, no colors, no answers, and one suspicion: there is structure hiding in here.”
   A huge cloud of [one hundred twenty points] fades in, all plain grey. A '?' hangs over it: [no colors, no answers]. A faint question mark shimmers over the denser patches as [structure hiding in here].
1. “K-means is the classic two step dance. Drop three centers anywhere, even somewhere terrible like this corner. Then repeat: assign every point to its nearest center, and move each center to the middle of its points.”
   Three coloured centers drop into the far bottom-left corner, [somewhere terrible]. Then a loop badge turns: [assign every point to its nearest center] (dots take a center's colour) and [move each center to the middle of its points] (the centers slide).
2. “Watch the real run. First iteration: everything belongs to the corner, so the centers lurch toward the crowd. Total squared distance plummets from seven hundred to seventy seven.”
   First iteration: every dot takes the colour of a corner center, then the centers [lurch toward the crowd]. A meter at the side shows the total squared distance dropping from 707 to 77 as it says [seven hundred to seventy seven].
3. “Assign, average, assign, average. By the fifth pass nothing moves: thirty five is where this start stops. Each step lowers the number, so it always settles.”
   The loop badge spins four times while the meter reads 77, 38, then [thirty five] and holds at 35 on the [fifth pass]. A tag ties the end of the bar: 35 is where this start stops, with a ghost bar to its right marked 'another start can stop higher'.
4. “Three clean clusters, recovered from a hostile start with no labels anywhere in sight. When the data really is round blobs of similar size, k-means is close to unbeatable.”
   The three centers sit at the middle of three clean, round, same-sized blobs in three colours. A tag reads [round blobs of similar size] beside a green tick. 'no labels used' is stamped on the corner.
5. “But its one rule, nearest center wins, hides an assumption: clusters are the same size and shape. Here is a broad scattered cloud next to a small tight one. Run k-means to convergence.”
   The plot is replaced by a [broad scattered cloud] of 70 dots next to a [small tight one] of 30 dots. Two centers are dropped on them and [Run k-means to convergence] flashes as the loop turns. A tag asks whether the two are the same size and shape.
6. “The boundary lands halfway between the centers, and the tight cluster steals nine points from the broad one. K-means cannot say a cluster is wide; distance is its only language.”
   A white vertical line, [halfway between the centers], splits the plot. Nine dots of the broad cloud that sit just across the line flash and flip to the tight cluster's colour: [steals nine points]. A counter reads 9.
7. “The fix is to let each cluster be a gaussian with its own spread and its own share of the data, and to make membership a probability instead of a verdict. Fitting this is the expectation maximization dance from the generative modeling book.”
   The white line fades. Each cluster gets its own soft circle, [its own spread], a wide one and a small one; a dot near the edge gets a two-colour pie, [a probability instead of a verdict]. A loop badge spins: guess memberships, refit, repeat ([expectation maximization]).
8. “Same two steps, but soft. Watch the circles learn: one grows to spread sixty four hundredths, the other shrinks to sixteen, and the weights settle at seventy thirty. The boundary slides off the small cluster.”
   The circles [learn]: one grows to a spread of 0.64, the other shrinks to 0.16, and a bar splits into 70% and 30% as it says [seventy thirty]. The boundary [slides off the small cluster].
9. “Every point k-means stole now sits on the correct side, and the mixture gets all one hundred points right. K-means is this model with the spreads forced equal and the probabilities rounded.”
   The nine stolen dots flash and snap back to the broad cloud's colour: [stole] reversed. A counter reads 100 of 100 right, as it says [all one hundred points right]. A toggle slides: spreads forced equal and probabilities rounded turns the soft circles into k-means' hard line.
10. “That closes the tour: memory, questions, committees, margins, and structure without labels. Five small machines, five ideas.”
   Five small thumbnails slide into a row, one for each chapter: dots with the map ([memory]), the staircase ([questions]), the tree-and-stump stack ([committees]), the street ([margins]) and the soft circles ([structure without labels]).
