# Training T-Rex: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark calm background. One big object per chapter fills most of the stage and stays there. Labels are large, at most a few words, and are never smaller than a caption. Green means working, orange means the thing being moved or tested, red means rejected. Things slide and regroup instead of cutting to a new slide.

- **chip**: a small rounded square, one accelerator (called a worker); 128 of them make the machine (#3a8b3a green, a lit chip is brighter)
- **micro-batch**: an orange dot with a card behind it, one training sequence (orange)
- **index tape**: a long strip of numbered cells, the order in which examples will be read (blue)
- **gate**: a horizontal grate that things pass through or fall out of (grey, with a red exit)
- **verdict**: a stamp: green check for pass, red cross for fail (green and red)

## 1. Shard the Beast

One large machine fills the stage: 128 chips. It begins as one huge block of weights that is far too big for a single chip, breaks into a grid of 8 rows (servers) of 16 chips, regroups into four stage rows of 32 chips, shows expert lanes and a micro-batch crossing the stages, shows 32 model copies as columns of four chips, turns one column on its side into a time chart with idle cells, and ends as the 4 x 32 grid.

0. “DeepSeek-V4-Flash is a mixture-of-experts model of about 280 billion parameters. It does not fit on one accelerator, so the first problem is choreography.”
   A huge block labeled 'DeepSeek-V4-Flash: about 280 billion parameters' sits beside one small chip square labeled 'one chip: 64 GB'. The block [does not fit]: it hangs far over the chip's edges. Under the block, in small type, the sum '43 layers x 256 experts x 3 x 4096 x 2048 = 277 billion, plus attention'. On [choreography] the block cracks into many pieces and the word 'choreography' fades in over them.
1. “The released launch recipe starts with eight nodes, sixteen Ascend accelerators per node: one hundred twenty-eight workers.”
   The cracked pieces land as a grid: [eight nodes] appear as eight rows down the left, each with a big label 'node = one server'; then [sixteen] chips fill each row; the count 'x 16' runs along the top; the total [one hundred twenty-eight workers] counts up to 128 and sits above the grid.
2. “Now slice forty-four layer slots, one of them empty, into four pipeline stages. Each band owns a different stretch of the model.”
   The 8 rows join in pairs and the 128 chips regroup into four wide rows, one color each, labeled 'stage 1' to 'stage 4': a knife-line [slice]s the layer stack into [four pipeline stages]. Down the side a ruler shows 44 slots cut into four stretches of 11. The [empty] slot, a no-op, is drawn as an outline.
3. “Inside those stages, expert parallelism fans sparse experts across thirty-two lanes. Each token uses six routed experts and a shared one.”
   Stage 1 swells to fill the stage. Its 32 chips become [thirty-two lanes], each lane holding a small stack of 8 cells, 256 cells in all ('256 experts / 32 lanes = 8 each'). A token dot drops in. [Each token] lights six cells in orange, spread over different lanes, and [a shared one] beside the lanes lights in green and works on the same token. Then the stage shrinks back to its place.
4. “Tensor parallelism and context parallelism stay at one in this template. The axes are chosen, not blindly maximized.”
   Two big dials appear beside the grid: [Tensor parallelism] reads 1 and [context parallelism] reads 1, each with a small note. A third ghost dial 'TP=4' flickers in, and between the ghost chips thick lines of chatter pile up, then it fades: the axes are [chosen, not blindly maximized].
5. “Watch one micro-batch cross the four bands. A stage computes, then hands its activations to the next stage.”
   An orange micro-batch card drops onto stage 1. Stage 1 lights as it [computes]; then a thin line carries a small slab labeled 'activations' down to stage 2, which lights; this repeats to stage 3 and stage 4. Each hop the previous stage dims.
6. “Continued pre-training uses four-thousand-token sequences. Supervised fine-tuning stretches the same family to eight thousand.”
   Beside the grid two token strips: a short one grows to 4,096 cells as [four-thousand-token sequences], tagged 'CPT: continued pre-training = more reading of plain text'. Then a strip twice as long grows to 8,192 on [eight thousand], tagged 'SFT: supervised fine-tuning = learning from question-answer examples'.
7. “Both launchers make the global batch one hundred twenty-eight. Each micro-batch holds one sequence, and each of thirty-two model copies runs four of them per step.”
   A stack of 128 small sequence cards drops in as the [global batch]: '128'. One card lifts out and glows orange: [Each micro-batch holds one sequence]. The grid then regroups into 32 columns of four chips (one chip from each stage): [thirty-two model copies]. The 128 cards deal out so each column gets a pile of four, labeled '4 micro-batches per step'.
8. “By GPipe's formula, four micro-batches over four stages leave three-sevenths of the time idle: about forty-three percent. This recipe pays it. For the larger Pro model, the paper shrinks it with virtual stages.”
   One column of four chips tips over into a time chart: four stage rows and seven time columns. Four orange micro-batches 1 to 4 sweep through as a diagonal staircase. The cells nobody is using stay grey: [three-sevenths] of the chart, 12 of 28 cells, pulses and a big '43%' lands on it; a tag 'the released recipe pays this' on [This recipe pays it]. Then, on [virtual stages], a green note 'V4-Pro, 1.6T: finer virtual stages, less waiting'.
9. “The model is not copied one hundred twenty-eight times. Its layers and experts are partitioned so one batch can move through the whole machine.”
   The chart tips back into a column and the 128 chips settle into the 4 x 32 grid. On [not copied one hundred twenty-eight times] a faint ghost of 128 copies tries to appear and is wiped out; then the 32 copy-columns light, each split over its four stages, while the experts are shown spread across the 32 lanes of each stage rather than copied. Last frame: the clean grid of four colored stage rows by 32 lanes with '4 x 32 = 128 chips' and '32 copies of the layers, one set of experts spread over all lanes'.

## 2. One Shuffle, 128 Readers

One long index tape runs across the middle of the stage, with the eight nodes (each a block of 16 worker dots) lined up above it. The tape starts blank and contested, is built by node 0, is drafted, swapped in whole, flagged, and finally read by every node. It ends as the finished tape with the eight nodes lined up on it.

0. “Packed supervised training needs a shuffle index. Without coordination, every node can race to build the same file.”
   A blank tape fills the middle of the stage, labeled [shuffle index] 'the order the examples will be read in'. Eight node blocks (node 0 to node 7, 16 dots each) line up above it. On [race] all eight lower a pen onto the same tape at once and their scribbles collide into a red smear labeled 'same file, eight writers'.
1. “With PREPARE_INDEXMAP set to one, T-Rex stops the race. Node zero becomes the only builder; the others become readers that wait.”
   A switch above the tape flips on, labeled 'PREPARE_INDEXMAP=1', as the words [set to one] are said. The smear clears. [Node zero] lights up green, holds the only pen, labeled 'builder'. The other seven nodes dim and each shows a small clock: [readers that wait].
2. “The required length is not guessed. It is training iterations multiplied by global batch size.”
   On the tape, as [training iterations multiplied by global batch size] is said, a formula types in, big: 'train iterations x global batch size'. Under it the launcher's own numbers fill in: '250 x 128 = 32,000 samples'. The tape grows a length bar to match: 32,000 cells wide.
3. “Document identifiers repeat until the tape contains at least that many samples.”
   The tape fills with document numbers. An example with only 10 documents: ids 0 to 9 lay down as one pass, then [repeat] as a second pass, then a third, until the tape is [at least that many samples] long: a bracket marks 'long enough'.
4. “Then a seeded random generator shuffles each pass. Seed twelve thirty-four makes the order reproducible.”
   Each pass of cells [shuffles]: the cells in pass 1 swap places to 7 2 9 1 4 0 8 3 6 5, pass 2 to a different order 4 1 7 9 2 0 6 8 5 3. A badge [Seed twelve thirty-four] stamps on the tape: 'seed 1234'. A second run beside it ends in the identical order and is ticked.
5. “The builder first writes a temporary array file, named with its own process id.”
   Below the tape a separate small strip slides in, labeled '.tmp.<process id>.npy', drawn dashed: the [temporary] draft. A fence between it and the other seven nodes shows readers only ever open the final name.
6. “Only when the array is complete does an atomic replace move it into the final index-map path.”
   When the draft is finished, a bar 'complete' fills; then the draft slides up and snaps onto the tape in a single motion, the dashed outline turning solid: [atomic replace]. A caption: 'old name or whole file, never half'.
7. “A ready marker lands beside it. The marker is a signal, not proof by itself.”
   A small green flag labeled '.ready' pops up at the end of the tape: [a ready marker]. Then a second panel shows a flag standing next to an empty or broken tape with a red cross: '[not proof by itself]'.
8. “Waiting nodes need the marker and a valid array with enough samples. Each checks every five seconds, then goes on alone, so they leave a few seconds apart.”
   The seven waiting nodes each show a clock ticking every 5 seconds. At every tick a node checks two boxes: [the marker] and [a valid array with enough samples]. As both tick green, nodes step down onto the tape one by one, not together: each [goes on alone], and the gap between the first and last is bracketed 'within about 5 seconds'. A side panel: if node 0 never finishes, after 30 minutes (1800 s) the waiting nodes stop with 'timed out waiting for valid indexmap'.
9. “One deterministic shuffle, one atomic handoff, one hundred twenty-eight consistent readers. Coordination turns a race into a rendezvous.”
   The finished tape stays in the middle. All eight node blocks sit on it with their 16 dots lit green; 'node 0 built, 7 waited' on one side and 'one shuffle, one seed, one atomic handoff' on the other. The words [rendezvous] pulses over the junction. Last frame: the tape with eight lit nodes, '8 x 16 = 128 workers, one index'.

## 3. A Dataset That Rejects Itself

One tall filtering tower fills the stage. Candidate problems, drawn as small six-sided shapes, are born at the top from a parent, drop through two grates (gate 1 and gate 2), and land in one of three bins at the bottom. The accepted ones climb back up a side pipe to the top. It ends as the tower with the loop closed and brakes labeled.

0. “The public seed set holds two hundred optimization problems. A sample seed asks how to ship boxes from two warehouses to three stores at the lowest cost.”
   At the top of the tower a seed card lands, headed 'sample seed: ship boxes' on [sample seed]. On [two warehouses] two boxes appear at the left with what each can send, 120 and 100. On [three stores] three boxes appear at the right with what each needs, 60, 80 and 70, and thin routes join them. On [lowest cost] the four routes of the cheapest plan grow thick and boxes travel along them. A note at the top: 'public seed set: 200 chosen from 10,000'.
1. “The distiller factors that example into six explicit dimensions: mode, domain, structure, difficulty, data interface, and answer style.”
   The seed card folds into a big six-sided shape at the top of the tower. On each of the six [dimensions], in turn, a value lights beside a corner: mode, domain, structure, difficulty, data interface, answer style. The values are the sample seed's own: DP (one of three modes), logistics, transportation, small, inline text, math model.
2. “That intermediate representation is the crystal. Controlled generation perturbs its structure into candidate modeling tasks.”
   The six-sided shape turns glassy like a [crystal]. From its edges five copies bud off, each with one corner pushed slightly: [perturbs its structure]. They drop from the top as five candidates, each labeled 'candidate task'.
3. “Each candidate renders into exactly two messages: a user problem and an assistant modeling answer.”
   Each falling candidate unfolds into two stacked message cards: a [user problem] card on top and an [assistant modeling answer] card below, joined by an arrow.
4. “The first gate checks the intermediate representation and the final supervised record. Broken contracts leave through the red exit.”
   Gate 1 is a grate across the tower. Its top bar reads 'does the summary hold together? is the record well-formed?'. Candidates pass through; on the [broken contracts] two candidates snag and fall out of a red exit pipe on the side, stamped 'rejected'.
5. “Survivors face a second gate: token-set Jaccard similarity. A near-duplicate is rejected even when its schema is perfect.”
   Gate 2 appears below gate 1. A lens drops over a survivor and two word-circles overlap: [token-set Jaccard similarity] = shared words / all words. Made-up example: 10 shared of 11 words = 0.91, above the 0.9 line, so a [near-duplicate] drops out the red exit although its format was perfect.
6. “The pipeline keeps three ledgers: accepted examples, rejected attempts, and valid surplus beyond the requested quota.”
   Three bins catch what falls out the bottom and sides: a green bin 'sft.jsonl: accepted', a red bin 'rejected.jsonl: rejected attempts', and an amber bin 'surplus_sft.jsonl' that [valid surplus] fills only after a quota line marked 'target' is reached.
7. “Accepted synthetic structures rejoin the parent pool. The next round can explore farther without forgetting the original seeds.”
   From the green bin the [Accepted synthetic structures] float up a side pipe and rejoin the parent pool at the top, drawn as a shelf of six-sided shapes with old seeds (blue) and new ones (green). A dial reads 'default: half the parents are synthetic'. A new round starts from the pool and the candidates reach [farther], while the blue seeds stay fixed on the shelf.
8. “Progress counts accepted examples, not raw attempts. The manifest counts every accepted, rejected, and surplus row.”
   A progress meter on the tower labeled 'accepted / target' grows only when a green bin item lands; a rejected attempt does not move it. [The manifest] appears as a card listing three counts, accepted, rejected and surplus, with the three file names under it: the rows themselves stay in the files.
9. “This is a flywheel with brakes. It expands the modeling space only through examples that survive both quality and similarity gates.”
   The tower shows the whole loop: top shelf, gate 1, gate 2, bins, the side pipe back up: a [flywheel with brakes]. Brakes light on both gates as [both quality and similarity gates] is said. A last note at gate 2: 'sees words, not meaning: a reworded copy shares few words and can pass', with a small example, 3 shared of 17 = 0.18. Last frame: the tower with the closed loop and the label 'a flywheel with brakes'.

## 4. Let the Solver Keep Score

One large feasible-region plane fills the left and middle of the stage. A problem card turns into code, then into the region, and an answer-point is tested against it. Then the plane splits into four tiles, one per benchmark, and the tiles fill like bars to their scores. It ends as the four filled tiles with the average line.

0. “The final test starts with a natural-language optimization problem: variables, an objective, and constraints hidden in prose.”
   A big card of plain prose fills the stage: 'A firm can fund part of any project. Choose shares that add the most value. Each costs money; the budget is limited.' On [variables], [an objective] and [constraints] three phrases light up in three colors, hidden in the prose.
1. “The benchmark prompts ask the model for executable Python compatible with Gurobi, not a persuasive paragraph.”
   The prose card is rewritten line by line into a [Python] program on a dark card, seven lines of gurobipy (addVars with an upper bound of 1, x.prod, GRB.MAXIMIZE), from the imports to m.optimize(): the model [executable Python]. A small label 'Gurobi = a solver program'.
2. “Picture the constraints as a feasible region. A plausible answer can still land outside it.”
   The code card flattens into a plane with two axes (budget and risk). The shape [feasible region] fills in as a green polygon: 'every answer that obeys all the constraints'. A red dot of an answer lands just outside the edge: [a plausible answer can still land outside it].
3. “Text similarity might applaud. Solver execution does not: infeasible variables and a wrong objective produce a red verdict.”
   Beside the red dot a speech bubble with a thumbs-up and the words 'reads well' appears for [text similarity]. A solver gear spins over the dot and a red stamp slams down: [infeasible variables and a wrong objective produce a red verdict], 'INFEASIBLE'.
4. “A valid formulation satisfies the constraints and reaches the reference objective. In a linear problem like this one, the best point lands on a corner.”
   The dot slides across the edge into the green region, then on to the corner where the dashed objective line touches the region; the stamp turns green: 'OPTIMAL'. A strip beneath shows the test: |answer - reference| must be at most 1e-6, with a made-up example, 'reference 120, answer 120: error 0, passes'. [the best point lands on a corner].
5. “The runner covers four targets. Three run the model's code in a solver; B4O-ORGEval compares formulation structure instead.”
   The plane splits, as [four targets] is said, into four equal tiles in a row: 'NL4OPT', 'OptiBench', 'B4O-Feasible', 'B4O-ORGEval'. In the first three tiles a small gear runs a program and compares one number to a reference. In the fourth tile two small graphs are laid side by side with matching nodes linked, labeled 'compares structure with a reference graph'.
6. “The paper decoded greedily for Pass@1, always taking the likeliest word. The runner defaults to sampling at temperature zero point six, so results depend on settings.”
   Over the four tiles two ways of answering are drawn. First [decoded greedily]: a single straight path of words, labeled 'always the likeliest next word'. Then [sampling at temperature zero point six]: the path branches in a fan with a dice on each fork, so reruns differ. A dial reads 'temperature 0.6 (runner default)', with a note 'paper: greedy for Pass@1'. A small badge 'default seed 42'. [results depend on settings]: the same model can score differently under each.
7. “The score is Pass@1: did the first answer pass its benchmark's check? For three, the solver must return the reference value. For the fourth, the model's structure must match.”
   In each tile one attempt card is shown, [Pass@1]: a single try runs and a stamp lands, green check or red cross. Under the first three tiles a brace says 'solver returns the reference value' on [For three]; under the fourth, in another colour, 'same structure' on [For the fourth]. The label 'Pass@1 = share that pass on the first answer'.
8. “With greedy decoding, the report’s trained model averages seventy-one point eight one percent zero-shot Pass@1 over those four benchmarks: three solver scores and one structure score.”
   The four tiles fill from the bottom like bars to 89.52, 67.12, 71.22 and 59.39 across [those four benchmarks], each with its name. A line sweeps across at [averages] and lands at [seventy-one point eight one percent], with the sum beneath. The braces of the line before stay under the tiles, so the average is seen to mix three solver scores and one structure score. A small note 'zero-shot = no worked examples'.
9. “A structured example becomes training data, crosses the sharded machine, shares one shuffle, and finally meets a solver. The solver has the last word.”
   The four bars stay. At the right four steps light in turn as the words are said, and one glowing example travels down through them: [a structured example] (the six-sided shape), [training data] (the chip grid), [one shuffle] (the index tape), [a solver] (the verdict stamp). On [the last word] a frame closes around the solver. Last frame: the four filled bars with the 71.81 line and the words 'plausible is not feasible'.
