# Awakening Static Worlds: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark navy background, one big object centered, very few words, each one big. Red means the layer we add; blue means the frozen original; green means the trusted verdict. Everything moves slowly and settles for a beat. Words never sit on top of the ring or the world: they sit beside what they name.

- **The World**: one big rounded square, steel blue, with a pale frost edge and a small padlock in its corner. Its inside rules never change in any chapter. In chapter 2 it opens like a cutaway to show a room: a desk, a drawer, a mug (#5b7c99)
- **The Membrane**: a translucent red ring hugging the world, with small port dots on its rim. A second ring can wrap the first. This is the one thing that changes (#d6202b)
- **The Learner**: a small amber circle with one dot for an eye, always on the left of the world. It never changes shape; only its size or brightness may grow (#f2b134)
- **Action**: a small white square token that travels from the learner toward the world (#f4f4f6)
- **Observation**: a small cyan round token that travels from the world back to the learner (#35c4e0)
- **The Verifier**: a green round stamp with a check mark, sitting at the far side of the world. Nothing red ever covers it (#2fb36d)

## 1. A membrane around the world

The big object is The World, a frozen blue block, with the learner on its left. It starts bare. From the first line the learner draws a stream of lessons out of it; the stream runs dry; the world frosts over; a red membrane grows around it, ports light up, tokens cross in and out, a second ring wraps the first, and the green verifier at the far side stays untouched. The last frame: the world inside a red ring, five benchmark names docked on its ports, the learner on the left, the green verifier on the far side.

0. “An agent learns from the world it acts in. Once the agent solves that world's tasks, the world has nothing new to teach, so it stops helping the agent improve.”
   The learner sits left of the bare blue world. [learns]: small lesson dots stream from the world into the learner and it brightens. Then the world has [nothing new to teach]: the stream thins to nothing and the world is dimmed with a faint 'nothing new' tag. The learner is then left dim: it [stops helping] the agent improve, the learner's glow stops growing.
1. “But a hand-built benchmark is static. It repeats the same lesson, even after the learner changes.”
   The world frosts over: it is [static]. A task card, the same one every time, is dealt from the world again and again: [repeats the same lesson]. Beside it the learner grows bigger and brighter, [learner changes], while the card stays exactly identical.
2. “Environment Harness leaves that world in place and wraps a programmable membrane around its interface.”
   The world stays where it is, unchanged ([leaves that world in place]). A red ring draws itself around it, closing into a shell ([wraps a programmable membrane]). The rim of the ring gets a bright edge facing the learner: that edge is the [interface], the place where the learner talks to the world.
3. “Reset, step, observe, evaluate, and environment state form the shared boundary.”
   Five port dots light up on the ring one after another, each as its word is said: [Reset], [step], [observe], [evaluate], then [state]. After the fifth the whole rim glows as one [shared boundary].
4. “An action crosses inward. A fresh observation comes back. The policy keeps speaking the same language.”
   A white action token leaves the learner and [action crosses inward] through the ring into the world. A cyan observation token [fresh observation comes back] out through the ring to the learner. The learner stays unchanged: it keeps [same language], the same token shapes each time.
5. “The wrapper is itself an actionable environment, so another layer can wrap it again without changing the agent.”
   The red ring plus the world now draws as one block, an [actionable environment] with its own ports. A second, larger red ring wraps it: [another layer]. The learner is untouched, [without changing the agent], and its tokens pass through both rings exactly as before.
6. “Inside, the benchmark transition logic stays frozen while the membrane reshapes what passes through.”
   The world's core is outlined with ice and a padlock: it [stays frozen]. Tokens passing through the red rings get reshaped on the way: the action token changes shape, the observation token comes back trimmed. The core does not change at all: the membrane [reshapes what passes through].
7. “Evaluation still reaches the original human-built verifier, which judges the final state. A wrapper can change the start, so success can come easier. It cannot swap in another verifier.”
   The green verifier stamp sits at the far side of the world. A line from the far side of the world runs through both rings to it: the [verifier] judges the final state. The learner's start marker slides closer to the goal: the wrapper may [change the start]. The verdict stamp stays untouched and locked: it [cannot swap in another verifier].
8. “Five very different benchmarks now accept the same layer. One frozen lesson can become a lesson shaped for this learner.”
   Five small benchmark chips slide in one by one and dock on the ring's ports: [Five very different benchmarks] now fit the same layer. Then the world's lesson card, frozen and plain, changes into a card that matches the learner: [shaped for this learner]. Last frame: the red ring, the five chips, the learner on the left, the green verifier at the far side.

## 2. Pre-roll and three gates

The big object is the same blue world inside its red ring, now opened like a cutaway so we see the room inside: a desk, drawer 1 and a mug in the open. This is the paper's own running example, 'put a clean mug on the desk'. First the start changes: the mug is put away in the drawer by a replayed action list. Then a three-gate tunnel grows between the learner and the room: an action gate, a transition gate, an observation gate. Tokens pass, change, or bounce. The green verifier stays at the far end of the room with no gate in front of it. The last frame: the room with a rewind dial that works, and live services (an envelope, an order tag) greyed out beside it.

0. “The first lever changes where the lesson begins, not what success means.”
   The cutaway room appears: a desk with a flag on it for the goal, the mug in the open, a start marker beside the learner. The lever to pull is [begins]: the start marker can be moved to somewhere else in the room, but the goal flag on the desk and the green verifier at the far end stay exactly where they were: [success] means the same thing.
1. “The paper calls it a Stage. The released code calls it Setup: a deterministic action list after reset.”
   A label reading Stage in the paper crossfades to the code's name: [Stage] becomes [Setup]. Below the room a short tape unrolls, a [deterministic action list]: take mug 1, open drawer 1, put mug 1 in drawer 1, close drawer 1. The same tape every time.
2. “Those actions replay before the policy sees anything, landing the same task in a new starting state.”
   The tape [replay]s and the room acts it out: the mug goes into the drawer and the drawer closes. Only then does the learner's eye open: the [policy sees anything] only now, and it sees an empty desk. It is the [same task] in a [new starting state].
3. “The second lever rewrites the interaction. The paper calls it a Contract; the code implements Rules.”
   A second lever swings: a tunnel of three ring-shaped gates grows between the learner and the room. The first label says it [rewrites the interaction]. A tag crossfades from the paper's name [Contract] to the code's name [Rules].
4. “At the action gate, a move can pass, change shape, or bounce back as blocked.”
   The first gate lights up: the [action gate]. Three white action tokens arrive. One [pass]es straight through. One [change shape]s into a different token as it crosses. One hits the gate and [bounce back as blocked] with a red stamp.
5. “A blocked move leaves the world untouched and returns the current observation with a reason.”
   The [blocked move] token returns to the learner. Inside the room nothing moves: the world is untouched. A cyan observation token comes back with a small note attached: the [current observation] together with a [reason].
6. “For a real step, Rules fetches the new state, then transforms the transition and the observation in order.”
   A token that is allowed in reaches the room and the room changes. The wrapper takes a snapshot of the [new state]. Then the response card passes through the second gate, the [transition] gate, and is rewritten. The cyan observation passes through the third gate, the [observation] gate, and comes out trimmed. The order is shown as 1, 2, 3.
7. “The final verdict bypasses all three gates, so the trusted verifier keeps the last word. The per-step reward doesn't: a transition rule can rewrite it.”
   The green verifier stamp at the far end of the room. A straight line from the room's end to the stamp [bypasses all three gates] and is never touched: the [verifier keeps the last word]. Separately, a small per-step reward coin passes the transition gate and its value is rewritten from 0.5 to 1.0: the [reward doesn't] bypass, a transition rule can [rewrite it].
8. “The paper assumes the world resets to the same state every time. It leaves out live services, where a sent email or a placed order can't be undone.”
   A rewind dial next to the room turns and the room [resets to the same state]: the mug is back in the open, every time. Beside it, two greyed-out cards sit outside the ring, crossed through: [live services], a [sent email] and a [placed order]. Those can't be rewound.

## 3. Stitching a longer horizon

The big object is a long film strip. It starts as one short reel holding a blue world, task A. As the chapter runs, a second reel, task B, is spliced on to its right by a red coupling, the Link. A learner marker travels along the strip like a playhead. Each reel has its own green verifier below it. The last frame: the strip with both reels, both verifiers lit, and a small row of three result bars underneath.

0. “A short task can teach the wrong reflex: stop celebrating as soon as one goal turns green.”
   A single short reel: a blue world with task A on it, and the learner marker at its start. A green light at the end of the reel turns on and the learner marker stops dead: [stop celebrating] when [goal turns green]. A tag reads the reflex.
1. “Link splices any two actionable environments into one longer episode.”
   A second reel, task B, slides in from the right. A red coupling, the [Link], snaps the two reels together: it [splices] them into one strip, a [longer episode].
2. “It never opens either world's internals. It routes only reset, step, observe, evaluate, state, and close.”
   Both reels turn into closed boxes with padlocks: it [never opens] their insides. Six small ports on the coupling light one by one: it [routes only] reset, step, observe, evaluate, state, and close.
3. “At the beginning, only environment A resets. Environment B stays cold until the splice is reached.”
   Reel A lights up with a reset pulse: only [environment A resets]. Reel B stays frosted and dark: [Environment B stays cold]. A marker on the splice shows where B will wake up: the [splice is reached].
4. “When A finishes, Link records its verdict and masks that local ending from the composite episode.”
   Reel A's green light turns on: A [finishes]. The coupling copies a small tick into a slot marked with A's name: it [records its verdict]. A grey cap covers A's 'episode over' signal so it never reaches the learner: it [masks that local ending]. The learner marker keeps moving.
5. “Now B resets. Its first observation may receive a bounded tail from A, announcing the new task without exposing hidden state.”
   Reel B wakes up and [Now B resets]. A short tail of text cut from A's last observation, clipped by a bracket, is pasted on top of B's first observation: a [bounded tail] that is [announcing the new task]. Hidden-state items stay behind in dashed boxes on A's side: [without exposing hidden state].
6. “The same policy keeps acting while the second reel lengthens the goal it must remember.”
   The learner marker runs on from A across the splice into B, [same policy keeps acting], and the strip behind it stretches: [second reel lengthens the goal] it must [remember]. A single step-budget gauge runs under both reels.
7. “Final success needs both original verifiers. Passing the first half can never erase failure in the second.”
   Under the strip two green verifier stamps, one per reel, meet in an AND joint that feeds one final light: success needs [both original verifiers]. An example plays: A's stamp lights green, B's stays red, and the final light stays red: [erase failure] never works.
8. “Link alone cut steps but did not raise success. With Stage and Contract plus Link, skills reached a fifty-four point three success rate in forty-three point one two average steps.”
   Three result bars appear under the strip, headed 'SWE-bench Verified', each with a success percentage and an average step count. The first: original environments. The second: [Link alone], with about the same success but far fewer steps. The third: [With Stage and Contract], the best success: [fifty-four point three] in [forty-three point one two] steps.

## 4. The diagnostic lathe

The big object is the candidate layer itself: the red membrane around the blue world, drawn large in the middle with the learner on the left. It starts bare. Five attempt trails run in; a pattern is read from them; code is written into the red ring; the ring becomes a stack (Rules around Setup around the world); bad code is stopped before the world is reached; five fresh trails are judged on three meters; and one of three exits is taken. The last frame: a round counter filled up to five, the accepted ring in place, and two token bars comparing design cost.

0. “Environment Rigger treats the policy as a black box and begins with five baseline rollouts.”
   The learner is drawn as a sealed [black box]: only what it does is visible, not what is inside. [five baseline rollouts] start: five trails run from it into the bare world, unchanged.
1. “Successes and failures form a capability fingerprint. One verdict would hide the pattern.”
   The five trails end in dots, green for [successes] and red for [failures]: together they form a [capability fingerprint], a row with a visible pattern. Next to it a single big pass-or-fail verdict hides the pattern: [one verdict] would hide it.
2. “The diagnosis names a behavior it can target: an action loop, a missed constraint, or an observation too long to parse.”
   A magnifier moves over the red trails and tags them: the diagnosis [names a behavior]. Three tags appear on the trails, each with a small drawing: an [action loop] (the same move repeated in a circle), a [missed constraint] (a broken rule tag), an [observation too long to parse] (a long scroll). One is picked.
3. “The harness agent writes the layer itself: generated Rules code and, when needed, Setup actions.”
   Lines of code type themselves into the red ring: the harness agent [writes the layer itself], as [Rules code]. A short action tape also unrolls beside it when needed: [Setup actions].
4. “The runner builds Rules around Setup around the base world, then gives each fresh rollout its own process.”
   The ring splits into two: the world, a Setup ring around it, and a Rules ring around that: it [builds Rules around Setup around the base world]. Then five boxes split off, each running one rollout on its own: [its own process] for every fresh rollout.
5. “Malformed generated code becomes an error trace before the expensive benchmark starts. One bad mutation cannot kill the search.”
   A candidate with garbled code is stopped at a checking gate in front of the world: [Malformed generated code] never reaches it. A red [error trace] strip goes back to the designer. A next candidate then flows past: [cannot kill the search].
6. “Five fresh trajectories are judged together by success rate, failure shape, and timeouts.”
   [Five fresh trajectories] run into the world through the new layer and end in five dots. Three meters light in turn: [success rate], [failure shape] and [timeouts]. All five are read together, never one alone.
7. “Accept keeps the candidate. Refine sends these traces back to writing. Reject asks for a different proposal.”
   Three exits open from the meters. [Accept]: the candidate ring snaps onto the stack and stays. [Refine]: the candidate loops back to the writing step carrying the five traces. [Reject]: the candidate crumbles and a different one starts.
8. “After at most five rounds, accepted components become the next lessons. Design takes one point four six million tokens, against thirty-eight thousand for GenEnv. But in both, the runs cost far more than the design.”
   A round counter fills to [five rounds] and stops; the accepted rings stay stacked as the [next lessons]. Then two bars grow beside the ring: design tokens for EnvHarness, [one point four six million], against [thirty-eight thousand] for GenEnv on ALFWorld. On [the runs cost far more] the whole run stands under them in the same size: 228.0M against 64.2M, with GenEnv’s runs marked as simulated.

## 5. The lesson moves with the learner

The big object is a scoreboard panel inside a locked frame. The locked frame is labelled held-out tasks and never opens: the test is untouched. Inside it, two bars, grey for original environments and red for EnvHarness environments, are redrawn for each benchmark in turn, then the panel stretches into a line chart for environment scaling, then turns into the learner's frontier: a disc whose edge is pushed out by each lesson. The last frame: the frozen world in its red ring on the left, the frontier disc with a pushed-out edge on the right, the locked frame still around everything.

0. “The test stays untouched. Skills learned in reshaped worlds must earn their result on held-out tasks.”
   A locked frame, 'the test', closes around the empty scoreboard: the test stays [untouched]. On the left a small reshaped world hands a skill card to the learner: [reshaped worlds]. The learner carries it into the frame: the result must be earned on [held-out tasks].
1. “On ALFWorld, the average rises from sixty-two point four to sixty-eight point three, with a nine-point held-out gain.”
   ALFWorld on the scoreboard: a grey bar at 62.4 and a red bar at 68.3: the [average rises] by 5.9. Beside it a second pair for the unseen task types: 61.4 and 70.4: the [nine-point held-out gain].
2. “The web benchmark rises from thirty-eight point five to forty-one point six under the same policy and extraction protocol.”
   The scoreboard changes to the [web benchmark]: a grey bar at 38.5 and a red bar at 41.6, a gain of 3.1. A small tag says both used the [same policy and extraction protocol].
3. “Software tasks improve twice: success reaches fifty-two point five eight, while average steps fall from fifty-five point zero one to forty-nine point six one.”
   Two pairs of bars for [Software tasks]: success, grey 49.88 and red 52.58, reaches [fifty-two point five eight] and goes up. Steps, grey 55.01 and red 49.61, [average steps fall]; here lower is better, and the red bar is shorter.
4. “Office question answering and spreadsheet work also move upward, so the interface survives very different domains.”
   Two more pairs slide onto the scoreboard: [Office question answering], grey 54.40 and red 56.20, and [spreadsheet work], grey 45.88 and red 49.15. Both red bars are taller. Five pairs now sit in the frame: the [interface survives very different domains].
5. “The reshaped worlds are a real optimization signal too. Reinforcement learning lifts ALFWorld in-distribution success from eighty-one point four to eighty-seven point nine. Held-out success dips slightly.”
   The panel is now a reinforcement-learning result: grey 81.4 and red 87.9 for ALFWorld [in-distribution] success. Each learner was trained by [Reinforcement learning] inside its own kind of world. On [Held-out success dips slightly] a second pair as large as the first shows 89.6 and 88.8. A tag marks the reshaped worlds as an [optimization signal].
6. “At three hundred training environments, co-evolution reaches fifty-four point seven nine, ahead of both original and generated worlds.”
   The panel stretches into a line chart along an axis marked up to [three hundred training environments]. The red line climbs from 47.67 to [fifty-four point seven nine]. The grey line for original environments ends at 52.13 and a third for generated ones at 50.37: the red is [ahead of both].
7. “Each accepted lesson moves the learner's boundary, so the next diagnosis can expose a weakness that was invisible before.”
   The chart folds into a disc: the learner's frontier, with fog beyond its edge. A lesson pebble is set on the edge and the [boundary] moves outward. In the newly reached ring a weak spot lights up that the fog hid before: the [next diagnosis] finds a weakness [invisible before].
8. “Freeze the benchmark, reshape its interface, validate the lesson, and keep moving the boundary with the learner.”
   The final frame gathers everything: the blue world, frozen, inside its red ring ([Freeze the benchmark], [reshape its interface]); a four-step loop of observe, diagnose, write, validate circling it ([validate the lesson]); the learner's disc on the right with its edge pushed out ([keep moving the boundary]); the locked held-out frame around all of it.
