# Training: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark, calm stage, one large object at a time. Big thick lines and a few big words, never small print. Numbers are large and sit right beside the thing they measure. The bowl is the same blue bowl in every chapter; chapter 4 swaps it for a curve plot but keeps the ball-and-dial feel. Motion is slow enough to follow, and every spoken change has something moving on it.

- **the ball**: a bright round marble with a short fading trail, always the thing being moved by training (#ffd166)
- **the bowl**: nested contour ellipses of the loss, deep centre bright and rim dim; the minimum is a small white cross (#1f6fb2)
- **the step-size dial**: a half-circle gauge with a needle, labelled η, in the top-left corner whenever the learning rate matters (#f4f1de)
- **the noise cloud**: a soft translucent disc of dots around the minimum; its radius is the jitter (#ef476f)

## 1. Ill-Conditioning

One huge stretched bowl fills the stage: contour ellipses 25 times longer along x than they are wide along y. A ball starts at the upper left (x = −2.6, y = 0.9). The bowl is the only big thing; paths are drawn on it. It is first measured (two curvatures, the ratio), then walked with a tiny step, a too-big step and the best step, then split into its two axes and put back, then walked with momentum, and ends as the same stretched bowl with three paths on it: the crawl, the momentum path and the Adam path, each labelled, with the bowl still visibly stretched.

0. “Here's a loss surface with a problem. Along one axis the valley is gentle. Along the other, it's twenty-five times steeper.”
   The stretched bowl fades in, filling the stage. A long arrow along its long axis grows and is labelled [gentle]; a short arrow across it, the steep way, grows and is labelled [twenty-five times steeper].
1. “Those two curvatures are the eigenvalues of the bowl. Their ratio, twenty-five here, is called the condition number.”
   Over the bowl the two curvature numbers appear on their axes, tagged as the [eigenvalues]; then [twenty-five] is written as 25 ÷ 1 between them, and the box around it is named the [condition number].
2. “Gradient descent has one knob: the learning rate. Watch what the shape of this bowl does to it.”
   The ball appears at the start point with a small downhill arrow. In the corner the step-size dial fades in, its needle labelled [learning rate]; the needle sits in the low zone.
3. “Play it safe with a tiny step, and the steep axis settles fast — but the shallow axis barely moves. Two hundred steps later, we're still crawling toward the minimum.”
   The dial needle drops to a [tiny step] and the ball walks: its y coordinate collapses to the valley floor within a few steps, but x barely moves. A step counter climbs to 200 on [Two hundred steps later] and the ball is still far out on the long axis, trail long and thin.
4. “Turn the knob past a critical threshold, set by the steepest curvature, and every step overshoots by more than the last. The path zigzags out of the valley and diverges.”
   The needle swings up past a red tick marked at the [critical threshold], 0.08. The ball restarts and each step [zigzags] across the narrow axis, every swing taller than the last, until the ball leaves the top and bottom of the stage and the trail [diverges] off screen.
5. “The best you can do sits just under that threshold. Even tuned perfectly, both axes need about fifty steps to arrive.”
   The needle settles to a green tick [just under that threshold]. The ball restarts and slides in a clean smooth curve; a counter on both axes reaches the finish together at [fifty steps].
6. “Why is this so hard? Split the bowl into its two axes. Each one is a simple parabola with its own safe range of learning rates.”
   The bowl is cut along its axes: [Split the bowl]: it slides apart into two small parabolas side by side, gentle on the left, steep on the right. Under each a bar marks its own [safe range] of learning rates: a long bar for the gentle one, a short bar for the steep one.
7. “The steep axis only tolerates tiny steps, so its safe window is narrow. One shared learning rate has to fit inside it — and the shallow axis is starved.”
   The steep parabola's bar shrinks to a [narrow] window, 0 to 0.08. A single shared marker labelled with the shared rate must sit inside it; it does, far to the left of the gentle bar's end. On the gentle parabola the ball under that marker barely [starved] moves, creeping.
8. “Tuned for the steep axis, the steep coordinate lands in one step — and the shallow one takes ninety-seven. On a round bowl, one step would do. The condition number measures the slowdown.”
   The shared marker moves to 0.04. On the steep parabola the ball drops to the bottom in [one step]; a counter reads 1. On the gentle parabola a counter runs up to [ninety-seven]. A faint round bowl appears behind them with a ball landing in one hop on it: the [round bowl]. A big label says the 25 [measures the slowdown].
9. “Momentum changes the math. Velocity accumulates along the shallow axis while the zigzag cancels itself out — the same bowl now takes about sixteen steps.”
   Back on the full stretched bowl a new path appears: small arrows pile up as [Velocity accumulates] along the long axis while the zigzag across the narrow axis shrinks and cancels. A counter reaches [sixteen steps].
10. “The classical result says exactly this: momentum shrinks the effective gap from the condition number down to its square root.”
   A big 25 sits on the stage labelled with the [condition number]. It shrinks along a bar to 5 and the label changes to its [square root], with the sum beside it.
11. “Adam gives each axis its own step size, set by recent gradient sizes, not curvature. The bowl stays stretched, and adaptive methods can generalize worse than non-adaptive ones.”
   A fourth path, Adam's, appears on the stretched bowl: it takes its own [own step size] on each axis and cuts a diagonal. Beside the path a label says each step follows recent gradient size, [not curvature]. The contours stay stretched: the bowl does not become round. A small tag says [generalize worse] with a plain-SGD tag next to it.
12. “Momentum and per-axis steps cope with stretched valleys. Other tricks, like batch normalization or gradient noise, aim at other problems.”
   Final frame: the one stretched bowl with its three labelled paths (the crawl, momentum, Adam). Two paths are tagged as [stretched valleys] tricks; two small cards slide in at the side, [batch normalization] and gradient noise, with an arrow pointing away from the bowl toward their own problems: higher rates, and escaping local minima.

## 2. Learning-Rate Schedules

One noisy bowl fills the stage, a stretched oval bowl (curvature 1 along x, 2.5 along y) with a ball on it, and the step-size dial in the corner. The ball is run three times from the same start: first at a constant high rate (it races, then orbits in a jitter cloud), then at a constant low rate (a small cloud, still crawling), then with a cosine schedule (sprints, then settles inside a tiny cloud). A small strip chart of rate against step sits under the bowl for the whole chapter and is the only extra thing. It ends on the steep rim, where a cold start explodes and a warmup ramp survives, and the last frame is the strip chart with a warmup rise, a long travel stretch and a decay.

0. “Training has one dial you can never skip: the learning rate — how far each step moves. And nothing says it has to stay fixed.”
   The noisy bowl fades in with a ball at the upper left. In the corner the step-size dial appears with its needle labelled [learning rate] = how far each step moves; the needle wobbles up and down to show that it does not have to [stay fixed].
1. “A schedule is the learning rate as a function of the step. Hold it high, hold it low, or glide from high to low along a cosine.”
   Under the bowl a strip chart of rate against step draws three lines one after another: a flat line high up ([Hold it high]), a flat line low down ([hold it low]), and a smooth curve gliding from high to low along a [cosine].
2. “The arena is a noisy bowl: every gradient we measure arrives with a random shove. Let's run real descent at the constant high rate.”
   The bowl is drawn with a faint shimmer; the ball at the start shows a small shove arrow added to its downhill arrow each step, so the [noisy bowl] is visible. The strip chart highlights the flat high line: the [constant high rate].
3. “It races downhill — most of the distance is gone within a couple dozen steps.”
   The ball [races downhill] along a smooth curve; a bar for distance still to go empties fast, and a step counter reaches 24, the [couple dozen steps], with most of the bar gone.
4. “But it never lands. Near the bottom the noise stops averaging out, and the ball just orbits the minimum in a jitter cloud whose radius is set by the rate.”
   The ball reaches the bottom but [never lands]: the camera pushes in and the ball keeps hopping around the white cross inside a red [jitter cloud]. A ring is drawn around the cloud and tagged as set by the step size: the cloud's size is [set by the rate].
5. “Averaged over the last hundred steps, it sits about a third of a unit from the bottom. Fast — and permanently restless.”
   The final [last hundred steps] on the strip chart are shaded. A ruler runs from the white cross to the ball's average position and reads [third of a unit]; the word restless pulses beside the cloud, which never stops moving.
6. “Now the low rate, same start: steps twenty-five times smaller, so the bound on the loss floor falls twenty-five-fold.”
   The dial needle drops to the low rate: the arrows on the ball shrink [twenty-five times smaller]. The red cloud shrinks around the cross, and next to it a floor bar for the [loss floor] drops to a twenty-fifth. A tag says the bound falls in step with the rate.
7. “But three hundred steps later it's still crawling down the slope. Small steps buy precision and pay for it in time.”
   The low-rate ball starts again from the same start and creeps; a step counter runs up to [three hundred steps later] and the ball is still on the slope, nowhere near the cross. A clock beside the dial fills: small steps [pay for it in time].
8. “The cosine schedule takes both halves of the bargain: open at the high rate to travel, then decay so the noise floor falls with you.”
   The strip chart's cosine curve lights up as the [cosine schedule]. A marker on it starts at the high end ([open at the high rate]) and slides down the curve ([decay]) while on the bowl the ball first strides and then the red cloud around the cross shrinks in step with the marker.
9. “Same start, same noise. It sprints like the high run, then settles like the low one — and lands closer than either.”
   All three trails now run from the same start with the [same noise]: the cosine trail overlaps the high trail as it [sprints], then peels off and [settles] into the tight cloud like the low one. Final markers show the cosine ball [lands closer] than either.
10. “The averaged final losses tell the story: about six hundredths for high, about three hundredths for low, and under five thousandths for the cosine glide.”
   Three bars rise side by side, labelled by schedule. The high bar is [six hundredths], the low bar [three hundredths], the cosine bar barely visible, [five thousandths]. The cosine bar is highlighted.
11. “One honest wrinkle remains. Out on the steep rim of the bowl, opening at a huge rate from a cold start doesn't converge at all — it explodes.”
   The camera swings out to the [steep rim] of the bowl. The dial jumps to 0.6 on a [cold start]: the ball takes one step, overshoots, and every next step is bigger; the loss curve beside it rockets upward and the ball [explodes] off the stage.
12. “A warmup fixes it: ramp the rate up, then run at full speed. Large-batch ImageNet training warmed up for five epochs, five passes over the data.”
   The same start, the same peak rate 0.6, but the dial needle now [ramp the rate up] climbs slowly along a rising line on the strip chart. The ball crosses the rim in small steps and survives, then speeds up at the peak. A second tag shows the real-world scale: [five epochs] of warmup.
13. “That's the whole craft of a schedule: big steps to travel, small steps to land — and a gentle start so you survive the beginning.”
   Last frame: the strip chart fills the stage as one curve with three labelled stretches, a rising ramp ([gentle start]), a high plateau ([big steps to travel]) and a long fall ([small steps to land]); the bowl sits small behind it with the ball in the cross.

## 3. Batch Size and Noise

One large map of the loss: the plane of every possible line (slope w across, intercept c up) drawn as a bowl of contours, with the bottom at the best fit. A small inset of the 64 data points and the current line sits in a corner. A dot on the map is the current line. The map is first read (best fit at the bottom), then probed (a fan of 64 per-example arrows from the dot), then walked by three runners and finally re-measured per example read. It ends as the same map with three trails, labelled by batch size, and a second small panel of loss against examples read.

0. “Here is an honest little training problem: sixty four noisy points, and a line with two knobs — a slope and an intercept — trying to fit them.”
   A cloud of [sixty four noisy points] appears in the inset with a trendline through them. Two knobs light up on the line: its [slope] and its [intercept].
1. “Every possible line is one point on this map. Height is the average mistake over all sixty four points, and the best fit sits at the bottom of the bowl.”
   The big map swells to fill the stage. A dot on it is [one point on this map] and the line in the inset jumps as the dot moves. Contour height is the [average mistake]. A white cross at the bottom is the [best fit].
2. “Now ask each point, alone, which way it wants the knobs to move. You get sixty four different answers — every example tugs the parameters its own way.”
   From the dot a spray of 64 thin arrows fans out, one at a time as each point is asked: [ask each point] lights a point in the inset and one arrow shoots out. They point in clearly different ways, the [sixty four different answers], and a counter fills to 64.
3. “The true gradient is simply the average of those tugs. A minibatch averages just a few of them — right on average, but with leftover noise.”
   One thick arrow appears, the [average of those tugs], pointing toward the bottom of the map. Then eight of the thin arrows light up as the [minibatch] and their own average arrow appears next to the thick one: close but not equal, with a small gap arrow marking the [leftover noise].
4. “How much noise? We measured the spread of four hundred batch estimates: averaging shrinks it like one over the square root of the batch size. One ring each for batches of one, eight, and sixty four.”
   Around the true arrow's tip three rings appear one after another, one each for batches of [one, eight, and sixty four], shrinking: the big ring is the spread of the batch estimate over [four hundred batch estimates], and each ring is smaller by the [one over the square root] of the batch size.
5. “Now train for real. Three runners leave the same starting line with the same learning rate. The only difference is how many examples each step averages: one, eight, or sixty four.”
   Three dots, the [Three runners], stand on the start point, each in its own colour and each labelled with its batch: 1, 8 and 64. A single dial reading the [same learning rate] is shared by all three.
6. “Batch one staggers drunkenly — each step trusts a single noisy point. Batch eight wobbles. Batch sixty four glides straight down the bowl, and the fitted line snaps onto the data.”
   The three runners set off and trails draw on the map. Batch 1 [staggers drunkenly] in sharp jumps, batch 8 wobbles, batch 64 [glides straight down] to the cross. In the inset the fitted line [snaps onto the data] as the batch-64 dot arrives.
7. “So bigger batches win? Careful. Every step of batch sixty four reads sixty four examples. Steps are not the honest unit of cost — examples are.”
   The map slides left to make room for a column. Each batch-64 step is drawn as a stack of 64 little cards: [Every step of batch sixty four] reads a whole stack. A meter beside it counts examples read and replaces the step counter as the [honest unit of cost].
8. “Charge each run for the data it reads, and the story flips. Per example seen, the cheap noisy steps of batch one race ahead — while batch sixty four is still paying for its very first move.”
   A second panel plots loss against examples read, for 640 examples each. The curves swap places: [the story flips]. The batch-1 curve falls first, [batch one race ahead], while the batch-64 curve sits flat at the start, [very first move] not yet taken.
9. “Batch eight lands in between. Big runs use far larger batches, since a GPU often needs them. Past a critical size, a bigger batch costs extra examples for few steps saved. That size grows during training.”
   On the batch-size axis under the panel, a marker sits at [Batch eight] in the middle. The axis stretches to the right to a flag marked ImageNet at 8,000: [far larger batches]. A GPU icon turns fully lit at that end. A vertical line, the [critical size], splits the axis; beyond it the step-saving curve flattens while the examples curve keeps rising. The line slides to the right as the label says it [grows during training].
10. “So batch size is a dial, not a virtue: it buys smoothness at the square root rate, and it charges you examples for every bit of it.”
   A dial labelled [dial, not a virtue] sits in the middle. On its left, a readout shows noise falling at the [square root rate]: batch 64 gives noise divided by 8. On its right, a second readout shows what it [charges you examples] for: cost times 64.
11. “And a little noise is not the enemy — jittery, cheap steps see more of the data per unit of work. That is the trade every training run makes.”
   Last frame: the loss-against-examples panel fills the stage with its three curves, the small batch ahead. A tag on the batch-1 curve says a [little noise] is the cost of seeing [more of the data] per unit of work; a tag on batch 64 says fewer steps. A small label names the trade every run makes.

## 4. Bias and Variance

One plot fills the stage: x across, y up, with a smooth hidden truth curve. First a single bendy fit through 12 noisy dots; then 30 re-drawn samples give 30 fits in a spaghetti cloud, then a stiff parabola's 30 fits in a tight bundle, then a vertical slice at one input turns the curves into two columns of dots, then a ledger of three stacked bars. It ends on a sketch of the error curve against model size: the classic U, and then the second descent past it.

0. “Twelve noisy points, one flexible fit — degree nine, real least squares. It threads the data and looks perfectly convincing.”
   On a plot, [Twelve noisy points] appear one by one across x from −0.95 to 0.95. A bendy curve, [degree nine], is fitted to them and [threads the data] closely; it looks perfectly convincing.
1. “But underneath sits a smooth truth plus noise, and your twelve points were one roll of the dice.”
   A smooth dashed curve fades in underneath: the [smooth truth]. Short vertical bars between each dot and the curve mark the noise. A large die icon tumbles beside the plot: the twelve points were [one roll of the dice].
2. “So roll the dice again. Same truth, same noise, a fresh sample of twelve — and the flexible fit whips into a completely different curve.”
   The die tumbles again to [roll the dice again]: the twelve dots jump to a [fresh sample of twelve] around the same truth, and the bendy curve whips into a [completely different curve].
3. “Do it thirty times. Each training set gets its own degree nine fit, and together they make this cloud of spaghetti — the curve depends wildly on which points you happened to draw.”
   The die rolls [thirty times] with a counter, each roll adding a thin translucent curve until the stage is a cloud of [spaghetti] that slams into the top and bottom of the frame; the truth curve stays dashed in the middle.
4. “That spread is variance. Yet average all thirty curves, and the mean hugs the hidden truth — on average, the flexible model is barely wrong at all.”
   A band is drawn around the spaghetti and labelled [That spread is variance]. Then a thick white curve appears, the [average all thirty curves], and it lies right on the dashed truth: the flexible model is [barely wrong] on average.
5. “Now give the same thirty datasets to a stiff model, a plain parabola. The fits land close together. Their spread is far smaller, but never zero.”
   The spaghetti clears. The same thirty datasets flash through a [stiff model], a plain parabola, and thirty smooth arcs land [close together] in a narrow bundle; a thin band is still visible around them, and a tag says its spread is [never zero].
6. “But their average misses the bends of the truth, and no amount of extra data fixes that. Being wrong the same way every time is bias.”
   A thick curve shows the stiff fits' [average misses the bends] of the dashed truth; short red bars at five places mark the gap between the two. More data does not move them. A label reads [wrong the same way every time]: that is bias.
7. “Freeze one input and take a vertical slice. Every dot is one model answering there — thirty stiff answers, thirty flexible answers.”
   A vertical line [Freeze one input] drops at x = 0.55. Each curve crossing it leaves a dot: a column of [thirty stiff answers] on the left and a column of [thirty flexible answers] on the right, next to a mark for the truth at that x.
8. “The stiff dots cluster tightly in the wrong place; the flexible dots scatter widely around the right place. Bias versus variance, in one slice.”
   The two columns become two targets. The stiff dots [cluster tightly in the wrong place], a tight clump off the bullseye. The flexible dots [scatter widely] around the bullseye, centred on it.
9. “Now do the accounting. Expected squared error splits exactly into three parts: squared bias, variance, and the noise you can never remove.”
   A single stacked bar rises on the right: its three parts light up in turn as the line names them, [squared bias], [variance] and the [noise you can never remove]; a bracket over the whole bar reads expected squared error.
10. “And the numbers really add up, to the third decimal. The stiff model's extra error is mostly bias; the flexible one's is mostly variance — and both carry the same noise floor.”
   Two stacked bars stand side by side, stiff and flexible, with the numbers and sums, and a small checked mark: the parts [add up] to the measured total. The stiff bar is mostly the bias block, [mostly bias]; the flexible bar's variance block is the biggest part above the floor, [mostly variance]; both have an identical [same noise floor] block at the bottom.
11. “So error has two habits: wrong the same way every time, and wrong a different way each time. Classically you trade one for the other. Huge models can beat that trade.”
   The plot becomes a sketch: model size across, test error up. A falling bias curve and a rising variance curve cross as the [two habits] and add up to the classic U. A seesaw icon shows the [trade one for the other]. Then past the bottom of the U the curve rises to a peak and falls again, below the old bottom: [Huge models] beat the trade.
12. “And that's the whole book. Loss is a stretched valley, so shape your steps; schedules cool the search; batches trade noise for speed; and in the end, you balance the two habits of error.”
   Last frame: four small marks side by side, one for each chapter: [stretched valley] with its crawl and momentum paths, the cosine curve that [schedules cool the search], a ring cloud that [batches trade noise for speed], and the two columns of dots for the [two habits of error]. The two-columns mark is the largest.
