# No Foreman Needed: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Near-black stage, warm amber light, thin lines. Calm and workshop-like: things are built, lit and dimmed, never exploded. Text is short and large, in a plain sans-serif.

- **Worker**: a small round dot with a thin ring; bright when working, dim when retired, slowly pulsing when waiting (#f2b84b)
- **Lead**: a larger dot wearing a double ring, with thin lines out to the workers it hands jobs to (#8ecbff)
- **Gap**: a dark hole with a dashed amber outline cut into a surface; it fills with light when someone builds the missing piece (#f2b84b)
- **Note**: a small cream rectangle with two ruled lines, pinned; stale notes turn rust red (#efe3c8)

## 1. The Gap Nobody Filled

One wide film strip across the stage, picture track above and sound track below, standing for the half-built program. Two dark gaps are cut into it. The strip is replayed for three teams: on the first two the gaps stay dark; on the third they fill with light until the strip glows end to end.

0. “Picture a team of AI agents told to rebuild FFmpeg, the video tool, from scratch. An agent is a chatbot that writes code and runs commands on its own.”
   Black stage. A wide film strip slides in from the left to [rebuild], drawn only in dotted outline, with a few small amber dots working along its edge as the [agents] appear.
1. “They get the working program and its manual. No internet. Afterward, hidden tests check how much of it they rebuilt.”
   A small manual card slides in beside the strip. A globe glyph appears and is crossed out on [No internet]. At the end, check marks flicker down the strip's length on [hidden tests], most of them dark.
2. “With default settings, saving a video with sound needs two encoders. An encoder packs raw picture or sound into a file: MPEG-4 for the picture, AAC for the sound.”
   Two dark gaps open in the strip. One opens in the picture track on [MPEG-4], labeled picture encoder: MPEG-4. The other opens in the sound track on [AAC], labeled sound encoder: AAC. Both labels stay until the line ends.
3. “The authors traced three teams on this task. All three spotted missing encoders, and only one built both.”
   Two ghost copies of the strip fan out behind the main one on [three teams], each with its gaps dark. A small flag flashes at a gap on each of the three strips on [spotted]. On [only one built both] the gaps on one strip glow once, then dim again.
4. “In the first team, the size is fixed and everyone keeps to their own task. One worker reports the picture encoder is missing. Nobody claims the job.”
   The first strip comes forward with equal dots on it, each staying on its own patch. One dot beside the picture gap shows a small flag. No other dot moves toward the gap on [Nobody claims] and the gap stays dark.
5. “In the second team, a lead agent hands out the jobs. That lead is called an orchestrator. A worker reports the sound encoder is missing, and the lead never assigns it.”
   The second strip comes forward. One larger double-ringed dot sits above it on [lead agent], with thin lines to the workers. A worker beside the sound gap raises a flag, but the lead's lines stay on other dots and never turn toward the gap on [never assigns].
6. “In the third team, the worker who spotted both gaps just added two teammates. They built the two encoders side by side.”
   The third strip comes forward. The dot beside the gaps buds two new dots on [added two teammates]. Each slides into one gap, and both gaps fill with amber light together on [side by side].
7. “So in the first team, the one who saw the gap couldn't add anyone. In the second, the one who could add someone heard the report and never assigned it.”
   The two dark strips return beside the lit one. On the first, the flagging dot gets a short line ending in nothing on [couldn't add anyone]. On the second, the lead's lines run past the flag and away from the gap on [never assigned it].
8. “Here is the question to carry through this book: who should get to decide that a team needs one more worker?”
   The two dark strips fade out. The lit strip dims to a single glowing gap. The question types in large on [who should get to decide].
9. “Only the third team, called SMAT, let the worker who saw the gap act on it. That is the paper's bet. One trace is not proof, so the next chapters look at how it works and what it bought.”
   Last frame: the third strip glows end to end with three dots resting beside it; the other two strips are dark, each about a third of the stage wide with its two gaps big enough to count, still labeled fixed-size team and orchestrator team. The third strip's label changes from third team to SMAT on [called SMAT]. The words appear on [the paper's bet].

## 2. Every Member Is a Manager

One tree on a black stage, starting as a single amber dot at the center. It grows by budding dots on thin lines, dims the branches that retire, and pulses the ones that wait. By the last line it is a tree of bright, dim and pulsing dots with a few notes flashing red.

0. “SMAT, the paper's system, lets any member that finds new work recruit a teammate, without pausing its own work or waiting for someone to claim it.”
   Black stage. A single amber dot with a thin ring sits at the center on [any member]. On [recruit a teammate] a second dot buds from it along a new line. The parent dot keeps pulsing, still at work, on [without pausing]. A small unclaimed card appears beside the new dot and is never needed on [waiting for someone to claim it].
1. “A recruit starts with a handoff note that describes the job. The recruiter chooses whether it starts fresh or inherits a copy of its private context, its working history.”
   A small note card travels down the new line on [handoff note]. Then two versions of the new dot appear side by side: one empty on [starts fresh], one with a faint copy of the parent's glow, labeled private context, on [inherits a copy].
2. “The new member gets the same powers as the one who recruited it. It can recruit others too, and it keeps going even after its recruiter leaves.”
   The new dot gets the same ring as its parent on [same powers]. It buds a dot of its own on [recruit others too]. The parent dot goes dark on [leaves] but the line to it stays and the tree holds together.
3. “Every new member adds one more mind to do the work and one more to help organize it. So the team's ability to organize grows with its size.”
   The tree swells to a handful of ringed dots. On [one more mind] each new dot lights a second small inner ring, one for work and one for organizing, and on [help organize it] a small flag pops over a distant branch.
4. “Teams also need to shrink. A member whose part is done can retire. It leaves for good and drops the jobs it had marked as its own, but its finished work stays.”
   One dot slides to the edge and dims on [retire]. Small tags peel off it and vanish on [drops the jobs it had marked as its own]. A solid block it built stays attached to the tree on [finished work stays].
5. “A member that is blocked or idle can wait instead. It pauses, stops spending AI calls, and keeps its memory. A teammate can wake it when the work is ready.”
   Two dots, one with a small stop mark beside it (blocked) and one with an empty task card (no work for now), pulse slowly in place with a greyed ring and a small pause mark on [wait]. A neighbor sends a spark along the line on [wake] and the dot brightens.
6. “That is the whole kit: recruit, retire, wait and wake. No fixed roles, no set team size. On these rebuild tests, the harness caps the total at a hundred members.”
   Four labels light around the tree one by one as the list is spoken, ending on [wait and wake]. A thin dotted ring closes around the whole tree on [caps the total], labeled 100. The retired dim dots sit inside the ring, counted too.
7. “Watch what that does to team size. On the Ctags program, the team grew quickly to nineteen, then shrank to five as the parts were finished.”
   The tree resets to the Ctags run, and the label Ctags: one of the five programs comes up on [Ctags program]. Dots multiply fast into a bright cluster counted up to 19 on [nineteen]. Then the cluster drains, dots dimming one by one, down to 5 bright dots on [five].
8. “On FFmpeg it was still recruiting in the second hour, adding a teammate for audio encoding at minute one hundred six.”
   The tree switches to the FFmpeg run, a larger cluster. At [minute one hundred six] one dot buds a new dot carrying a small sound-wave glyph on [audio encoding].
9. “But as a team grows, notes that only pile up become a cost. Old ones bury new ones, and teammates repeat work or collide.”
   Last frame: the tree freezes mid-change with bright, dim and pulsing dots. Small note cards on several dots flash rust red on [old ones bury new ones], and the words appear beside them.

## 3. Notes That Stay True

One large corkboard fills the stage, pinned with cream note cards. Cards are posted and searched; some go rust red as they go stale; then they are edited in place, the ink rewriting itself, until the board is clean.

0. “To keep track, the team keeps a shared board of short notes. Anyone can post one, and anyone can search it.”
   A dark corkboard fills the stage. A cream note card pins itself on [post]. A search glow sweeps the board on [search] and a few cards light up.
1. “Members post notes to claim a job, record a deal between teammates, or share a finding. A claim says: audio is mine, don't duplicate it.”
   Three cards pin in turn: one on [claim a job] reads audio: mine; one on [record a deal], one on [share a finding]. The words on the first card are made up for the example; the tag says an example, in 20 px type, bright, from the moment the first card pins until the line ends.
2. “But claims go stale. The moment a worker's duties shift or finish, its note is out of date, and readers who trust it can be misled.”
   The claim cards turn rust red one by one on [go stale]. A reader dot approaches a red card, and on [can be misled] it turns toward the wrong branch and stops at a red X labeled dead end: trusted a stale claim.
3. “In the fixed-size team, old claims stayed searchable. Across all five programs, members found an outdated claim four hundred eighty-four times.”
   Red cards pile up on the board and stay lit in the search glow on [stayed searchable]. A counter above the board runs up to 484 on [four hundred eighty-four].
4. “In SMAT, anyone can edit a note in place or delete it. A worker who narrows its job rewrites the claim. One who moves on withdraws it.”
   A red card's ink rewrites itself in place to a shorter line on [rewrites the claim] and turns cream. Another card lifts off and dissolves on [withdraws].
5. “With that, members never retrieved an outdated claim, and they edited only about two to seven percent of the notes.”
   The board is now clean cream. The counter above it reads 0 on [never retrieved]. A thin bar shows a small sliver of cards marked as edited on [two to seven percent].
6. “They also explored letting each worker edit its own past messages. That can't stop teammates reading the stale note, and it can make the model reprocess its earlier turns, which costs more.”
   A single worker dot is shown with a strip of its own past messages beside it, drawn as five grey bars each labeled kept from before; a line of text in the strip is crossed out on [edit its own past messages]. Next to it the stale note is still glowing on the board, and a teammate dot reads it anyway on [stale note]. On [reprocess its earlier turns] the bars after the edited one flicker, redraw and change their label to redone after the edit, and the cost meter fills on [costs more].
7. “So the fix goes on the board instead. Every later search returns the latest version, so one correction reaches every later reader.”
   A corrected card on the board glows bright on [latest version]. Three reader dots in a row each pull a copy of the corrected card from the board on [every later reader].
8. “Now see what each part buys, on FFmpeg alone. A fixed-size team that more than tripled its spending passed only about two more of every hundred hidden tests.”
   The board shrinks to a corner. The chart axes come up on [what each part buys]. A flat line chart for FFmpeg fills the stage: the fixed-size team's line starts drawing on [fixed-size team] and is complete, with its labels $132 and $428, by [more than tripled]; the cost axis stretches to three times its start and the spending ×3 bracket draws on [more than tripled]; a small label reads +2 points (per hundred tests), with its end value 25.0%, on [two more].
9. “Let workers recruit, with no board fixes, and a similar tripling of spending bought about ten more points. Add the board fixes, and three to four points more on top, at comparable cost.”
   A second line joins the chart and climbs steeply on [recruit]; its labels $118 and $388 and the ×3 bracket appear on [tripling], with +10 points and 47.4% on [ten more]. Beside it a third line, a little above it, appears on [Add the board fixes] with 51.1% and $346, and the small gap between the two lines is labeled +3 to +4 more on [three to four points more]. Last frame: three lines, flat, steep and a little steeper, with the words on screen.

## 4. What It Bought

The tree from chapter 2 returns and swells until it fills the stage, from one dot to a crowd with many dimmed retired ones. A thin score column beside it compares SMAT with a fixed team, then the tree is shown beside the puzzle program it built.

0. “Team size doesn't explain it. On five programs, SMAT averaged about half the members of the biggest fixed-size team, and still beat it on every one.”
   The tree appears at modest size, labeled SMAT, beside a much larger tree labeled fixed-size team, which is all bright dots. Five program names line up; a check mark lands on each of the five on [every one], each with SMAT's bar higher.
1. “On average it passed nine percentage points more of the hidden tests, for forty-three percent less money.”
   The two score columns settle: SMAT's column stands taller than the fixed team's by a labeled gap of 9 points on [nine percentage points], while the SMAT cost bar starts shrinking the moment [forty-three] is said and is at its short length, labeled 43% less money, by the end of [percent less money].
2. “Then a harder test, with room for a bigger team: an SMT solver, short for satisfiability modulo theories. It decides whether logic conditions can all hold at once.”
   The columns dissolve. SMT solver, then satisfiability modulo theories beneath it, come up on [satisfiability modulo theories]. Three simple made-up conditions are written as cards: x is bigger than 3, x is smaller than 9, x is even. From [It decides] on, the stage keeps moving: the unknown x tries a value every second or so, each shown beside the cards for one beat with the card it fails marked red (x = 2 fails x > 3, x = 3 fails x > 3, x = 5 fails x even), so the viewer watches the deciding happen. On [all hold at once] x = 4 lights all three green, held for two seconds; then a fourth card, x is smaller than 2, joins, and only it and x is bigger than 3 turn red because they conflict. The cards are tagged as an example, never a real input.
3. “It started with one agent and an empty repository. In eighteen minutes, the team reached a hundred forty-seven active agents.”
   The knot fades to one amber dot on an empty frame on [empty repository]. The tree explodes outward from it and fills the stage, a counter running up to 147 on [a hundred forty-seven].
4. “An hour in, many members had retired. Their pull requests still made up forty-seven percent of the final solver's lines, counting comments and blank lines.”
   Many of the tree's dots dim on [retired]. A small note comes up on [pull requests]: pull request: a finished change to the code. The solid blocks they built stay lit and fill a block bar beside the tree to 47% on [forty-seven percent]. The caption under the bar stays up on [counting comments and blank lines].
5. “The authors couldn't match the contest's hardware or time limits. On their own machine, with the same inputs, SMAT's solver scored higher than the winners' on all five tracks, the contest's categories.”
   Five small score bars line up beside the tree, one per track, each pair labeled local run. On [their own machine] both bars in each pair are drawn inside one frame labeled the authors' machine. SMAT's bar is taller in all five pairs on [all five tracks], and the five track names (Single Query, Unsat Core, Model Validation, Parallel, Incremental) are written under the pairs on [tracks]. A small note names what is scored: track score: weighted sum over divisions.
6. “Against the winners' published scores, SMAT led on every track but one, Incremental. There the contest allowed twelve hundred seconds a script. The authors' machine allowed ten seconds.”
   On [published scores] the frame labeled authors' machine, not the contest's, the local run bars and the 5 of 5 note all go, so the old heading cannot sit over the new numbers. What stays are the five track names and the five columns: a ring for the published winner with its score written beside it, and SMAT's own score above its dot (ten numbers in all). Only the Incremental ring and its column turn red on [but one], with SMAT's number below the ring's. The two clocks come up together under the Incremental column only, away from every score: one clock reading contest 1,200 s on [twelve hundred seconds] and one reading authors' machine 10 s on [ten seconds].
7. “The authors also say how well members organize depends on what the model already learned. When to recruit and when to just finish is still open.”
   The bars fade. The tree remains. A note comes up beside it on [the model]: the model: the AI each member runs on. One dot hesitates between budding a new dot and building a block on [recruit] and [just finish], each choice shown as a faint ghost.
8. “On FFmpeg, the worker who saw the gap hired two teammates for picture and sound. In these tests, SMAT beat fixed-size and orchestrator teams. The paper's bet: whoever sees the gap decides; anyone fixes the board.”
   Back to the first picture on the left half: the two dark gaps in the video file, the strip labeled SMAT. On [the worker who saw the gap] the worker beside them lights up. On [hired two teammates] two more arrive, and on [picture and sound] both gaps close and the film strip and the sound wave run together, whole. On [orchestrator teams] a small panel comes up on the right with two columns drawn to scale from Table 9's averages: orchestrator team, 24 h: 55.84 and SMAT, 75 min: 67.78, a bracket between their tops reading SMAT leads orchestrator team by 11.94 points, and under it at 44.1% lower total cost. A rust-red note card beside the strip turns cream on [fixes the board]. The title The bet: whoever sees the gap decides appears on [whoever sees the gap decides]. Complete on the last word, a small paper: arXiv 2612.34628 sits at the bottom; everything stays through two seconds of quiet.
