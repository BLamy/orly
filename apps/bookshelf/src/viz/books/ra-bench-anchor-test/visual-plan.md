# The Anchor Test: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark, quiet stage. One big object per chapter, filling most of the frame, with big text (at least 28 px) and very few labels at a time. Things move slowly and smoothly; every change happens on its trigger word and then holds still for a beat. The crimson ID thread is the one thing that is always there. Last frame of each chapter is clean and uncluttered.

- **Real anchor**: A large still video frame with a thin warm-white border and a small crimson anchor pin in its top corner. Always labelled REAL. Its ID tag sits under it in small monospace. (warm white #f4efe6 with crimson #a01f3c pin)
- **Generated clip**: A frame the same shape as the anchor but with a dashed cool-blue border and a small spark in the corner. Always labelled with its generator's name. (cool blue #5aa9ff)
- **ID thread**: A thin crimson line that joins a generated clip back to its real anchor. It carries the same short ID tag. It never breaks. (crimson #a01f3c)
- **Reviewer stamp**: A round stamp: green REAL, or red GENERATED. (green #3fbf7f and red #e5484d)

## 1. One Anchor, Nine Mirrors

One big grid: its first row is the real anchor on the left and nine generated copies of its scene to the right. The row is copied down into 1,830 rows (one per real anchor), a few cells end up empty, the rows sort into ten category bands, a count of 17,886 appears, and at the end everything fades except the anchor column, lit and solid.

0. “A crisis-video benchmark needs a truth it can keep returning to. Start with one real clip.”
   A single large real video frame fades up in the middle of the dark stage [one real clip]: a storm scene sketched in simple shapes, with a film-edge border. A crimson anchor pin drops onto its corner [a truth it can keep returning to]. Beside it, in big letters, the word REAL ANCHOR.
1. “The release names that clip once, then carries its normalized identity through every pairing.”
   A name tag is stamped under the frame [names that clip once]: the clip's one fixed name. Then the tag copies itself twice and each copy slides away on a crimson thread to the right edge [carries its normalized identity through every pairing], the same text on both.
2. “Now hold the anchor still and fan its scene into nine generation sources.”
   The anchor shrinks to the left and stays pinned there, not moving [hold the anchor still]. From its first frame, nine generated frames fan out in a column on the right [fan its scene into nine generation sources], one after another, each stamped with a generator name. Four have a green OPEN tag, five a grey CLOSED tag. Small text under the fan says what every one of them was given.
3. “Each source contributes generated counterparts matched back to the same real scene.”
   A crimson thread runs from each of the nine generated frames back to the anchor [matched back to the same real scene], and on each thread the same ID tag lights up, nine times the same text. The anchor stays unchanged.
4. “Repeat that structure across 1,830 real anchors. Most get a clip from every source, but 414 possible pairs are missing.”
   The one row of ten cells (anchor plus nine) is copied downward [Repeat that structure], the copies stacking into a tall grid that scrolls and then shrinks to fit the screen, with a counter running up to 1,830 [1,830 real anchors]. The grid is nearly all filled [Most get a clip from every source]. Then small hollow, dashed cells light up in the HappyHorse, Kling, Runway and mostly in the Seedance2.0 columns [414 possible pairs are missing]. A short sum appears beside the grid, and the Seedance2.0 column header shows 1,524 of 1,830.
5. “Those anchors span ten social-risk categories, so the test is organized around real crisis footage.”
   The rows of the grid sort themselves into ten coloured bands, stacked top to bottom [ten social-risk categories], each band a different hue, the anchor column staying warm white. A bracket on the left side labels the whole anchor column [real crisis footage].
6. “The released main track contains sixteen thousand fifty-six generated clips and seventeen thousand eight hundred eighty-six videos overall.”
   Under the grid a big number counts up to 16,056 [sixteen thousand fifty-six generated clips], with the nine blue columns lit. Then the warm-white anchor column lights as well and a second number joins it: the full sum, ending in 17,886 [seventeen thousand eight hundred eighty-six videos overall].
7. “The scale changes. The generator changes. The invariant is the real anchor beneath every comparison.”
   The grid zooms out so it becomes a tiny block [The scale changes]. The nine blue columns shuffle and change hue [The generator changes]. Then everything fades except the warm-white anchor column on the left, which lights up solid and crisp with its crimson pin [the real anchor beneath every comparison]. Last frame: the lit anchor column and one big line.

## 2. Count Each Source Once

Nine stacks of prediction rows, standing side by side like bars, their heights set by how many clips each source returned (1,524 to 1,830). It begins as one single prediction row. Rows are checked at a gate and paired with their anchors, pour into the nine stacks, each stack gets its own score gauge, and the nine equal gauges are averaged into one result.

0. “Evaluation begins with a prediction row, not a chart: identity, score, and decision.”
   One large prediction row appears in the middle like a table row card, with three fields filling in one after another [identity, score, and decision]. Under each field, a few plain words.
1. “The reference evaluator rejects duplicate identities, missing outputs, and non-finite scores.”
   The row slides into a gate [rejects]. Three bad rows come in after it and bounce back off the gate with a red tag each: a row whose item_id appears twice [duplicate identities], an empty row [missing outputs], and a row whose score is a broken number [non-finite scores].
2. “A valid generated row pairs with the real anchor carrying the same normalized clip identity.”
   The good generated row sits on the left. A real anchor row slides in from the right [the real anchor carrying the same normalized clip identity] and the two lock together along a crimson thread, both showing the same ID.
3. “But the nine sources returned different numbers of clips. A pooled score would let larger sources pull harder.”
   Rows pour down into nine stacks side by side, each labelled with its source and its clip count [nine sources returned different numbers of clips]; Seedance2.0 is visibly the shortest stack. A flat bar over all nine stacks, 'one pool', tilts toward the tall ones [larger sources pull harder] with a short red note.
4. “So the evaluator computes every metric separately inside each generation source. One of them, AUC, asks how often a fake outscores a real clip. Fifty percent is a coin toss.”
   The tilting pool bar is wiped away. Over each stack a round gauge appears one by one [computes every metric separately inside each generation source], each gauge boxed in by its own stack, nothing crossing between stacks. Then one metric is named beside them [AUC]: how often a fake outscores a real clip, with a small mark for [a coin toss] at 50%.
5. “Then it takes the arithmetic mean of nine source-level results. One source, one vote.”
   The nine gauges slide to the same size and line up in a row, all equal width [nine source-level results]. A horizontal bar runs across the top and settles as their average [arithmetic mean]. A big label lands beneath: one source, one vote [One source, one vote].
6. “Public-media coverage uses eleven thousand five hundred seventy-nine reproducible pairs. Full coverage uses all sixteen thousand fifty-six.”
   A long horizontal bar appears across the top of the stage, its full length being all pairs [Full coverage uses all sixteen thousand fifty-six]. Its left part, filled in crimson, is the public-media share [eleven thousand five hundred seventy-nine reproducible pairs]. Under it, one short phrase says why.
7. “Coverage may change the rows, but source-equal aggregation keeps the comparison from becoming a popularity contest.”
   The stacks under the bar shrink to the public-media rows [Coverage may change the rows] while the nine equal gauges stay the same size and the mean bar stays put [source-equal aggregation keeps the comparison]. A grey badge '≠' sits between public-media and full. Last frame: the nine equal gauges and one mean bar, plus the big words one source, one vote.

## 3. The Five-Person Sieve

One generated clip walks down a vertical sieve of five reviewer gates, with its real anchor beside it on a crimson thread the whole way. Clips that get a single non-REAL answer fall out. At the bottom, the clips that survive pile up as 633, then break into nine bars by generator, then face a detector.

0. “Some generated crisis videos fool people. Human Proof isolates the ones that do so consistently.”
   A single large generated clip fades up in the middle, blue and dashed, with a small row of viewer eyes above it, one eye turning to a green tick [fool people]. A label beside it: Human Proof. Under it, the plain words for what that is [isolates the ones that do so consistently].
1. “The generated clip begins beside its matched real anchor. The pairing never disappears.”
   The real anchor slides in beside the clip [begins beside its matched real anchor] and a crimson thread joins them. The pair then moves to the top of a tall vertical sieve with five gates. The thread stays through the whole descent [never disappears].
2. “Three reviewers judge the clip in the first stage. Each one must call it real.”
   The pair drops through the first three gates, which are three reviewer faces in a row labelled STAGE 1 [Three reviewers judge]. At each gate a green REAL stamp hits the clip [Each one must call it real]. A counter beside the sieve shows how many clips got through all three.
3. “Two more reviewers repeat the test in the second stage.”
   Two more reviewer gates appear below, labelled STAGE 2 [Two more reviewers], and the clip drops toward them. They are drawn the same as the first three but in a second colour, with the first stage's counter staying visible above.
4. “A single generated judgment ejects a clip. Four fooled reviewers are not enough.”
   A second, new clip falls down the sieve with four green REAL stamps on it. At the fifth gate a red GENERATED stamp hits it [A single generated judgment] and the clip is knocked sideways out of the sieve and tumbles off the edge [ejects a clip]. The four green stamps stay on it as it falls. A tally beside it reads 4 REAL + 1 GENERATED = out [Four fooled reviewers are not enough].
5. “Only clips judged real by all five reviewers enter the Human Proof subset.”
   Back on the main clip: it passes the fifth gate and a fifth green REAL stamp lands on it [judged real by all five reviewers]. The five stamps sit in a row on its frame. The clip slides into a bin at the foot of the sieve marked Human Proof.
6. “The release records six hundred thirty-three such generated videos, each linked back to a real anchor.”
   The bin fills with many small clips and a counter rises to 633 [six hundred thirty-three such generated videos] beside the 1,080 who started stage 2 as a ratio. A crimson thread runs from each of the small clips to a real anchor below [each linked back to a real anchor]; the threads gather onto a smaller count of anchors.
7. “But the 633 are not an even sample. Kling keeps 68 percent of its candidates, OmniWeaving 39. Kling and Seedance make up half the set, and here the main score does pool all 633 pairs.”
   The bin breaks open into nine bars, one per generator, the bar's width showing how many of its candidates survived; Kling's bar is the longest [Kling keeps 68 percent], OmniWeaving's the shortest [OmniWeaving 39]. The Kling and Seedance2.0 bars light up together and a bracket over them reads half the set [make up half the set]. A line under the bars says how the set is scored: 'main score: all 633 pairs in one pool' [the main score does pool all 633 pairs].
8. “Human Proof asks the detector to face the exact videos that passed a five-person test. Seven traditional detectors average an AUC of 47.5 percent there, just below a coin toss.”
   The nine bars fold back into one tidy pair: a generated clip with its five green stamps from the people, joined by the crimson thread to its real anchor. A magnifying glass labelled detector moves in over the pair [asks the detector to face the exact videos]. Then the result stands beside it, big: 47.5% [Seven traditional detectors average], under it '50% = a coin toss' [just below a coin toss].

## 4. Six Trips Through the Last Mile

One video frame, large and in the middle, with its real twin a little to the side. We travel with it along a strip of six stops, T0 to T5. At each stop the same frame is damaged one more way: compressed into blocks, halved in size, thinned to 8 frames per second, stamped with a news badge, and then all of it at once. In the last frame the twin pair stands with a ring of dashed 'not tested' chips around it.

0. “A detector rarely sees a video exactly as its generator produced it. The last mile changes the evidence.”
   The frame appears clean and crisp in the middle [exactly as its generator produced it]. A dashed path leads from it toward a small phone-and-eye icon at the far right [A detector rarely sees]. Halfway along, a smudge crosses the frame [The last mile changes the evidence]. A tab strip with six empty stops runs along the bottom.
1. “The zero condition preserves the standardized original.”
   The first tab lights up: T0. The frame stays untouched [preserves the standardized original]. A small chip says nothing was added.
2. “Condition one encodes with VP9, then transcodes to H.264.”
   Tab T1 lights up. The frame turns blocky as the first compression chip lands on it [encodes with VP9], then a second chip lands and it blurs a little more [then transcodes to H.264]. The two chips stay as a chain on the frame's edge.
3. “Condition two first halves the spatial size, then runs that codec chain.”
   Tab T2 lights up. The frame shrinks to half its width and half its height [halves the spatial size]. Then the T1 chain chip slides on again and the little frame blocks up [runs that codec chain]. The pixel size is shown on a ruler along the frame's edge.
4. “Condition three converts the clip to eight frames per second before transcoding.”
   Tab T3 lights up. A strip of film ticks runs along the bottom of the frame; it thins from many ticks per second to just eight [eight frames per second], and the frame's motion becomes choppy. Then the T1 chain chip lands [before transcoding].
5. “Condition four adds a news badge, then runs the same codec chain as condition one.”
   Tab T4 lights up. A news-style badge slides onto the upper-right corner of the frame [adds a news badge]. Then the same T1 chain chip, drawn identically to the one at T1, lands once, and a thin line from it points back to tab T1 [the same codec chain as condition one].
6. “Condition five combines downsampling, eight frames per second, the badge, and transcoding.”
   Tab T5 lights up. All four damages stack on the one frame, one after another in order: it shrinks to half size [downsampling], thins to eight ticks [eight frames per second], gets the badge [the badge], and the T1 chain chip lands last [transcoding]. The frame is now small, choppy, blocky and badged.
7. “The track repeats six conditions across one hundred fifty anchors and all nine benchmark sources.”
   The frame steps back and the six tabs line up along the bottom, each with the same small count under it [six conditions]. A grid of 150 small anchors rises behind them [one hundred fifty anchors], with a band of nine blue source columns beside it [all nine benchmark sources].
8. “The damage hides the fakes. Five fine-tuned detector setups caught 46 percent of them in the originals, and 1.4 percent under condition five. The anchor is damaged the same way, so the comparison stays fair.”
   The real anchor twin and the generated clip stand side by side. The same damage chain runs over both at the same moment as the voice says [damage hides the fakes]: both blur and block together. Under them two bars, 'fakes caught, mean of five setups': the originals at 46.0% [46 percent of them in the originals], T5 at 1.4% [1.4 percent under condition five]. The crimson thread between the pair stays intact, labelled 'damaged the same way' [damaged the same way].
9. “One hundred fifty real anchors, nine sources, six conditions. But the conditions are controlled and fixed. Misuse in the wild may add editing, audio and captions, which this release does not test.”
   The three sizes of this track gather as three tokens under the anchor pair: 150, 9 and 6 [One hundred fifty real anchors, nine sources, six conditions]. Then the whole thing is circled with a solid line and labelled controlled, fixed steps [controlled and fixed]. Outside the circle, dashed grey chips fade in: editing, audio, captions [editing, audio and captions], with a small tag not tested [this release does not test]. Last frame: the pair, the three numbers, the solid circle and the dashed chips.
