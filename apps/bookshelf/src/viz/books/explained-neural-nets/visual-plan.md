# Neural Networks: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark background, one big plot that fills most of a phone-width stage, with generous margins. Dots are large, lines are thick, and numbers are huge (60 px or more) and sit in an empty corner, never over data. At most three words of text on screen at once besides numbers. Nothing sits still for long: the model line is always slowly moving, easing, or being re-drawn. Accent teal (#198a8a) is used only for the chapter number, the dial / slider handle and big number captions. Fade rather than pop. Small captions never overlap the plot.

- **Blue family**: big solid blue dots, about the size of a thumbnail on a phone; class +1 (#3b82f6)
- **Rose family**: big solid rose dots, same size as the blue ones; class -1 (#e5547c)
- **The model**: one thick amber line or curve (4 px or more), the thing that learns. It is always the brightest thing on the stage (#f2a33a)
- **The truth**: a thin pale grey ghost curve that is never labelled as data; it only appears when the chapter says the truth is hidden or known (#9aa5b1)
- **Held-out point**: a hollow ring in the family colour (or white ring on a curve chapter) instead of a solid dot: a point the model never trained on (#ffffff)
- **Error whisker**: a short vertical segment from a point to the model's curve; its length is the miss (#e5547c)
- **Right / settled**: green ring or tick: a point on the correct side, or the best setting (#3cb371)

## 1. The Perceptron

One big square plane filling the stage, holding 32 large dots (16 blue, 16 rose) and one thick amber line cutting through it. At first the line is a bad guess. It then swings, nudge by nudge, as eight corrections are replayed, and ends cleanly between the two families with blue territory tinted on one side and rose on the other, and a green ring on every dot.

0. “Thirty two points, two families. Every dot is an example, and each one carries a label: blue or rose.”
   Empty plane. The 32 dots pop in a few at a time, blue ones landing upper right, rose ones lower left, as [Thirty two points] is spoken, with a big counter 32 in the corner. When [blue or rose] is spoken the two families flash their colour once and a small legend appears: blue = +1, rose = -1.
1. “You want a rule that tells them apart. The simplest rule there is: a straight line through the plane.”
   The dots stay. A thick amber [straight line] draws itself across the plane from edge to edge, keeping the plane in view. A tiny caption beside it: 'a rule = a line'.
2. “A line is just two weights and a bias. Take any point, and the sign of the weighted sum says which side you are on.”
   Slide the amber line's equation in at the top: [two weights and a bias] pops three big coloured numbers w1, w2, b into view, with the formula sign(w1·x + w2·y + b) under them. Then [Take any point]: one dot lights up with a white ring and a small + or - sign appears over it as [the sign of the weighted sum] is spoken. A thick teal arrow w sprouts from the line, perpendicular to it, pointing to the + side, and the plus half of the plane gets a faint tint as [which side you are on] is spoken.
3. “This first line is a bad guess. Eighteen of the thirty two points sit on the wrong side of it.”
   With the bad line on the plane, every dot on the wrong side gets a warm ring as [Eighteen] is spoken, and a big counter reads 18 of 32, with the ring count ticking up in time with the voice. The line looks obviously wrong, cutting through both families.
4. “The perceptron fixes it with one embarrassingly simple move. Visit the points, and whenever one is on the wrong side, nudge the weights toward it.”
   The 18 rings fade to one. A white 'visit' marker starts hopping from dot to dot in a shuffled order, a bright flash at each dot that is already right and nothing happens to the line; when it lands on a wrong one [nudge the weights toward it] the arrow w gives a small twitch toward that dot. Show the update rule big: w ← w + y·x, b ← b + y.
5. “Here is the first mistake the sweep finds: a rose point stranded on the blue side of the line.”
   The marker stops on one rose dot sitting on the blue side. Zoom the camera slightly toward it. A big warm ring and a label [rose] 'wrong side' appear around it. A counter in the corner reads 'update 1'.
6. “Add its coordinates to the weights, flipped by its label. The weight vector tilts, and the whole line swings toward putting that point right.”
   A small arrow from the origin to the dot's coordinates grows as [Add its coordinates]; it flips direction (turns to the opposite side) as [flipped by its label] is spoken because the dot is rose. It then hangs off the tip of the teal arrow w. As [The weight vector tilts] is spoken the teal arrow rotates to the new w, and as [the whole line swings] is spoken the amber line swings, with the dot ending closer to the right side. Show w before and after as two small number pairs.
7. “Next, a blue point stranded on the rose side, so the same move runs in reverse. Each nudge is one honest correction: no calculus, no learning rate to tune.”
   The marker finds a blue dot sitting on the rose side. Same picture as before but the correction arrow is not flipped this time, so it points the other way: [the same move runs in reverse]. The line swings again. A second counter reads 'update 2'. As [no calculus, no learning rate to tune] is spoken, show a small strike-through over the words 'derivative' and 'step size', then leave them out.
8. “One more stray, one more nudge. Notice the line never moves unless a point is wrong. Mistakes are the only teacher this algorithm has.”
   A third stray dot is ringed [one more stray] and the line swings a third time. Then the marker passes over several correctly classified dots in a row, and each time a tiny label shows 'no change' while the line stays perfectly still as [the line never moves unless a point is wrong] is spoken. Big caption: Mistakes are the teacher.
9. “Now let it run at full speed. It keeps cycling through the shuffled points, and every wrong answer buys one more correction.”
   Speed up. The marker whips around the shuffled dots in loops; the line wobbles and settles, one flash and one swing per mistake. A tally in the corner counts up from 3 to 8 as [every wrong answer buys one more correction] is spoken, with a thin pass counter 1, 2, 3 ticking at the end of each loop.
10. “Then a full pass finds nothing left to fix. Eight mistake driven updates in total, over four passes: that is the whole training run, counted honestly.”
   The marker does a final pass and every dot passes with a green flash, the line frozen as [a full pass finds nothing left to fix] is spoken. Then the big tally: 8 updates · 4 passes appears centred, with the fourth pass labelled 'clean'.
11. “Check every point: all thirty two now land on the correct side. Blue territory on one side of the line, rose on the other.”
   A green ring sweeps across all 32 dots from left to right as [Check every point] is spoken, with a counter 32 of 32. As [Blue territory on one side] is spoken the plane tints blue on one side of the amber line, and as [rose on the other] the other side tints rose.
12. “That is the perceptron, from nineteen fifty eight: a line that learns by being wrong, one nudge at a time.”
   Pull back to the whole picture: the amber line now sits cleanly between the families. Caption in big type: 1958. A thin teal underline draws under [a line that learns by being wrong].
13. “And it comes with a promise: whenever a separating line exists, this loop is guaranteed to find one. Next up, what happens when no straight line can do the job.”
   The tinted plane stays. As [whenever a separating line exists] is spoken, a green 'guaranteed' stamp appears at the corner. As [Next up] is spoken, a small second picture slides in at the edge: four dots in a square, two blue on one diagonal and two rose on the other, with the amber line trying one direction after another and always missing one. Last frame of the chapter: the clean separated plane on the left, the unsolvable four-dot square on the right with a question mark.

## 2. Activation Functions

One big plot with one thick amber curve, the wire, that starts as a plain straight line, gets a bend, collects bends, and finally becomes the fitted wave of a 16-hinge network lying on a pale target wave. The curve is the same object all chapter; only its shape changes.

0. “Last time, no single line could split four points. A network stacks layers, but here is the trap: if every layer is a straight line, stacking buys you nothing.”
   Open on the four-dot square from the end of chapter 1 for a second, with 'one straight line can't split these four' under it. It shrinks away and the stage becomes a plot with a single amber straight line. As [stacks layers] is spoken two small boxes marked 'layer' appear, one feeding the other. As [if every layer is a straight line] is spoken both are drawn as little straight lines. As [stacking buys you nothing] is spoken a big grey '= one line' appears next to them.
1. “Take one linear layer. Now feed its output through a second linear layer, and watch what happens to the shape.”
   The plot: a first straight line f1(x) drawn amber, its equation under it. As [Now feed its output through a second linear layer] is spoken, a second straight line f2 is drawn in rose and each point of the first line is carried across to it by thin vertical connectors (the line is fed into the second). As [watch what happens to the shape] is spoken, the point cloud of the composed outputs forms a trace.
2. “It is still a straight line. The slopes multiply, the offsets fold together, and two layers collapse into one.”
   The traced result lies on one straight line. As [The slopes multiply] is spoken, a big '0.7 × −1.4 = −0.98' appears. As [the offsets fold together] is spoken, '−1.4 × (−0.3) + 0.5 = 0.92' appears. As [two layers collapse into one] is spoken, the two lines merge into a single amber line labelled y = −0.98x + 0.92.
3. “Stack a hundred linear layers and you have still built a single line. All that depth, wasted.”
   A stack of lines, many thin layers, appears and piles up, with a counter running 2 … 10 … 100 as [a hundred linear layers] is spoken. The stack squeezes onto the same single amber straight line. Caption: 100 layers = 1 line.
4. “So we bend the wire. Between the layers we insert one tiny nonlinearity: the rectified linear unit.”
   The straight line is bent. A big thin hinge function appears between two layer boxes as [we bend the wire] is spoken: the amber line gets a single kink. As [the rectified linear unit] is spoken the formula max(0, z) appears big, and 'ReLU' beside it as its short name.
5. “It zeroes out negative inputs and passes positive ones straight through. The result is a hinge: one flat piece, one sloped piece, a single bend.”
   Zoom onto the hinge. As [zeroes out negative inputs] is spoken, the left half is drawn flat on zero, with a rose bar going down to the axis. As [passes positive ones straight through] is spoken, the right half is drawn as a rising slope. As [a single bend] is spoken, a ring marks the one kink at the origin and two small labels appear: 'flat piece' and 'sloped piece'.
6. “Now shift a few hinges left and right, scale them, and add them up. Each one contributes its own bend to the sum.”
   Four copies of the hinge slide into place at different positions on the plot as [shift a few hinges left and right], each in a different soft colour. As [scale them] is spoken they stretch up or flip down. As [add them up] is spoken a thick amber curve is drawn as their sum, and each kink of the sum pulses in the colour of its hinge.
7. “The straight line has become a piecewise curve. Every kink marks a place where one hidden unit switches on.”
   The coloured hinges fade and only the amber piecewise curve remains, drawn thick. At each of its four kinks a small switch icon flips on as the voice reaches [one hidden unit switches on]; the kinks are numbered 1 to 4.
8. “Time for the real thing. Here is a wavy target curve, and a genuinely tiny network: one input, sixteen hidden hinges, one output.”
   Clear the hinges. A pale grey wavy [target curve] draws itself across the plot, labelled 'target'. A small diagram appears beside the plot: one input dot, a column of sixteen small hinge icons, one output dot, with big numbers 1 · 16 · 1 under it.
9. “At the start the weights are random, so its guess is nonsense. We train it with plain gradient descent on the squared error.”
   The amber curve of the untrained network appears as [the weights are random]: a messy, nonsense curve far from the target, with whiskers to the target at a few points. The loss number appears in a corner, big. As [plain gradient descent on the squared error] is spoken the whiskers are drawn as squares for one second.
10. “Watch it learn. Every frame you see is the real output of this network at a real step of training — nothing here is faked.”
   [Watch it learn]: replay the real training. The amber curve morphs through snapshots as an epoch counter runs, and a 'real run' tag sits next to the counter; as [the real output of this network] is spoken the tag pulses. The viewer should see the curve jump quickly in the first moments and then slowly refine.
11. “The loss in the corner falls as the curve pulls itself onto the target. Most of the progress comes early; the rest is refinement.”
   A loss line chart in the corner traces the real training loss, dropping steeply and then flattening as [Most of the progress comes early] is spoken. A marker on the chart follows the epoch counter. The big number falls to its final value.
12. “By the end the fit is nearly perfect — a smooth-looking wave built entirely out of straight pieces.”
   The amber curve lies on the target, drawn as a smooth-looking wave. The grey target and amber curve overlap. As [straight pieces] is spoken, zoom in until the segments are visible as straight pieces joined at kinks.
13. “Look closely: the bends sit exactly where the hidden units switch on. That is the secret: without a bend between layers you only get a line, and the hinges supply the bends.”
   Back out. Draw a small tick on the x axis at each hidden unit's kink position, [the bends sit exactly where the hidden units switch on]; each tick lines up with a visible bend in the amber curve. Final frame: the fitted wave on the target, kinks marked, with the three words: hinges supply bends.

## 3. The Loss Landscape

One big colour-mapped plane, the loss landscape, filling the stage: horizontal axis is the wave's speed b, vertical axis is its height a, colour is the loss, dark and low is good. A small inset in a top corner shows the data and the candidate curve for the point currently under the finger. A ball rolls on the plane at the end. The plane stays on screen all chapter.

0. “Here's a tiny model with just two knobs: one sets the height of a wave, the other sets how fast it wiggles. We want it to fit these noisy points.”
   On a black stage, 40 noisy dots across a sine-like wave appear in the large left half of the stage. As [one sets the height of a wave] is spoken, the amber curve grows taller and shorter between two guide lines marked a. As [the other sets how fast it wiggles] is spoken, the amber curve compresses horizontally, with 'b' labelled. Formula: y = a·sin(b·x).
1. “Every possible fit lives at one point in this plane. Slide the point, and the curve follows — one point, one curve.”
   A big plane appears on the right (b across, a up), and one bright dot sits on it as [Every possible fit lives at one point]. When [Slide the point] is spoken, the dot moves across the plane and the amber curve on the left morphs in lockstep. A thin line ties the point to its curve.
2. “Watch the whiskers: they measure how far the curve misses each data point. Squaring and averaging them gives a single number — the loss.”
   At the point, whiskers shoot vertically from each of the 40 data dots to the amber curve as [the whiskers] is spoken, their lengths varying. As [Squaring and averaging] is spoken, the whiskers turn into little squares that stack into one bar. A big number appears: the loss, which changes live as the point is moved a little.
3. “Now color the whole plane by that number. This is the loss landscape: the terrain every training run has to cross.”
   A colour wash floods the whole plane as [color the whole plane by that number]. Dark teal means low loss, bright warm means high loss. A colour bar appears at the edge labelled 'loss'. The inset shrinks to the corner and the plane takes the stage as [the terrain every training run has to cross] is spoken.
4. “It isn't a smooth bowl. Because the wiggle knob lives inside a sine wave, the surface ripples — and the terrain gets interesting.”
   A horizontal slice, i.e. the loss along a at fixed a = 1.0, is drawn above the plane as [the surface ripples], showing a wavy profile with several dips, compared against a single smooth bowl in grey labelled 'a bowl would be one dip'. The ripples on the plane glow.
5. “Here the ground is flat, yet it's no valley: downhill in one direction, uphill in the other. That's a saddle point, where gradients slow to a crawl.”
   The camera pushes in on the flat ridge at a = 0, near b = 1, where a marker appears: the saddle. As [downhill in one direction, uphill in the other] is spoken, two arrows leave the marker, one pointing down the slope (green) and one pointing up the slope (rose). As [gradients slow to a crawl] is spoken, a tiny ball placed there moves very slowly, with a speed readout nearly zero.
6. “And over here, a shallow dent: a wave with the wrong speed that happens to fit the noise a little. A local minimum — a real valley, just not the best one.”
   Camera moves to a shallow dark dent at about b = 3.4, a ≈ −0.09. A ring labels it 'local minimum'. The inset shows its curve: a fast wiggle through the noise. As [a real valley, just not the best one] is spoken a depth gauge compares the dent with the deepest valley: 0.607 vs 0.073.
7. “Notice the symmetry: flip both knobs and you trace the same curve, so the best fit shows up twice. Two deepest valleys, one identical model.”
   The camera pulls back. As [flip both knobs] is spoken, the plane is mirrored through its centre in an animation and a second deepest valley is lit at the opposite corner. The inset shows two different (a, b) values giving exactly the same curve. Both valleys get a green ring.
8. “Now drop a ball on the surface and let gradient descent roll it downhill. From this starting point, it slides straight into the shallow dent — and stays.”
   A white ball is dropped onto the plane at the upper left. As [let gradient descent roll it downhill] is spoken, it rolls, leaving a trail, and at [slides straight into the shallow dent — and stays] it settles in the dent at b ≈ 3.4 and does not move. A step counter runs and stops.
9. “Look left: the fit it found is barely better than a flat line. Nothing went wrong — the walk just started in the wrong basin.”
   The inset fills the left half again: the amber curve from the dent is a fast wiggle that barely follows the data. A flat dashed line at zero is drawn for comparison with a number under each: the flat line's loss, and the dent's 0.607. As [barely better than a flat line] is spoken the two numbers sit side by side.
10. “Start somewhere else, and the very same rule rolls into the deepest valley. The curve on the left snaps onto the data.”
   The ball is lifted and dropped from a second start at the upper right. As [the very same rule rolls into the deepest valley] is spoken, it runs along a different path to the valley at b ≈ 2, a ≈ 1. As [snaps onto the data] is spoken, the left inset curve snaps onto the points and the loss number drops to 0.072.
11. “Same landscape, same rule, different start — the terrain decided the outcome.”
   Both trails stay on the plane, one ending in the dent and one in the deepest valley. As [Same landscape, same rule] is spoken the two start points are ringed. As [different start] is spoken their final losses (0.607 and 0.072) appear in the two end rings. The caption: same landscape · same rule · different start.
12. “Training a big network is a walk on a surface of this kind, with far more knobs. Learn to read the valleys, the saddles, and the basins, and you can start to read training.”
   The camera pulls back and the plane's colour smooths into a quiet map. As [the valleys, the saddles, and the basins] is spoken, the labels 'valley', 'saddle' and 'basin of the dent' appear one by one. Last frame: the landscape with both trails, and the three labelled places. A small note: a toy with two knobs; real networks have millions.

## 4. Overfitting

One big plot with a pale ghost of the hidden truth, 12 solid dots, and one thick amber polynomial curve whose degree is turned by a dial. As the degree rises the curve goes from a stiff line to the shape of the data to a wild thing that hits every dot. At the end the plot shrinks into the corner and the error-versus-degree chart takes the stage.

0. “Twelve noisy measurements. Underneath them is a smooth truth, drawn here as a ghost — in real life, you never get to see it.”
   A big empty plot. 12 solid dots appear one by one as [Twelve noisy measurements] is spoken, with a counter 12. A pale ghost curve draws under them as [a smooth truth, drawn here as a ghost], with the words 'hidden in real life' next to it; the ghost then fades to a quarter of its brightness.
1. “Start humble and fit a straight line, chosen by least squares. It is too stiff to bend with the data at all — this is underfitting.”
   An amber straight line drawn over the dots as [fit a straight line, chosen by least squares]; vertical whiskers from each dot to the line. As [too stiff to bend] is spoken the line is nudged toward the dots and springs back, never bending. A big caption: underfitting, and the error number 0.081.
2. “Now turn the degree dial. Each notch refits the polynomial from scratch, and around degree three the curve relaxes into the shape of the data.”
   A big dial appears at the bottom, labelled 'degree', set to 1. As [turn the degree dial] is spoken the handle moves to 2, then 3, and the amber curve is re-drawn from scratch at each notch with a short flash. At [around degree three] it rests at 3, and the curve follows the ghost closely. A caption: degree 3.
3. “Keep cranking. By degree eleven the curve threads every training point exactly, and the training error collapses to almost nothing.”
   The dial runs on from 4 up to 11 as [Keep cranking] is spoken; the curve wriggles more at each notch. At [degree eleven] it threads all 12 dots exactly: a green ring appears around each dot. The training error counter falls to almost nothing.
4. “But look between the points. To hit every measurement, the curve whips into wild swings that the truth never made.”
   The camera pulls back so the plot's vertical range widens. Between the dots the amber curve swings far up and down, off the grid. A bracket marks the spans between dots as [look between the points], and a big tag reads '±17.7'. The ghost truth is calm beside it.
5. “Now for the exam. Here are fresh measurements from the very same truth — points this curve has never seen.”
   Back to a normal zoom. Ten hollow rings appear along the ghost curve as [fresh measurements from the very same truth], a different shape from the solid dots, with the legend 'held out: never used for fitting'. They appear without moving the curve.
6. “The flexible champion misses them badly. It never learned the underlying shape — it memorized the noise in one particular sample.”
   Whiskers shoot from each hollow ring to the degree-11 amber curve as [misses them badly], most of them long. A big number reads test error 1.80. A small dot, 'training: 0.00003', sits next to it for the contrast. As [memorized the noise] is spoken, the amber curve's wiggles are highlighted where they chase single dots.
7. “So measure it properly. For every degree from one to eleven, refit and record two numbers: the error on the training points, and the error on the held out points.”
   The plot shrinks into the left half. On the right an empty chart appears: degree across (1 to 11), error up. As [For every degree from one to eleven] is spoken the dial runs 1 to 11 and at each notch two dots are placed on the chart: one for the training error (solid blue-white) and one for the held-out error (hollow). Legend: training, held out.
8. “Training error only ever falls. More flexibility always fits the past better, so that number can never warn you.”
   The training dots join into a line that only ever goes down, drawn thick, with a down arrow beside it. As [can never warn you] is spoken, a small 'no warning' badge flashes beside the falling line. The ending value 0.00003 is printed at its right end.
9. “Test error tells the real story. It falls, bottoms out, then climbs as the model starts memorizing. That U shape is overfitting, measured.”
   The held-out dots join into a curve that falls, bottoms out at degree 3 and climbs steeply. As [That U shape] is spoken a U is outlined faintly around it. As [overfitting, measured] is spoken, the rising right-hand side lights up in rose with a down-to-up label 'memorizing'.
10. “The bottom of the U is the sweet spot — degree three on this sample: flexible enough to learn the shape, too stiff to memorize the noise.”
   A green ring and a vertical line mark degree 3 at the bottom of the U as [the bottom of the U is the sweet spot]. The plot of the degree-3 curve slides back in beside the chart, close to the ghost, with the value 0.022 under it.
11. “That is the whole lesson. Fitting the data you have is easy — the real test is the data you will meet.”
   Final frame: the U-shaped chart centred with the sweet-spot ring at degree 3. As [Fitting the data you have is easy] is spoken the training-error line lights up. As [the real test is the data you will meet] is spoken the held-out curve lights up and the degree-3 curve on the ghost sits in a small inset. A big line of text: the real test is the data you will meet.

## 5. Regularization

One big plot of a degree-10 polynomial (the amber curve) on 12 training points and a pale ghost of the truth. First the curve is wild and its 11 coefficients are huge, drawn as bars under the plot; a lambda slider tames it; then the held-out error versus lambda appears; then eight crippled curves and their average replace it. The curve is the same object throughout.

0. “A fresh batch of noisy points, and the same trap as last time: a tenth degree polynomial with nothing holding it back.”
   A fresh plot with 12 new dots and a pale ghost curve appears as [A fresh batch of noisy points]. The amber curve is a wild degree-10 polynomial as [a tenth degree polynomial with nothing holding it back] is spoken; a tag reads 'degree 10 · no penalty'.
1. “It nearly threads every training point, and look at what that costs: the coefficients it needs are enormous. Near-perfect memory, terrible judgment.”
   The amber curve passes very close to every dot, with tiny whiskers, as [nearly threads every training point]. Eleven vertical bars appear under the plot, one per coefficient, and grow to huge heights as [the coefficients it needs are enormous] is spoken, with the biggest bar's value printed on it.
2. “So charge a price for complexity. Add a weight penalty to the loss: the training error, plus lambda times the squared size of the weights.”
   The loss is written out in big type: [training error] in blue-white, + in white, [lambda times the squared size of the weights] in rose. A rose bar labelled 'price' sits on top of a blue bar labelled 'miss'. A small label under lambda: 'lambda = how much we charge'.
3. “Now turn lambda up. Every curve you see is a genuine fit: for each lambda we solve the penalized equations and draw exactly what comes out.”
   A slider labelled λ appears under the plot with the handle at zero. As [turn lambda up] is spoken the handle slides right and the amber curve is re-drawn at each position, the number λ printed next to the handle. A tag 'each curve is a real fit' stays in the corner.
4. “And watch the bars. As lambda grows, the same coefficients shrink in lockstep, and the wiggles in the curve die with them.”
   The 11 bars under the plot shrink together as the slider moves, all at once, and the curve's wiggles die with them. As [shrink in lockstep] is spoken, a line connects the first bar's height and the wiggle's size. The biggest coefficient value prints and falls.
5. “But push lambda too far and the price is ruinous. The curve flattens out and stops listening to the data at all. That is underfitting.”
   The slider is pushed to the far right as [push lambda too far]. The amber curve flattens toward a straight, low line that ignores the dots; the whiskers get long. The bars shrink to almost nothing. A rose caption: underfitting. A training-error number rises.
6. “So there is a tradeoff. Plot the error on held out points against lambda, and a valley appears: too little penalty on the left, too much on the right.”
   A new chart replaces the bars: λ across (log scale, 10⁻⁶ to 10³), error up. As [the error on held-out points against lambda] is spoken, a hollow-dot curve is drawn as the slider sweeps, a valley appearing. Labels over the two sides: 'too little penalty' on the left, 'too much' on the right.
7. “The sweet spot sits partway up: enough penalty to silence the noise, not enough to erase the signal. We pay on the training points and do better on the held-out ones.”
   A green ring marks the bottom of the valley as [The sweet spot]. The slider jumps there and the curve is calm and close to the ghost. Two columns of numbers: 'training error' goes up from its value at λ = 0 and 'held-out error' goes down, an up arrow in rose and a down arrow in green. As [do better on the held-out ones] is spoken, only the held-out number lights up.
8. “There is a stranger way to buy the same insurance. Instead of shrinking every weight, randomly silence some of the building blocks entirely.”
   The slider and chart fade. Eleven small blocks, one per polynomial term (1, x, x², …, x¹⁰), stand in a row under the plot. As [randomly silence some] is spoken, about half of them go dark at random, with a flicker. A caption: dropout.
9. “Each of these eight curves is a real fit that only got to use a random subset of the polynomial terms. On its own, every one of them is crooked.”
   The plot shows eight thin amber curves at once, each drawn in turn as [Each of these eight curves] is spoken, each with its own pattern of lit blocks under it. Each is visibly crooked, some off in different directions. Under each curve a held-out error number is printed.
10. “But average them, and their private mistakes tend to cancel. The mean of the ensemble has less error than the typical member does.”
   The eight curves are added into a thick amber average curve as [average them]. The curve sits close to the ghost. Two numbers appear side by side: 'typical member: held-out error' (the mean of the eight members' errors) and 'the average of the curves' with a smaller number, as [less error than the typical member does] is spoken.
11. “That is dropout in spirit: train a crowd of crippled models that share their weights, and let the crowd itself be the regularizer.”
   The thin curves fade into one crowd of faint ghosts behind the average. A small picture appears beside it: one network with some units crossed out, repeated as many thin copies. As [share their weights] is spoken, a single set of weights is drawn under all copies. Caption: a crowd of crippled models.
12. “Either way, regularization is the same bargain. Accept a worse fit on the data you have, and buy accuracy on the data you have never seen.”
   Final frame: the plot is centred with the ghost, the chosen ridge curve and the ensemble average both close to it. As [a worse fit on the data you have] is spoken the first column lights up: 'fit on data you have: worse'. As [accuracy on the data you have never seen] is spoken the second lights up: 'data you've never seen: better'. Each carries its real numbers from lines 7 and 10. One caption: one bargain.
