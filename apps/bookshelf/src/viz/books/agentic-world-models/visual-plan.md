# Agentic World Models: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark, calm background. Everything is large: a card is at least a fifth of the stage height, text at least 40 px, never more than four pieces of text on screen at once. Labels sit outside the shapes they name, never on top of them. Amber always means the agent, teal always means the environment. The tape of nine cards from chapter 1 is the home image: later chapters shrink it into a ribbon of tokens, a row of transitions, a ring of domains. Nothing sits still for more than a few seconds: something is always lighting, flowing or moving. Any curve that is a sketch rather than a measurement says 'sketch' next to it.

- **Action card**: A rounded amber card with a short label such as 'call a tool'. In the token view it becomes a small amber square. It is what the agent wrote. (#c79100)
- **Observation card**: A rounded teal card that looks like a little terminal window, with a few monospace lines of what came back. In the token view it becomes a small teal square. It is what the environment wrote. (#2fa89a)
- **Reward pulse**: One bright white-gold ring that bursts outward from a single point. It is the only thing that ever means 'the reward'. (#fff3c4)
- **Supervised glow**: A soft cyan halo around a teal card or token: the model is learning to predict it. (#5fd4ff)
- **Mask**: A thin pale slotted strip that slides along a row of tokens; slots open over the tokens it lets through. (#e8e8f0)
- **The twin**: A violet copy of the real environment, drawn as the same ring of seven clusters but in violet dots. Used only in chapter 5. (#9b7cf0)

## 1. The Sparse Reward Problem

The trajectory tape: nine large cards in one row across the whole stage, five amber actions and four teal observations, ending in 'final answer'. It builds up card by card, goes dark except for one reward pulse at the end, which is copied onto the amber cards only, then relights card by card until every teal card glows too. A signal curve under the tape turns from one lonely spike into a rhythm of bumps. The last frame is the tape fully lit, amber and teal both feeding one loss meter.

0. “Picture an agent working through a long task: call a tool, read what comes back, call another tool, read again, dozens of times before it ever answers.”
   Nine big cards build left to right on one tape. [call a tool] a gold action card slides in, [read what comes back] a teal observation card follows, [call another tool] gold again, [read again] teal again; [dozens of times] the tape keeps growing past the edge and a counter ticks up through dozens of steps before settling back on nine cards ending in 'final answer'.
1. “Standard training treats that entire chain as one move, and hands out exactly one reward at the very end: success or failure.”
   A bracket closes over all nine cards: [one move], and the tape tightens into a single block. At the right end [one reward] waits as a single coin-sized token that flips between a check mark and a cross: [success or failure].
2. “Watch the tape. One reward arrives after the last step. Its normalized score is copied onto every action card, while observation cards stay dark.”
   All nine cards dim. [One reward arrives] after the final card as a bright pulse. [copied onto every action card] five copies of the same score fly back along the tape and land on the five amber cards, each showing the same number. [observation cards stay dark] the four teal cards stay dim with a 0 under them.
3. “That pulse has to explain every choice along the way, and it reaches each action equally. Every observation along the way gets zero training signal.”
   Each of the five amber cards wears a small question tag, which should [explain every choice]: which of these helped? Their five bars are drawn at exactly the same height, [reaches each action equally]. The four teal cards sit flat at zero: [zero training signal].
4. “And that is wasteful, because those observations are not empty. A terminal output, a search result, a tool response: each one carries real information.”
   The teal cards open one by one like envelopes: [not empty]. Inside, [terminal output] shows '3 failed, 12 passed', [search result] shows three result titles, [tool response] shows a small data block; [real information] a spark rises over each opened card.
5. “So the fix keeps the exact same rollout and forward pass, but draws a second lesson from it. Watch the tape relight, card by card.”
   The tape stays exactly as it was, the [same rollout] and the [forward pass]. One bright scan line sweeps across it once, [draws a second lesson]: amber cards take the reward, teal cards take what the world said. Then the cards [relight] one at a time, [card by card], left to right.
6. “Every observation card now gets a glow of its own: a supervised loss that predicts its own tokens, no reward required.”
   Each teal card gets a cyan [glow of its own]. Inside one card its text tokens appear one by one, and each is underlined as the model's guess for the next word: [predicts its own tokens]. A reward coin appears beside the card and is crossed out: [no reward required].
7. “Underneath, the signal curve tells the story: a lonely spike at the end becomes a steady rhythm of bumps at every single observation.”
   Below the tape a [signal curve] draws itself. First a single [lonely spike] at the last card, tall and alone. Then [steady rhythm of bumps]: four smaller bumps rise under each teal card until the line is a continuous rhythm.
8. “This trick is nearly free, because a supervised loss is secretly a reinforcement loss with a constant positive advantage, so both can share one rollout.”
   Amber and teal cards sit on one tape, with a small tag [nearly free]. Every teal card shows a flat bar of the same height, a [constant positive advantage]. A label ties the two together: [supervised loss] equals [reinforcement loss] with that flat bar, and one tape feeds both: [share one rollout].
9. “One combined loss does both jobs at once: action tokens keep their reinforcement weighting, observation tokens get their supervised weighting.”
   A single meter stands at the right edge of the stage: [one combined loss]. A gold stream flows from the amber cards, [keep their reinforcement weighting], and a teal stream from the teal cards, [supervised weighting]; both pour into the same meter.
10. “That is the stakes of this whole story: a long trajectory with one reward pulse at the end, versus dense supervision at every single step along the way.”
   The tape is split by a wipe. On the left half only the last card is lit, all else dark: [one reward pulse] at the end. The wipe moves left to right and the whole tape lights up, every teal card glowing and every amber card weighted: [dense supervision] at every step. Last frame: the full tape lit, with 'now: every step teaches' beside it and the 'before' label fading away.

## 2. The Masking Trick

One long ribbon of sixteen large tokens, amber and teal interleaved. It starts as the zoomed-in tape from chapter 1, a mask strip slides along it, the amber tokens flow into an upper river and the teal tokens into a lower river, and both rivers pour into one loss meter. The last frame is the ribbon, the mask strip and one loss meter, nothing else.

0. “Zoom into any agent trajectory and you find two very different kinds of tokens tangled together in one stream.”
   [Zoom into any agent trajectory]: the camera dives into the end of the tape and the cards dissolve into a ribbon of sixteen big tokens, left to right. They turn amber or teal: two very different kinds, but they stay [tangled together in one stream], interleaved in one ribbon.
1. “Some tokens were generated by the agent itself, its own words and tool calls. Others are just observations it read back in from the environment.”
   The amber tokens lift above the ribbon, [generated by the agent itself], tagged 'the agent wrote this' with a small speech icon and a small wrench icon for [its own words and tool calls]. The teal tokens drop below, [read back in from the environment], tagged 'the environment wrote this'.
2. “Training runs both kinds of tokens through one loss, and that turns out to be the whole trick.”
   Amber and teal tokens slide [through one loss] into one machine slot labelled 'one loss', side by side, identical in shape. Then the slot is circled with a star: this is the [whole trick].
3. “Supervised fine tuning, ordinary next token prediction, is mathematically the same thing as reinforcement learning with one flat, constant, positive advantage.”
   A teal token sits under a magnifier: [ordinary next token prediction], its text types 'the build' and a cursor guesses the next word. Beside it, a row of equal-height bars, one per token: [one flat, constant, positive advantage]. An equals sign joins the two, with the note 'up to a constant scale': [mathematically the same thing].
4. “So instead of two separate training styles, there is really just one loss, split by a mask that knows which token is which.”
   Two separate boxes labelled with training styles fade out: [two separate training styles]. Below the ribbon a single meter appears: [one loss]. A thin slotted strip, [a mask], slides along the ribbon, its slots opening over amber tokens, then over teal tokens, and each slot flashes its token's kind: [which token is which].
5. “Action tokens get the reinforcement learning treatment: a policy gradient loss weighted by an advantage computed from a group of rollouts, spoken for short as G R P O.”
   [Action tokens] the amber tokens peel upward into an upper river. Beside it four small ribbons of one prompt stack up: [advantage computed from a group of rollouts], each with its reward and its score against the group. A label stamps the river: [G R P O].
6. “That advantage is uneven on purpose. Some rollouts beat their group's average more than others, so the pulses on this path are spiky.”
   The four rollouts are shown at different bar levels, [uneven on purpose]: one tall at +1.73, three short below the zero line at -0.58. A dashed line marks the group average, and the tall rollout stands above it: [beat their group's average]. On the upper river the pulses ride at these different heights: [spiky].
7. “Observation tokens get the plain supervised treatment instead: the model is simply taught to predict what the environment said, with a constant positive advantage, no spikes at all.”
   [Observation tokens] the teal tokens drop into a lower river. Each shows the model's guess and then the real token landing on it: [predict what the environment said]. The river carries pulses all at one equal height: [constant positive advantage]. The river is a flat line: [no spikes at all].
8. “Per token, the loss is just a multiplexer: the action mask times the group relative policy loss, plus the observation mask times that constant supervised weight.”
   One token under a big magnifier with a two-way switch above it: [multiplexer]. The switch reads the token's kind. On amber it routes to the [action mask] times the [group relative policy loss]; on teal it routes to the [observation mask] times the [constant supervised weight]. The formula appears below.
9. “Watch both paths converge into one number. Two training philosophies, folded into a single loss that trains the whole trajectory at once.”
   The amber upper river and the teal lower river curve together: [both paths converge] into one basin. A single loss value appears in the basin: [one number]. The whole ribbon lights up at once: [whole trajectory at once].
10. “And there is no new model to build. Just a mask and a bit of selective bookkeeping over log probabilities, barely more compute than plain reinforcement learning.”
   A ghost second network fades in beside the ribbon and is crossed out: [no new model to build]. The mask strip returns: [a mask]. A thin row under the ribbon shows a small number per token: [log probabilities], with the note 'log prob: how likely it found the token'. A tag appears: [barely more compute].
11. “That's the masking trick: dense supervision on every observation, sparse reward on every action, unified into a single pass of training.”
   The ribbon, amber on top and teal below, and one meter. The teal tokens each glow: [dense supervision on every observation]. The amber tokens each carry the group score: [sparse reward on every action]. The one meter reads 'one pass': [single pass of training]. Last frame: ribbon, mask strip and loss meter, nothing else.

## 3. Echo and the Field Study

One big terminal window that opens the chapter and later widens into a plot of training steps on the same board. First it shows an agent typing commands and the outputs coming back, with the Echo results read off it: pass rate, speed, timeouts. Then the board pulls back and gains an axis of training steps, with a forth lang track and a deepdive track on it, each with its own marker. The last frame is the board with the two tracks side by side: 'helps' on the predictable one, 'can hurt' on the memorizable one.

0. “Two papers test this masked objective for real. The first watches an agent that works by typing commands into a terminal.”
   Two small paper tabs appear, 'Echo' lit and 'True Agents Model the World' dim: [Two papers]. The lit one opens into a large terminal window where commands type themselves and outputs return: [typing commands into a terminal].
1. “This method is called Echo. Action tokens still get reinforcement learning; every terminal output still gets a supervised loss, on Terminal Bench two point oh.”
   The name [called Echo] stamps across the window's title bar. The typed command lines get an amber underline and the tag RL: [Action tokens still get reinforcement learning]. The output lines get a teal glow and the tag 'supervised': [every terminal output still gets a supervised loss]. The window header reads [Terminal Bench two point oh].
2. “The payoff: Echo roughly doubled the pass rate on those terminal tasks compared with plain reinforcement learning.”
   Two pairs of big bars fill the window, plain RL against Echo, each bar with its name. [roughly doubled] each Echo bar stands about twice as tall as the plain reinforcement learning bar beside it. Both sides of each pair are on screen together with their numbers.
3. “It also learns faster, not only better. An eight billion parameter model reached plain group relative policy training’s ceiling in one and a half to two point three times fewer steps.”
   Two lines race across the window: [learns faster]. A dashed horizontal line marks the best plain RL ever reaches, for the [eight billion parameter model]. The Echo line crosses that dashed line much earlier, and a bracket between the two crossing points reads [one and a half to two point three times fewer steps].
4. “Agents also ran out of time less often. The timeout rate fell from nineteen point eight percent down to nine percent.”
   A clock icon sits on the terminal: [ran out of time]. Two stacked bars for the same model, each with its name: plain RL, [nineteen point eight percent] timed out, and Echo, [nine percent] timed out. The Echo bar is less than half as tall.
5. “An Echo trained model also predicts another, stronger agent's terminal outputs better, though it never trained on them.”
   A second terminal window slides in beside the first, labelled 'another, stronger agent' (Qwen3-32B): [another stronger agent's terminal outputs]. Two small error meters read the model's mistakes in predicting its outputs: before training 0.30, after Echo 0.23, and plain RL barely changing it. A tag [never trained on them] sits on the second window.
6. “Pull back. A second paper studies that same masked objective across domains that behave very differently from a terminal.”
   [Pull back]: the camera pulls back and the terminal window shrinks into one panel of a wider board. A horizontal axis 'training steps' appears under it, and two more empty tracks open below, so the board shows domains that behave [very differently] from a terminal.
7. “One domain is called forth lang: an unfamiliar, complex scripting language whose outputs are deterministic and learnable.”
   The middle track is titled [forth lang]. A small panel shows real Forth code, an [unfamiliar, complex scripting language], then the same code run twice with the same output both times: [deterministic and learnable].
8. “The other is deepdive: a retrieval heavy task, mechanically simple, but its outputs don’t generalize, closer to memorizing facts than learning a pattern.”
   The bottom track is titled [deepdive]. A search box returns a list of facts: a [retrieval heavy task]. The facts pile up like flashcards, with the tag 'just facts to recall': [closer to memorizing facts than learning a pattern].
9. “On forth lang, training only on code execution outputs did about as well as training on every observation, and came out ahead in one run.”
   On the forth lang track two lines are drawn: Echo code only [only on code execution outputs], and Echo all observations. They run almost on top of each other: [about as well]. In one marked window, the 200-turn setting, the code-only line edges above: [ahead in one run].
10. “In forth lang, held-out eval scores suddenly dropped after about five hundred steps in one run. The authors could not tell whether overfitting or a random crash caused it.”
   On the forth lang track the line of [held-out eval scores suddenly dropped]: a vertical marker at step [five hundred steps] and the line falls. Two question tags hang over the drop: 'overfitting?' and 'a random crash?', [overfitting or a random crash].
11. “Deepdive overfit after about one epoch, because its outputs mostly need memorizing to predict.”
   On the deepdive track a vertical marker at [about one epoch]. Under it, 'forth lang: almost 10 epochs' and 'deepdive: 1 epoch'. The deepdive line falls, and flashcards in the track fade as the model has memorized retrieval [outputs].
12. “Outputs that are easy to memorize can help for a single training epoch, but they actively hurt once training runs across several.”
   The step axis under the deepdive track is cut into epochs. The first epoch is shaded green: [help for a single training epoch]. Everything after is shaded red: [actively hurt] once training runs across several.
13. “Echo trained agents write fewer tokens per trajectory, and in forth lang the code-only version's tool calls return longer outputs.”
   One horizontal trajectory bar for plain RL and one for Echo, each split into an amber part (written by the model) and a teal part (returned by tools). From plain RL to Echo, [write fewer tokens per trajectory]: the amber part shrinks. The teal part is drawn the same length, since its size is not measured. A tag on the Echo bar reads [the code-only version's] tool calls: [return longer outputs], on forth lang only.
14. “Benefits do not transfer uniformly. The same method clearly helps where the world is complex but predictable, and can hurt where success means memorizing.”
   Last frame: the board with two tracks side by side. Forth lang, with a large up arrow and 'helps': [clearly helps] where the world is [complex but predictable]. Deepdive with a down arrow and 'can hurt': [can hurt] where success means memorizing. Nothing else on screen.

## 4. The PaW Dials

One row of twelve large transition tiles, each tile an amber action half and a teal observation half, which is the batch the world-model supervision is drawn from. A filter dims the three least uncertain tiles; the camera drops into one kept tile where its tokens meet a loss curve with a flat clipped region; then the camera lifts and a dial turns on the whole row. The last frame is the row with all three knobs set: filter, clip, dial.

0. “This paper, called Paw, tackles that overfitting risk directly, with three interventions bolted onto the same policy and world modeling co-training loop.”
   A machine labelled [called Paw] sits at center, the policy and world model loop turning inside it: [co-training loop]. [three interventions] click onto it one after another as numbered switches: '1 pick transitions', '2 clip the loss', '3 dial the weight'.
1. “Not every action gets used to teach the world model. Each transition is scored by how uncertain the policy was about that action.”
   The machine opens into a row of twelve tiles, each an action next to the observation it caused: [Not every action gets used]. Under each tile a bar rises, taller when the policy was less sure about that action: [scored by how uncertain the policy was].
2. “Only the top seventy-five percent most uncertain actions have their resulting observation folded into the world-modeling loss.”
   A horizontal threshold line sweeps down the bars. The [top seventy-five percent] stay bright: nine of twelve. The three shortest bars and their tiles dim. A label sits on the bright group: [most uncertain actions] keep their observation for the [world-modeling loss].
3. “The policy loss still learns from every action taken. It's only the dense observation-prediction signal that gets this filter.”
   Every amber action half glows: the policy loss [learns from every action taken], all twelve. On the three dimmed tiles the teal observation half goes dark, and only there: [dense observation-prediction signal] is filtered.
4. “The idea: don't let redundant, low-informative action consequences dominate the world modeling loss. Spend supervision on the transitions the policy was least sure of.”
   The three dimmed tiles show repeating filler observations ('ok', 'ok', 'ok') that shrink away so they stop crowding the row: [redundant, low-informative action consequences]. The kept tiles with the tallest bars pulse in turn, the transitions the policy was [least sure of].
5. “The second intervention changes the shape of that supervision itself, swapping plain cross-entropy for a clipped loss.”
   The camera drops into one kept tile and its observation unfolds into six tokens, each showing the probability the model gave the true token. Beside them a chart opens, with probability on the bottom and loss up the side. The [plain cross-entropy] curve draws, shooting up on the left. Then it is swapped for a [clipped loss] curve. This is the [second intervention].
6. “Once a predicted token crosses a confidence threshold of point two, the loss stops pushing harder on it.”
   A vertical line is drawn at p = 0.2 on the chart: [confidence threshold of point two]. Left of it the curve falls from 1 to 0.8. At the line it drops straight to zero and runs flat along the bottom to p = 1: [stops pushing harder]. The tokens with p above 0.2 go gray.
7. “That clip tames two failure modes at once: memorizing observations verbatim, and one rare token that happens to be wrong taking a huge share of training.”
   Two small panels. Left: random IDs like 'a91f-77c' being copied letter for letter, then crossed off by the clip: [memorizing observations verbatim]. Right: one rare token under plain cross-entropy takes a huge slice of a gradient bar; under the clipped loss its slice is tiny: [rare token that happens to be wrong].
8. “The third intervention is a dial, not a filter — one that turns per group of rollouts.”
   The camera lifts back to the whole row and moves to the right, where a big round dial stands: the [third intervention], [a dial] and not a filter. Four small group cards sit under it, each with its own dial: it turns [per group of rollouts].
9. “Recall that group relative policy training trains on groups of rollouts sharing one prompt. A group that already scored high reward turns its world modeling weight down.”
   A prompt card with four rollouts under it: [groups of rollouts sharing one prompt]. Their rewards are high, and the group card is full: [scored high reward]. The dial swings toward 'trust the reward' and the weight shrinks: [weight down].
10. “A group that scored low or zero reward has little reward signal to climb, so its world-modeling weight turns up — lean on the environment instead.”
   A second prompt card whose four rollouts all failed, the group card empty: [low or zero reward]. The dial swings toward 'trust the world model' and the weight grows: [weight turns up]. An arrow from the environment fills it: [lean on the environment].
11. “This recipe isn't tied to one algorithm. It holds up across group relative policy training and its group and individual variant, and across different model families.”
   The PaW machine [isn't tied to one algorithm]: it unplugs and plugs onto two engines, one labelled GRPO and one labelled GiGPO, the [group and individual variant]. Then it plugs onto two model chips, a Qwen chip and a Llama chip: [different model families], each with WebShop success before and after.
12. “And its payoff is largest exactly where this book started: sparse-reward regimes, where the policy has the least reward signal to learn from.”
   Two pairs of tall bars, vanilla against PaW. The Llama pair jumps from 4.0% to 62.2%: [sparse-reward regimes], where the policy has the [least reward signal]. Beside it the Qwen2.5-14B pair barely moves, 74.7% to 77.1%. The first gain is by far the [largest].
13. “Filter the uncertain actions, clip the loss that trains on them, and dial the balance per group — three knobs on one co-training recipe.”
   Last frame: the row of twelve tiles with three big knobs set on it. [Filter the uncertain actions]: nine tiles lit. [clip the loss]: the clipped curve with its flat tail. [dial the balance per group]: the dial at mid position. Labels 'filter', 'clip', 'dial' under the three: [three knobs].

## 5. The Standalone Simulator

A big ring of seven domain clusters, the real environment, with its violet twin ring beside it. The twin starts as scattered dots and tightens until it matches the real ring; it is built in three stages, graded by an exam, plugged in as a stand-in for the real environment inside a policy training loop, and compared against it. The last frame is the violet twin bright, the real ring faded, and the policy looping against the twin.

0. “Every chapter so far taught one model to imagine the world by folding that skill into its own token stream. This last paper tries something else.”
   A single block with a token stream running through it, labelled 'one model: acts and imagines': [one model to imagine the world], folded into [its own token stream]. A second block starts to pull away from it: [tries something else].
1. “Qwen Agent World trains a second, separate network — a twin — whose only job is predicting what the real environment will do.”
   [Qwen Agent World] titles the stage. Next to the real ring of dots a violet copy, [a twin], grows: a [second, separate network]. An arrow runs from an action into the twin and out comes a predicted observation: [predicting what the real environment will do].
2. “That twin is not built for one task. It trains across seven domains — terminals, web search, tool servers it controls like code, and more.”
   The ring splits into [seven domains], seven clusters of dots around it, each named outside the ring: [terminals], [web search], [tool servers]. The twin's dots scatter, then settle into the same seven clusters.
3. “Stage one is continual pretraining: no reasoning yet, just predict the next observation, from transitions that are informative, novel, predictable, and tied to the action that caused them.”
   A three-stage track appears above the ring and the first stage lights: [Stage one is continual pretraining]. A stream of transitions passes through four gates, [informative, novel, predictable, and tied to the action that caused them], and the survivors feed the twin, which simply [just predict the next observation].
4. “Stage two adds reasoning: the twin thinks through what the environment will do before it answers, trained on seven thousand ninety four curated trajectories picked by rejection sampling.”
   Stage two lights. The twin gets a thought bubble: [adds reasoning], it [thinks through what the environment will do] before it answers. A big pile of trajectories is sifted and a small stack is kept: [seven thousand ninety four curated trajectories], [rejection sampling].
5. “Stage three is reinforcement learning with group sequence policy optimization, scored on five dimensions: format, factuality, consistency, realism, and quality.”
   Stage three lights: [Stage three] with a chip reading GSPO, [group sequence policy optimization]. Five gauges stand in a row under the twin, one per score: [five dimensions], [format, factuality, consistency, realism, and quality].
6. “That score is a blend: nine parts rubric judgment to one part verifiable execution, because a language-model judge can be gamed and a hard check cannot.”
   One score bar split nine to one. The big part, [nine parts rubric judgment], is a language-model judge. The small part, [one part verifiable execution], is a rule check with a check mark. A cracked judge icon flags [can be gamed], while [a hard check cannot] be tricked.
7. “Deterministic terminal output has to match exactly. A timestamp only has to match in format and range. And the simulator can be told to inject errors and pagination, harsher than real runs.”
   Two comparison rows, real output on the left and the twin's on the right. Row one, 'hello world' against 'hello world', a check mark: it [has to match exactly]. Row two, two different timestamps of the same format, a check mark: it [only has to match in] format and range. Then a control knob injects an error line and a 'page 1 of 40' into the twin's output: [inject errors and pagination], [harsher than real runs].
8. “The result ships its own exam: agent world bench, two thousand one hundred seventy samples across those same seven domains.”
   The twin ring turns into an exam sheet: [its own exam]. A banner reads [agent world bench]. Dots pour into the sheet, one for each of [two thousand one hundred seventy samples], spread over [same seven domains].
9. “Now the payoff, called Sim R L. Once trained, the twin can stand in for the real environment in training, but on tool servers the gains depend on control instructions and the detailed starting state.”
   [Sim R L] titles the stage. A policy block loops with the real ring; then the violet twin slides into the real environment's place: [stand in for the real environment]. Two inputs feed the twin from above, 'control instructions' and 'detailed starting state': the gains depend on the controls and [the detailed starting] state.
10. “The policy trains against the simulation instead of the real thing, and in the search domain it matches or beats training against reality itself.”
   The loop runs: the policy [trains against the simulation] and the real ring stays faded. Two bars, with the [search domain] named: Sim RL 50.3% and Real RL 45.6%. The Sim RL bar stands a little above the other: [matches or beats].
11. “Swap in an ordinary model that was never trained this way and it barely helps — it does not know the environment well enough, so there is little gain to learn from.”
   An [ordinary model] is dropped into the twin's slot. A scoreboard compares three rows on two benchmarks: no simulator, an ordinary model as simulator, and the Qwen-AgentWorld twin. The ordinary model's row sits almost level with the first: [barely helps]. A tag says it [does not know the environment well enough].
12. “Zoom all the way out. Sparse reward made looking ahead too costly to learn, so a mask folded that foresight straight into the policy's own loss.”
   [Zoom all the way out]: the ring shrinks to a corner and the nine-card tape from chapter 1 appears at small size across the top, one lonely pulse at its end: [Sparse reward]. Then the mask strip from chapter 2 slides along it, [a mask folded that foresight] into the loss, and the whole tape lights.
13. “Echo showed that gain was real, if you watched for overfitting, and paw tuned three dials — entropy, a clipped error, and a moving balance — to keep it honest.”
   Two stickers on the tape. First, [Echo showed that gain was real], pass rate 2.70% to 5.17% at 8B, with a small warning triangle, [watched for overfitting]. Then three dials on a panel, [three dials]: entropy, a clipped error, [a moving balance].
14. “This chapter went further still — a whole second brain, trained to dream the environment well enough that you can learn from the dream itself.”
   Last frame: the real ring faded; the violet twin bright. The policy loops against it. The twin glows like a [second brain] that can [dream the environment], and a label under the loop reads [learn from the dream itself]. Nothing else on screen.
