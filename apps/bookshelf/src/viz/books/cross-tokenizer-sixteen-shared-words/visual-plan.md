# Sixteen Shared Words: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark, calm and large. One big thing fills the stage; only a few words at a time, each at least twice the size of a footnote. Blocks and bars are big enough to read on a phone. Something is always slowly moving. Anything invented says 'made-up' or 'an example' in plain words next to it. Measured paper numbers are always white numerals; made-up numbers are drawn smaller and grey.

- **student**: the model being trained: a row of rounded blocks, always on top, with the word 'student' at its left end (blue #38bdf8)
- **teacher**: the model that judges the student: a row of rounded blocks, always below the student row (or hanging below the centre line in bar pictures), with the word 'teacher' at its left end (purple)
- **strict match**: a short solid link between one student block and one teacher block over the same text; the group glows (green)
- **skipped group**: a hatched box that holds more than one block on a side, with a dashed outline and no link (amber)
- **byte ruler**: a thin grey line with numbered ticks under the text, one tick per byte (grey)
- **paper number**: a big white numeral with a short name beside it; the same size for every measured number (white)

## 1. One Response, Two Rulers

One long ribbon of text, 'We build models.', fills the width of the stage. It starts as the typed sentence, is cut into blue student blocks and purple teacher blocks that do not line up, then both rows settle onto one byte ruler. A cursor walks along it and closes groups: green where one block faces one block, amber where one faces two. At the end the ribbon shrinks to the top and becomes one wide bar: green for the share of student tokens that get a strict match, amber for the rest.

0. “The student writes a response. Its teacher must judge that same text, even when the two models cut it into different tokens.”
   The sentence 'We build models.' types itself large across the middle [writes a response]. A blue row cuts it into four blocks 'We' '␣build' '␣models' '.'. Then a purple row below cuts the same sentence into five blocks 'We' '␣bu' 'ild' '␣models' '.' [cut it into different tokens]; the cuts visibly do not line up. Two short plain labels sit at the left of the rows.
1. “Put both tokenizations on one byte ruler. Now their boundaries describe positions in the same response.”
   Both rows stretch so each block's width is proportional to its bytes, and slide onto one thin ruler numbered 0 to 16 under them [one byte ruler]. Every block edge drops a tick onto the ruler, so the two cuts can be compared position by position [same response].
2. “First, the code checks that both rows reconstruct exactly the same bytes. Equal length alone would pair unrelated text.”
   A bright vertical scan bar sweeps left to right across both rows [checks that both rows reconstruct exactly the same bytes]; at the end a green check appears. Then the teacher's last block flips to a red '!' [equal length alone] and a red note appears: same length, different text, rejected. The '!' flips back.
3. “A boundary shared by both rows closes a group. One token on each side makes that group a strict match.”
   A cursor starts at byte 0 and stops at byte 2, where both rows have an edge [a boundary shared by both rows]. A bracket closes the 'We' group over both rows. One blue block over one purple block: a green link joins them and the group glows [strict match].
4. “Here, one student token faces two teacher tokens. They cover the same text, but this group receives no strict loss.”
   The cursor runs on to byte 8 and closes a second group. Above it the one blue block '␣build', below it two purple blocks '␣bu' and 'ild' [one student token faces two teacher tokens]. The group turns amber, hatched, with a dashed outline and no link [receives no strict loss].
5. “The next shared token lines up again. A mismatch does not prevent the remaining response from contributing.”
   The cursor goes on. At byte 15 the '␣models' group closes with one block over one block and turns green; the '.' group closes and turns green too [lines up again]. The amber group stays amber, but the three green groups glow brightly [remaining response from contributing].
6. “End markers are paired separately when both are present. Each sample starts a fresh ruler, so alignment cannot cross between responses.”
   At the right end two small 'end' chips, one on each row, slide together and a green link joins them [end markers are paired separately]. Then the whole ribbon slides up a little and a second, blank ribbon appears below it with its own ruler starting again at 0, and a thick wall between the two ribbons [starts a fresh ruler], so [alignment cannot cross between responses].
7. “In the paper's Qwen to Llama run, strict groups cover about ninety-four percent of student tokens.”
   The ribbon shrinks to a small strip at the top. Under it one wide bar fills from the left with green until it stops at 93.56 percent of the width [strict groups cover about ninety-four percent]. A big white numeral appears at its end.
8. “The vocabularies overlap much less by a simple set count. Counting dictionary entries does not tell you which tokens the student actually uses.”
   A second bar appears under the first and fills to 64.32 percent of the width in grey-purple [overlap much less by a simple set count]. Beside it a plain-words gloss, and the three counts that make it up, each tagged with its model name in small type (Qwen 151,665, Llama 128,256, shared 109,567). The two bars sit together, named: one 'what the student actually writes', one 'counting dictionary entries' [does not tell you which tokens the student actually uses].
9. “In that run, about six percent of student tokens get no strict loss. Adding a loss for them lowered the benchmark score at every setting tried. First, which next tokens do we compare?”
   The grey-purple bar slides away. The green bar stays and its empty end turns amber, with a big white numeral [about six percent of student tokens get no strict loss]. An amber tag points at it [adding a loss for them lowered the benchmark score at every setting tried]. Then the bars fade, leaving two blank slots, a blue one over a purple one, joined by a green link, each reading 'next token ?' [which next tokens do we compare].

## 2. The Student Chooses Sixteen

One wide comb of paired bars across the stage: for each candidate next word a blue bar rises from a centre line (student) and a purple bar hangs below it (teacher). It starts as the two blank slots from chapter 1 opening into two uneven combs, then the unshared columns fall away, the student's sixteen tallest light up, the teacher is read in those same columns, both rows are rescaled, and a strip of loss terms adds up beneath. It ends on the sixteen-column comb with the measured results laid over it.

0. “At a strict position, both models predict what comes next. Their vocabularies still need a shared set of entries to compare.”
   The two 'next token ?' slots from chapter 1 sit under the words 'We build …'. They open [predict what comes next] into two rows of bars: blue bars rising, purple bars hanging, but the two rows are laid out differently, so most bars have no partner above or below. A small note explains the word 'entry' [vocabularies still need a shared set of entries to compare].
1. “The implementation gathers corresponding vocabulary entries into matching columns. Each column now refers to the same candidate on both sides.”
   The four unpaired columns, two blue-only and two purple-only, drop off the bottom of the stage [gathers corresponding vocabulary entries]. The other 28 columns slide together so each blue bar sits right above its purple partner [matching columns]. Beside the comb, a real number shows how big the shared set is for Qwen and Llama [refers to the same candidate on both sides].
2. “Then the student picks its sixteen highest scoring shared entries. The teacher is evaluated on those exact same choices.”
   The student's sixteen tallest blue bars light up one after another with a bright outline and a number 1 to 16 [picks its sixteen highest scoring]; the other twelve dim. At once the purple bar below each lit column lights up too [evaluated on those exact same choices].
3. “The teacher does not pick a second list. Its scores are gathered using the indices chosen by the student.”
   A thin vertical rail slides through each lit column from the blue bar down to the purple bar [scores are gathered using the indices chosen by the student]. One dim purple bar, the teacher's own tenth favourite, sits in an unlit column with a small tag [does not pick a second list]; nothing happens to it.
4. “Both rows are normalized again over the selected entries. Each row now sums to one inside this smaller comparison.”
   The twelve unlit columns slide off the stage. The sixteen remaining columns widen to fill the stage and both rows grow taller [normalized again over the selected entries]. Each row gets a small meter that fills up to exactly 1.00 [sums to one].
5. “Reverse Kullback Leibler divergence weights the log probability differences by the student's probabilities.”
   Under every column a small amber/green bar grows out of a baseline: the gap between the blue and purple bar of that column, scaled by the blue bar's height [weights the log probability differences by the student's probabilities]. The sixteen bars pour into one strip, which ends in a single number. The formula is written large above it, with a short gloss.
6. “Before training, the paper measures how much original probability sits on these selected entries, before that normalization.”
   The comb steps back: the twelve dropped columns reappear faintly beside the sixteen, so the whole original comb is visible again. In the purple row the sixteen's share is shaded solid and the rest is hatched, with a tag 'measured before training' [how much original probability sits on these selected entries, before that normalization].
7. “Across the three studied pairs, sixteen student choices retain at least ninety-three point five four percent of teacher probability, on average.”
   The shaded row becomes three real purple stacked bars side by side, one per model pair, each filled to its measured share [across the three studied pairs]. The shortest is outlined and given the big numeral [at least ninety-three point five four percent]; its hatched remainder shows what is left out.
8. “Training with those sixteen entries preserves at least ninety-six percent of the improvement achieved by the full shared vocabulary.”
   The bars give way to three pairs of horizontal bars, one pair per model pair: a long bar for the accuracy gain with the full shared vocabulary, a nearly equal bar for the gain with sixteen entries (each bar named in plain words) [preserves at least ninety-six percent of the improvement]. Each pair ends in its ratio (Granite to Phi 5.71 ÷ 5.94 = 96.1 percent and Granite to Qwen 17.50 ÷ 17.79 = 98.4 percent are drawn as unlabeled ratio ticks on the same scale), and the smallest ratio is outlined.
9. “Sixteen is the example script's setting, not a universal optimum. The result is that a compact comparison can preserve most of the measured gain.”
   The bars slide away and a row of six dots appears for the sizes 4, 8, 16, 32, 64, 128, rising more and more slowly [not a universal optimum]. The dot at 16 is ringed with a tag [the example script's setting]. A closing caption sits under the row [a compact comparison can preserve most of the measured gain].

## 3. More Coverage, Less Learning

The amber skipped group from chapter 1, enlarged to fill the stage. It is weighed with a made-up example (probabilities multiplied, logged, the gap squared), then a dial fills it in so no gap remains. The stage then turns into one big score-against-weight plot with a dashed baseline: points land one by one, all under the line, then two more pairs join it, then the gradient arrows explain why. The last frame shows the three steps of the book as three miniatures.

0. “What if we supervise the groups that strict matching skips? The paper tests an extra loss on those mismatched spans.”
   The amber hatched group from chapter 1 grows to fill the stage: one blue block '␣build' above two purple blocks '␣bu' and 'ild', dashed outline, no link. A glowing question mark pulses over it [supervise the groups that strict matching skips].
1. “Each side assigns a probability to its observed token path. For several tokens, those probabilities multiply along the path.”
   Each block shows a probability on it. The two teacher blocks are joined by a × sign and the product appears under them [those probabilities multiply along the path]. Beside the single student block the same word 'path' is drawn as one step.
2. “Taking logarithms turns the products into sums. The added loss squares the difference between the two span log probabilities.”
   Each probability turns into a bar length on a log scale: the teacher's two bars lay end to end into one long bar [turns the products into sums]. The student's bar and the teacher's bar end at slightly different places; the gap between them is lit, then drawn as a small square [squares the difference].
3. “A weight controls how much this span loss contributes alongside strict supervision. Any positive weight fills every remaining structural gap.”
   A dial labelled with the Greek letter lambda appears at the right, starting at zero, and the loss is written as a sum [a weight controls how much this span loss contributes]. The dial moves off zero and the amber group fills solid, with no gap left [any positive weight fills every remaining structural gap]. A small meter beside it jumps from 'strict only' to 'all groups covered'.
4. “But filling the gaps does not guarantee a better student. The paper measures downstream accuracy while sweeping that weight.”
   The filled group shrinks to the top-left corner. In its place a big empty plot opens: the weight along the bottom, accuracy up the side. A big question mark over the plot says 'better?' while the dial sweeps slowly from left to right along the bottom [measures downstream accuracy while sweeping that weight].
5. “For Qwen to Llama, the full average starts at thirty-two point eight six percent with no added span loss.”
   A first dot lands at weight 0 and a dashed horizontal baseline runs from it across the plot [starts at thirty-two point eight six percent with no added span loss]. The big numeral sits on the dot. A gloss under it says what 'full average' is.
6. “Every tested positive weight finishes below that baseline. At a weight of one and a half, the score is thirty-one point eight four percent.”
   Six more dots land one by one along the weight axis, each under the dashed line, and a line links them [every tested positive weight finishes below that baseline]. The last dot, at weight 1.5, gets the big numeral, and a short bracket between it and the baseline shows the drop [thirty-one point eight four percent].
7. “Across all three model pairs, all eighteen positive weight settings lower the full average. That finding applies to this span loss and these experiments.”
   The plot splits into three small stacked plots, one per model pair. Each has its own dashed baseline and six dots under it [all three model pairs]. A counter ticks up to 18 as each dot lands [all eighteen]. A plain caveat sits at the bottom [applies to this span loss and these experiments].
8. “Gradient measurements suggest a reason: the span signal agrees only weakly with the strict signal, sometimes against it, while its relative size grows during training.”
   The plots dim. Two big arrows from one point fill the stage: a green strict arrow pointing up, and an amber span arrow [the span signal] that at step 0 points almost sideways and short. Over the training steps [during training] the amber arrow swings a hair past sideways and grows until it is longer than the green one. A small note says how to read the angle. A third, small reading shows the worst case.
9. “Follow the response: align matching byte spans, compare shared predictions, then judge added supervision by learning. More coverage alone is not the goal.”
   The arrows shrink away and three miniatures line up left to right with arrows between them: the ribbon of green and amber groups, the sixteen-column comb, and the dotted plot under its dashed line [align matching byte spans, compare shared predictions, then judge added supervision by learning]. One big sentence appears beneath them [more coverage alone is not the goal].
