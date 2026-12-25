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
   Sixty-four cells across the sheet glow green one after another on [got every one right]. The ASKED FOR lamp lights green.
5. “Then it runs 200 regression checks. Each one checks that a cell it shouldn't touch stayed as it was. In 24 of them, the agent had typed N/A, short for not applicable, into a blank that should stay empty.”
   The green glow fades. The scanning line sweeps the sheet on [200 regression checks] and 200 cells, spread over the grid, are outlined faintly one after another, each outline a check. On [typed N/A] twenty-four of the outlined cells flip to red-bordered cells with N/A in them, and the LEFT ALONE lamp turns red.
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
1. “A program is exactly that: which cells to touch, what to compute, and what to do when something goes wrong.”
   The ribbon lays itself over the sheet in three bands on [which cells to touch], [what to compute] and [goes wrong]: a band of marked cells, a band with a small formula, and a band that forks into two branches.
2. “The survey's title names this: code as an interface. An interface is where one thing hands work to another: the agent decides, and the spreadsheet tool carries it out.”
   The agent block is at the right of the stage and the sheet, the tool, is at the left; the ribbon runs between them. A bright seam appears where the ribbon meets the sheet on [interface]. On [the agent decides] the agent block pulses once and the ribbon is pushed out of it; on [the spreadsheet tool carries it out] the sheet's cells change along the seam.
3. “Tools answer back, too. If a formula is broken, the program stops and an error message says where.”
   The ribbon snags on one cell on [program stops]. A red notch opens in that cell and a short message line unrolls beside it on [error message says where]; the message points at the cell.
4. “The agent reads the message, fixes its program and runs it again. That write, run, revise cycle is how an agent turns a general ability into repeated results on a task.”
   The snagged ribbon segment rewrites itself on [fixes its program], then the whole ribbon slides back along the sheet on [runs it again] and passes the cell cleanly. The red notch closes.
5. “Here is a test of that. GPT-4o tried a 200-task subset of spreadsheet tasks once, and then again with up to five rounds of error messages.”
   The sheet shrinks a little to make room. A tag reading GPT-4o appears on [GPT-4o] and a counter fills to 200 small task tiles on [200-task subset]. One ribbon runs once across the sheet on [once]; then it runs again and is turned back by a red notch, rewrites itself and runs again, up to five rounds with a counter reading 1 to 5, on [five rounds of error messages].
6. “Strict success went from 10.6 percent with one try to 13.5 percent with the error messages. Strict means a solution counts only if it works on every test workbook for that instruction.”
   Two thin bars rise beside the sheet: a short one labeled one try on [one try] and a slightly taller one labeled error messages on [the error messages]. The short bar shows 10.6 and the taller one 13.5. On [every test workbook] a stack of copies of the sheet fans out behind the main sheet and a single ribbon runs through all of them at once.
7. “But look at what an error message can tell you. A broken formula gets caught. A clean run says nothing about the blank cells it filled in.”
   The ribbon finishes cleanly across the sheet. On [broken formula gets caught] one red notch flashes and is cleared. On [blank cells it filled in] the 24 N/A cells appear again, red, and no message comes from them.
8. “Running is only the first check on a longer list.”
   The three lamps sit beside the sheet. The RAN lamp is green. On [first check] a bracket marks it, and the other two lamps are dark with faint question-free outlines waiting.

## 3. Who Checks the Checker

The SegmentRevenue sheet again. The agent's own fill plan is drawn as a pale outline over part of the sheet. A flashlight beam sweeps only the cells outside the plan, while the N/A cells sit inside it, unlit. Then an independent stencil of permitted changes is laid over the sheet and the N/A cells poke through it in red. The sheet shrinks aside for one metal bracket under pressing arrows, some of them hidden, and a row of bracket tiles of which 70 stay green. The last frame is the sheet with the three lamps and the stencil laid over it, every N/A cell flagged red.

0. “Back to that workbook. The agent did check its own work, and that is the trap.”
   The sheet with its red N/A cells. A small lamp-shaped eye opens above it on [check its own work].
1. “Before editing, it wrote a plan of which cells to fill. Then it used that plan as the answer key.”
   A pale outline spreads over a region of the sheet on [plan of which cells to fill]. On [answer key] the outline turns into a printed key with check marks.
2. “It checked that nothing outside the plan had changed. The cells inside the plan were left out of that check.”
   A beam sweeps only the cells outside the plan outline on [nothing outside the plan had changed], leaving them clean. On [left out of that check] the area inside the outline stays dark and the red N/A cells sit in it unlit.
3. “A check built from the plan can only confirm the plan. The fix is a list of allowed changes that doesn't come from the agent's plan.”
   The key and outline lift off the sheet on [only confirm the plan]. A separate stencil with a few holes in it is lowered onto the sheet on [list of allowed changes], from outside the frame, not from the agent's ribbon.
4. “Every cell the agent wrote is compared with that list. That is what a regression check does: it catches an edit that fits the plan but breaks something the workbook has to keep.”
   The stencil is lowered fully. On [compared with that list] a thin scan passes over every cell the agent wrote, one after another. On [breaks something the workbook has to keep] the red N/A cells poke up through the stencil in solid red, each tagged not on the list. The label regression check appears on [regression check].
5. “The same trap shows up in engineering. An agent designs a part, then the part is tested under loads. A load is a force the part has to hold.”
   The sheet shrinks to the left edge and a single metal bracket takes the center of the stage, still the same stage, on [designs a part]. Arrows press down on it on [loads] and one arrow is labeled load on [a force the part has to hold].
6. “The test makers held some loads back until the end. A design can pass every test it was shown and still fail one it wasn't.”
   On [held some loads back] a few of the arrows over the bracket are drawn dashed and hidden behind a screen. On [still fail one it wasn't] the bracket cracks under a dashed arrow.
7. “Same designs, two sets of loads: 98 percent passed the visible ones. Add the held-back loads, and only 70 percent passed them all.”
   A grid of 100 small bracket tiles, one per design, labeled n = 100 designs. On [98 percent passed the visible ones] 98 of them are green. On [only 70 percent passed them all] 28 more flip to red and 70 stay green, now labeled pass all loads.
8. “That is 100 designs, and only the loads changed. The held-back loads caught what the visible ones missed.”
   The 28 red tiles stay lit while the 70 green ones dim on [the held-back loads caught what the visible ones missed]. Then the tiles dim and the sheet returns with the three lamps from the first chapter. LEFT ALONE is lit red by the independent stencil, not by the agent.

## 4. What the Code Buys

The three lamps from the first chapter stand large beside the sheet. A wall of 100 sketch tiles lights from none to 33 when a program ribbon runs; a grid of 100 lesson tiles lights from 31 to 82 while a flat quality line stays level. Then the sheet returns, the independent stencil is laid over it, and its 24 N/A cells show red. The last frame is the sheet with the three lamps and the stencil.

0. “Where an app has no easy way in, code can open it. In AutoCAD, a drawing program, a model using the mouse finished none of 100 test sketches. Writing Python code for the app, it finished 33.”
   A wall of 100 small sketch tiles, all dark, on [none of 100 test sketches]. The mouse cursor drifts over them without lighting one. On [Writing Python code] a program ribbon runs down the wall and 33 tiles light up on [33].
1. “Those two runs allowed different numbers of steps, so this shows what each can reach, not a fair race.”
   The two tile walls shift side by side and a small tag appears on [different numbers of steps]: a different step limit on each wall. The tag reads not a fair race on [not a fair race].
2. “Feedback helps in another test. A small model got a loop that looks up related material, runs its animation code, and revises it using feedback from the run.”
   The walls fall away. A row of short animation clips as small tiles, 100 of them, dark. A loop arrow circles the program ribbon on [loop], the ribbon runs on [runs its animation code], and the ribbon rewrites itself on [revises] as a small token carries what the run reported from the run step to the revise step on [feedback from the run].
3. “With the loop, the share of animated lessons that rendered, meaning the code became a finished video, rose from 31 to 82 percent.”
   Thirty-one of the 100 tiles are lit on [31]; then the loop spins and 82 are lit on [82 percent]. The word rendered sits above the lit tiles.
4. “Among the lessons that rendered, the looks score barely moved: 3.01 out of five, then 3.00. Only rendered ones are scored, so the groups differ. And it measures looks, not teaching.”
   Above the lit tiles a level line holds at the same height on [barely moved]. Two marks on the line read 3.01 on [3.01] and 3.00 on [3.00], on a scale from 1 to 5.
5. “This survey has limits. It reviews released work, some of its comparisons are between whole setups, and the spreadsheet case is one reported run.”
   The tiles fade to a stack of thin report pages on [reviews released work]. On [whole setups] two setups appear as bundles of small switches labeled model, tools and step limit, with several switches differing between them. On [one reported run] a single page lifts out of the stack and becomes the SegmentRevenue sheet.
6. “So when an agent says it is done, ask three things: whether the program ran, whether it made the changes you asked for, and whether it left everything else alone.”
   The sheet returns at the center with the three lamps. They light one at a time on [the program ran], [the changes you asked for] and [left everything else alone], each with a small question mark that resolves to a tick.
7. “For the changes you asked for and what to leave alone, write the checks yourself, or have someone else write them. Keep some tests back that the agent never sees.”
   The ASKED FOR and LEFT ALONE lamps each pulse once, on [changes you asked for] and [what to leave alone]. A hand outside the frame lays the independent stencil over the sheet on [write the checks yourself]. On [tests back that the agent never sees] a few cells on the sheet are covered by a screen the program ribbon can't touch.
8. “Back at the spreadsheet: the program ran, and all 64 requested changes were right. A list written outside the agent catches the 24 cells it filled with N/A.”
   The sheet fills the stage with the lamps. RAN and ASKED FOR are green. On [the 24 cells] the stencil lowers and 24 N/A cells show red through it, and the LEFT ALONE lamp turns red.
9. “A clean run is the first check, not the last.”
   Final frame, held on [first check]: the sheet with the stencil laid over it, RAN green at the top of the lamp column and the other two below it, lit by the stencil, with the 24 cells marked.
