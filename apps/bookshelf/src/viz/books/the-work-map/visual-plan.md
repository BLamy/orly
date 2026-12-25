# The Work Map: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Near-black stage, thin bright lines, lots of empty space. Knots are round and quiet. Light travels along the threads, never boxes with arrows. Nothing is drawn unless a spoken word needs it.

- **the work**: One large object for the whole book: a single glowing thread made of small round knots, one knot per step of the job. It starts as a straight line across the stage and is later picked apart into a web. (#7fd1c7)
- **the bad step**: One knot that turns warm red when it is wrong. Everything that leaned on it dims to grey. (#ff6b5e)
- **the record**: A small pale tag hanging from a knot, filled in when that step has really happened. Empty outline means only a proposal. (#e8e4d8)

## 1. One Long Thread

One glowing thread of round knots lies across the stage, one knot per step. Light moves down it from left to right. A wrong idea enters at the second knot as a faint red tint and is carried along every knot after it. The thread ends at a failed test, and nobody can point at the knot where it began.

0. “An app crashes in the night. You hand the job to one coding agent, and it gets to work.”
   Black stage. A single point of light appears at the left edge on [agent]. A knot forms there and a thread starts to grow to the right as it [gets to work].
1. “It reads the logs. Then it tries to reproduce the crash. Then it reads the code. One step after another, in a line.”
   Three knots appear along the thread, one on each sentence: [logs], [reproduce the crash], [code]. Each knot gets a short label as it lights. The light waits at each knot before moving to the next.
2. “Those three jobs mostly don't need each other. They can often run side by side. But one agent tends to squeeze them into one line.”
   The three knots tremble on [don't need each other] and lift slightly off the thread, as if they could stand side by side. On [squeeze] they snap back into the line.
3. “What each job turns up goes into one shared pile of text, called its context. Logs, notes and guesses all sit together.”
   A pale cloud of tiny text fragments gathers around the whole thread on [shared pile]. The word appears on [context]. Fragments of three kinds (log-like, note-like, guess-like) drift into the same cloud and mix.
4. “Say that on step one it misreads a log and decides the cause is a timeout. Nothing marks that as only a guess.”
   At the first knot, [misreads] a log fragment turns faintly red. The word [timeout] appears next to it. The red tint is the same shade as the surrounding cloud, so it cannot be told apart.
5. “So the guess can ride along into the repair, and into the test. A small mistake early can stay hidden until the task fails near the end.”
   On [ride along], the red tint slides along the thread into new knots labelled repair and test, one after the other. On [hidden] the tint fades to almost invisible. On [fails] the last knot flashes.
6. “The test fails. Now you have a crash, a patch and a long trail, and it is often hard to tell which step went wrong.”
   The last knot goes dark red on [test fails]. The whole thread, now long, gets a thin pointer that sweeps back and forth over the knots on [which step] without settling.
7. “In one line, the order of the work is only implied. Wrong results can pass along, and the broken stage is hard to find.”
   All knots dim to the same grey on [only implied]. A single wrong tint is still visible running through them on [pass along].
8. “So here is the question to carry through this book. When a long job goes wrong, how do you find the step that broke it?”
   The thread slowly rises to the middle of the stage and holds there. The question types itself below it on [question].
9. “A survey, a review of other people's research on AI agents, proposes a way forward. Draw it as a map.”
   On [Draw it as a map], the straight thread begins to loosen: the knots slide apart a little and the thread between them goes thin, as if it could be unpicked. Hold on this loosened thread as the last frame.

## 2. Draw the Work as a Map

The loosened thread from chapter 1 comes apart into a web. Knots are jobs, threads are arrows that say what needs what. Three knots start together on the left, light runs along their threads into a fourth knot that waits for all of them, and then into a fifth. Two small knots labelled other jobs sit off to one side with no arrows to the rest. By the end the web is lit in the order the work really happens.

0. “Take the work out of the agent's head and draw it. Every job becomes a dot. Every time one job needs another, you draw an arrow.”
   The thread from chapter 1 falls apart into five separate knots on [dot], plus two faint extra knots that drift off to one side. On [arrow], thin directed threads draw between the five knots that depend on one another. The two faint knots get no threads at all. No labels yet.
1. “A drawing of dots and arrows like that is called a graph. That's the math word, not a bar chart.”
   The word appears briefly under the web on [graph]. The web pulses once. On [bar chart] a faint row of bars flickers beside it and vanishes.
2. “For the crash, reading the logs, reproducing the failure and reading the code become three dots. They are fairly independent of each other, so this map draws no arrows between them.”
   Three knots at the left are labelled [logs], [reproducing the failure] and [code]. They sit one above the other. There are no threads between them on [no arrows].
3. “Repair needs all three, so it gets an arrow from each. Then comes testing, which leans on those results too.”
   A fourth knot labelled repair appears to the right. On [an arrow from each], three threads draw into it, one from each of the first three. On [testing], a fifth knot appears and one thread draws from repair into it.
4. “Now the order isn't a guess hiding in someone's head. It's on the page, and a program can read it.”
   The whole web brightens to full strength on [on the page]. A faint grid of lines behind it gives the feeling of a page. The tint of the red guess from chapter 1 is gone. The two faint knots at the side get the small label "other jobs" and "an example" and stay unconnected.
5. “So the first three can start together. A job is ready the moment every job it depends on has finished.”
   Light starts on all three left knots at once on [start together]. Light travels along each thread. The repair knot stays dark until the third light arrives on [has finished], then it lights.
6. “One real system, called LLMCompiler, does this. It turns a plan made of function calls into such a graph, then runs steps in parallel once the steps they need are done.”
   The name LLMCompiler appears small beside a separate example graph, not over the crash web, on [LLMCompiler]. A short list of function calls on the left turns into that graph on [into such a graph]. On [in parallel] the graph's ready nodes light and fire together, and a later node stays dark until the nodes it needs have finished, on [are done].
7. “The map can also say who does each job, and who checks it. Each arrow can mean assign, hand off, review or report.”
   Three small colored marks sit on three knots on [who does each job]. On [review], one extra thread loops from the repair knot to a new knot labelled check, drawn in a different tone. Each thread shows a tiny symbol for [assign], [hand off], [review], [report].
8. “And the map can change while the work runs. If the logs reveal a second problem, the system adds a dot.”
   A new knot buds off the logs knot on [adds a dot] and joins the repair knot with a new thread. The whole web shifts gently to make room.
9. “But a map of jobs only says what should happen. By itself it doesn't record what did happen.”
   The web is lit but each knot is hollow, outline only, on [what should happen]. A small empty pale tag hangs from each knot on [what did happen] and stays empty. Hold on this as the last frame.

## 3. What Actually Happened

The same web, now with a tag hanging from every knot. A result first arrives as an empty outline and only fills in after a different knot checks it. At the end the test knot is red and a light walks backward along the threads. The other jobs it never touched dim out of the search, the three branches stay lit, and nothing names the cause.

0. “So the map gets a second job. It keeps a record of what really happened, step by step.”
   The web from chapter 2 returns. On [record], the pale tag on each knot lights as if ready to be filled. On [really happened] the three tags on the left knots fill in with a tiny stamp.
1. “Not every note deserves to go in. In one system, PatchBoard, an agent's patch is a proposal until it passes checks on its format, role permissions and the rules that must always hold.”
   A patch arrives at the repair knot as an empty outline tag on [proposal]. It stops at a gate in front of the record, and the check knot touches it three times in turn on [format], [role permissions] and [rules that must always hold], each leaving a small tick. Only once all three ticks are there does the tag fill in solid and drop into the record. A tag that fails a check stays empty outside the gate and does not reach the record.
2. “And the checker shouldn't be the writer. An agent that writes code and then judges it can mistake its own judgment for evidence.”
   The checking knot is drawn in a different tone from the writing knot and moves to the opposite side of the repair knot on [shouldn't be the writer]. A faint mirror image of the repair knot, labelled with a check mark, appears and breaks apart on [its own judgment].
3. “The survey says this can happen even when one agent is told to play different roles. So in this map, checking gets its own dot.”
   One agent knot wears two labelled badges, "writer" and "checker", on [different roles]; the two halves stay stuck together and a small question mark sits on the join. On [its own dot] a separate check knot lights steadily and joins the web with a verification thread.
4. “Back to the broken night. The test fails. The arrows show what it leaned on: repair, and behind repair the three branches. Jobs it never touched drop out of the search.”
   The test knot turns red on [test fails]. A light walks backward along the threads on [what it leaned on]: test, then repair, then it splits over the three left knots, which stay lit. On [never touched] the two unconnected "other jobs" knots at the edge of the web dim to grey and are crossed out of the search.
5. “That narrows where to look, but it doesn't prove the cause. And think of a missing arrow as a blind spot: the real cause could sit outside the search.”
   The three lit left knots keep a small question mark on [doesn't prove the cause]. On [missing arrow] a faint dashed thread appears from the dimmed "other jobs" knot to repair, drawn as an arrow nobody recorded, and the knot flickers back in. The label [blind spot] sits beside it.
6. “So the system treats the cause as a guess to test. It checks each suspect against evidence, like the real log, before it blames it.”
   A small hollow marker sits on one of the three lit knots on [guess]. On [checks], a piece of evidence, drawn as a small bright shard, is held up to the marker. The marker fills in on the logs knot on [blames].
7. “One more detail. Some designs never overwrite the record. They only add to it, so the system can replay the history later.”
   The tags stack into a thin pile of slips beside each knot on [only add to it]. Each new slip lands on top and none is erased. A pointer runs back through the pile on [replay].
8. “It matters because many agents write at once. The record has to stop two of them from overwriting each other's work.”
   Two threads of light write to the same tag from opposite sides on [write at once]. On [overwriting] one of them is caught at a thin gate and waits its turn. Hold the web with the three suspect knots lit and the others dim as the last frame.

## 4. Fix Only What Broke

The same web, now with the logs knot red. Everything that leaned on it dims. The knots that never touched it stay lit. Only the dimmed region is redone, one knot at a time. At the end the web is whole and calm: the other jobs are dimmed out, three suspect knots are lit with a hollow marker each, and a shard of evidence fills in only the logs marker.

0. “Say the check lands on the logs: the agent misread one and called it a timeout. That is the step that broke it.”
   The check knot's thread runs to the logs knot and lights it on [check lands on the logs]. The suspect marker on the logs knot, still hollow, fills in solid and the knot turns red on [misread], with the small red "timeout?" tag from chapter 1 back beside it on [timeout]. The other two left knots stay bright.
1. “On the map, you can trace what depended on that reading, because arrows lead out from it.”
   On [arrows lead out], the threads leaving the red logs knot and the knots they reach go grey in a wave: repair, then test. The other two left knots stay bright.
2. “So recovery can be narrow. Throw out the bad reading, redo the repair and the test that depended on it, and keep the rest.”
   On [throw out], the red knot dissolves and a new clean knot grows in its place. On [redo], the grey repair and test knots relight one after the other. The two bright knots stay untouched on [keep the rest].
3. “In this made-up case, the reproduction and the code reading didn't lean on that bad reading, so their work can be kept.”
   The two untouched knots get a soft glow on [can be kept]. Their record tags remain filled in.
4. “Some effects can't be undone, like an email already sent. For those, some systems save a checkpoint, a marked point to return to, then add a step that repairs the harm, such as a correction.”
   A small knot outside the web, labelled email, sends a thread out of the stage and cannot be pulled back on [can't be undone]. On [correction], a new small knot grows next to it and sends a second thread after the first.
5. “Now the limits. This paper is a survey of other people's work. It says future tests should separate what each part can do alone from what the system's organization adds.”
   The bright web softens. No bars or scores are drawn at all. A single empty comparison slot, drawn as two empty outlines side by side, one a web and one a single thread, appears on [future tests] and stays empty.
6. “And a better result alone proves little. It may come from a stronger model or more computing, not from the graph.”
   A small bright disc labelled model appears beside the web on [stronger model] and a stack of coins labelled compute on [more computing]. Both lean on the web. The graph itself is drawn faint in comparison.
7. “So how do you find the step that broke it? Stop keeping the work in one line. Draw it, record each step, trace the arrows, then test each suspect.”
   The web returns to full brightness, tags filled in. A light runs backward along the threads from the red test knot on [trace the arrows] and lights three suspect knots, each with a small hollow marker. On [test each suspect] a bright shard is held up to each marker in turn, and only the logs marker fills in.
8. “A map won't name the broken step for you. It narrows where to look, and then the evidence has to say which one it was.”
   The web, calm and clean, with the "other jobs" knots dimmed out of the search on [narrows where to look]. Only the three left knots stay lit, each with a small hollow marker. On [the evidence has to say] a bright shard touches the logs marker and it fills in solid while the other two stay hollow. Hold that as the last frame, with nothing fading.
