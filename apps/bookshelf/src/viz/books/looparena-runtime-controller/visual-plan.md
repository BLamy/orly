# The Runtime Controller: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark navy background, very few things on stage, every shape large and every label big enough to read on a phone (at least 28 px, a few words at most). One object fills the stage in each chapter and keeps moving: the ring in chapter 1, the packet card in chapter 2, the tape of one task in chapter 3, the bar chart in chapter 4. Something is always in motion; nothing sits still for more than a second. The gold accent is for the Controller and for whatever is under test. Anything made up for illustration carries the words 'an example'. Chapters 3 and 4 carry a small, constant tag 'v0.1.0 release' (the public code and results), never hidden.

- **Worker**: a tall column of stacked rounded blocks, one block per turn of its conversation, newest at the bottom; a small wrench badge (steel blue #6b86b8)
- **Reporter**: a see-through copy of the Worker column, dashed outline, with a magnifier; always labelled temporary (teal #2ec4b6)
- **Controller**: a round gold seat at the top of the big ring, with a small crown-like dial and no toolbox (gold #c79100)
- **Evidence Packet**: a cream card with a folded corner and rows that fill in (cream #f4ead2)
- **Loop Contract**: a violet ticket with three big buttons: advance, verify, stop (violet #9b7cf0)
- **Evaluator**: a green turnstile gate that a folder passes through, pass or fail (green #3ecf8e)
- **Workspace**: a grey folder icon; read-only access is a magnifier, a forbidden edit is a struck-through pencil (grey #8a94a6)
- **Type I / II / III**: three chips used only in chapters 3 and 4: Type I one pin, Type II a bracket, Type III the whole tape (coral #ef6f6c / sky #4cc9f0 / lime #8bd450)

## 1. The Loop Outside the Loop

One big gold-edged ring, the outer loop, fills the stage. Inside it stands the Worker's tall column of turns. A glowing baton travels round the ring and changes shape at each station: a pause, a copy, a report, a packet, a decision, an assignment that lands back at the bottom of the same column. By the last line the ring glows gold, the column sits inside it, and a green gate marks 'evaluator' at the edge: the ring is what is being tested.

0. “A long coding task can look finished when one narrow check passes and another requirement stays untouched.”
   A tall column of Worker turns rises at the left. Beside it a two-item checklist. [one narrow check passes]: a big green tick next to 'tests pass'. [another requirement stays untouched]: a second box stays empty and pulses amber while the column looks finished.
1. “Loop Arena holds the coding Worker fixed, then evaluates a different model that controls the loop around it.”
   The column gets a padlock and the label Worker: it [holds the coding Worker fixed]. A big gold ring then draws itself around the column, and a gold seat appears at its top, empty, labelled with a model icon. The seat [controls the loop around it].
2. “When the Worker pauses naturally, the harness forks a temporary Reporter from the accumulated conversation.”
   The newest block at the bottom of the column stops glowing: the Worker [pauses naturally]. A see-through dashed copy of the whole column peels off to the right and the harness [forks a temporary Reporter] from it, teal, with a small 'temporary' stamp. The original column stays solid.
3. “That Reporter can inspect the workspace through read only tools, but it cannot run tests or change the repository.”
   The teal Reporter reaches toward a grey workspace folder and [inspect the workspace] shows a magnifier on it with a 'read only' badge. Then it tries to run a test and to edit a file: both buttons get struck through, it [cannot run tests or change the repository].
4. “The harness compiles its report and cited Worker turns into a structured Evidence Packet.”
   The Reporter's page of notes and two highlighted blocks from the Worker column, the [cited Worker turns], slide into one cream card that stamps itself with the big title Evidence Packet. The word [structured Evidence Packet] lands as its rows snap into a neat table.
5. “The Controller receives that packet and its own decision history, but never receives repository tools.”
   The packet rides the ring up to the gold Controller seat. Beside it a short stack of small tickets pops up: its own past choices, the [decision history]. Then a toolbox with a folder icon appears in front of the seat and is crossed out: it [never receives repository tools].
6. “Its Loop Contract chooses one action: advance the work, request focused verification, or stop.”
   From the seat comes a violet ticket labelled Loop Contract. Three big buttons appear one by one as they are spoken: [advance the work], then [request focused verification], then [or stop]. Only one of them stays lit.
7. “A continuing Contract becomes one bounded assignment in the same persistent Worker conversation.”
   The lit advance button shrinks into a short block marked [one bounded assignment]. It rides the ring back down and attaches as the next block at the bottom of the very same column, [same persistent Worker conversation], no new column is made. The column grows by one block and glows again.
8. “When the Controller finally stops, the evaluator judges the workspace. The outer loop is the object under test.”
   The baton lands on the stop button. The ring opens at its bottom edge and the workspace folder passes through a green turnstile: [the evaluator judges the workspace]. Then the whole gold ring pulses and a label settles on it: [The outer loop is the object under test].

## 2. Evidence Without a Second Author

The Evidence Packet, one large cream card, centre stage, with the Worker column small at the left edge as the source of its quotes. It opens as chapter 1 left it, an almost empty card heading for the gold Controller seat, and fills top to bottom: four report parts at the head, quoted Worker turns in the middle, a footer with previous action, round, turns left and the three legal decisions. By the last line threads tie every claim to its Worker turn.

0. “The Controller never gets a second, hidden version of the repository. It gets a packet built from visible evidence.”
   The packet card sits by the gold seat. A faded grey copy of the repository folder floats nearby and is crossed out: the Controller [never gets a second, hidden version of the repository]. A tag on the card says 'visible evidence only' as it is [built from visible evidence].
1. “The Reporter works from a temporary copy of the Worker conversation, so reporting cannot rewrite the persistent history.”
   Left: the solid Worker column. A dashed teal [temporary copy] of it slides out and the Reporter scribbles on that copy. A pencil swings toward the original column and bounces off a padlock: reporting [cannot rewrite the persistent history].
2. “Its report has four required parts: task context, current state, verification evidence, and unresolved uncertainty.”
   The top of the card splits into four slots that light one by one as they are spoken: [task context], [current state], [verification evidence], [unresolved uncertainty]. Each slot has two plain words under its name.
3. “Material claims cite Worker turns with evidence labels, and the compiler scans those labels in first appearance order.”
   Sentences fill the card body. Under the [cite Worker turns] words, small chips pop onto the claims, T7, T3, T12, each drawn as a line to a block in the Worker column. A scan bar sweeps top to bottom [in first appearance order], numbering the chips 1, 2, 3 as it passes.
4. “An unknown label is rejected. The compiler does not guess which turn the Reporter might have meant.”
   A new chip, T99, appears in a claim and its thread dangles toward the column and finds no block. [An unknown label is rejected]: the chip turns red, the card shakes and a red stamp reads rejected. A faint guess arrow toward T9 is crossed out: the compiler [does not guess].
5. “Known labels lift the complete cited Worker turns into quoted evidence without changing their contents.”
   The three known chips T7, T3 and T12 pull their whole blocks out of the Worker column. The blocks slide into the card as quote boxes, drawn the same size and with the same text on both sides of a small equals sign, [without changing their contents].
6. “The packet also records the previous action, the round number, and how many Worker responses remain.”
   A footer strip builds along the card's bottom edge, three cells in turn: [previous action] with a small advance tag, [round number] with a 3, and [how many Worker responses remain] with a countdown.
7. “Finally it stamps the only legal decisions: advance, verify, or stop, then validates the complete structure.”
   At the card's foot three stamps land side by side, the [only legal decisions]: advance, verify, stop. Then a green frame sweeps round the whole card and a check mark appears: it [validates the complete structure].
8. “The result is compact, read only, and traceable. A claim stays attached to the Worker turn that supports it.”
   The card shrinks slightly so the Worker column is visible beside it. Every claim in the card pulls a bright thread to the exact block that supports it, [A claim stays attached to the Worker turn that supports it]. Three words settle on top: compact, read only, traceable. A small note under the card: the Controller is told a report may omit or overreach.

## 3. Three Magnifications of Control

One long tape stretched across the screen: the Worker turns of a single task. The chapter opens with 27 task dots, one of which unrolls into the tape. Then the tape is cropped by a bracket (Type II), and a single frozen pin on it (Type I) sprouts four contract cards. The last frame is the same tape with three nested marks: a pin, a bracket and the whole span, each tagged cheap to costly. A small constant tag in a corner reads 'v0.1.0 release'.

0. “The v0.1.0 release starts with twenty seven paired tasks: eleven from one benchmark and sixteen from another.”
   27 round dots pop onto a grid, one per [twenty seven paired tasks]. Eleven fill sky-blue as [eleven from one benchmark], labelled SCBench, then sixteen fill coral as [sixteen from another], labelled BeyondSWE. A corner tag reads v0.1.0 with a few words explaining it. Exactly 27 dots are drawn.
1. “Type Three opens one task at its original state and follows the full run through implementation, verification, and stopping.”
   One dot swells and unrolls into a long horizontal tape across the screen, labelled Type III. Along it four milestones light in order: the original start, [implementation], [verification] and the [stopping] flag at the far end.
2. “On this release, a full run with no control costs an estimated two dollars. With a Controller it costs about five to nineteen. The paper warns: the work a cheap Controller sets off can cost more than it saves.”
   Under the tape a money meter appears. First one thin bar grows for [no control], with the figure $2. Then five fat bars rise from it, one per Controller, spanning [five to nineteen] dollars, the shortest $5 and the tallest $19. Then a small sketch beside the chart, with no numbers: a short block 'saved on Controller calls' stands next to a taller block 'guided work' that outgrows it on [can cost more than it saves].
3. “Type Two crops the same task to one coherent stage, beginning from a prepared intermediate workspace.”
   The tape stays. A sky-blue bracket slides in and [crops the same task to one coherent stage]: the part of the tape before it greys out and is stamped 'already done'. The bracket is labelled Type II and a flag at its left end reads 'starts from a prepared workspace'.
4. “Its evaluator still checks all requirements up to that stage, but the run takes fewer Worker turns.”
   A green evaluator gate stands at the bracket's right end. A checklist runs from the tape's very start to the gate, every requirement up to this stage ticking: [evaluator still checks all requirements up to that stage]. Beside it the bracket's stretch of tape is drawn clearly shorter than the full tape above it: [fewer Worker turns].
5. “On those 27 tasks, Type Two cuts estimated inference cost by sixty four point four percent on average. The paper's panel gives sixty point six.”
   Five pairs of cost bars rise, one pair per Controller: a long ghost bar for Type III behind a shorter solid sky-blue bar for Type II. They fall to a single big badge [sixty four point four percent] reading −64.4% with the words v0.1.0, 27 tasks. Then a smaller badge beside it [the paper's panel gives sixty point six]: −60.6%, 80 tasks, clearly a different panel.
6. “Type One freezes a restorable control point, then presents four complete Loop Contracts for the next Worker round.”
   The tape returns to full view. On its middle a single coral pin [freezes] a control point, wrapped in a thin ice-blue outline with a small 'save point' tag. Four violet contract cards fan out of the pin and light one at a time as [four complete Loop Contracts] for the [next Worker round].
7. “Construction replays all four under two matched schedules. An item survives only when both schedules find the same unique winner.”
   Each of the four cards is dragged along its own short stretch of tape and run twice: two stacked mini-tracks, the [two matched schedules]. In schedule 1 card C finishes first, then in schedule 2 card C finishes first again: a green 'kept' stamp lands, the [same unique winner]. A second made-up item has different winners in the two schedules and gets a red 'dropped' stamp.
8. “One decision, one task slice, one full task. The three views measure control at different costs without pretending they are identical.”
   The tape fills the stage again with three nested marks in a row: a coral pin [one decision], a sky-blue bracket [one task slice] and the whole lime span [one full task]. Under them an arrow grows from cheap to costly, [measure control at different costs]; between the three marks an unequal-sign badge says 'not identical'.

## 4. The Expensive Claim

One large horizontal bar chart of five Controllers on a 0 to 100 percent scale, bars drawn thick, names at the left. The same five bars change setting: Type I contract accuracy, Type II strict success, Type III strict success, cost pairs, rank threads. A small constant tag in a corner reads 'v0.1.0 release · 27 tasks · 3 repeats' on every frame. The last frame is the Type III bars at full scale, short against the empty 100 percent, with four chips below: task, evidence, Contract, evaluator.

0. “A run counts only when the task evaluator passes and the control protocol stays valid, across three repeats per task.”
   One tiny run drops into a double gate: a green lock opens when [the task evaluator passes] and a second lock opens when [the control protocol stays valid]. Both must be lit. Then the run multiplies into three stacked copies, [three repeats per task], and the sum 27 × 3 = 81 runs per Controller appears.
1. “Type One asks for exactly one of four Contracts. On the v0.1.0 release, five Controllers score from seventy two to nearly eighty eight percent.”
   Four violet contract cards flash and one is picked: [exactly one of four Contracts]. Then five thick bars grow from the left, one per Controller, to [seventy two] and [nearly eighty eight] percent, ending at 87.78% for GPT-5.5. A bracket spans from the shortest bar to the longest labelled 72.22 to 87.78%. Chart title: Type I · contract accuracy.
2. “Now the same rows become Type Two Strict Success Rates, with one fixed Worker and Reporter behind every Controller.”
   The five bars [become] Type Two values, sliding to new lengths: Qwen 48.15, DeepSeek 45.68, GLM 37.04, GPT-5.5 51.85, Opus 48.15. A gold padlock chip appears beside the chart: [one fixed Worker and Reporter] for every Controller, with the model name Qwen3.7-Plus. Title changes to Type II · strict success, with a few words: passed both gates.
3. “Switch to complete Type Three tasks and the Controller range shrinks to sixteen point zero five through twenty four point six nine percent.”
   The bars slide again to Type Three values and shrink hard: Qwen 23.46, DeepSeek 19.75, GLM 16.05, GPT-5.5 24.69, Opus 20.99. Title: Type III · strict success. A bracket spans the shortest bar to the longest, [sixteen point zero five through twenty four point six nine percent], showing the gap [shrinks] to a narrow band.
4. “On this release, fixed control, which only restates the goal, wins six more slice runs than no control, of eighty one. Yet on full tasks each succeeds in fifteen. Check slices against full runs.”
   Two pairs of bars. On slices, [fixed control] reaches 46.91% and no control 39.51%: [wins six more slice runs]. Then the pair for full tasks grows: [each succeeds in fifteen] of 81, both 18.52%. [Check slices against full runs]: the two pairs stand side by side.
5. “The paired cost bars show why the slice matters: Type Two reduces estimated inference cost by sixty four point four percent on average.”
   The five bars flip into cost pairs, again a long ghost bar for Type III behind a shorter solid sky-blue bar for Type II. [Type Two reduces estimated inference cost by sixty four point four percent] lands as a round badge −64.4% with the tag v0.1.0, 27 tasks. No dollar figures on the bars.
6. “Its Controller ordering still tracks the full tasks closely, with a Spearman rank correlation of zero point nine seven four seven.”
   The bars become two short ranked columns. Left: the five Controllers sorted by Type II score. Right: the same names sorted by Type III score. Thin threads join each name to itself and run nearly parallel, [ordering still tracks the full tasks closely]. A badge settles: ρ = 0.9747 [Spearman rank correlation], explained as 1 means identical order.
7. “But correlation is not completion. The strongest observed full task result still succeeds on fewer than one run in four.”
   The threads fade. One bar remains, GPT-5.5's, drawn on the full 0 to 100 percent track with a quarter-mark at 25%. [fewer than one run in four]: the bar stops just short of the mark, labelled 24.69% = 20 of 81 runs. The unfilled rest of the track stays visible and dark.
8. “Task, evidence, Contract, evaluator. Loop Arena makes runtime control measurable, while its own results show how much remains unsolved.”
   The Type III bars settle at full scale, small against the empty track to 100 percent. Four chips light in turn along the bottom as the words are said: [Task], [evidence], [Contract], [evaluator]. A last caption settles on the chart: runtime control is measurable, [how much remains unsolved] is still most of the track.
