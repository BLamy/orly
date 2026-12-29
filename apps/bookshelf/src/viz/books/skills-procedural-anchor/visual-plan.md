# The Procedural Anchor: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark navy background. Red (#d6202b) is the card and the accent; green means passes or fits; amber-red means a failure or a warning. The big object fills most of the stage and is moved with the camera, never shrunk into a corner. Text is big and sparse, 2 to 6 words at a time. Anything that is only an example says 'an example' on screen.

- **The ribbon**: One agent run as a long horizontal ribbon of short rounded segments: blue = action, pale grey = observation, amber loop = retry. A round stamp sits at its far end: green check for pass, red cross for fail. Once straightened, its segments become numbered blocks. Unfolded and numbered, it is also the 'Workflow Memory' strip. (#8a94a6)
- **The procedure card**: A tall rounded card with a red header and four stacked rows: Steps, Preconditions, If a failure happens, Verify. The 'no-hint card' is the same card with its green and red outcome tags blanked to grey. (#d6202b)
- **The candidate pool**: A cloud of small round dots, one per skill. Exactly one dot has a gold outline: the skill the benchmark marks as the right one. (#e0a526)
- **The agent**: A small white rounded pointer that opens things: it lights up whatever dot or card it opens. (#f2f4f8)

## 1. From Trace to Card

One agent run drawn as a single long ribbon across the whole stage. It starts as a noisy tangle, passes a gate that keeps it with its pass or fail stamp, straightens into numbered steps, rolls into one shared workflow block, folds into the red procedure card, gets a no-hint twin, sits inside a 'held fixed' frame, and ends split in two: the plain ribbon written into a task instruction box, the folded card lying in an environment box.

0. “A long agent run is noisy: actions, observations, retries, and one final verifier result.”
   The ribbon fills the stage, drawn as about forty short segments, and the camera slides along it left to right. The middle of it [noisy] jitters. Segments read as [actions] (blue ticks), [observations] (pale grey ticks) and [retries] (an amber tick repeated three times in a loop). At the far end one big round stamp appears: the [one final verifier result], showing pass or fail with a bracket under the whole ribbon. Beside the stamp: 'verifier = checks the whole run'.
1. “The clean pipeline starts by keeping status-qualified success and failure evidence.”
   Two ribbons slide through a vertical gate at centre. The one ending in a green check is tagged [success], the one ending in a red cross is tagged [failure]; both pass through and are [keeping]-lit, kept in full. Under the gate: 'status comes from the verifier, not from the agent's own words'. The gate is labelled 'qualified'.
2. “The workflow exporter keeps each trial's steps in the order they ran, with an exit code on each command that has one.”
   The kept ribbon straightens: noise segments fall away and the rest line up as numbered blocks 1, 2, 3, 4, 5 [in the order they ran]. Each block that is a command grows a small chip, [an exit code]: 'exit 0' in green, 'exit 1' in red. Blocks that are not commands, or where the trace recorded none, stay bare [that has one]. The big pass or fail stamp stays at the far end of the whole ribbon with a bracket under all of it: 'one result for the whole trial'.
3. “That shared workflow becomes the common input, so later arms begin with the same experience.”
   The numbered ribbon rolls up into one solid block in the middle of the stage, labelled [shared workflow]. Four identical outlets leave it, all the same colour: 'Workflow Memory', 'normal skill', 'no-hint skill', 'compact baselines'. Beside them: 'arm = one test condition'. All four start from the [same experience].
4. “The skill generator folds it into execution-ready steps, preconditions, and verification checks.”
   The block [folds] into the red procedure card. Its rows slide in as they are named: 'Steps' for [execution-ready steps], 'Preconditions' for [preconditions], 'Verify' for [verification checks], with 'If a failure happens' appearing quietly between them. Beside the card: 'skill = a saved procedure card'.
5. “A second no-hint card hides outcome labels while preserving the same workflow source.”
   A twin card appears beside the first, fed by a thin line from the same workflow block [same workflow source]. On the twin, the green and red outcome tags that were on the ribbon are [hides outcome labels]: they blank out to grey question marks. Label on the twin: 'no-hint card'.
6. “The comparison holds the benchmark, tasks, model, provider, pool, seed, and trial count fixed.”
   Both cards sit inside one frame headed 'held fixed'. Seven chips lock one at a time with a small padlock as each is named: [benchmark], [tasks], [model], [provider], [pool], [seed], [trial count].
7. “Only the representation changes. The procedure card can now earn its result instead of borrowing it.”
   The frame splits into two halves on the same stage. Left: the plain numbered ribbon is [the representation] written into a box labelled 'task instruction' (Workflow Memory). Right: the folded red card lies in a box labelled 'environment', next to the agent, ready to [earn its result]: a stamp slot above it shows a question mark. Centre heading: 'same evidence'.

## 2. The Representation Earns Six Points

The two containers from the end of chapter 1 stand side by side as two tall vessels: the pale Workflow Memory strip on the left, the red procedure card on the right. They are weighed in tokens, filled to their success rates, the card's fill is cut into labelled bands, and finally a range bar is laid across the gap between the two fills.

0. “Give two agents the same source experience and target tasks, then change only the memory representation.”
   The stage opens as chapter 1 ended: the plain ribbon in its instruction box on the left, the folded card in its environment box on the right. Above both, one shared tray [same source experience] pours down into each; below both, one row of identical task tiles, the [target tasks]. Then [change] only the two containers: they pulse, while the tray and the tiles do not.
1. “Workflow Memory renders prior attempts as one long block of context for the next run.”
   The left vessel fills with a [one long block] of pale grey text lines, prior attempts pasted end to end into the instruction box, and an arrow carries the whole block into the [next run] of the agent. Label: 'prior attempts, appended as context'.
2. “A skill reads ninety-five thousand more tokens a task than Workflow Memory, but thirty-four thousand fewer than raw runs.”
   Under each vessel a token meter slides in: 'a token = a small piece of text the agent reads'. The strip's meter is the baseline. The card's meter grows past it by a red segment, [ninety-five thousand more tokens], labelled '+95K vs Workflow Memory'. A faint grey meter for 'raw runs' (the full prior traces pasted in) sits above both, and the card's meter ends short of it by a bracket, [thirty-four thousand fewer], labelled '-34K vs raw runs'. Caption: 'average per task, 83 matched tasks'.
3. “In matched comparisons, Workflow Memory succeeds on fifty-five point nine percent of tasks.”
   The meters fade. The left vessel fills with a bright level up to [fifty-five point nine percent]; a caption sits under it: '295 of 528 (task, setting) pairs, one run each'. Heading on the vessel: 'Workflow Memory 55.9%'.
4. “The skill representation reaches sixty-one point nine percent, a six point zero six point gain.”
   The right vessel fills up past the left: level at [sixty-one point nine percent]. A bracket between the two levels grows and is labelled [a six point zero six point gain]: '+6.06 points'. A footnote: 'rounded values: 61.9 − 55.9 = 6.0'.
5. “A model labeled each skill run: sixty-five point seven percent procedural anchors, a set order to follow, and sixteen point five percent counterproductive.”
   Beside the skill vessel, a bar for all 528 skill runs, as tall as the vessel, is cut into bands as [A model labeled each skill run]. A wide green band, [procedural anchors], is 65.7%, with a label 'procedural anchor = the card gives a set order to follow' and the sum '347 ÷ 528 = 65.7%'. A thinner red band, [counterproductive], is 16.5%, label 'counterproductive = misleads the agent or makes the run worse', sum '87 ÷ 528 = 16.5%'. A grey remainder band is labelled 'other'.
6. “Only four point five percent look like explicit knowledge injection. The card mostly steadies action.”
   A tiny sliver is cut out of the grey 'other' band and flagged [explicit knowledge injection]: 4.5%, sum '24 ÷ 528 = 4.5%', label 'hands over a missing fact'. The wide green band is highlighted and relabelled [steadies action]: 'keeps the steps in order'.
7. “That six-point gain only just clears zero. The ninety-five percent range runs from point seven six to eleven point three six. Against raw runs, it spans zero.”
   Back to the two filled vessels. A horizontal range bar is laid over the +6.06 gap: [the ninety-five percent range] from +0.76 to +11.36, with its left end only a hair to the right of a vertical zero line, [only just clears zero]. Below it a second bar, 'Skill vs raw runs': +2.84, range from -2.27 to +7.95, which [spans zero] across the zero line. Last frame: vessels at 55.9 and 61.9 with both range bars.

## 3. Retrieval Is Not Use

One large candidate pool of skill dots with one gold-outlined right skill. It swells from five dots to a hundred while three separate lenses are held over it, one at a time: a search beam that picks the nearest dot, the agent opening several dots in a real run, and a task-solved gauge underneath. It ends with the gold dot between two cases that show that opening the right skill and solving the task come apart.

0. “Finding a relevant skill sounds like one step, but the study measures three different questions.”
   The pool fills the stage as five round dots in a ring, one with a gold outline (the skill the benchmark marks as right). Heading: 'pool: 5 skills'. Above it, [three different questions] appear one after another as three lens icons: 'Does search find it?', 'Does the agent pick it?', 'Does a real run use it and solve the task?'.
1. “Turn the candidate pool from five skills to one hundred, and the search problem gets crowded.”
   The ring [crowded] swells into a cloud: the counter climbs from [five] 5 to [one hundred] 100 skills, dots multiply, and the gold dot stays the same size, lost among look-alikes. Heading: 'pool: 100 skills'.
2. “Embedding top-one precision slips from eighty-eight point three to seventy-six point nine percent.”
   Lens one: a single thin beam picks the one nearest dot, the [top-one] pick. At 5 skills it lands on gold and a readout reads '88.3%'; as the cloud fills the readout [slips] to '76.9%' at 100 skills. Beside it: 'embedding = ranks skill descriptions by how well they match the task'.
3. “Count every skill the agent opened, and the share that were right falls from twenty-nine point six to three point three percent. A different test from the single pick.”
   Lens two, the real run: the beam is replaced by the agent, which opens several dots, and each lights up: [Count every skill the agent opened]. A counter under the pool shows the share of opened dots that are the gold one, [falls from twenty-nine point six to three point three percent]: 29.6% at 5 skills, 3.3% at 100 skills. Beside it a smaller readout: 'right one was opened: 54.3–73.6%' at 100 skills. A tag 'average of 2 agent pairings', and a label [A different test from the single pick]: 'not the single-pick measure'.
4. “Averaged over two pairings, success moves only from thirty-six point four to thirty-nine point three percent. Codex alone climbs from thirty-five point four to forty-two.”
   Lens three: below the pool a 'task solved' gauge with two lines. A nearly flat line, [Averaged over two pairings], goes from 36.4% to 39.3% across pool sizes 5 to 100. A second line, [Codex alone], climbs from 35.4% to 42.0%. The pool above stays full and crowded while the average line barely moves.
5. “Offline ranking, explicit agent selection, and real execution are independent diagnostic arms.”
   The one cloud splits into three separate copies side by side, each lit only by its own lens: [Offline ranking] with the search beam, [explicit agent selection] with the agent picking, and [real execution] with the full run. Each copy carries its own label and a small note 'arm = one separate test'.
6. “The output of one arm is not passed into the next. Similar curves do not make a serial pipeline.”
   Between the three copies a dashed arrow tries to carry the gold dot from one to the next and is cut with a red cross: the output [is not passed]. Then a straight chain line is drawn through the three copies and crossed out: [serial pipeline]. Label: 'no output passes between arms'.
7. “Exact ground-truth invocation is neither sufficient nor necessary for completing the task.”
   One pool again, the gold dot enlarged in the centre with a small note 'ground truth = the skill the benchmark marks as right'. Two cases hang off it: [neither sufficient] 'opened the right skill, still failed' with a red cross, and [nor necessary] 'never opened it, task solved' with a green check. Last frame: gold dot between those two cases.

## 4. Audit the Anchor

A field of 8,135 trial dots that narrows: 240 are sampled and labeled, 528 sets of three are paired, 238 labels fold into twelve modes standing in three columns. The camera then goes to the outer columns to show where a procedure fits and where it breaks, retraces the path of the book along a four-stop line, and ends on one card split into 'fits' and 'breaks'.

0. “Aggregate scores hide the mechanism, so the study normalizes eight thousand one hundred thirty-five trial records.”
   A dense field of tiny dots fills the stage: [eight thousand one hundred thirty-five trial records], each dot one run. At the top one flat bar shows a single pooled score and the dots beneath it are many colours: [Aggregate scores hide the mechanism]. Label: 'normalized into one shared format'.
1. “A model labeled two hundred forty sampled trials, one at a time, and a person checked the labels. Raw, workflow and skill runs were paired afterwards, in five hundred twenty-eight sets of three.”
   240 dots lift out of the field as a [sampled] ring, and each one in turn gets its own tag from a [model], one at a time. A magnifier ticks over the tags: [a person checked the labels]. Then, [paired afterwards], three dots, one each for raw, workflow and skill, link into triangles until 528 of them stand beside the ring. Heading on the triangles: '528 sets of three'.
2. “Two records fail validation. Two hundred thirty-eight labels remain as evidence, not anecdotes.”
   Two of the tags [fail validation]: they turn red and drop off the ring, and the [two hundred thirty-eight] remaining tags glow and stay. Text: '240 → 238 valid labels', '2 rejected'.
3. “Those labels consolidate into twelve skill-use modes and three high-level categories.”
   The 238 labels slide into twelve chips arranged in [three] columns under big headers: 'succeeds with or without an anchor' (skill-guided success, workflow-guided success, autonomous clean success), 'execution failures' (environment failure, output format mismatch, background service failure, shell code corruption, algorithmic logic error, static verification without runtime) and 'guidance and limits' (timeout, guidance misapplied or ignored, capability or safety limit). Count text: '12 modes, 3 categories'.
4. “On one side, a procedure anchors tool order and verification. On the other, context violates its assumptions.”
   The camera moves to the two outer columns. Left, [a procedure anchors] tool order and verification: a card with two green rows, 'tool order' and 'verification'. Right, [context violates its assumptions]: the same card with a crack across it and a red row 'assumption no longer holds'.
5. “Misapplied or ignored guidance creates a new failure boundary that raw execution rarely had.”
   Within the right column one chip, [Misapplied or ignored guidance], grows large. Two bars stand under it: 'raw runs 0.8%' short, 'skill runs 10.0%' tall, each the share of that arm's cases. A dashed fence is drawn around the tall bar: [a new failure boundary] that raw runs rarely had.
6. “Now retrace the evidence: trajectory, procedure card, retrieval test, then paired audit.”
   The columns shrink to one side and a path runs across the stage with four stops that light up as each is named: [trajectory] (a tiny noisy ribbon), [procedure card] (the red card), [retrieval test] (the dot pool), [paired audit] (a set of three dots).
7. “Skills stabilize execution when their procedure fits. They fail when brittle assumptions meet a different world.”
   The path folds into one large card split down the middle. Left half green, [procedure fits]: 'the run steadies'. Right half cracked red, [brittle assumptions meet a different world]: 'the run goes wrong'. Last frame: that card with the heading 'the procedure must fit the world'.
