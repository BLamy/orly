# Same Model, New Shell: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Near-black stage, flat shapes, a soft glow on whatever just changed. The crab, its shell and the patient card are the only characters. Grids of tiles and strips of beads are schematic and carry a label that says what they stand for (an example task list, a sketch not a run) whenever the counts are invented. Very little text on screen.

- **The model**: A small pale hermit crab, sand-colored, always in the same pose. It never changes shape. Once it is called frozen it carries a thin layer of frost. (#d9c9b0)
- **The harness**: The crab's shell, built from stacked rounded cards (prompts, tools, notes, skills). Edits are cards that click in or slide out. (#ff6f8e)
- **Patient card**: One tall rounded card for a patient record in a clinical app, with a name line and a tag row. A small chip reading Flu-Season is the tag. It is the same card in every chapter; when the grid appears it shrinks into one tile. (#f2ede4)
- **Task tile**: A small rounded square. Lit warm gold when the agent solves that task, a dark outline when it does not. (#ffd27a)
- **Checker stamp**: A small stamp: green PASS or red FAIL. (#58d68d)
- **Turn bead**: One agent step, drawn as a bead on a strip. A run is a strip of beads that ends in a DONE stamp. (#8fd3ff)

## 1. The Edit That Breaks Something

One large patient card from a clinical app (an illustration), with a pale hermit crab beside it. A Flu-Season tag chip clicks onto the card and a screenshot flash confirms it; a DONE stamp lands. A reload sweep passes over the page and the chip fades while the stamp stays. Then the card shrinks into one tile of a grid of task tiles behind the crab, now in its shell of cards: a card is added and the dark tile lights, a far tile goes dark, a gate stamps PASS or FAIL, and one tile flickers with nothing changed. Last frame: the frosted crab in its shell at the center, one lit and one dark tile swapped behind it, the small patient card in a corner, and the question over the top.

0. “Picture a job like those in the paper's browser tests: add the tag Flu-Season to a patient's record in a clinical app. The agent clicks, and the tag shows on screen.”
   Black stage. One large patient card fills the center, with a name line and an empty tag row. A pale hermit crab stands beside it. On [add the tag] a small chip reading Flu-Season clicks into the tag row.
1. “Its prompt says: make the change, take a screenshot to confirm, then stop. So it takes the screenshot, sees the tag, and says done.”
   A small card clicks into the crab's side reading screenshot, then stop. On [take a screenshot] a camera flash lights the page and the chip shows in the picture. On [says done] a green DONE stamp lands beside the card.
2. “But think what a screenshot proves: the page drew the tag, not that it was saved. A change that never saved would vanish on reload, after the agent said done.”
   A reload arrow sweeps over the card on [reload]. The Flu-Season chip fades away on [vanish], while the DONE stamp stays exactly where it was.
3. “That prompt belongs to the agent's harness: the prompts it reads, the tools it can call, and the notes it keeps.”
   The camera card is one of several stacked rounded cards growing into a shell around the crab, small labels reading prompts, tools, notes. The whole shell glows on [harness].
4. “Here the model is frozen: its internal settings never change. Only the harness gets edited, so any gain belongs to the harness.”
   A thin layer of frost spreads over the crab on [frozen] and stays. On [edited] one card in the shell slides out and a new one slides in; the crab does not move.
5. “Say the agent fails a task. Someone adds a rule to its notes, and now it passes. That looks like a win.”
   The patient card shrinks into one dark tile in a grid of small tiles, most lit gold. A new card clicks into the shell on [adds a rule], and the dark tile lights on [passes].
6. “But a rule that fixes one kind of task can silently break another kind.”
   With no sound or flash, a different tile far across the grid goes dark on [silently break] while the first stays lit. The shell looks exactly as proud as before.
7. “Many edits win on a small set of tasks and lose on the full suite. So the final judge has to be the whole suite, not the one task you fixed.”
   The grid dims except a small cluster that glows on [small set]. Then the whole grid outlines in white on [full suite] and the dark tiles show up again.
8. “To tell a win from a loss you need a judge. Each test suite brings its own checker, called a verifier, that runs the result and says pass or fail.”
   A small gate appears beside the grid and stamps each tile with a green PASS or a red FAIL on [pass or fail]. The gate gets its name, [verifier], printed beside it.
9. “The judge is noisy. The same agent on the same task can pass once and fail the next time, so one lucky run can pass for real progress.”
   One tile flickers. It shows a green stamp when the agent can [pass once], then a red one when it can [fail the next time], with nothing in the shell changed between them. On [lucky run] a gold coin marked progress drops into the shell and stays.
10. “Can an agent keep getting better while its model never changes, and without any edit costing it something it could already do?”
   The frosted crab sits in its shell at the center, the small patient card in a corner. Behind it the grid has one lit tile and one dark tile that have swapped places. On [keep getting better] the shell's top card glows; on [costing it something] the swapped dark tile pulses.

## 2. An Edit Has to Earn Its Place

The crab's shell sits at the root of a small tree that grows until it fills the stage. Each node is a shell with one more card, drawn over the grid of tiles it solves. A candidate is held against its parent: lit tiles must stay lit and at least one new tile lights. Children that pass are solid; the rest stay as grey nodes. Two nodes that light different tiles slide together into one child that lights both sets. Last frame: a full tree of shells with the merged shell at its crown, brightest, and one shell unfolded to show a short readable diff.

0. “The system is called DarwinX. Each round, it picks a promising harness and has a model propose one small addition, aimed at a task the agent still fails.”
   The crab's shell lifts out of a small tree at the bottom of the stage. On [propose] a faint hand labeled model sets a single new card hovering beside it. On [still fails] one dark tile in the grid behind pulses.
1. “The addition might be a new skill or a new tool. The edited agent then runs on the tasks it is given and gets scored.”
   The new card clicks into the shell on [addition]. A sweep of light runs across the grid of tasks it is given, and each tile gets a PASS or FAIL stamp as the agent gets [scored].
2. “The edit stays only if it solves at least one new task and gives up almost nothing it solved before. The authors call this preserve-and-extend.”
   Parent and child shells hang side by side, each over its grid. On [at least one new task] a dark tile in the child's grid lights. On [gives up almost nothing] a thin slack bar shows how little may go dark. A KEEP stamp lands on the child.
3. “To write an edit, the model reads evidence: a failed run, another solver's winning run, or the agent's own passes and fails on the same task.”
   Three small evidence cards slide toward the hand labeled model: a strip of beads ending in a red FAIL on [a failed run], a strip ending in a green PASS on [winning run], and one strip showing a PASS above a FAIL for the same task on [passes and fails]. The new card in the shell grows out of them.
4. “Trying an edit is allowed, but trusting it is not. In the main test, a candidate gets three runs per task, and steers later rounds only after a stricter re-test: five runs of the full suite.”
   A child shell appears as a pale outline. On [three runs] three ghost copies of its grid flicker past it and the outline half fills. On [stricter re-test] five heavier ghost copies of the full grid pass, a set of scales weighs it again and the outline fills in solid.
5. “And the search keeps its losers. Every harness it scores becomes a node in a tree called the archive, with its edit, its scores and what was learned.”
   The small tree at the bottom grows to fill the stage: every harness is a small shell on a branch. A few shells are grey, rejected, but still attached on [keeps its losers]. The tree gets its name, [archive], beside it.
6. “A harness that is worse on average can still be the only one that solves one particular task. So nothing is thrown away.”
   One grey shell in the tree holds a single lit tile in its grid, a tile no other shell has lit. On [only one] that tile glows gold.
7. “A harness that solves a task none of its siblings can is called a specialist. Different branches of the tree grow different specialists.”
   Three branches, each tinted differently, each with a different set of tiles lit. On [specialist] the one tile unique to each branch gets a small gold ring.
8. “When two specialists solve different tasks, DarwinX merges their edits into one child. The child is kept only if it solves everything both parents solved.”
   Two specialist shells slide together on [merges] and fuse into one that carries both sets of cards. Its grid lights the union of their tiles. A gate checks it on [only if]; a missing tile would make the child fade.
9. “Run it for many rounds and the tree fills with harnesses. Every promoted one leaves a diff a person can read, beside its evidence.”
   The finished tree fills the stage. One shell unfolds on [a diff] into a short readable diff: green added cards and nothing removed. The merged shell sits at the crown, brightest.

## 3. Check Before You Say Done

Two strips of agent steps, drawn stacked as an illustration, for the tag job from chapter one: the old agent above, the evolved one below. The old strip is short: act, screenshot, DONE. The evolved strip is longer: a checklist card is drawn first, then act, then a reload arrow, and the Flu-Season chip stays on the patient card before a green DONE. The same pair then stands in for a command-line task, with the extra beads all carrying a check mark, and later among many near-identical thin pairs. Last frame: a lone strip with the evolved shell on it and a closed door ahead labeled tasks it never saw.

0. “Now give the tag job to the evolved browser agent. Its finish rule says: check the saved state and the screen, reload the page to confirm the change stuck, then stop.”
   Two strips for the tag job, old above and new below. Two short prompt cards slide in. The old card ends with a camera icon and STOP. The evolved card ends with a circular reload arrow and then STOP on [reload the page]. On the new strip the reload sweeps the patient card and the chip stays on [stuck].
1. “Before it acts, it also writes down what the finished job must look like. That's called an acceptance contract. Afterwards it checks the page and the saved state against it.”
   At the start of the evolved strip a small checklist card is drawn on [writes down]. At the end of the strip the finished card is held against the checklist on [checks]; its ticks turn green.
2. “Terminal-Bench, a suite of command-line tasks, shows the same habit. The evolved harness added seven skills the original lacked. None teaches a subject; each makes the agent check its work before it says done.”
   A second pair of bead strips, a sketch of one command-line run, the original on top, the evolved below. The evolved strip carries exactly seven extra beads, the [seven skills], all with the same check-mark icon; each pulses on [check its work]. A DONE stamp is held at the strip's end until the check clears, [before it says done].
3. “A fair worry is that it just thinks harder. But a plain harness on the same model, with its effort setting turned higher so it thinks longer, still scored about five points lower than the evolved one.”
   A third strip appears, a plain neutral harness, with a dial labeled EFFORT over it. The dial turns up past the evolved strip's own dial on [turned higher]; its strip stays short. Two score tags hang from the strips: 78.0 under the plain one and 83.2 under the evolved strip, the evolved one a little higher on [five points lower].
4. “The evolved agent does spend more, but only where it pays. On the six tasks it newly solved, it went back to the model about twice as many times.”
   Six tiles that turned from dark to gold sit above one strip pair: the evolved strip stretches to twice the length of the original on [twice as many times], its extra beads forming a loop of check and retry.
5. “On the tasks both versions already solved, that count barely moved. The extra work goes where the first try fell short.”
   The strip pair slides into a stack of many thin near-identical strip pairs, equal in length on [barely moved]. Only the first pair at the top is long. The extra beads glow where the first try [fell short].
6. “Keeping old wins is a trend, not a guarantee. Across the tasks measured both ways, 36 improved and 9 got worse. The rest stayed level.”
   The stack of strip pairs sorts itself into three piles: a large pile on [36 improved], a small red pile on [9 got worse], and the rest level in the middle. The worse pile is small but clearly visible.
7. “The biggest gains came on machine learning and scientific computing tasks, up about 15 points, and on database tasks, up about 14. Their trouble is installs and checking output, not knowledge.”
   The sorted piles fade. Two clusters of strips are labeled: the first lights up on [machine learning and scientific computing] with a bar that grows from 60 to 75; the second on [database tasks] with a bar from 84 to 98. Install and setup beads sit in front of their checks on [installs and checking output]. A third cluster of strips for work the original already handled stays quiet.
8. “All of that was measured on the same tasks the search optimized against. The harder test is tasks it never saw.”
   The strips fall away. One strip remains, with the evolved shell on it, and a closed door appears ahead of it, labeled tasks it never saw. On [never saw] the door opens a crack.

## 4. The Test It Never Saw

A road leaves a small workshop at the left, where the harness was evolved. Along it, markers sit farther and farther from home: the same test suite, tasks held back from the search, real browser tasks after evolving only on made-up ones, and a different benchmark of software fixes (SWE-bench Verified). At each marker bars stand side by side, with heights from the paper's scores. Last frame: the frosted crab, unchanged, in a layered shell on the road, the workshop far behind, the small patient card beside it with its Flu-Season chip still on it after a reload, and the shell's cards rippling while the crab stays still.

0. “The scores, on one frozen model. On Terminal-Bench, where the search ran, the original agent averaged 75.5 percent at default effort. The evolved one averaged 83.2 at high effort.”
   A road leaves a small workshop at the left. The first marker is labeled Terminal-Bench, with a small tag naming the frozen model, GPT-5.5. Two bars rise side by side: the original's to 75.5 on [75.5 percent], the evolved one's to 83.2 on [83.2]. Each bar carries its effort setting, default and high, and a small label reading average of 5 runs.
1. “But the search had seen those tasks. So the authors froze a harness and ran it once on tasks held back from the search.”
   The road continues to a second marker, farther from the workshop. A gate closes behind the shell on [held back]: no line leads from this marker back to the workshop.
2. “There, on a different model, the merged harness solved 28 of 41 tasks, just ahead of the best ready-made agent. The authors call that thin margin suggestive, not decisive.”
   The marker is labeled held-out tasks, with a tag naming the different frozen model, Opus 4.8. Several small bars, each a different tint, stand at the marker, with a taller merged bar beside them on [merged harness], past a dashed line for the best ready-made agent (Claude Code). The merged bar is labeled 28 of 41 on [28 of 41]; the dashed line is labeled 27. The gap above the dashed line is one tile wide, and a small question mark hangs over it on [suggestive].
3. “The farthest test is a browser one. The harness evolved only on made-up tasks, graded by a language model. Then it faced real tasks, graded by fixed checkers.”
   The road bends to a third marker, far from the workshop, labeled browser tasks, GPT-5.5 again, where a river runs with a sign on each bank: 300 made-up on the near side, 1,260 real on the far side. The near bank glows on [made-up tasks]; the shell crosses and the far bank lights on [real tasks].
4. “Runs that took shortcuts, like reading the grader's hidden data, counted as failures, and most vanished. Even so, the pass rate rose from 43.5 percent to about 93.”
   At the third marker, a red tally of shortcut runs sits on the original's bar, large; on [vanished] the evaluation-plane part of it drains to nothing and only a sliver remains on the evolved bar. Then two bars rise on [43.5 percent] and [93], labeled original and evolved, with the red part of each bar counted as failed.
5. “Run unchanged on 500 software fixes, the Terminal-Bench harness beat a fix-focused reference by a few points. All the harnesses compared there landed in a narrow band.”
   A fourth marker on a different kind of ground, with a signpost reading SWE-bench Verified on [software fixes]. Two nearly equal bars rise, the Terminal-Bench harness's a little taller than the reference's. A narrow band is shaded around both on [narrow band]. There is no original-agent bar here.
6. “The authors can't yet say which part did the work. They tested the whole system, never the archive, the merge or the checking habit alone. In the browser run, every merge was reverted.”
   The whole road fades to a faint outline. Over the shell, three of its parts glow separately and then dim, each tagged with a question mark and a name: the tree (archive), the merge arrow (merge), the checklist (checking habit). On [whole system] they run together into one blur. On [every merge was reverted] the merge arrow is struck through and the shell keeps its single line of cards.
7. “So, in these tests, mostly yes. With the model frozen, scores rose, even on unseen tasks. But 9 of 88 Terminal-Bench tasks still got worse.”
   The faint road returns in full color. At the held-out marker the merged bar stands above the specialists' bars; at the browser marker the evolved bar stands above the original's; the software-fixes marker keeps its two near-equal bars, the harness against a reference. Back at the Terminal-Bench marker the grid of 88 tiles returns and on [9 of 88] nine red tiles pulse.
8. “Back to the tag: the agent that stopped at a screenshot now reloads to see it stuck. A frozen model isn't a fixed agent. The harness is the part that can still move.”
   The crab sits frosted in its shell on the road, the small patient card beside it. On [reloads] a reload arrow sweeps the card and the Flu-Season chip stays. On [still move] the shell's cards ripple and shift while the crab stays perfectly still. The workshop is small and far behind it.
