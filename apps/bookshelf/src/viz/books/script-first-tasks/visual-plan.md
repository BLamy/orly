# Script First: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

A near-black workshop stage. One machine made of four meshing gears does all the work in every chapter: the four parts of a practice job. Quiet mechanical hum, soft glows, no clutter. Red appears only for a jam or a failure. Numbers are large and sparse.

- **instruction gear**: A pale-blue gear whose teeth are tiny lines of text, like a page of words wrapped around a wheel. (#9fb8ff)
- **folder gear**: A green gear shaped like an open tray; files, a wrench and a dial can snap onto its rim. (#7bd3a0)
- **script gear**: An amber gear with a long strip of code lines unrolling from it like a tape. The strip is the one thing that grows and grows. (#e8a15a)
- **verifier gear**: A violet gear with a check mark cut into its hub. Each tooth is one test. (#c79bff)
- **sandbox**: A clear glass cube that lowers over the whole machine. A lamp on top shows green or red. (#cfe8ff)
- **solver**: A small figure made of a terminal prompt, a bracket and an underscore, with a round lamp on its chest that is bright or dim. (#f2f2f2)

## 1. Four Parts That Must Agree

One machine of four meshing gears on a black stage: instruction (pale blue), folder (green), script (amber), verifier (violet). It starts dim, lights up part by part, turns smoothly, then is rebuilt by a chat bubble and jams. The amber script strip stretches far past the stage edge, and every extra step plants a red tick where the gears meet. Last frame: the huge ring, cracked at one tooth, with a column of copies receding above it and the question in white.

0. “Here is a small job. Compare pairs of JSON data files with a command-line tool, in three output formats, and save the reports. The script that does it is ten lines of shell.”
   Black stage. Four gears hang in a ring, dim and unlabeled. The amber one lights first, and a short strip of script unrolls across it on [ten lines of shell]. Two pairs of small data cards feed a tool, and report cards drop out on [save the reports].
1. “An AI that does jobs like this is called a terminal agent. It types commands and reads what comes back, one step after another, over a long piece of work.”
   A small figure made of a prompt and an underscore walks along the script strip. Letters appear under it on [types commands]. Output text flows back to it on [reads what comes back]. It takes step after step along the strip on [one step after another], and the strip runs on ahead on [a long piece of work].
2. “To train one, you need a great many practice jobs. Each is a bundle: an instruction, a starting folder, a script that solves it, and a hidden test. The hidden test is called the verifier.”
   The four gears light and take their names one at a time: [an instruction] pale blue, [a starting folder] green, [a script that solves it] amber, [a hidden test] violet. On [verifier] the violet gear's label settles.
3. “The four have to agree. If the instruction asks for one thing and the verifier tests another, the job is broken.”
   The ring turns, the teeth interlock, a soft hum. On [asks for one thing] the instruction gear's teeth shift one way. On [tests another] the verifier's teeth shift the other way. At [broken] they jam and a red crack crosses the ring.
4. “Writing them by hand is slow and costly. The paper behind this book cites earlier work that often puts one job at hundreds to thousands of dollars.”
   A hand sets one gear at a time, slowly, [by hand]. A price counter ticks beside the ring and settles on [hundreds to thousands of dollars].
5. “So ask a language model to write the whole bundle directly. The paper says the four parts often come out inconsistent with each other.”
   A chat bubble opens beside the stage. Four fresh gears pop out of it on [whole bundle directly], cut straight from the bubble. On [inconsistent] their teeth visibly don't line up: each pair meets with a gap or an overlap.
6. “Then the parts drift apart. The verifier wants a file the instruction never mentioned. The script needs a tool the folder doesn't have.”
   The new ring turns and its teeth slip out of step on [drift apart]. A thread from the violet gear reaches for a drawn file card named 'rates.csv' that the pale-blue instruction gear has no mention of, [a file the instruction never mentioned]. The amber gear reaches for a drawn wrench named 'jq' that the green gear has an empty socket for, [a tool the folder doesn't have]. Both named things are drawn in full, with a red thread to the gear that wants them, and held for at least two seconds each.
7. “And you can't tell by reading. A job can look fine and still be impossible to finish.”
   A clean page of text scrolls past. The ring glows pleasantly on [look fine]. On [impossible to finish] the amber script strip stalls: a large red stop sign sits on the link between the folder gear and the script gear, and the strip stops unrolling and stays stopped for the rest of the line.
8. “Now make the job long. By the paper's last round, a typical job runs about six times as many commands as in its first. Think of each extra step as one more chance for the parts to drift.”
   The amber strip stretches on [make the job long], unrolling far past the stage edge with a command counter ticking along on [six times as many commands]. Each new step plants a small red tick where it meshes with the other three gears, [one more chance for the parts to drift]. The red ticks are a sketch of our reading, not a measurement.
9. “So here is the question for this book. How can a machine write thousands of ever longer jobs, with none of them broken?”
   The huge ring, cracked at one tooth, stills. On [thousands of ever longer jobs] copies of the ring multiply into a column receding upward, each one longer than the last. The question settles in white.

## 2. Grow the Answer First

The same four-gear machine on a workbench. A short, neat original sits on the bench. The amber script strip lengthens first, then the green, violet and pale-blue gears are re-cut one at a time to mesh with it. A glass cube lowers over the machine, it runs, and a lamp lights green. Last frame: a larger machine, amber gear biggest, lifted out under the green lamp, with a small copy of it set at the start of the bench as the next beginning.

0. “The paper's answer starts from a job that already works. That's called a seed. Ours is the ten-line comparison script from before.”
   The small original machine sits bright and neat on the bench from the first word. The words 'a job that already works' appear under it on [a job that already works], in the first two seconds, not later. A seed-shaped glow outlines it and the word 'seed' appears on [seed], and its amber script strip is short, [ten-line].
1. “Step one: make the script longer. A model adds real work to this reference solution, the script known to finish the job. Read the cases from a settings file, run them all, write a report.”
   The amber strip lengthens on [make the script longer]. Three labeled chunks slide into it in turn: [Read the cases from a settings file], [run them all], [write a report]. The other three gears hold still, now slightly out of mesh.
2. “Step two: the folder changes to match. It gets whatever the longer script needs: new files, new tools, new settings.”
   The green folder gear grows small attachments as the folder changes to match: a file card, a wrench and a dial snap onto its rim on [new files], [new tools] and [new settings]. It re-meshes with the amber gear.
3. “Step three: the verifier is rewritten to grade what the new script produces. It has to reject placeholders and answers that were simply typed in.”
   The violet gear is re-cut tooth by tooth to the amber strip's new outline on [rewritten]. A blank page held against it bounces off on [placeholders], and a sticky note reading 'typed-in answer' bounces off on [simply typed in]. Both notes bounce off below and to the right of the violet gear, clear of its 'verifier' label, which stays readable the whole time.
4. “Last, the instruction is rewritten to say what the job now asks. It comes after the work, so it describes a job that really exists.”
   The pale-blue instruction gear is cut last on [Last]. Its teeth are traced from the other three and snap into mesh. The ring closes and a whole-machine hum starts on [really exists].
5. “Then comes the test that counts. A fresh sandbox, a clean copy of the computer an agent would work on, runs the script, and the verifier grades the result.”
   A glass cube lowers over the whole machine on [fresh sandbox]. Inside, the amber strip runs its lines like a tape and the folder gear spins [runs the script]. At the end the violet gear taps the output and [grades the result].
6. “If the script passes the verifier, the job is solvable, because that script has just solved it. If it fails in a repairable way, a model gets up to two repair tries. Still failing, it is thrown away.”
   A green lamp over the cube lights on [passes the verifier] and the machine is lifted out intact. A second machine fails: a red lamp, a small wrench comes down from above on [two repair tries] once or twice, and the lamp stays red. On [thrown away] the failed machine tips out of the cube, falls into a bin below the stage and is gone, and the empty cube stays on stage until the line ends.
7. “One more rule. Every requirement the verifier checks must be something the agent could know: it is in the instruction, or in the folder.”
   Each tooth of the violet gear gets a thin thread. On [in the instruction] one thread runs to the pale-blue gear, and on [in the folder] another runs to the green gear. A tooth with no thread glows red and is filed off.
8. “Jobs that pass become seeds for the next round. The longer job is now the starting point, and the whole process runs again on it.”
   The lifted machine slides back to the start of the bench and becomes the [starting point], while the old original dissolves. The amber strip is now long. A new round begins and the cycle [runs again].
9. “Notice the order. The paper tests writing the instruction first. Its method does the opposite, on purpose.”
   Two ghost build orders flash over the machine in turn: [instruction first] with the pale-blue gear leading, then [the opposite] with amber leading. The machine settles with the amber gear largest, under a green lamp, beside a small seed copy.

## 3. Why the Script Comes First

The same four-gear machine on a test bench, first built in two orders side by side with a pass gauge beside each, then followed through five checkpoints of one real job. By the last frame the comparison job's script is a tall amber tower beside the gears, and next to it stand two plain bars for all jobs from round 1 to round 15: the script's bar tall (x5.6), the instruction's bar short (x1.4), under the question 'longer = harder?'.

0. “The paper tested two choices. Write the instruction or the script first. Grow new jobs from the original seeds, or from jobs that had already passed.”
   A bench with four small machines in a two-by-two grid. One row is labeled [instruction or the script first]: instruction first, script first. One column is [the original seeds] and the other [jobs that had already passed]. Each has an empty pass gauge.
1. “Written first, an instruction is only a promise. The script and verifier must be bent to fit it. Written last, it describes a script that has already run.”
   Two close-ups. On [only a promise] a pale-blue gear sits alone with dotted teeth, and the other three are cut toward the dotted outline and don't quite fit. On [already run] the amber gear turns first and the pale-blue gear is cast around it in a perfect mesh.
2. “Pass rate is the share of new jobs that pass validation. In a small pilot, from original seeds, instruction first averaged about two in five, script first about two in three.”
   Gauges beside the two machines that start from the originals fill. The instruction-first gauge fills to a little under half on [about two in five]. The script-first gauge climbs to two thirds on [about two in three]. Tick marks only, no numerals. The words 'instruction first' and 'script first' on the axis are already on stage from the previous line and are not re-announced.
3. “The second choice feeds the process its own output. Grow new jobs from jobs that already passed, not the originals. That raised the script-first rate further.”
   An arrow loops from a passed machine back into the bench on [jobs that already passed]. The script-first gauge for passed-job seeding rises past its neighbor on [raised]. A label beside it reads +8.2 points.
4. “Both choices together passed about three in four, a bigger gain than either alone. It was a small pilot, so the gaps are rough.”
   The fourth gauge, script first with passed-job seeding, rises highest to three quarters on [three in four]. The four gauges stand in a row, climbing left to right, on [bigger gain than either alone].
5. “Before a rewrite, the model records a plan. It is rejected if it only changes the looks, adds unrelated checks, or puts requirements only in hidden tests.”
   A plan sheet slides in from off-stage left, finishing its entrance before the line's second sentence, and rests between the bench and the machine, fully inside the frame. A red stamp lands on it on [rejected] as three small labels pass under it in turn: [only changes the looks], [adds unrelated checks] and [only in hidden tests], the last one shown as a note pinned to the violet gear and nowhere on the pale-blue or green gears.
6. “Take the comparison job. By round five, its settings file may be invalid, and the agent must run a checker, read what failed, and fix the file.”
   The amber strip unrolls longer. On [round five] the green gear's settings tab appears with an amber question mark and the words 'may be invalid', not a red cross: nobody has said it is broken yet. A small checker lamp flashes a list of failures on [read what failed], then the tab is patched on [fix the file].
7. “By round fifteen, the job hands over inconsistent settings and data files. The agent must fix them, reconcile the counts, regenerate every report, and pass the tests.”
   Three tabs on the machine, settings, data and counts. On [inconsistent settings and data files] the settings tab and the data tab show an amber mismatch mark between them, and on [reconcile the counts] the counts tab gets a pair of scales. Each is fixed in turn on [fix them]. A stack of reports regenerates on [regenerate every report], and a test lamp turns green on [pass the tests].
8. “The script grew from 10 lines to 347. The goal never changed: reliable comparison reports.”
   The amber strip stretches in one long pull from a short stub to a tower, with counters on [10 lines] and [347]. The other gears keep their size.
9. “Over the rounds, the typical script grew about five and a half times, the instruction under one and a half. Longer needn't mean harder.”
   The lineage tower stays on stage but shrinks to the left. Beside it two plain bars stand on one baseline, labeled 'all jobs, round 1 to 15, median': a tall amber bar for the script, a short pale-blue bar for the instruction. The amber bar rises to 5.6 times its start on [five and a half times]; the pale-blue bar rises to 1.4 times on [under one and a half]. The pale-blue instruction gear is not relabeled and gets no caption of its own. On [Longer needn't mean harder] the question 'longer = harder?' settles in white and stays on the last frame.

## 4. What Fifteen Rounds Buy

A staircase of fifteen steps rising into the dark, each step taller than the last: the rounds. A small fixed solver figure with a lamp on its chest stands at the foot of the stairs and never moves; beside the round-1 step and the round-15 step stand two gauges of the same scale, one filled to nine-tenths and one holding only a sliver. Beside the stairs, a conveyor feeds a growing pile of stamped job cards. A second figure, the trained model, climbs a labeled meter higher than the mark where it started, but not to a tall figure waiting at the top. Last frame: the staircase and the huge pile of stamped cards, a green check on each, the amber gear glowing at the center.

0. “Hold one solver fixed, the model that attempts the jobs, and climb the rounds. Given four tries, DeepSeek, which also wrote the jobs, solved 90 percent of a sample of first-round jobs.”
   A fifteen-step staircase rises left to right into the dark. The steps are the rounds, each taller than the last, with a thin arrow along its edge labeled 'jobs get harder'. The fixed solver figure, DeepSeek, stands at the foot of the staircase from [Hold one solver fixed] and does not move or climb for the rest of the chapter. A tall upright gauge labeled 'solved, in 4 tries' stands at the round-1 step. Four small attempt-marks appear over the solver on [four tries], and the gauge fills to nine-tenths on [90 percent], with '90%' written on the gauge and 'sample of round-1 jobs' under it.
1. “By the last round, the same model solved 2.5 percent of that round's sample. So the jobs did get harder.”
   The solver does not move; it is still at the foot of the staircase, lamp unchanged. A second gauge of the same height and scale stands at the round-15 step, the tallest step, and on [2.5 percent] it fills only a thin sliver, with '2.5%' written on it. A thin line joins the two gauges, labeled 'same solver, same settings'. On [did get harder] the round-15 step glows amber and the arrow 'jobs get harder' brightens. The question 'longer = harder?' from the last chapter reappears small in the top corner and gets a green tick.
2. “In all, the process made tens of thousands of verified jobs, at pennies each, with no person writing any.”
   The conveyor's output heaps into a huge pile of stamped cards beside the staircase on [tens of thousands of verified jobs]. A small price tag [pennies each] sits on top.
3. “Fine-tuning means more training on worked examples. The paper had another model, Qwen, attempt the jobs and kept its successful runs as examples.”
   A second small figure, the Qwen model, climbs the lower steps with a few cards held up on [successful runs]. The cards turn into small open notebooks on [worked examples], and the figure grows a notch taller on [Fine-tuning].
4. “After tuning on examples from three rounds, one Qwen model solved 47.9 percent of Terminal-Bench Two. Before tuning, 41.2 percent.”
   The plaque 'Terminal-Bench 2' is already on the ladder from the first word. The ladder is a filled meter with a labeled scale from 0 to 100. A grey fill rises to the 41.2 mark and is labeled 'before tuning' on [Before tuning]; on [47.9 percent] a teal fill rises past it to 47.9, labeled 'after tuning on 3 rounds', and the Qwen figure's lamp brightens as it stands on top. The label arrives with the words, not after them. The 'Qwen' tag reads 'Qwen3.5-27B'.
5. “Maybe any terminal data would do as well. In a separate run with equal training budgets, the paper's data beat the best public set by about four points on Terminal-Bench Two.”
   Six bars rise side by side on the same 0 to 100 scale as the Terminal-Bench 2 meter, [equal training budgets], six in all, each bar named: five public datasets and one 'the paper's data'. The five public bars sit near 40, the best labeled 'best public 42.7'. The sixth, in amber, stands taller, labeled 46.8, with a bracket between the two on [about four points on Terminal-Bench Two].
6. “Reinforcement learning rewards a model for the verifier checks it satisfies. It got Qwen close to DeepSeek on Terminal-Bench Two, but not past it.”
   The Qwen figure starts again from its untuned mark on the ladder, the 41.2 mark, and a reward meter beside it fills as small check ticks land on it on [verifier checks]. It climbs to a step just short of a taller figure at the top of the ladder, the model that wrote the jobs, on [close to DeepSeek on Terminal-Bench Two]. A small gap glows between them on [not past it], labeled headroom, with 49.4 and 51.7 on its two ends. Not spoken, but drawn quietly beside it from [not past it] on: two short grey ladders labeled 'the other two tests', each with the same two figures and a gap wider than the first.
7. “The paper stopped at its last round. In every round about half the seeds became accepted jobs, but that may not hold forever. A few jobs are very alike, and would need weeding out.”
   The top of the staircase fades into mist on [its last round]. Under the staircase a row of fifteen short bars, one per round, all about the same height and labeled 'accepted jobs per 1,000 seeds tried', stands on [about half the seeds became accepted jobs]; a thin dashed line across them marks half. On [very alike] two job cards side by side show many of the same lines of text, with the shared lines lit in amber and a bracket joining them, and on [weeding out] a small bin takes one of the two.
8. “So that is how. Write the longer script first, make the rest agree, and let a fresh sandbox decide. Only jobs that pass become seeds for the next round.”
   The full four-gear machine sits inside the glass cube under a green lamp on [fresh sandbox]. It lifts out and is set at the foot of the staircase as a new first step on [seeds for the next round].
9. “The ten-line comparison script is one of those jobs now, grown long. Like every job in the pile, it carries its own proof.”
   Final frame. The staircase and the huge pile of stamped job cards, a small green check on each. At the center the amber gear glows, with the long amber strip of the comparison script at its rim, [grown long]. A line of text settles on [its own proof].
