# Ran Clean: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Quiet and tidy, like a ledger lit from above on a near-black stage. Green means a check passed, red means a check failed, and nothing else is colored. Movement is slow and deliberate: the program ribbon runs, the checks sweep.

- **the sheet**: one large spreadsheet grid headed SegmentRevenue: dim slate cells with thin pale-blue lines, a few rows and columns labeled, always centered and filling most of the stage (#2a3340)
- **the program**: a thin ribbon of short code-like lines in the accent green that slides across the sheet and touches cells as it goes (#5fd0a5)
- **the lamps**: three round lamps in a column at the right edge of the sheet, labeled RAN, ASKED FOR, LEFT ALONE; dark until checked, then green or red (#e8edf2)
- **the agent**: a small rounded block with one pulsing dot, labeled AGENT, in the empty space to the right of the sheet, below where the lamp column goes; the program ribbon always starts from it and runs into the sheet (#e8edf2)
- **N/A cell**: a sheet cell with a red border and the letters N/A in it, where a blank should be (#ff6b5f)

## 1. The Program Ran

One large spreadsheet fills most of the stage, a grid of dim cells headed SegmentRevenue, with the AGENT block at its right. A ribbon of code leaves the agent, slides across the sheet and a green RAN lamp lights. Then the grid is graded twice: 64 cells glow green for the changes that were asked for, and then 200 faintly outlined cells, one per regression check, are scanned and 24 of them turn red with N/A where a blank belonged. The last frame is the sheet with RAN green, ASKED FOR green, and LEFT ALONE red, 24 red N/A cells scattered across the grid.

0. “Say you ask an AI agent to fix a spreadsheet. An agent is an AI that takes steps itself, like opening files and running code.”
   Black stage. The sheet fades up, dim and untouched, headed SegmentRevenue. A small cursor appears on it on [takes steps itself] and moves from cell to cell.
1. “A plain chatbot can only describe the edits. The agent writes a short program that opens the file, makes the changes, recalculates it and saves it.”
   The program ribbon slides in from the left on [writes a short program], a thin line of code-like marks. It touches the sheet's cells one after another on [makes the changes], and the whole grid flickers once on [recalculates].
2. “The program finishes, and a saved workbook comes back.”
   The ribbon reaches the end of the sheet and fades. On [saved workbook comes back] the top RAN lamp lights green beside the sheet.
3. “Now a grader checks it. This is a real task from a benchmark, which is a set of test tasks with an automatic grader.”
   A thin scanning line starts at the top of the sheet on [grader checks it]. In the corner a small tag reads SpreadsheetBench 2 Verified on [benchmark].
4. “First it checks every change the user asked for. There are 64 of them, and the agent got every one right.”
   Sixty-four cells across the sheet glow green one after another from [64 of them]. The one label 64 of 64 comes up whole on [64], not in two pieces. The ASKED FOR lamp lights green on [got every one right].
5. “Then it runs 200 regression checks. Each one checks that a cell it shouldn't touch stayed as it was. In 24 of them, the agent had typed N/A, short for not applicable, into a blank that should stay empty.”
   The green glow fades. The scanning line sweeps the sheet on [200 regression checks] and 200 cells, spread over the grid, are outlined faintly one after another, each outline a check. The single label 200 regression checks comes up on [200 regression checks]; no separate 200 over it. On [In 24 of them] twenty-four of the outlined cells flip to red-bordered cells with N/A in them, the one label 24 failed: N/A in 24 cells comes up whole and stays, and the LEFT ALONE lamp turns red on [typed N/A].
6. “So here is the question for this book. When an agent's program runs without errors, how do you know it did the job?”
   The sheet dims slightly. The question types itself across the top of the stage on [how do you know], above the sheet with its green and red lamps.
7. “A score that counts only the requested changes would have called this run perfect.”
   The 24 red N/A cells fade to ordinary cells on [would have called this run perfect], and the ASKED FOR lamp pulses green once, alone.
8. “This book draws on a survey, a paper that reviews many studies. It separates a program that ran from a task that got done.”
   The 24 N/A cells return, red. The RAN lamp (green) and the LEFT ALONE lamp (red) are pulled apart on [separates], with a gap opening between them down the sheet.

## 2. Why Write a Program

The same spreadsheet, the tool, at the left and the AGENT block at the right, with a long ribbon of program lines running from the agent across the sheet like a recipe. The ribbon runs; at one step it snags on a cell and a red notch with a short message appears; the line is rewritten and it runs again. The last frame shows the ribbon finished and the RAN lamp green, while the other two lamps stay dark.

0. “A spreadsheet app may already offer these edits. What a program adds is the procedure that joins them: which edits to make, and in what order.”
   The sheet sits dim with its cells quietly able to change: a few cells pulse faintly on [may already offer these edits]. Nothing touches them until [which edits to make, and in what order].
1. “A program can say exactly that: which cells to touch, what to compute, and what to do when something goes wrong.”
   The ribbon lays itself over the sheet in three bands on [which cells to touch], [what to compute] and [goes wrong]: a band of marked cells, a band with a small formula, and a band that forks into two branches.
2. “The survey's title names this: code as an interface. An interface is where one thing hands work to another: the agent decides, and the spreadsheet tool carries it out.”
   The agent block is at the right of the stage and the sheet, the tool, is at the left; the ribbon runs between them. A bright seam appears where the ribbon meets the sheet, with the whole label code as an interface in one piece, on [names this], so it is up before the phrase and stays through [carries it out]. On [the agent decides] the agent block pulses once and the ribbon is pushed out of it; on [the spreadsheet tool carries it out] the sheet's cells change along the seam.
3. “Tools answer back, too. If a formula is broken, the program stops and an error message says where.”
   The ribbon snags on one cell on [program stops]. A red notch opens in that cell and a short message line unrolls beside it on [error message says where]; the message points at the cell.
4. “The agent reads the message, fixes its program and runs it again. That cycle can turn a general ability into repeated results.”
   The snagged ribbon segment rewrites itself on [fixes its program], then the whole ribbon slides back along the sheet on [runs it again] and passes the cell cleanly. The red notch closes.
5. “Here is a test of that. GPT-4o tried a 200-task subset of spreadsheet tasks once, and then again with up to five rounds of error messages.”
   The sheet shrinks a little to make room. A tag reading GPT-4o appears on [GPT-4o] and a counter fills to 200 small task tiles on [200-task subset]. One ribbon runs once across the sheet on [once]; then it runs again and is turned back by a red notch, rewrites itself and runs again, up to five rounds with a counter reading 1 to 5, on [five rounds of error messages].
6. “Strict success went from 10.6 percent with one try to 13.5 percent with the error messages. Strict means a solution counts only if it works on every test workbook for that instruction.”
   Two thin bars rise beside the sheet: a short one labeled one try on [one try] and a slightly taller one labeled error messages on [the error messages]. The short bar shows 10.6 and the taller one 13.5. On [every test workbook] a stack of copies of the sheet fans out behind the main sheet and a single ribbon runs through all of them at once.
7. “But look at what an error message can tell you. A broken formula gets caught. A clean run says nothing about the blank cells it filled in.”
   The ribbon finishes cleanly across the sheet. On [broken formula gets caught] one red notch flashes and is cleared, and the ribbon fades out completely. Only then, on [blank cells it filled in], the 24 N/A cells appear again, red, each inside its own cell on the bare sheet with nothing drawn over them, and no message comes from them. They dim to faint outlines on the next line, which has no ribbon on the sheet either.
8. “Running is only the first check. So what else should be checked, and by whom?”
   The three lamps sit beside the sheet, which is now clear of ribbon and N/A chips. The RAN lamp is green. On [first check] a bracket marks it, and the other two lamps are dark with faint question-free outlines waiting.

## 3. Who Checks the Checker

The SegmentRevenue sheet again. The agent's own fill plan is drawn as a pale outline over part of the sheet. A flashlight beam sweeps only the cells outside the plan, while the N/A cells sit inside it, unlit. Then an independent stencil of permitted changes is laid over the sheet and the N/A cells poke through it in red. The sheet shrinks aside for one metal bracket under pressing arrows, some of them hidden, and a row of bracket tiles of which 70 stay green. The last frame is the sheet with the three lamps and the stencil laid over it, every N/A cell flagged red.

0. “Back to that workbook. The agent did check its own work, and that is the trap.”
   The sheet with its red N/A cells. A small lamp-shaped eye opens above it on [check its own work].
1. “It wrote a plan of which cells to fill, and used that plan as the answer key.”
   A pale outline spreads over a region of the sheet on [plan of which cells to fill]. On [answer key] the outline turns into a printed key with check marks.
2. “It checked that nothing outside the plan had changed. The cells inside the plan were left out of that check.”
   A beam sweeps only the cells outside the plan outline on [nothing outside the plan had changed], leaving them clean. On [left out of that check] the area inside the outline stays dark and the red N/A cells sit in it unlit.
3. “A check built from the plan mostly confirms the plan. The fix is a list of allowed changes that doesn't come from the agent's plan.”
   The key and outline lift off the sheet on [mostly confirms the plan]. On [list of allowed changes] a card comes in from outside the frame, not from the agent's ribbon, headed allowed changes: an example. It has two entries: may change: the 64 requested changes, and must stay empty: 9 quarter-on-quarter, 15 year-on-year cells (the 24 cells the paper reports). The card stays up until the scan of the next line begins.
4. “Every cell the agent wrote is compared with that list. That is what a regression check does: it catches an edit that fits the plan but breaks something the workbook has to keep.”
   The card folds into a stencil laid over the sheet. On [compared with that list] a thin scan passes over every cell the agent wrote, one after another. On [breaks something the workbook has to keep] the red N/A cells poke up through the stencil in solid red, and one short pointer line runs from a single tag, not on the list, to one of them while the rest pulse once; the tag never floats free. The label regression check appears on [regression check].
5. “A similar risk shows up in engineering. An agent designs a part, and it is tested under loads, the forces it has to hold.”
   The sheet shrinks to the left edge and a single metal bracket takes the center of the stage, still the same stage, on [designs a part]. Arrows press down on it and one arrow is labeled load on [loads], the word itself, not on the definition after it. The label stays through [forces it has to hold].
6. “The test makers held some loads back until the end. A design can pass every test it was shown and still fail one it wasn't.”
   On [held some loads back] a few of the arrows over the bracket are drawn dashed and hidden behind a screen. On [still fail one it wasn't] the bracket cracks under a dashed arrow.
7. “Same designs, two sets of loads: 98 percent passed the visible ones. Add the held-back loads, and only 70 percent passed them all.”
   A grid of 100 small bracket tiles, one per design, labeled the same designs, two sets of loads on [Same designs]; no count is written yet. On [98 percent passed the visible ones] 98 of them are green. On [only 70 percent passed them all] 28 more flip to red and 70 stay green, now labeled pass all loads.
8. “That is 100 designs, and only the loads changed. The held-back loads caught what the visible ones missed.”
   The label n = 100 designs comes up on [100 designs], the first place the count is said. The 28 red tiles stay lit while the 70 green ones dim on [the held-back loads caught what the visible ones missed], with the tag caught by the held-back loads. The chapter ends on the tiles; the sheet does not return.

## 4. What the Code Buys

The three lamps from the first chapter stand large beside the sheet. A wall of 100 sketch tiles lights from none to 33 when a program ribbon runs; a grid of 100 lesson tiles lights from 31 to 82 while a flat quality line stays level. Then the sheet returns, the independent stencil is laid over it, and its 24 N/A cells show red. The last frame is the sheet with the three lamps and the stencil.

0. “Where an app has no easy way in, code can open it. In AutoCAD, a drawing program, a model using the mouse finished none of 100 test sketches. Writing Python code for the app, it finished 33.”
   A wall of 100 small sketch tiles, all dark, on [none of 100 test sketches]. The mouse cursor drifts over them without lighting one. On [Writing Python code] a program ribbon runs down the wall and 33 tiles light up on [33]. The tag different step limits is on stage from the first count, on [none of 100 test sketches], beside the 0 / 100, not first at the 33, so neither number is ever shown as a flat result.
1. “Those two runs allowed different numbers of steps, so this shows what each can reach, not a fair race.”
   The two tile walls shift side by side and a small tag appears on [different numbers of steps]: a different step limit on each wall. The tag reads not a fair race on [not a fair race].
2. “Feedback helps in another test. A small model got a loop that looks up related material, runs its animation code, and revises it using feedback from the run.”
   The walls fall away. A row of short animation clips as small tiles, 100 of them, dark. A loop arrow circles the program ribbon on [loop], the ribbon runs on [runs its animation code], and the ribbon rewrites itself on [revises] as a small token carries what the run reported from the run step to the revise step on [feedback from the run]. As it lands at revise, a tag reading its revision examples: failure → correction replaces the Qwen3.5-4B tag, which the words never name.
3. “With the loop, the share of animated lessons that rendered, meaning the code became a finished video, rose from 31 to 82 percent.”
   The 100 tiles start dark and thirty-one of them light on [animated lessons that rendered], so the 31 are already on the grid before the number is said. The label before the loop: 31% rendered comes on [31]. On [82 percent] the loop spins, 51 more tiles light, and the label becomes with the loop: 82% rendered. The 31 label goes when the 82 comes.
4. “Among the lessons that rendered, the looks score barely moved: 3.01 out of five, then 3.00. Only rendered ones are scored, so the groups differ. And it measures looks, not teaching.”
   The 82% number goes and the grid returns to two small groups, the 31 lessons that rendered before the loop and the 82 after, in separate boxes. A looks scale from 1 to 5 stands beside each box, not one beside the 82 grid. On [3.01] a mark on the first scale reads 3.01 out of 5: the 31 that rendered; on [3.00] a mark at the same height on the second reads 3.00 out of 5: the 82 that rendered. On [groups differ] the two boxes are outlined apart.
5. “This survey has limits. It reviews released work, some of its comparisons are between whole setups, and the spreadsheet case is one reported run.”
   The tiles fade to a stack of thin report pages on [reviews released work]. On [whole setups] two setups appear as bundles of small switches labeled model, tools and step limit, with several switches differing between them. On [one reported run] a single page lifts out of the stack and becomes the SegmentRevenue sheet.
6. “So when an agent says it is done, ask three things: whether the program ran, whether it made the changes you asked for, and whether it left everything else alone.”
   The sheet returns at the center with the three lamps. They light one at a time on [the program ran], [the changes you asked for] and [left everything else alone], each with a small question mark that resolves to a tick.
7. “For the changes you asked for and what to leave alone, write the checks yourself, or have someone else write them. Keep some tests back that the agent never sees.”
   The ASKED FOR and LEFT ALONE lamps each pulse once, on [changes you asked for] and [what to leave alone]. A hand outside the frame lays the independent stencil over the sheet on [write the checks yourself], captioned the checks: a list the agent didn't write, so the spoken word checks and the label are the same thing. On [tests back that the agent never sees] the hatched cells on the sheet are covered by a screen the program ribbon can't touch; one bracket joins all of them under the single label held back from the agent, which stays until the end of the line, not a tag on one cell.
8. “Back at the spreadsheet: the program ran, and all 64 requested cells were right. A list written outside the agent would catch the 24 cells it filled with N/A.”
   The sheet fills the stage with the lamps. RAN and ASKED FOR are green. On [the 24 cells] the stencil lowers and 24 N/A cells show red through it, and the LEFT ALONE lamp turns red with the same label as chapter 1, 24 failed: N/A in 24 cells. On [filled with N/A] one pointer line runs from a single tag, N/A typed into a blank: not on the list, to one red cell; the other 23 pulse once. The tag never floats free, and the old caption under allowed changes goes.
9. “Code can open a way in, but a clean run is only the first check.”
   Final frame, complete on [first check]: the sheet with the stencil laid over it, RAN green at the top of the lamp column and the other two below it, lit by the stencil, with the 24 cells marked. The heading over the sheet is ran ≠ done, coming up on [clean run], the book's own phrase from chapter 1; the caption beneath already says the rest, so the heading does not repeat it. Two seconds of quiet follow.
