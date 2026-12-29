# Evaluation: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

One big thing per chapter, filling the stage, drawn in thick clean lines on a dark calm background. Few words, big numbers. Every number is at least 40 px tall and sits right next to the thing it measures. Red always means 'fooled', green 'honest', amber 'the score we were handed'. Motion is slow and tied to the spoken word; nothing sits still for more than a couple of seconds, the camera drifts or the thing keeps changing. No tiny labels.

- **The memorizer**: a thin red curve that hits every dot and wiggles wildly between them (red)
- **The honest model**: a smooth green curve with only four knobs (green)
- **Fresh questions**: small blue dots that were never in the training set (blue)
- **The benchmark (proxy)**: an amber curve, amber numbers, amber dot (amber (#c79100))
- **True quality**: a green hill, green numbers, green dot (green)
- **The claim card**: a small amber card that says '+1 point', the same in chapters 4 and 5 (amber)

## 1. Contamination

One huge plot fills the stage: a gentle wave pattern with dots on it. A red memorizer curve is drawn through the dots, wiggles wildly between them, is scored on leaked points, then on fresh blue points, then a smooth green curve is laid beside it. A two-row scoreboard on the right grows as the lines go, and the last frame keeps the plot with the leaked-versus-fresh score pair in front.

0. “This book is about a hard question: how do you know a model is actually good? Start with the oldest way to be fooled. Here are twelve training examples of a simple pattern.”
   A big empty plot. [Twelve training examples] drop in one by one as amber dots along a gentle wave, evenly spaced left to right. A tag beside the first dot says we invented the pattern.
1. “And here is a model with twelve knobs fit to those twelve points — a polynomial with as many coefficients as examples. It threads every point exactly. Its training error is ten to the minus eighteen.”
   A red curve draws left to right and [threads every point exactly]. Beside the curve, a tag 'a polynomial with 12 knobs, one per example'. A readout 'train error' counts down to about 10⁻¹⁸ at the words [ten to the minus eighteen].
2. “Look between the points, though. The wiggles are not the pattern. They are the noise, memorized. This model has learned its homework by heart.”
   The camera moves in on the gaps. Between the dots the red curve [wiggles] far above and below the wave, with its ends shooting off the top and bottom of the plot (cut at the plot border, not squashed). Small tag on a wiggle: 'noise, memorized'. At [learned its homework by heart] a small red notebook icon with the words 'by heart' sits on the curve.
3. “Now we build a benchmark — but six of its questions leaked from the training set. This happens constantly at scale: the test was on the internet, and the internet was the training data.”
   Six of the twelve dots get amber rings [six of its questions leaked] and slide into a box on the right headed 'the benchmark: a set of test questions with a score'. A tag on the rings: 'leaked = copied from the training data'. At [the internet was the training data] a small line runs from the box back to the dots: 'the test was online, so it was in the training data'.
4. “Score the memorizer on the leaked benchmark: perfect. Zero error, every question right. The number is real, the arithmetic is correct, and the conclusion is false.”
   The red curve is scored on the six ringed dots. [Perfect]: a big red scoreboard card on the right shows 'leaked benchmark: error 0.000'. At [the conclusion is false] a red strike runs through the word 'skilled' that appears next to it.
5. “Ask questions the model has never seen — same pattern, new samples — and the mask falls off. Measured error: three point seven. A hundred times worse than the honest model below it.”
   At [never seen] twenty-four blue dots fall into the gaps along the same wave, and the red curve misses them by a lot. Second row on the scoreboard: 'fresh questions: error 3.74' in big red digits. At [a hundred times worse than the honest model] a grey row appears below it: 'honest model: 0.031' with the sum '3.74 ÷ 0.031 ≈ 120'.
6. “Compare a small model — four knobs — fit to the same data. It cannot memorize, so it is forced to generalize. Train error, zero point zero three. Fresh error, zero point zero three. The same number, everywhere.”
   A smooth green curve with [four knobs] appears beside the red one and follows the wave. Label: '4 knobs'. Two readouts under the green curve at [Train error] and [Fresh error]: 'train 0.025' and 'fresh 0.031', then at [the same number] both get a small '≈ 0.03' under them, and the words 'rounded to two decimals'.
7. “Skill travels to new questions. Memorization does not. A gap between leaked and fresh scores is a warning sign of contamination, not proof of it.”
   The scoreboard rows are pulled into one pair of bars for the memorizer: a flat red bar at 0.000 'leaked' and a tall red bar at 3.74 'fresh'. At [gap] a bracket opens between them. At [warning sign] the bracket turns amber with the words 'a warning sign, not proof'.
8. “So the first rule of evaluation: before you admire a score, ask where the questions came from. A perfect mark on questions the model has already read tells you about its memory, not its mind.”
   Everything but the pair of bars fades. The pair of bars sits in the middle with the question 'where did the questions come from?' above it at [where the questions came from]. Under it, [memory, not its mind]: the red bar is labelled 'memory' and the fresh bar 'mind'.

## 2. Goodhart's Law

One wide hillside plot. A green hill is 'true quality'. An amber curve is 'the benchmark'. A dot climbs along the amber curve and a green dot rides the hill below it. Their heights are written large on the right and shown as two lines growing under the plot. In the last frame the amber dot sits very high and the green dot sits flat at the bottom.

0. “What you want from a model is quality. What you can measure is a benchmark. Here is the quality you actually care about — a peak, and a place where it lives.”
   The green hill rises: [quality], with its [peak] marked by a dashed line down to the axis and the words 'the best model'. The axis is labelled 'what the model does (one dial)'. A small grey ghost label at the right edge: 'benchmark: what we can measure'.
1. “Early on it tracks quality closely — that is why we trust it. But every proxy has a flaw somewhere, and this one pays out for a behavior that quality does not.”
   The amber curve draws over the hill: [early on it tracks quality], lying close to the green line. Then [every proxy has a flaw]: past x = 2 the amber curve keeps rising while the hill falls, with a shaded amber zone labelled 'the flaw: pays out for what quality does not'. Beside the word 'proxy' a short note: 'proxy = a stand-in measure'.
2. “Now do what every leaderboard incentivizes: climb the benchmark. Four hundred real gradient steps on the proxy, nothing else. On the right, both scores, recorded live.”
   An amber dot sits at the left end of the amber curve and a green dot sits under it on the hill. At [climb the benchmark] the amber dot starts moving right. At [Four hundred] a step counter appears at the right: 'step 0 / 400'. At [both scores] two score lines start under the plot, amber and green, with a tag 'our own example'.
3. “At first, Goodhart is quiet. The benchmark rises, and true quality rises with it — around step one hundred the model is genuinely at its best. This is the era when the metric deserves its reputation.”
   The dot climbs and both lines rise together. At [around step one hundred] the green dot reaches the top of the hill: a ring on the green line with the label 'step ~100: quality 1.000 (its best)'.
4. “But the climb does not stop at the peak, because the proxy does not have a peak there. The optimizer discovers the flaw, and the two curves let go of each other. Watch.”
   At [does not stop at the peak] the amber dot keeps going right up the flaw. At [two curves let go of each other] the green line bends down and the amber line keeps rising; a dashed link between the two dots stretches longer.
5. “The benchmark ends at its all-time high: two point seven, still climbing, thoroughly pleased. True quality is at zero point zero zero three. The number went up. The thing it stood for went away.”
   The two scores are written large side by side: amber 'benchmark 2.7 ↑ still climbing' and green 'quality 0.003'. At [went away] the green number shrinks to almost nothing on the hill.
6. “That is Goodhart law: when a measure becomes a target, it ceases to be a good measure. Not because anyone cheated — because optimization pressure flows to wherever the measure and the goal disagree.”
   A line across the top: [when a measure becomes a target, it ceases to be a good measure]. At [Not because anyone cheated] a crossed-out 'cheating' tag. At [optimization pressure flows] small arrows slide from the dot along the amber curve into the shaded flaw zone.
7. “Can you stop the climb before the turn? A penalty for drifting from the start acted like early stopping, and a proxy trained on more data was gamed less.”
   On the two score lines a vertical marker slides to step 100 at [the turn], with the label 'stop here'. Beside it a small tag [a penalty for drifting from the start]: 'penalty for drifting = early stopping (Gao et al.)'. A second tag [more] 'more data to train the proxy → less Goodharting'. A note: 'Goodharting = proxy up, quality down'.
8. “A benchmark is a proxy, and proxies wear out under pressure — the harder the field optimizes one, the less it means. The honest response is not a better single number. It is fresh tests, held out and hostile.”
   The hillside holds: the amber curve gets a worn, fading look at [proxies wear out]. A second, dashed outlined curve appears at [fresh tests, held out and hostile] with the label 'a fresh test the optimizer never saw'. Last frame: amber dot high, green dot flat, '2.7 vs 0.003' large between them.

## 3. Calibration

One large confidence curve over a number line, with the model's predictions as dots. It becomes a big square reliability diagram with ten bars that sag under a dashed diagonal; a temperature knob then lifts the bars to the diagonal. The last frame shows the diagonal with the before and after bars.

0. “Accuracy tells you how often a model is right. Calibration asks a sharper question: when it says ninety percent sure, is it right ninety percent of the time? Meet a model that will fail that test.”
   A big gauge reads 'accuracy: how often it is right' on the left. At [ninety percent sure] a second gauge on the right says '90% sure → right 90% of the time?' with a question mark. At [a model that will fail that test] a small red model icon steps up to the second gauge.
1. “It is a real classifier, trained to convergence on just eight examples. Overfitting a small sample made its decision curve a cliff: one step across the boundary and it leaps from certain no to certain yes.”
   A number line with eight dots: amber 'yes' dots on the top line, red 'no' dots on the bottom. At [Overfitting a small sample] the curve is drawn over them and at [a cliff] it jumps straight from 0% to 100% across the boundary with a label 'certain no → certain yes'. Tag: 'trained on just 8 examples'.
2. “The two classes truly overlap — plenty of cases near the boundary are genuinely uncertain. Four thousand fresh examples rain down. The model stamps almost all of them ninety nine percent.”
   The two bell curves of the classes fade in under the line and overlap in the middle: label 'the classes really overlap'. At [Four thousand fresh examples rain down] thousands of tiny dots fall onto the line. At [ninety nine percent] most of them are stamped '99%' in red.
3. “The reliability diagram is the lie detector. Sort predictions into bins by claimed confidence; for each bin, plot how often the model was actually right. Honesty is the diagonal.”
   The camera moves to the right and a big square forms: x-axis 'what the model claims', y-axis 'how often it was right', from 50% to 100%. At [bins] the claim axis splits into ten columns. A dashed diagonal appears at [Honesty is the diagonal] with the word 'honest'. Term note: 'reliability diagram'.
4. “Here is our model, for real. Every bar sags below the line. The bin where it claims near-certainty is right seventy six percent of the time. Averaged out, its confidence overstates the truth by twenty four points.”
   Bars rise in each bin, starting with the right-most one, and every one falls short of the diagonal. At [near-certainty] the last bar is highlighted: 'claims ~99%, right 76%'. At [overstates the truth by twenty four points] a bracket and the number '24 points' appear and a label 'expected calibration error = average gap: 0.239'.
5. “The classic repair does not retrain anything. Divide the model raw scores by a single learned temperature — here about thirty — before the probability squash. Decisions stay identical; only the confidence softens.”
   A knob labelled '÷ T' appears in front of the curve at [Divide]. At [temperature] it turns and the cliff softens into a gentle slope. A tag: 'T = one number, fitted on 200 held-out examples'. At [Decisions stay identical] a small label at the middle of the curve: 'same yes/no, softer %'.
6. “The bars climb back to the diagonal: calibration error drops from twenty four points to four. Same model, same answers — it just stopped exaggerating.”
   At [bars climb] all the bars rise to the diagonal. The ECE readout counts down from 24 points to 4 points (0.239 → 0.041). A caption at [Same model, same answers].
7. “Calibration matters because confidence is what we act on — a diagnosis, a trade, an answer stated as fact. A model can be accurate and still dangerous if its ninety nine percent means seventy six.”
   Last frame: the reliability square with the top bar in two shades: before (red, 76%) and after (green, near the diagonal), and the words at [its ninety nine percent means seventy six]: '99% said → 76% right'. Three small icons at [diagnosis, a trade, an answer]: a stethoscope-free simple cross, a chart arrow, a speech bubble.

## 4. Variance and Significance

One long score axis from 55 to 85. Two piles of simulated rerun scores grow on it: the old model in amber, the new model in orange. A row of 100 question squares sits below at the start. Then the whole thing zooms and the piles narrow into spikes. The last frame has the two separate spikes and the claim card '+1'.

0. “A familiar headline: the new model scores seventy one on the benchmark, the old one scored seventy. One point better. The question this chapter asks: better, or lucky?”
   The score axis with two markers: [seventy] 'old: 70' and [seventy one] 'new: 71', one point apart. At [better, or lucky] a question mark pulses between them. The claim card '+1 point' sits above.
1. “The benchmark has one hundred questions. Each run of it is a coin-flip experiment: even a model with fixed true skill lands on a different score every time you sample new questions.”
   A row of [one hundred questions]: squares, each filled (right) or empty (wrong), 'a coin flip each'. At [lands on a different score] the filled count turns into one marker on the axis, then the row redraws with new random squares and the marker jumps to a new place. A note: 'one run = one score'.
2. “So let us actually run it. Two thousand simulated evaluations of the old model — true skill exactly seventy percent — piling up into a distribution. This is what one hundred questions of luck looks like.”
   The run is repeated and the markers pile up on the axis as dots at [two thousand], forming an amber pile centred on 70. A counter 'runs: 2,000' ticks up. A note: 'old model, true skill exactly 70%'. At [one hundred questions of luck] a bracket shows the pile's width.
3. “Now two thousand evaluations of the new model, truly one point better. Watch where its pile lands: almost exactly on top of the old one. The bell is nine points wide; the gap is one.”
   At [two thousand evaluations of the new model] an orange pile grows right on top of the amber one, a hair to the right. At [almost exactly on top] the overlap glows. A bracket on the pile at 'middle two-thirds of runs: about 9 points' and, at [the gap is one], a tiny bracket 'gap: 1 point'.
4. “In forty seven percent of runs, the genuinely better model scores worse or equal. A one-point gain on a hundred questions is a coin flip wearing a lab coat.”
   The two piles are drawn run against run: a counter at [forty seven percent] reads '47% of runs: better model scores worse or equal' in red. A tag: 'each model on its own fresh questions'. At [a coin flip wearing a lab coat] a small coin with a lab coat pops up beside the counter.
5. “The cure is not confidence, it is sample size. Same two models, but a benchmark of ten thousand questions. The noise shrinks with the square root of n — ten times less — and the piles finally separate.”
   The row of squares grows from 100 into [ten thousand] tiny squares. The formula 'σ = √(p(1−p)/n)' appears. The piles squeeze toward their centres: '4.6 points → 0.46 points', and at [ten times less] a '÷10' badge. The axis zooms in to keep the piles readable.
6. “Now the better model wins more than nine runs in ten, each on its own fresh questions. Nothing about the models changed. Only the evidence did.”
   At [better model wins] the amber and orange spikes sit apart on the zoomed axis with clear space between them. A counter reads 'better model wins 93% of runs' with 'loses 7%'. Tag: 'each model on its own fresh questions'. At [only the evidence] a note 'same models, more questions'.
7. “Before believing a small gain, ask how wide the bell is. If both models answer the same questions, test their difference; it is usually tighter. Unchecked, plus one is not yet shown.”
   The bell piles shrink to one amber bracket labelled [how wide the bell is]. Then at [the same questions] two rows of ticks line up question by question, and a third thin pile appears: 'the difference per question', narrower than the two piles. At [not yet shown] a stamp 'plus one: not yet shown' lands on the claim card. Last frame: the two spikes and the card '+1 · not yet shown'.

## 5. The Expensive Claim

One claim card, '+1 point on the benchmark', travels along a long rail through three dark gates. Each gate is a station from an earlier chapter and stamps the card. The camera follows the card. The last frame holds the card with its three stamps and five small tiles for the five chapters.

0. “This book ends with its thesis. In evaluation there are cheap claims and expensive ones. It might be broken is cheap — worst case, you look and it is fine. The metric went up is expensive.”
   The chapter opens on the '+1' claim card from chapter 4. At [cheap claims and expensive ones] a balance scale appears: on the left a light card 'it might be broken' that barely moves it, at [worst case, you look and it is fine]. On the right the '+1' card, [The metric went up], drops heavily and tips the scale.
1. “Expensive claims should have to earn their way through hostile territory. So here is one — plus one point on the benchmark — entering a gauntlet built from three things this book measured.”
   The '+1' card sits at the start of a long rail with three dark gates ahead of it. At [hostile territory] the gates light their names: 'luck', 'provenance', 'time'. At [three things this book measured] each gate shows a chapter tag: 'ch. 4', 'ch. 1', 'ch. 2'.
2. “Station one attacks with luck. Rerun the hundred-question benchmark a thousand times — really rerun it — and the plus one reverses in forty eight percent of the reruns. Stamp: not significant, on this sample size.”
   The card enters gate one. At [Rerun the hundred-question benchmark a thousand times] a counter runs 1 to 1,000 and two bell piles overlap. At [reverses in forty eight percent] a red counter reads '48% of 1,000 reruns: the +1 reverses', with a small grey note '(47% of 2,000 in chapter 4: the same measure, a separate run)'. A stamp at [not significant]: 'not significant'.
3. “Station two attacks with provenance. Where did the questions come from? On questions the model may have memorized, our memorizer scored perfect; on fresh ones its error was three point seven. The claim must survive questions written after the model was trained.”
   The card enters gate two. At [where did the questions come from] a question appears on the gate. At [our memorizer scored perfect] two cards: 'leaked: 0.000' and, at [fresh ones], 'fresh: 3.74' from chapter 1. At [written after the model was trained] a calendar marker 'question date > training date'. Stamp: 'needs questions written after training'.
4. “Station three attacks with time. Any metric a field optimizes hard becomes a proxy under pressure — we watched one climb from zero point one to two point seven while the quality it stood for fell to nothing.”
   The card enters gate three. At [we watched one climb] the two lines from chapter 2 draw: amber from 0.1 to 2.7, green falling to nothing at [fell to nothing]. Labels: 'benchmark 0.1 → 2.7', 'quality → 0.003'. A tag 'proxy under pressure'.
5. “So a benchmark’s meaning has a half-life. The stamp here is a question: is this the metric’s honest era, or its gamed one — and what fresh, held-out test would tell you?”
   The stamp on gate three is not a verdict but a question: at [half-life] a fading 'meaning' bar shrinks over time with the note 'half-life = how fast it fades'. At [honest era, or its gamed one] the timeline splits into two bands 'honest era' and 'gamed era'. At [fresh, held-out test] a note 'what fresh, held-out test would tell you?'. Small tag 'GLUE: saturated within a year'.
6. “Notice what the gauntlet is. It is not pessimism. Every station is just an evaluation that actively tries to break the claim, instead of passively approving it. Contamination checks, reruns, adversarial refreshes — hostility is the method.”
   The three gates are shown from above, each now with a hammer or crowbar icon: they are [an evaluation that actively tries to break the claim]. At [Contamination checks, reruns, adversarial refreshes] the three gates are labelled with those three words. Tag: 'adversarial refresh = humans and models in the loop keep writing new hard questions'.
7. “The asymmetry to carry out of this book: believe it is broken on a whisper, believe it works only on evidence that survived an attack. A metric that has never been attacked is not evidence yet.”
   The balance scale returns. On the left a feather: [believe it is broken on a whisper]. On the right the '+1' card with its stamps, [only on evidence that survived an attack]. At [has never been attacked] a plain unstamped card is greyed with 'not evidence yet'.
8. “One journey, five chapters: leaked questions, gamed proxies, exaggerated confidence, noisy gains — and finally this. The honest evaluation is the one that wants to catch you.”
   At [One journey, five chapters] five tiles light up in order beside the '+1' card: 'leaked questions', 'gamed proxies', 'exaggerated confidence', 'noisy gains', 'the gauntlet'. At [wants to catch you] the card rests in the middle, with a bold ring of the three stamps around it. Last frame: card with three stamps and five tiles.
