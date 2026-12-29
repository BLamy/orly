# The Runbook Remembers: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark slate background, big clean shapes, very few words on screen at once. Each chapter has one huge thing in the middle that fills most of the frame; labels are large enough to read on a phone. The trace is always the dim noisy thing, the runbook and ledger are always the crisp things. All ids and file names in examples are made up and say so.

- **Runbook**: a row of four big rounded stations joined by arrows: prepare, execute, verify, handoff. Each station is a green panel with its name inside. Arrows are the only legal moves. (#3a8b3a)
- **Pointer**: one bright amber ring that sits on the station the run is in now, with the word 'now' beside it. It slides, it never copies. (#f2a900)
- **Trace**: a long grey ribbon of tiny monospace lines scrolling upward: commands, observations, retries, repairs. Always grey, always noisy, never the place where the truth lives. (#8a8f98)
- **Ledger**: a cream card with ruled rows, one card per run, headed by the run name. Rows are filled in with bold monospace. (#3b6fb6)
- **Gate**: a red-orange bar standing across an arrow. Closed it is solid and blocks; open it is a thin outline. (#d6452b)
- **Token**: a small white rounded tag reading 'goto verify' that carries a transition request along the arrow. (#ffffff)

## 1. When the Trace Forgets

The run board: one huge row of four green stations. It starts crisp as a plan, gets buried under a rising grey trace until only a thin thread of it shows, then is pulled out of the trace as a clean board with a ledger card and a single amber pointer. Last frame: the board big and crisp, pointer on execute, the ledger card beside it, the trace a dim grey smear at the bottom.

0. “A long run often begins with a perfectly good plan: prepare, execute, verify, then hand off the finished work.”
   Four big green stations draw in left to right across the whole stage, each lighting up as it is named: [prepare], [execute], [verify], then [hand off]. Arrows join them. A small tag in the corner reads 'a plan'.
1. “Then execution begins. Commands, observations, retries, and repairs keep appending, while the compact plan becomes a thinner and thinner thread.”
   At [execution begins], a grey ribbon of tiny lines starts rising from the bottom edge, tagged in turn [commands], [observations], [retries], [repairs]. It climbs over the four stations; as it passes [thinner and thinner thread], the station row shrinks and fades until it is a thin green thread near the top.
2. “Loops make the problem sharper. Several versions of progress now sit in the trace, and each one once looked current.”
   On [Loops], a looping arrow circles in the trace between two spots. Then at [several versions of progress] three grey notes stack up in the ribbon, each with a faint 'looks current' glow: [each one once looked current].
3. “To answer what happens next, the agent must reconstruct mutable state from an append-only history. That reconstruction can drift.”
   A magnifier sweeps down the ribbon as the agent must [reconstruct mutable state] and builds a small guess card on the right with three questions: done? failed? remains? Then [That reconstruction can drift]: the guess card says 'verify' while a ghost marker on the faded thread says 'execute', and the card wobbles in red.
4. “The runtime moves procedural truth out of that growing trace. A shared runbook names the phases and the only legal transitions between them.”
   The thin green thread [moves procedural truth out] of the trace: it lifts up out of the ribbon, grows back into four crisp stations on a clean board, and the trace drops away dimmed. As [names the phases] each station shows its name. As [only legal transitions] arrows draw between stations, and an illegal skip arrow from prepare to handoff is drawn and crossed out.
5. “The versioned runbook stays static. Each execution keeps a separate record of its current phase, entry, specification identity, and history.”
   A small 'versioned' tag clamps on the board at [stays static]. Then at [separate record] a blue ledger card slides out beside it, headed 'one run', and its rows fill in on the words [current phase], [entry], [specification identity], [history]: 'phase', 'entry', 'spec', 'history'. The amber pointer appears on prepare.
6. “When the run advances, one pointer moves. The old terminal noise remains noisy, but it no longer decides where the work is.”
   At [one pointer moves] the amber ring slides from prepare to execute and the ledger row flips to 'phase: execute', 'entry: e3a1'. The grey trace at the bottom keeps scrolling and flickering, [old terminal noise], but nothing on the board reacts to it.
7. “A current-state query returns the active prompt, exit checks, and legal next edges directly. The run no longer has to remember its own place.”
   A card unfolds under the pointer labelled 'ask: where am I?' at [A current-state query] and shows three rows popping in with the words [active prompt], [exit checks], [legal next edges]: a prompt, the checks to leave, and the next arrows lit green on the board. The trace stays dim.
8. “That is the first scaling move: keep the model free inside a phase, while a durable record owns the run’s position and obligations.”
   Inside the execute station a free tangle of scribbles appears: [free inside a phase], with tools and edits swirling but staying inside the walls. Beside it the ledger card glows with two labels, [position and obligations]. The pointer stays on execute. Final frame: crisp board, scribbles in execute, ledger at right, trace dim at the bottom.

## 2. The Gate Before Goto

One corridor between execute and verify, as the board left it: the amber pointer on execute, the execute and verify stations enlarged, and between them an ordered row of gates. A single white token tries to cross, is stopped, is repaired, and finally crosses. Last frame: the token sits in verify, all six gates drawn open behind it, and the two labels 'host runs it' and 'the agent's own word' mark which gates can be trusted how far.

0. “Inside execute, the agent can reason and work freely. Crossing into verify is different: the run must request a legal transition.”
   Opens on the board as chapter 1 ended: pointer on execute. The camera pushes in; execute and verify swell to fill the stage and the arrow between them stretches into a corridor. In execute the free scribbles move ([reason and work freely]). At [Crossing into verify] a white token tagged 'goto verify' appears at the corridor mouth.
1. “The transition request enters an ordered protocol. Static checks, current-entry checks, and the edge condition all run before the source state can be left.”
   Gate after gate rises across the corridor in order, as the [ordered protocol] is named: the first three light up on [Static checks], [current-entry checks], [edge condition]. Three more gates stand dim further on. The token slides up to the first one.
2. “Here, a host-run predicate checks that the receipt file is there. The file is missing, so the gate closes.”
   The token reaches gate 3. A probe reaches down into a file slot named receipt.md [a host-run predicate checks that the receipt file is there]. The slot is an empty dashed outline: [The file is missing], a red cross lands on it and the [gate closes] with a clunk.
3. “The token recoils. The run stays in execute with the same entry, and the failed attempt becomes a visible blocked event in history.”
   At [The token recoils] it bounces back along the corridor into execute. The pointer ring has not moved and the entry tag still reads 'e3a1'. At [visible blocked event] a history strip appears at the bottom and a red row 'goto_blocked' is stamped into it.
4. “Repair changes the evidence, and the shared rule stays as written. The receipt is written, and the transition can be tried again.”
   At [Repair changes the evidence] the dashed receipt.md slot fills in solid and a new file appears in execute. The gate stays exactly as it was, the rule label beside it unchanged: [the shared rule stays as written]. At [tried again] the token starts back along the corridor.
5. “After the pre-leave gates pass, the out hook persists progress and the edge hook prepares the transfer. These steps still happen before commit.”
   The token passes gates 1 to 3, which swing open. At [out hook persists progress] gate 4 flashes and a progress.md page is saved to a shelf; at [edge hook prepares the transfer] gate 5 flashes. A dashed line ahead of verify glows, labelled 'commit', and the token stops short of it: [still happen before commit].
6. “Only now does the current phase flip to verify. A new target entry is created, and its entry hook refreshes the next phase’s context.”
   At [Only now] the token crosses the commit line and the amber pointer slides from execute to verify. A fresh tag 'entry f902' is stamped on verify ([new target entry]). Gate 6 flashes and a card opens on verify with three rows, [refreshes the next phase's context]: instructions, task facts, progress.
7. “The runtime calls this checked, logged, and recoverable. It delays its own state commit, but it cannot roll back arbitrary external side effects.”
   Three stamps drop onto the corridor one by one on [checked], [logged], [recoverable]. At [delays its own state commit] the commit line is highlighted as the last thing to happen. At [cannot roll back arbitrary external side effects] a box outside the corridor, labelled 'outside the runtime: a sent email', appears with a red 'can't undo' mark.
8. “Could the agent write the receipt? Partly. Command and predicate checks run on the host. A checklist is the agent's word. A receipt it writes passes whatever the predicate reads.”
   The corridor stays open behind the token, which rests in verify. Under it two labels mark the gates: on [Command and predicate checks] a 'host runs it' badge sits on those two gate kinds; on [a checklist] an 'agent's own word' badge sits on the checklist kind. At [a receipt it writes], a receipt.md is drawn with a pen mark and a green tick from the predicate gate, with a caution ring around it.

## 3. Crash, Resume, Rebind

The run ledger: one tall blue card, headed with the run name, that fills row by row as the run goes on, survives a crash while the trace beside it is wiped, and is read back on resume. It begins with two ledgers hanging under one shared runbook and ends as one full card with its six fields. Last frame: the card alone, large, six rows, the spec hash row pinned.

0. “The runbook is reusable control logic. Each execution gets its own mutable ledger, so two agents can share the graph without sharing progress.”
   The four-station runbook sits small at the top. Under it hang two blue ledger cards, 'run-a' and 'run-b', each with its own amber pointer on a different station: [Each execution gets its own mutable ledger]. Both cards connect up to the same single runbook: [share the graph without sharing progress].
1. “As one run advances, every phase receives a fresh entry. The current pointer moves, while hook results and transition events accumulate behind it.”
   The camera pushes into run-a's card until it fills the stage. As the run [advances], each phase adds a new row with a [fresh entry] id; the pointer row changes in place while rows for hook results and transition events pile up behind it.
2. “The terminal trace keeps growing too. It is useful evidence, but it is a bad place to hide the only copy of the run’s position.”
   A grey trace ribbon rises on the right side of the card, growing taller and taller ([The terminal trace keeps growing]). A small label on it reads 'good evidence'. A thin dashed note reads 'don't keep the only copy of the position here', with a cross on a pointer drawn inside the ribbon.
3. “Now the process restarts, or the model context is compacted. The transient trace disappears, but the runbook and per-run ledger do not.”
   At [the process restarts, or the model context is compacted] a white flash crosses the stage. The grey trace ribbon on the right is wiped away to nothing: [The transient trace disappears]. The blue ledger card and the small runbook at the top stay exactly as they were.
4. “Starting with the same run identifier reloads the specification, refreshes its path and identity, and appends a resume event.”
   A command card appears: 'start run-a' ([same run identifier]). Arrows from the runbook flow into the card, and the 'spec' row refreshes ([reloads the specification], [refreshes its path and identity]). Then a new row 'resume' is written at the bottom of the history ([appends a resume event]).
5. “A current-state query restores the active prompt, pending checks, and legal next states. Recent history restores the path that led here.”
   The 'where am I?' card opens beside the ledger: [active prompt], [pending checks], [legal next states] fill in. Under it, a strip of the last few rows of history lights up: [Recent history restores the path that led here].
6. “The phase entry hook can then reload compact durable context. It reactivates what was persisted without pretending to recover hidden model thoughts.”
   On [The phase entry hook] a small file 'progress.md' glides out of the project folder into a new empty context window, filling it with a few lines ([reload compact durable context]). Beside it, a dotted empty thought-cloud is drawn with a cross: [hidden model thoughts].
7. “A host stop hook uses the same record. Terminal runs may stop. Runs needing user input explain and stop. Others get their phase and obligations back.”
   A door appears at the right edge of the card, the [host stop hook], reading the same ledger. Three runs approach it. On [Terminal runs may stop] one run walks through. On [Runs needing user input] a second gets a speech bubble 'explain, then stop'. On [Others] the third is turned back with a note showing its phase and what it owes.
8. “Recovery has a precise boundary. The runtime restores recorded control state, not work that was never saved and not arbitrary effects outside the runtime.”
   A bold line is drawn around the ledger: inside it, [recorded control state] glows green. Outside it two grey items are shown behind a cross: [work that was never saved] and [arbitrary effects outside the runtime].
9. “The ledger survives because the runtime keeps it outside the trace: current phase, evidence, and history. Enough to resume the run without asking the trace to remember everything.”
   The card is left alone, large, with three big ruled rows filling in: [current phase], [evidence], [history]. A small line under them reads 'also kept: run id, entry, spec hash'. Final frame: this card alone.

## 4. What the Harness Learns

One big results chart: a horizontal score axis with bars that change from chapter start to end. It begins as two bars for the same model (a published reference and the StateM run), grows rows for frozen transfer, the provider boundary and the adapted run, then turns into a chart of point changes for task families, and ends as a pair of bars comparing a model upgrade with a harness change. Last frame: two bars, model upgrade +1.8 and harness +9.0, with the words 'not one runbook for everything'.

0. “Hold the model fixed. With the developed profile, model five point five reaches ninety-two point one percent. The published eighty-three point one was not rerun.”
   A big empty chart with a score axis from 70 to 100 percent. Two bars grow for the same model: a hatched grey bar [published eighty-three point one] with the label 'not rerun', and a solid green bar [ninety-two point one] named 'developed profile'. Both numbers sit on the bar ends with the model name above.
1. “Freeze that profile and move to the next model generation. Sol reaches ninety-five point two eight raw, while Luna rises from seventy-six point seven to eighty-five point four.”
   A padlock closes on the green bar: [Freeze that profile]. Two new rows grow under it. Row 'Sol': a hatched bar at 84.9 and a solid bar at [ninety-five point two eight raw] with '424/445'. Row 'Luna': a bar at 76.7 that stretches [from seventy-six point seven to eighty-five point four] up to 85.4.
2. “That ninety-five point two eight is a raw score. Score the four runs review flagged as zero, and it is ninety-four point three eight. Score all nine, ninety-three point two six.”
   On [raw score] a tag on the Sol bar reads 'raw · not a final result'. Then, at [the four runs review flagged as zero], the bar's end slides back to a tick at 94.38. At [Score all nine], it slides back again to a second tick at 93.26. Both ticks stay drawn beside 95.28.
3. “Cross the provider boundary and exact transfer fails. The frozen profile moves the other provider model from eighty-two point seven down to eighty-two point zero.”
   A tall wall labelled 'other provider' falls across the chart at [Cross the provider boundary]. A new row 'DeepSeek-V4 Flash' appears with a bar at 82.7 and, as the frozen profile is applied, the bar's end slides [down] to 82.0, with a small red arrow and '−0.7'.
4. “Keep the runtime, runbook structure, and failure-analysis method, then adapt the concrete practices. Under standard timeouts, the other provider model reaches eighty-eight point zero nine.”
   On the DeepSeek row, three pieces are held in place and labelled as kept: [the runtime], [runbook structure], [failure-analysis method]. A fourth piece, 'concrete practices', is swapped out for a new one. At [eighty-eight point zero nine] the bar rises to 88.09 with '392/445' and 'standard timeouts'.
5. “So transfer is a hierarchy. Exact controls travel nearby; structure and development principles travel farther; model-specific rules must pass through a filter.”
   The rows slide into three bands, as the [hierarchy] is named. The band for nearby models says [Exact controls travel nearby]. A band further out says [structure and development principles travel farther]. A band beyond it has a funnel, [model-specific rules must pass through a filter].
6. “Task transfer follows the same rule. Budget approval and machine operating improve strongly, while mismatched profiles regress on other families.”
   The axis flips from score to change in points. Bars for task families fan out from a zero line: [Budget approval] up +12.21, [machine operating] up +9.21. Two other families drop below zero, the [mismatched profiles]: RefactorBench −2.78, WooCommerce Stock −3.70. A small fifth bar for the held-out average appears, tiny, at +0.55, with '84.67 → 85.22'.
7. “The harness should not remember every failure. It should preserve the consequential boundary, revise the wrong abstraction, and remove generic procedure that does not fit.”
   The family bars shrink to the side and three tags stamp onto the chart: at [preserve the consequential boundary] a tag 'keep the boundary' on the strong bars; at [revise the wrong abstraction] a tag 'revise' on RefactorBench; at [remove generic procedure] a tag 'remove' on WooCommerce Stock.
8. “Now retrace the run: a durable phase holds its place, a checked gate protects handoff, a ledger enables recovery, and selected practices carry lessons forward.”
   The chart slides back and four small icons from the earlier chapters line up across the stage in order as they are named: a pointer on a station ([a durable phase]), a gate ([a checked gate]), a ledger card ([a ledger]), and a filter ([selected practices]).
9. “Harness scaling complements model scaling. It does not make one runbook universal; it makes procedural control explicit enough to test, adapt, and reuse.”
   Two big bars appear, [Harness scaling complements model scaling]: 'a model upgrade, GPT-5.5 to 5.6 Sol, same reference harness: +1.8' and 'StateM on the same model: +9.0 (83.1 → 92.1)'. Beneath, a crossed-out single giant runbook and the words [does not make one runbook universal]. Final frame: those two bars and the words.
