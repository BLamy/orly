# The Electric Forest Loop: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark calm stage, one big object per chapter filling most of the screen, with a few big words at a time. Things move on the spoken word and then rest. Evidence is solid and teal; claims are magenta and light; scratch work is dashed grey and fades away. No tiny labels: nothing under a large reading size, no more than four words on screen per thing.

- **Claim card**: a big rounded card reading "it works", always magenta-edged, light and a little wobbly until it is tied to something (#b0277a)
- **Recording tape**: a long horizontal strip of tick marks, like film, with pins that can be stuck into any tick (teal)
- **Builder**: a blue round token with a hammer mark (blue)
- **Critic**: a red angular token with a magnifier mark, always shown as a fresh, empty-handed newcomer (red)
- **Skeptic and progress judge**: a small amber token for the skeptic, a small violet one for the progress judge; both smaller than the critic (amber and violet)

## 1. A Claim Is Not Evidence

The big magenta claim card "it works". It starts floating alone, gets doubted against a bug report and a diff, then gets tied by a thread to a pin on a long teal recording tape, and ends stamped by the critic.

0. “A coding agent finishes a task, runs its tests, and reports back: it works. Two words, and both of them are doing a lot of lifting.”
   A small agent token drops a big claim card "it works" onto the stage. The card wobbles. [Two words] the two words split apart, each lit in turn with a big 1 and 2 under them. The card is made to look heavy: it sags.
1. “Here is the asymmetry that this whole book turns on. A bug report is cheap to accept — worst case, you look and it is fine. But it works is the expensive claim.”
   Two cards slide in beside the claim card as a pair of scales. On the left a light card [bug report] floats up easily with "accept: worst case, you look". On the right [it works] sinks the scale, heavy, with "expensive to accept".
2. “The usual answer is a code review. A reviewer reads the diff, and the diff tells a story. The trouble is, a reader can only agree with the story it tells.”
   The claim card shrinks to the corner. Centre stage a diff appears: a page of green and red lines. [A code review] an eye token reads down it. [The diff tells a story] a speech bubble over the page. [Only agree] the eye can only nod; a big tick appears next to the page.
3. “Anything the diff does not mention — the edge case, the race, the code path that never ran — slips right underneath the approval.”
   Under the diff page, a strip of three small shapes slides past beneath the approved tick without being touched: [the edge case], [the race], [the code path that never ran]. They pass underneath the tick and vanish. A short gloss beside the race: two steps colliding.
4. “The electric forest repository is built by agents under one rule. A builder being satisfied is a claim. A deterministic recording of the run that satisfied them is evidence.”
   The diff drops away. Two big cards sit side by side with the rule between them. Left, the light magenta card [A builder being satisfied is a claim]. Right, a solid teal card with a tape icon [A deterministic recording of the run that satisfied them is evidence], and the teal card is visibly heavier and steadier.
5. “Evidence here means the whole session, captured: a replay of the browser run, with every click and request, or the event log the system writes about itself, with every action and state change.”
   The teal card unrolls into the long recording tape across the stage. [the whole session, captured] ticks fill it in: click, request, state change flicker past. Two rows form: the top row [a replay of the browser run] with [every click and request], the bottom row [the event log] with [every action and state change].
6. “And the claim stops floating. It gets tied to a point in that recording anyone can jump to: here is the exact moment where it worked, in full.”
   The claim card slides back to centre above the tape. A magenta thread drops from it and a pin lands in one tick on the tape [tied to a point in that recording]. The pin lights up: [here is the exact moment]. The wobble stops; the card stands steady.
7. “Two agents work each try. The builder implements and records. The critic is a fresh session, and its job is to break the claim. If the tries keep failing, a judge steps in.”
   The tape and card slide to the side. Two tokens step up: the blue builder [implements and records] with a pin on the tape, and a red critic [a fresh session] arriving empty-handed, its magnifier pointed at the claim [break the claim]. Then, at [a judge steps in], a small violet token appears behind them: the progress judge of chapter 4.
8. “Only the critic can mark a task verified. Not the builder, not a manager, not a second opinion that read the same diff. The one who attacked it.”
   A big stamp "verified" hangs over the task. [Only the critic] the red critic's hand reaches it. The builder, a manager token, and a second reviewer token with the same diff each reach and are dimmed with a cross.
9. “The rest of this book is that machine in motion: the workshop where evidence is made, the attack that tests it, and the budget that keeps the loop honest.”
   Camera pulls back to the final frame of the chapter: the claim card pinned to the tape, stamped "verified" by the critic, and three signposts ahead on the right: [the workshop where evidence is made], [the attack that tests it], [the budget that keeps the loop honest].

## 2. The Builder's Workshop

One big task folder, opened as a building with two rooms: a dashed scratch room and a solid evidence room. Work moves through a gauntlet at its door, the recording light comes on, evidence solidifies and is committed, and the scratch room is swept away.

0. “Every task in this repository owns a folder, and that folder is the whole workshop. The spec lives there, and so do two very different rooms.”
   A big folder opens in the centre. [owns a folder] its outline is labelled with the task name "a task". [The spec lives there] a page "readme.md" lands at the top. [Two very different rooms] two empty rooms open under it side by side, one dashed, one solid.
1. “The first room is scratch space. The builder self-validates as much as it likes here — throwaway scripts, ad hoc runs, dead ends. None of it is evidence, and none of it is ever committed.”
   Left room, dashed grey, fills with clutter: [throwaway scripts], [ad hoc runs], [dead ends]. A big grey stamp "not evidence" lands over it. A tiny git icon with a strike through it: [none of it is ever committed].
2. “The second room is the opposite: whatever lands here is committed, permanent, and citable. Scratch is for the builder. Evidence is for everyone who comes after.”
   Right room, solid teal, glows. [committed, permanent, and citable] a lock closes on it and a pin icon rests on top. Two captions slide under the rooms: [Scratch is for the builder] under the left, [Evidence is for everyone who comes after] under the right, with a row of small figures queueing up behind.
3. “Before any claim, the code runs a gauntlet of gates in ascending cost: formatting, linting, type checking, tests, and the build. Cheap checks first, so failures are cheap too.”
   A small code token rolls up to the folder's door, where five gates stand in a row, ascending in height and cost: [formatting], [linting], [type checking], [tests], [the build]. Each gate lights as the token passes. A bar under them grows left to right: [Cheap checks first].
4. “And a failure at any gate sends the work back to the very top. Not a patch applied mid pipeline — a fix never re-earns the gates it already passed.”
   The token fails at the third gate: it turns red. [A failure at any gate] a big arrow flings it back to before gate one, [the very top]. A ghost patch icon tries to jump in mid-line and is refused with a cross: [Not a patch applied mid pipeline], with "fix skips the earlier gates".
5. “So the builder fixes the real problem and runs the whole gauntlet again, from the top. The final pass belongs to a fresh auditor, and every gate goes green in one unbroken run.”
   The token, now with its real fix, goes through the whole row again [from the top]: gates light one by one. A small label names who runs the last pass, [a fresh auditor]. All five stay green and a big green line ties them together: [every gate goes green in one unbroken run].
6. “Then comes the run that counts. The builder runs its journeys once more, under recording, and makes sure every behavior the diff changes actually executes during it.”
   The gates dim and stay dim with a note. A red recording light switches on over the door of the evidence room [the run that counts]. The builder token walks its journeys through the app [runs its journeys once more, under recording]. Every changed line of the diff, drawn as small bars beside it, lights up as it runs [every behavior the diff changes actually executes].
7. “The durable artifacts of that run — the event log, the state digests, the browser traces — crystallize into the evidence room and get committed with the code.”
   From the recording light three files float into the evidence room and drop onto its shelf: [the event log], [the state digests], [the browser traces], each with a short gloss. A commit mark clamps the room together with the code beside it [committed with the code].
8. “Finally the builder writes its claim into the task log: the exact commit, the exact commands, where the evidence lives, and one paragraph on what the recording demonstrates.”
   A page appears between the two rooms and fills: the claim, in four short fields [the exact commit], [the exact commands], [where the evidence lives], [one paragraph on what the recording demonstrates]. The magenta claim card from Chapter 1 sits on top of it.
9. “And the scratch room? It evaporates — ignored by version control, the way a workbench gets swept. Only the spec, the evidence, and the claim are history. The critic is next.”
   The dashed scratch room [evaporates]: it fades and a broom sweeps the dust off the bench. [Ignored by version control] the grey git icon with a strike. Three things remain, lit in turn, in the last frame: readme.md, the evidence room, the claim page. A small red critic token appears at the door: [The critic is next].

## 3. The Critic Attacks

The claim card from the workshop, pinned to its recording tape, is the large thing on the stage. The critic walks around it and attacks it one way after another: predictions, the recording, the diff hunks, sabotage, fuzz. Each leaves a mark on the card, until a verdict stamp lands.

0. “Now the claim meets its adversary. The critic is a brand new session with no memory of writing the code — it read the spec, the diff, and the claim, and it wants to refute all three.”
   The claim card, pinned to the long tape and with the diff page beside it, stands in the centre, as at the end of the last chapter. A new red critic token arrives, blank, with an empty speech bubble [no memory of writing the code]. Three items glow: [the spec], [the diff], [the claim]. The critic's magnifier is pointed at each, with the word refute.
1. “And it does not attack alone. One lead critic runs the attacks in turn. A fresh skeptic cross-examines every finding, so the critic never convicts on its own.”
   [It does not attack alone] a small amber skeptic token stands behind the critic. The critic walks a short path of six attack stops in turn [one lead critic runs the attacks in turn]. Every finding the critic raises drops into the skeptic's hands [a fresh skeptic cross-examines every finding] and the critic's own hand is held back by the skeptic: it never convicts on its own.
2. “The falsifier plays by one discipline: predict, then verify. For every acceptance criterion it writes down what the program state must be at a specific moment — before it looks.”
   The critic walks to the first stop, the claim's acceptance list on the left, a stack of criteria rows. [predict, then verify] each row gets a sealed note written first. The first one is a real example: clients A and B must end with the same digest. The others stay "state = ?", each with a lock. [before it looks] a closed eye above the notes, the tape behind still covered.
3. “Then it interrogates the recording — not a rerun that might behave differently, the actual session the builder cited. It jumps to any moment, evaluates expressions there, and reads the console and network around it.”
   The cover lifts off the tape. [the actual session the builder cited] the critic's pin jumps along the tape to any tick [jumps to any moment]; at the pin a window shows [evaluates expressions there] the example's result, B's digest differs, and under it two thin rows [the console and network], both clean. A "not a rerun" cross over a ghost second tape.
4. “The second direction of attack is sufficiency. Hold the diff against the recording, hunk by hunk, and ask the embarrassing question: did this changed line ever actually run?”
   The tape and diff slide together. The diff page is cut into hunks, each a small block. The tape runs above it as a thin band and each block gets a lamp. [Hold the diff against the recording] [did this changed line ever actually run?] a big question mark over one block that stays dark.
5. “Every hunk gets a verdict. Executed is fine. Never ran means prove it or lose it: unexercised code is either unproven — record a run that reaches it — or dead, and dead code gets deleted.”
   Each hunk gets a verdict tag. Green blocks [Executed] are "fine". The dark block [Never ran] splits in two paths: [unproven] with "record a run that reaches it", and [dead] sliding into a bin with "deleted".
6. “Next it hunts for mocks: tests that only check themselves. Then the nastiest trick: sabotage. In a disposable copy, it breaks the code on purpose — inverts a condition, drops an event — and watches the tests.”
   First the third stop: a test whose expected value comes from the code it tests, always green [tests that only check themselves]. Then the scene changes to a disposable copy: a ghost, dashed duplicate of the project [In a disposable copy], labelled "scratch copy". The critic [breaks the code on purpose]: a condition flips [inverts a condition], a message vanishes [drops an event]. A test panel watches [watches the tests].
7. “If the tests go red, good — they actually guard the behavior. If they stay green under sabotage, that is a finding in itself: a test suite that cannot fail cannot protect anything.”
   The test panel splits into two outcomes. Left [if the tests go red] bars flip red: "they guard the behavior". Right [if they stay green under sabotage] they stay green with a big warning: "finding: tests that can't fail protect nothing".
8. “The critic also reruns the task’s own attack list with its own inputs, never the builder’s, and fuzzes whatever parses or merges: malformed events, out of order appends, concurrent writers, truncated streams.”
   A fan of messy inputs rains onto a parser/merge box [fuzzes whatever parses or merges]: four small labelled pieces drop in one at a time [malformed events], [out of order appends], [concurrent writers], [truncated streams]. The critic's own input dice tumble in [its own inputs, never the builder's]. A gloss: fuzz = feeding it junk.
9. “Every surviving finding is cross-examined, and then the verdict lands: verified, refuted, or needs evidence. “The sync is flaky” is an opinion. “Client B’s digest diverges at offset 4821” is evidence.”
   Findings from all stops drop into a tray and pass the amber skeptic [cross-examined]. Out of it three verdict stamps come up one by one: [verified], [refuted], [needs evidence]. Then two sentences under the tape: [“The sync is flaky” is an opinion], crossed out, and [“Client B’s digest diverges at offset 4821”] with a pin on the tape and the marked spot in the log.
10. “A passive reviewer could only have read the story. The critic ran it, bent it, broke it on purpose, and demanded the recording account for every changed line.”
   Last frame: the claim card pinned to the tape, scarred with six marks, one per attack, with a sleeping reviewer token faint on the side. The reviewer holds only the diff, the critic holds the tape and a broken copy. Over the card, [every changed line] is lit, one after another.

## 4. The Budget and the Loud Stop

The loop ring on the left and, large on the right, a ledger of ten attempt pips laid out in rounds of three, with a judge's gate after each round. Pips burn as refutations land, the judge's gate opens or shuts, and a tenth failure splits the task. A final stop freezes the ring and flips a status panel.

0. “Zoom out and the whole thing is one loop: take the top task, build, submit the claim and the evidence, face the critic, get a verdict. A refuted task loops back with the critic’s report as fresh context.”
   A big ring shows five stops: [take the top task], [build], [the claim and the evidence], [critic], [verdict]. A token laps once around. At the verdict stop a refuted card [loops back] along a return arrow with a report page [the critic's report as fresh context].
1. “But rework is not an open tab. The work queue meters it in rounds of three — each refutation burns one attempt, and when a round ends without a verified verdict, the loop does not simply spend another.”
   The ring slides left and shrinks. On the right a ledger of ten pips: rows of three, three, three, one. [meters it] the first three pips burn red one by one [each refutation burns one attempt]. A gate bar appears after the first row [when a round ends without a verified verdict].
2. “Instead it calls in a third critic: the progress judge. Not the builder, not the critic that refuted — fresh eyes that read the successive verdicts, oldest first, and rule on exactly one question.”
   A violet judge token sits at the first gate. [Not the builder, not the critic that refuted] two greyed tokens are crossed away beside it. [read the successive verdicts, oldest first] three report pages stack up with the oldest on top, and a single question appears: [exactly one question].
3. “Is the rework converging? Findings closed or narrowed by a general invariant, new failures that go deeper, and no regression: that is progress. Renamed findings and repeated counterexamples: that is a death spiral.”
   The judge's scale splits into two sides. Left, [converging]: findings closed or narrowed by a general invariant, and new failures that go deeper: they sink the green pan. Right, [a death spiral]: renamed findings and repeated counterexamples: they sink the red pan. The judge holds a gavel and nothing else.
4. “Only a progressing ruling buys the next round of three. The gate opens, the builder gets attempts four, five, and six — and at six the judge sits again. The check fires after attempts three, six, and nine.”
   The gate under attempt 3 turns green [only a progressing ruling] and opens; pips 4, 5, 6 appear and burn [attempts four, five and six]. At pip 6 the violet judge sits again. Three small flags mark the ledger at pips 3, 6 and 9: [after attempts three, six, and nine].
5. “Any other ruling is a halt, on the spot. And ten attempts is the ceiling for one task shape. A tenth failure splits the task.”
   A different ruling slams the gate shut with a red bar across it [any other ruling is a halt, on the spot]. Then the ledger's last row lights: pip 10 alone at the end, with a ceiling line over it [ten attempts is the ceiling for one task shape]. When it burns [a tenth failure] it splits into smaller pieces: the task card breaks into child cards.
6. “If the split fails too, or cannot be proven complete, the loop stops. Uncertain means stop.”
   The child cards line up in a row, each small. Two paths lead from the row to one red door: [if the split fails too] one path, [or cannot be proven complete] the other. [the loop stops] the door slams. [Uncertain means stop] a stop sign over it.
7. “Every one of those stops lands in the same place. The loop flips the project status to invalid loop, writes down exactly why, commits — and the ring freezes.”
   The camera moves to the right: a status panel, "project: building". [Every one of those stops] the red door arrows land on it. [Flips the project status to invalid loop] the word flips to "invalid loop" in red. [Writes down exactly why] a reason line appears. [Commits] a commit tick. [The ring freezes] the ring on the left stops and goes pale.
8. “That state is a loud stop for a human. The loop must not resume itself, and it must never route around the stop — routing around it would itself refute the loop.”
   A human token stands beside the frozen ring with a big loud lamp [a loud stop for a human]. A looped arrow from the status panel back to the ring is crossed out [must not resume itself]. A dashed bypass around the stop is crossed out [never route around the stop] with "= a refutation of the loop".
9. “Rounds of three, a judge between rounds, a cap of ten. A loop that can say I am stuck, out loud, in writing, is a loop you can leave running — the alternative is an agent quietly lowering the bar until everything passes.”
   The ledger shows [rounds of three] with pips in rows, then the violet gate lights [a judge between rounds], then the ceiling line lights over pip ten [a cap of ten]. [A loop that can say I am stuck] the words "I am stuck" are written into the log beside the frozen red panel. [Quietly lowering the bar] a bar being lowered is struck out. Last frame: ledger, gate, ceiling and frozen panel in one picture.

## 5. Why the Critic Beats a Reviewer

Two big columns on the stage, a reviewer on the left holding only a diff, and the critic on the right holding the session itself. The right-hand column fills with what the critic can reach, step by step, and ends as the full loop traced in one image.

0. “There is an obvious cheaper design: just ask a second model to review the code. So put the two side by side and watch what each one can actually do.”
   A big split screen: a dim token labelled "second model" on the left, the red critic on the right. The question [just ask a second model to review the code] sits across the top as the cheap design. [Put the two side by side] a dividing line draws down the middle.
1. “A reviewer reads the diff. But a diff is a story the author tells about the change — and reading a story, however carefully, you can only agree or disagree with it.”
   Left column: the diff page held up by the reviewer [A reviewer reads the diff]. A speech bubble over the page: [a story the author tells]. Beside it two small buttons, "agree" and "disagree", and nothing else [you can only agree or disagree].
2. “The reviewer cannot see the run. It cannot see the hunk the evidence never exercised, the test feeding on its own golden values, or the stream server left warm from development. None of that is in the text.”
   Three dark boxes sit just beyond the diff's edge on the left, out of the reviewer's reach: [the hunk the evidence never exercised], [the test feeding on its own golden values], [the stream server left warm from development]. A gloss under the second: golden value = expected answer, computed by the code under test. [None of that is in the text] a wall labelled "text" cuts them off.
3. “The critic starts from the other end: it holds the session itself. The claim cites a Replay QA run. If Replay is down, the claim says Replay N A, and no local recording is swapped in.”
   Right column: the critic holds the whole recording tape [holds the session itself], with the pinned claim card. [The claim cites a Replay QA run] a replay label sits on it. Then, in a corner [If Replay is down], the tape greys, a plain note appears "Replay: N/A", and a crossed-out local recording icon beside it [no local recording is swapped in].
4. “The critic does the same thing programmatically, interrogating that recording through the Replay tools — exceptions, network, console, any moment after the fact — alongside the deterministic event logs and digests on the stream side.”
   Four tool-icons slide out of the tape on the right, each pointing at the same pinned tick [interrogating that recording through the Replay tools]: [exceptions], [network], [console], [any moment after the fact]. A second row beneath the tape: [the deterministic event logs and digests on the stream side].
5. “Then one lead critic runs the attacks in turn: falsify, audit every changed hunk, hunt mocks, sabotage a scratch copy, run the task's own attacks, and fuzz.”
   The critic walks six numbered stops in a line along the foot of the right column, one at a time, in one worktree: [falsify], [audit every changed hunk], [hunt mocks], [sabotage a scratch copy], [the task's own attacks], [fuzz].
6. “And because a refutation is also a claim, every finding is cross-examined by yet another skeptic before the verdict. Nothing in this loop — not even the criticism — gets taken on faith.”
   The amber skeptic steps in at the end of the right column. A magenta finding card gets passed under its magnifier [a refutation is also a claim] and is [cross-examined by yet another skeptic]. A big "nothing taken on faith" lamp over the whole column [not even the criticism].
7. “That is the whole argument. A passive reviewer grades the story. An adversarial critic interrogates the recorded run and breaks a copy on purpose — and only one of those catches the defect the diff never mentions.”
   Both columns rest side by side. Left: the reviewer holds a page and [grades the story], big caption "grades the story". Right: the critic holds the tape in one hand and a broken scratch copy in the other and [breaks a copy on purpose], caption "interrogates the run, breaks a copy". A hidden defect in the middle of the diff page lights up on the right only.
8. “So here is the loop: a claim tethered to evidence, a workshop that records it, six attacks, a budget for the rework, and only the critic can say verified.”
   The two columns merge into the loop in one line from left to right: [a claim tethered to evidence] the claim card tied to the tape; [a workshop that records it] the folder with scratch faded and evidence solid; [six attacks] the six numbered stops; [a budget for the rework] the ledger of ten pips; [only the critic can say verified] the stamp.
9. “Believe a bug report for free. Make it works pay its way — with a session your team can open, watch, and interrogate. That is the electric forest loop, and it is why an adversary catches what a reader cannot.”
   Last frame: the pinned claim card on its tape, stamped verified, with the loud words [Believe a bug report for free] on the left with a light card, and [make it works pay its way] on the right with the heavy card. A hand reaches in to open the tape: [a session your team can open, watch, and interrogate].
