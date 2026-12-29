# Generative Models: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark calm stage, one huge object at a time filling most of the frame. Big labels, few words. Colors keep their meaning from chapter to chapter: grey is real data, green is generated, red is error.

- **the data**: small grey dots, never moving on their own (grey #9aa3ad)
- **the model**: soft rings and curves drawn in teal, orange and violet (teal #198a8a, orange, violet)
- **new points**: bright green dots with a thin white outline, always the model's output (bright green)
- **the error**: thin red segments between a thing and its rebuild (red)

## 1. Density: Learning a Distribution

One huge plane of 300 grey dots. Three rings are fitted onto it by expectation maximization, then bright green new points are drawn from them.

0. “Three hundred points, dropped by some process we do not get to see. This is all a generative model ever gets: examples, with the machine that made them hidden.”
   300 grey dots [dropped] one by one onto a big dark plane, forming three loose clumps. In the corner a boxed '?' machine stays shut [hidden].
1. “The goal sounds strange the first time: learn the distribution. Concretely, that means one thing: assign a probability to every possible point, so that the data you saw is likely.”
   A faint grid of small dots [every possible point] covers the plane; each one swells a little glow [probability], bigger over the clumps. The 300 data dots brighten where the glow is strong [likely].
2. “Pick a family of shapes for the guess. Ours is three round Gaussian bumps: each has a center, a width, and a share of the data. Eleven numbers to learn, from a deliberately terrible guess.”
   Three overlapping rings [three round Gaussian bumps], teal, orange, violet, sit stacked near the middle, all too wide [deliberately terrible guess]. Tags point at one ring: [center], [width], [share]. A counter then counts up to [Eleven].
3. “The fitting loop has two moves. First, each point votes: given the current bumps, which one probably made me? Then each bump moves to the average of its voters and matches their spread.”
   Each grey dot [votes]: it takes the color of the ring most likely to have made it, with a thin thread to that ring. Then each ring [moves] to the middle of its colored dots and [matches their spread], shrinking or growing to fit.
4. “That is expectation maximization. Watch it run: the bumps slide off each other, claim their clusters, and tighten. Each whole step is a real iteration; the frames between are blends.”
   A counter 'iteration 0 / 30' starts. The rings [slide off each other], [claim their clusters] and [tighten] over 30 iterations, one vote-then-move per tick. Between ticks the rings are visibly blended.
5. “How do we know it is learning and not just wandering? One honest score: the log-likelihood, how probable the model says the data is. Each iteration provably never decreases it.”
   A small chart grows at the lower right: x is iteration, y is [log-likelihood]. Its dot ticks upward each iteration and never steps down [never decreases].
6. “It climbs steeply while the bumps travel, then flattens: the run has stopped improving, which is not proof of the best possible fit.”
   The curve [climbs steeply] while the rings travel, then [flattens] on a plateau. A label on the plateau reads 'stopped improving'.
7. “Now the move that makes the model generative. Run it backward: pick a bump by its share, then draw a point from that bump. No stored example is being copied.”
   The rings go still and everything but the rings fades. A dice-like pointer [pick a bump by its share]: it lands on one ring, which pulses. Then a green dot is [draw a point from that bump] and appears inside that ring only. No grey dot moves toward it [no stored example is being copied].
8. “These bright points are brand new, drawn from the fitted model. They land where the data lived, because the eleven learned numbers now encode that shape.”
   Many bright green points [brand new] pour out of the three rings and settle into the three clumps. The grey data dims behind them. A tag: [eleven learned numbers].
9. “That is the whole game of generative modeling in miniature: choose a family of distributions, tune it until the data is likely, then sample it to make more.”
   Three bold words stamp in one under the other, each beside the matching part of the picture: [choose a family] (the rings), [tune it until the data is likely] (the log-likelihood plateau), [sample it] (the green points).
10. “Most models here, from the VAE to diffusion, play this same game with a richer family of shapes. The adversarial family plays a different one, with no likelihood. Next: squeezing data through a bottleneck.”
   The picture shrinks to a corner tile labelled 'chapter 1'. Four empty tiles line up beside it: [VAE] and [diffusion] get the ring tile's frame as a thin link; [adversarial] sits off to the side with a broken link and the words 'no likelihood'. Last frame: the plane with rings and green points, grey data beneath.

## 2. The Autoencoder: Compress, Then Reconstruct

A new cloud of 160 grey dots tilted along a diagonal, and one orange line through the origin that is the decoder: it starts pointing across the cloud and swings to lie along it.

0. “Here is a strange deal. Each point has two coordinates, but you must describe it with a single number, and then rebuild both coordinates from that one number alone.”
   A new tilted cloud of 160 grey dots fills the stage (a different data set from chapter 1). One dot lights up with its two [coordinates] x and y as numbers. A bar shows them squeezed into [a single number] z on a small ruler, and then two numbers (x̂, ŷ) [rebuild both coordinates] from z alone.
1. “That is an autoencoder: an encoder squeezes the data through a bottleneck, a decoder inflates it back, and the only teacher is the gap between original and rebuilt.”
   A small 2 → 1 → 2 network diagram lights up: [encoder], [bottleneck] (one node), [decoder]. On the cloud, the lit dot and its rebuilt dot are joined by a red segment [the gap].
2. “Ours is the smallest one possible: multiply by two weights to get the code, multiply by two more to decode. Geometrically, everything it rebuilds must land on one line through the origin.”
   Under the diagram: z = w·x with [two weights], x̂ = v z with [two more]. An orange [line through the origin] fades in across the cloud; every rebuilt dot sits on it.
3. “The weights start random, so the line starts pointing across the data, not along it. Every faint segment is a reconstruction error: the price of the bottleneck, paid point by point.”
   The orange line starts [pointing across the data], crossing the cloud at a steep wrong angle. A faint red segment [every faint segment] drops from each of the 160 dots to its rebuilt dot on the line, long and many.
4. “Now descend the gradient of the average squared error. Watch the line swing: shrinking those segments is the whole training signal, and the loss curve records every step of it.”
   A step counter runs 0 to 150 while the orange line [swing]s toward the cloud and the red segments [shrinking]. A loss curve [loss curve] draws itself at the right, falling from 1.88 toward 0.07.
5. “The line settles along the data cloud’s long axis. Of course it does: if you may keep only one number per point, keep the position along the direction where the data varies most.”
   The line [settles] along the cloud. The cloud's [long axis] is highlighted as a long ellipse around the line, with a short sideways arrow marked 'small spread'. A tag along the line: [position along the direction where the data varies most].
6. “The dashed line is principal component analysis, computed exactly. The trained decoder lies on top of it. A linear autoencoder rediscovers the classic method, purely from the reconstruction game.”
   A green [dashed line] draws in: principal component analysis, computed exactly. The orange decoder line [lies on top] of it. The word 'PCA' appears with 'same line'.
7. “And the loss does not reach zero. It stops exactly at the noise floor: the sideways scatter that no single number could ever carry. The bottleneck kept the signal and paid the noise.”
   The loss curve flattens at about 0.07 and does [not reach zero]. The leftover red segments, now short and all sideways, are bracketed as [the sideways scatter] that one number cannot carry.
8. “Here is the idea that scales. The code is a coordinate on a learned shape inside the data space. Deep autoencoders bend this line into curved surfaces; the principle never changes.”
   The orange line gently [bend]s into a curve, then a curved sheet drawn as a thin surface, labelled 'a sketch, not computed'. A dot slides along it showing the code as a [coordinate].
9. “Compress, rebuild, and punish the gap: the autoencoder learns the shape the data actually lives on, with no labels anywhere in sight.”
   Last frame of the chapter: cloud, orange line on top of the dashed PCA line, short red segments, and the 2 → 1 → 2 diagram at the corner. The words [Compress, rebuild, and punish the gap] stamp across the bottom. The line is labelled 'the learned line'.
10. “But there is a catch we glossed over: nothing organizes the codes themselves. Sample a random code and decode it, and you may land nowhere near the data. Fixing that is the next chapter.”
   The latent ruler appears under the cloud. A random pointer jumps to a number [random code] far from the codes the cloud used. Its decoded point lands on the orange line [nowhere near the data], beyond the end of the cloud, marked with a red '?'.

## 3. The VAE: a Latent Space You Can Walk

The same tilted cloud and orange decoder line, with a latent number line beneath it and a bell curve above that number line. Codes become clouds, then pack under the bell.

0. “Last chapter ended with a confession: the autoencoder organizes nothing about its codes. They are just numbers on an axis, at whatever scale and spacing training happened to produce.”
   The chapter opens as chapter 2 ended: cloud, orange line, and the latent ruler with the real codes as thin teal ticks, scattered at an arbitrary scale. A caption over the ruler: [just numbers on an axis], with no ruler markings that mean anything.
1. “Why care? Because to generate, you must pick a code out of thin air and decode it. If the codes have gaps and no known shape, picking one is a guess into the dark.”
   A hand [pick a code out of thin air] on the ruler: a gap between ticks, a red '?' where nothing was used. The decoded dot jumps [a guess into the dark].
2. “The variational autoencoder makes two changes. First, each input maps not to a point but to a small cloud: a mean and a width. The decoder must survive that added blur.”
   Each teal tick swells into a short soft bar [a small cloud]: a center [mean] and a width. The decoder line trembles a little, [blur] added to the code.
3. “Second, a penalty pulls each cloud toward one fixed target, the bell curve. It pulls the codes toward it, but they need not fill its whole shape.”
   A green bell curve rises above the ruler: [bell curve]. Each cloud bar is drawn toward it by a thin arrow [pulls each cloud]. The bell's whole area stays partly empty under some bars [need not fill its whole shape].
4. “Train the real objective: reconstruction error plus that penalty, by gradient descent. Watch the codes slide and pack themselves under the bell curve while the decoder line finds the data.”
   A counter runs 0 to 400 steps. The loss at the top reads 'error + penalty'. The codes [slide and pack themselves] under the green bell while the decoder line [finds the data].
5. “Converged. The means spread to about point eight, and each cloud is fuzzy by about point six. Their squares add to one, so the codes match the prior's spread.”
   The counter stops at 400. The codes show as two nested pieces: a wide band [point eight] for their spread, and a narrow bar [point six] for each cloud. Underneath a sum: 0.82² + 0.57² ≈ 1 [squares add to one].
6. “Slide along the latent axis and decode. Near the codes it works. Gaps can remain; an adversary matching the whole code cloud to the prior fixes that.”
   A glowing dot [Slide along the latent axis]; the decoded point follows on the orange line. Inside the range of the codes it lands on the cloud. A second bar of the ruler, beyond the codes under the bell's tails, has a faint gap marked [gaps can remain]. Then a small green adversary tag joins the bell: [matching the whole code cloud].
7. “The decoded point glides along the line, smoothly because this decoder is straight. A curved decoder would bend that path.”
   A single walker dot moves along the latent ruler; its decoded point glides [smoothly] along the orange line through the cloud. A label on the line: 'straight-line decoder'. A second label: 'curved decoder: the path bends'.
8. “And between any two real inputs: encode both, draw the straight line between their codes, and decode the midpoints. You get a smooth morph from one example into the other.”
   Two data dots on the cloud are ringed in green. Their codes are marked on the ruler and joined by a straight green bar. A dot slides along the [straight line between their codes]; its decoded [midpoints] trace the orange line between the two ringed dots: a smooth [morph].
9. “That is the variational autoencoder: blur every code, tax every departure from the bell curve, and the reward is a latent space you can sample, walk, and interpolate.”
   Last frame: cloud, orange line, ruler with soft bars packed under the green bell, and the equation 0.82² + 0.57² ≈ 1 in the corner. Words: [blur], [tax], [sample, walk, and interpolate].
10. “One family solved generation by organizing the codes. The next chapter solves it with a fight: two networks, one forging data, one calling the forgeries.”
   The cloud and ruler fade. In their place a number line appears with two faint humps at −2 and +2 and two small boxes, one [forging] arm and one [calling] arm, pointing at each other: the stage of the next chapter.

## 4. The GAN Game: Forger versus Detective

One number line with two real humps at −2 and +2. An orange forger curve moves across it, and a rose detective curve below says where it thinks things are real.

0. “Real data lives in two neighborhoods: a hump around minus two and a hump around plus two. A forger must learn to produce numbers that pass for real.”
   A number line from −4 to 4 draws itself. A grey [hump around minus two] and a [hump around plus two] rise, labeled 'real'. A small orange outline shape waits off to the side: the forger, [pass for real].
1. “The trick of the generative adversarial network: instead of scoring the forger with math, hire a detective. The detective learns to tell real from fake; the forger learns to fool the detective.”
   A detective figure (a magnifier) appears under the line. Arrows: the detective learns [real from fake] (rose curve rises over real data), the forger learns to [fool] it (orange shape pushes toward the detective's high places).
2. “The orange curve is the forger: it turns random noise into numbers, and it starts as one clueless blob near zero. The rose curve below is the detective’s verdict at every point: one means real, zero means fake.”
   The orange curve [forger] draws in as one blob near zero: a [clueless blob]. Below, the rose curve [detective's verdict] draws in: high where it believes real, low where fake, with a dashed 0.5 line. Labels: 'one = real', 'zero = fake'.
3. “Now they train in alternation, real gradient steps on both sides. The detective digs valleys wherever fakes cluster, and the forger flows away from every valley the detective digs.”
   A badge 'flexible forger · round n / 400' counts. The rose curve [digs valleys] under every place fakes pile up; the orange blob [flows away] from each valley. Both curves move in turns.
4. “Watch where this forger settles: it stretches itself into one wide blur draped across both neighborhoods. It partly fools the detective, which scores the gap between the humps lowest.”
   The orange curve [stretches] into one wide blur over both humps. The rose curve is lowest in the gap between the humps. A marker in the gap: 'real data is rare here'. The old words 'fools the detective' are not on screen.
5. “Second experiment. Give the forger a fixed narrow width, so blurring is no longer an option. It must commit. Same game, new recording.”
   The scene resets. The orange forger now has a [fixed narrow width], drawn as a thin hump that cannot widen: a small padlock beside its width. A fresh badge: 'narrow forger · round 0 / 600'.
6. “It lunges toward the nearest applause, overshoots, and then locks onto the plus two neighborhood. Half of reality, the entire hump at minus two, is simply never produced again.”
   The narrow orange hump [lunges] toward the nearer hump, [overshoots], then [locks onto] the +2 hump. The −2 hump stays grey with no orange on it. A red cross over it: [never produced again].
7. “This is mode collapse, and the chart of the forger’s center tells the honest story: a jump, a wobble, and a permanent home in one mode. The detective keeps objecting; the forger has stopped listening.”
   A chart of the forger's center over rounds draws in beneath: dashed lines at −2 and +2, and a trace that [jump]s, wobbles, then runs flat at +2: [a permanent home]. A rose curve still dips at −2, labelled [the detective keeps objecting].
8. “Notice what made this fragile: there is no loss curve marching downhill. Two objectives pull against each other, and the pair can orbit, stall, or collapse. Adversarial training buys sharpness at the price of stability.”
   The two curves are drawn pulling opposite ways on one rope, orbiting a point. Beside them an empty chart labelled 'loss' has no downhill line. Two words: [sharpness] and [stability] on a seesaw.
9. “That is the adversarial family: no likelihood, a forger judged by a critic. A critic judging several samples together can catch repeats.”
   A tile 'no likelihood · a critic' stays at the top. The narrow forger's single hump stays on screen, with a second [critic judging several samples together]: a rose bracket over a few dots at the same spot, flagged [catch repeats].
10. “One family organizes codes, one plays a game. The final chapter maps the whole family tree, including the model that generates by walking noise backward.”
   The two humps with orange blur fade into a small tile. Beside it, tiles for the three earlier chapters appear in a row, and a fifth empty tile with a spiral outline waits [the model that generates by walking noise backward].

## 5. Diffusion, Revisited From Here

A spiral of 240 points that melts into pure noise and then condenses back, shrinks into a corner and gives way to four lanes: one per way of making new data.

0. “Four chapters ago, generating meant fitting three circles. Since then: a bottleneck, a walkable latent space, and a forgery game. One famous family member is still missing.”
   Four thumbnails line up: three rings, a bottleneck line, a bell with codes, a forger and detective. The fifth slot is a spiral of 240 dots, drawn crisply, with a question mark: [one famous family member is still missing].
1. “This shelf already has a whole chapter on diffusion, so we will not rebuild it. But watch its one central move, because it recasts everything this book has done.”
   The four thumbnails slide to the edge; the spiral grows to fill the stage. A banner: 'one central move'. A faint tag: [a whole chapter on diffusion].
2. “Take structured data and destroy it on purpose: mix each point with a little more noise at every step. This is the exact closed-form recipe, not an artist’s impression.”
   A noise clock t runs from 0 up. The spiral's 240 dots [mix] with a little more noise [at every step], each dot drifting a bit; the formula appears: x_t = √ᾱ x₀ + √(1−ᾱ) ε. A tag: 'the exact formula, not a sketch'.
3. “The spiral melts into a featureless cloud of pure noise. Every dataset, however intricate, ends in this same place. That is the point.”
   The spiral [melts] into a round [featureless cloud]. Beside the melted cloud the spiral outline of other datasets (a ring, a smile) is faintly drawn: every dataset ends in this [same place].
4. “A diffusion model learns to run this film backward, removing a sliver of noise per step. The original takes a thousand steps; later samplers, twenty to a hundred.”
   The film is shown running [backward]: from static, dots move back toward the spiral a little at a time. A step counter climbs to 1000. A short tag: 'later samplers: 20 to 100 steps'.
5. “Structure condenses back out of static. Notice what this bought: no bottleneck to design, no detective to balance. Just many small, supervised denoising problems.”
   The dots [condense] from static back into the spiral. Beside it two crossed-out boxes: 'no bottleneck to design', 'no detective to balance'. A plain label: [many small, supervised denoising problems].
6. “So here is the family in one frame. Every branch answers the same question, how do you turn noise into data, and differs mainly in where it spends its compute.”
   The spiral shrinks into the left corner as a small thumbnail; at the right a board opens with four lanes, empty: VAE, GAN, autoregressive, diffusion. A banner above: [turn noise into data]. Below each lane a second line reads what it trains for.
7. “The VAE pays during training to organize a latent space, then decodes once. One pass, slightly blurry, with a likelihood bound, not exact probabilities.”
   The VAE lane lights: a long [training] bar, then one tiny [decodes once] tick. Tags: 'slightly blurry', 'likelihood bound, not exact'.
8. “The adversarial network also generates in one pass, and sharper. But it paid in stability: no likelihood, and modes can silently vanish, as we watched.”
   The GAN lane lights: one tiny [one pass] tick, sharper dots. Next to it a red tag [no likelihood] and a fading mode: one of two humps winks out [modes can silently vanish].
9. “Autoregressive models, the engine of language models, spend compute piece by piece: each new piece conditioned on everything so far. Exact probabilities, but generation is a long walk.”
   The autoregressive lane lights: a row of small boxes, each one [piece] pointing back at all earlier ones [conditioned on everything so far]. A caption [exact probabilities], and a long chain [a long walk].
10. “And diffusion spends its compute at the end: up to a thousand denoising passes per sample. It buys the best of both, stable training and sharp output, by paying at generation time.”
   The diffusion lane lights: a long bar to the right, [up to a thousand] of denoising ticks marked 1000 in the original method, short ones for later samplers. The bar is drawn on a log scale with '1 · 10 · 100 · 1000'. A tag: [stable training and sharp output].
11. “One game, four strategies: fit a density, organize a latent space, hire a critic, or learn to reverse decay. Each trades training stability, sample quality, and compute differently.”
   All four lanes are lit together over four short words: [fit a density], [organize a latent space], [hire a critic], [reverse decay]. Three columns light as small icons: training stability, sample quality, compute. Each lane has a different pattern.
12. “Most of them are the same move as chapter one: make the data likely under something you can sample. The adversarial family plays a different game, with a critic, not a likelihood.”
   A line runs from the chapter-1 three rings into the VAE, autoregressive and diffusion lanes: [make the data likely]. The GAN lane gets no line: it has a rose critic icon instead. Last frame: the board with the three joined lanes and the one different lane, and the spiral and three rings in the corner.
