# Notes Between Tokens: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Near-black stage, quiet and paper-like, lit from the card itself. One object at a time, moving slowly. Amber always means a note, ivory always means the token, blue-grey always means the untouched copy. Numbers are large and sit still.

- **Token card**: A tall, softly lit ivory card with one word in large type. It is the one big object on stage in every chapter. (#ece6d8)
- **Loop ring**: A thin teal ring around the card with eight small ticks. Each turn through the shared block lights one tick. (#3fc7bd)
- **Note**: A warm amber slip of paper that glows and trails a thread when it moves. It is the finished thinking of one token. (#f2a93b)
- **Clean copy**: A second card of the same size, pale blue-grey, standing beside or behind the first. Nothing is ever written on it. (#8fb4d9)
- **Note copy**: The second card of the pair: the same size, ivory warmed with amber, carrying the amber note. Labeled 'note copy' wherever it appears next to the clean copy. Never called 'stream 2'. (#f0d9a8)
- **Probe dial**: A half-circle gauge with a needle and a label, reading 0 to 100. It says how much of the token or the note can be read back. (#e8e8e8)

## 1. Thinking That Gets Thrown Away

One large ivory card in the center of a black stage, wrapped in a teal ring of eight ticks. Words arrive on the card one at a time; the ring turns, the card glows, and the glow peels off as an amber note that crumples and fades. Then the note is pressed onto the card two ways, and the card smudges. Last frame: the smudged card with the amber note hovering beside it, and one question underneath.

0. “Picture a language model reading a sentence one piece at a time. Each piece is called a token, and it's usually a word or part of one.”
   Black stage. One large ivory card in the center carries the word 'The'. A faint tape of later word cards waits off to the right. On [token] a thin outline traces the card's edge and the word 'token' appears small beneath it.
1. “To think harder about each token without making the model bigger, some designs run the same stack of layers again and again. That's called a looped model.”
   A teal ring with eight ticks fades in around the card. On [again and again] the ring turns round once and starts a second turn. On [looped model] the label 'looped model' settles under the card.
2. “Each turn refines the token a little more. Here there are eight turns, and then the model picks the next word.”
   The ring turns; each turn lights one tick and the card brightens a step. After [eight turns] all ticks are lit and an amber core glows inside the card. On [picks the next word] the word 'capital' appears in a slot to the right of the card.
3. “Once that next word is picked, the model throws the finished thinking away. The next token starts without it.”
   The amber core peels off the card as a note. On [throws the finished thinking away] the note crumples and fades. The card slides out left and the next card enters, plain and unlit.
4. “The obvious fix is to keep that thinking as a note and hand it to the next token. Two earlier designs already do this, for models that don't loop.”
   This time the note does not fade: on [hand it to the next token] it slides along an amber thread from the old card to the new one and rests above it. Two small labels appear: 'Recycler' and 'Full-bandwidth'.
5. “One adds the note onto the token. The other multiplies the note by a filter that the token sets. Either way, the two end up squeezed into one list of numbers.”
   Reset the card. On [adds the note] the amber note sinks into the ivory card and its letters blur. Reset again. On [multiplies the note] the note presses the card flat into a featureless grey tile. On [one list of numbers] the label settles beneath the slab.
6. “The authors tried both on a small looped model, giving every model the same budget of FLOPs. FLOPs count the additions and multiplications a model does.”
   Two ghost copies of the card, each with a note attached, ride behind the main card. A budget gauge along the floor fills to the same line under all three on [same budget]. On [FLOPs] the label 'FLOPs = additions and multiplications' appears.
7. “They scored each model on loss, a measure of how surprised it is by text it hasn't seen. Lower is better.”
   A ruler slides up under the card, low end on the left marked 'better'. On [loss] the word appears over it. On [Lower is better] a grey marker labeled 'plain looped' lands on the ruler at 2.098.
8. “In this small test, both did a little worse, with more loss. Handing over the note this way hurt the model slightly. Chapter three shows why.”
   Two amber markers land on the same ruler just to the right of the grey one, on [a little worse], labeled 2.102 and 2.118, each with its gap beside it (+0.004, +0.020). The gap is small, and both sit on the wrong side of the grey marker. On [more loss] the ruler's 'better' end is highlighted. A small tag '113M model' sits on the ruler from the start of the line. On [Chapter three shows why] a tag 'why: chapter 3' appears beside the two amber markers.
9. “So here is the question to carry through this book. Can a model pass its thinking to the next token without spoiling the token it is reading?”
   Everything dims except the ivory card, faintly smudged, with the amber note hovering beside it. On [spoiling the token] the card's letters blur once more. The question stays on screen beneath.

## 2. Run It Twice

The big card shrinks into a tape of five ivory cards across the stage, each with its own teal ring. A second copy of the tape appears beneath. Amber notes slide from the top row down to the lower row, one card to the right. Last frame: one ivory card with the amber note resting against its side, and a pale blue-grey copy of the card sliding out from behind it.

0. “Passing a note forward is easy to say and awkward to train. Token five needs token four's finished thinking, which needs token three's, and so on down the line.”
   The big card shrinks into a tape of five ivory cards reading 'The', 'capital', 'of', 'France', 'is', each with a small ring. An amber thread links each card's note to the next card. On [and so on down the line] the threads light one after another, left to right, like a slow fuse.
1. “Chaining like that would force training to go one token at a time. So training takes a shortcut. It reads the whole sentence at once, usually twice.”
   The fuse stops. On [reads the whole sentence at once] all five rings spin together. On [twice] a second identical tape slides in beneath the first.
2. “In the first read there are no notes yet. Each token goes through its turns and ends up holding its own finished thinking.”
   Top tape only. On [first read] each card's ring turns in parallel, and every card ends with a small amber note glowing at its base. No threads yet.
3. “In the second read, each token gets a note, except at the start of a document. It is the finished thinking of the token just before it, with a little noise added in training.”
   Both tapes are labeled 'read 1' (top) and 'read 2' (bottom) from the moment each appears. The lower tape lights. On [each token gets a note] an amber thread runs from each top-row note down to the lower card one place to the right. On [start of a document] the first lower card stays empty: it gets no thread. On [just before it] the thread into 'France' visibly comes from 'of'. On [a little noise] the threads shimmer slightly.
4. “Because every note comes from the first read, nothing waits on anything else. All the tokens in the sentence can be handled at the same time.”
   On [nothing waits] the threads pulse together instead of in a chain, and all five lower rings spin at once. On [at the same time] a faint bracket spans the whole lower tape.
5. “The note doesn't go in raw. The token itself decides which parts of the note to let in, like a filter.”
   Zoom to one lower card and its incoming note. On [decides which parts] a row of small shutters across the note opens or closes depending on the card's word. On [filter] the label 'filter' appears over the shutters.
6. “Then the note is rescaled to match the token's size, so it can neither fade out nor drown the token.”
   The shuttered note is measured against the ivory card with a thin caliper and its glow is scaled until it matches the card, on [rescaled]. Ghosts of a too-small and a too-big note flicker out on [fade out] and [drown the token].
7. “And only three tenths of the note is mixed in. The authors tried several amounts, and call this one the best balance.”
   A dial beside the note sweeps through five settings and stops at 0.3. On [three tenths] the note shrinks to a thin amber sliver and '0.3' appears.
8. “All of that tames the note. The paper's real trick is a clean copy of the token that the note is never added to.”
   The lower tape fades; one lower card remains large: the ivory card with the amber note resting against its side, and nothing else. On [clean copy] (said at about 1:15, held for four seconds before the chapter ends) a pale blue-grey duplicate of the card slides out from behind it, with the word 'France' on it and the label 'clean copy'. On [never added to] the amber note reaches toward the blue card and stops short of it.

## 3. Two Copies of Every Token

The ivory card at center, with a half-circle dial for the token and another for the note. The note is pressed onto the card and the token dial falls. The card is pressed flat and the dial falls further. Then the card splits into a clean sheet and a second sheet that takes the note, and both dials rise. Last frame: the two sheets side by side, the left one ivory in a glass case and the right one carrying the amber note, with dials reading 82.8 and 56.4.

0. “To see why, the authors used a probe: a test that reads the token, or the note, back out of the model's insides. Its score is the share recovered.”
   The big card returns to center. A half-circle dial with a needle rises beside it on [probe]. On [back out] a thin beam passes through the card and the needle swings to show how much it can recover. Two dials, labeled 'token read-back' and 'note read-back', each reading 0 to 100 with a small 'share recovered, out of 100' under it. Both dials rest at zero until a number is spoken.
1. “Add the note straight onto the token and it gets smudged. The probe reads the token back at 58.8 percent, against 82.8 percent with a clean copy.”
   The amber note is pressed onto the ivory card and its letters blur on [smudged]. The 'token' dial settles at 58.8 on [58.8 percent]. A thin tick on the dial marks 82.8 on [82.8 percent], the level the clean-copy design will reach.
2. “Try the design that multiplies the note in, and it is worse. The token collapses toward a flat, nearly constant pattern, and the probe reads it back at 48.5 percent.”
   Reset the card. On [multiplies the note in] the note presses down and the card flattens into a featureless grey tile. On [48.5 percent] the 'token' dial drops to 48.5.
3. “The fix is two copies of the token. One is the clean copy, left untouched. The note is added only to the other. The authors call this Recurloop.”
   The ivory card splits into two sheets side by side on [two copies], both reading 'France'. On [clean copy] the left sheet turns pale blue-grey and is labeled 'clean copy'; on [untouched] a glass case closes around it. On [added only to the other] the amber note slides onto the right sheet, which is labeled 'note copy', and blends into it. On [Recurloop] the word 'Recurloop' settles under both.
4. “Two copies alone are not enough. If both get the same blend of token and note, the model can't fully separate them later, and the note reads back worse.”
   Variant: both copies receive the same amber-tinted blend (a note on both, not only on one), and on [same blend] both turn the same muddy color. On [can't fully separate] a pair of tweezers tries to pull the colors apart and only half succeeds. On [reads back worse] the 'note read-back' dial drops from 56.4 to 49.3, and both numbers stay in view.
5. “With one clean copy, the model learns a trick on its own. It subtracts the clean copy from the other one, which makes the note stand out against the token 2.2 times more.”
   Back to the clean left sheet and annotated right sheet. On [subtracts the clean copy] a ghost of the left sheet is lifted off the right sheet, leaving the amber note standing out boldly. A gauge between them reads 2.2 times on [2.2 times].
6. “With the clean copy, the note reads back at 56.4 percent, higher than in any other design they compared.”
   The 'note read-back' dial rises to 56.4 on [56.4 percent], with a thin line across the dial at 56.4. On [any other design] four small cards slide in below that line, each a design with its own note read-back: 'same blend' 49.3, 'note alone on the second copy' 45.3, 'adds the note' about 50.7, 'multiplies the note in' marked only 'lower' (the paper gives no number for it in the text). The 'token read-back' dial stays where it was.
7. “The learning signal is how much training feedback flows back through the note. A clean copy about doubles it. Yet the multiplying design had the most of all, and the worst loss.”
   From the first word the stage carries a heading, 'learning signal, two steps back', so it is never empty. Three arrows run backward along threads, drawn to scale, each beside its design and value: on [flows back] the same-blend design's arrow appears, short, 1.88%; then on [about doubles] the clean copy's arrow grows to 3.69% (just under double the first), then on [the most] the grey tile that multiplies the note in gets the longest arrow, 4.80%. On [worst loss] a marker lands at the bad end of the loss ruler under that tile.
8. “What matters is how they go in. Keep token and note apart at the start, and the model can tell them apart later.”
   The two sheets, clean copy and note copy, stay apart and never overlap. On [apart at the start] the note sits on its own copy while the clean copy keeps a thin glass case. On [tell them apart later] two probe beams cross both sheets: one reads the token back (a blue-grey beam) and one reads the note back (an amber beam), each beam landing on its own dial at the earlier readings, 82.8 and 56.4.
9. “All of this was measured on the smallest model. The real test is whether the gain holds when the models get bigger.”
   The two-sheet card stays at center and the dials fade out. Behind it, three larger ghost cards appear, each bigger than the last, on [get bigger]. A small caption reads 'smallest model' on [smallest model].

## 4. Same Compute, More Reasoning

Three tall columns rise from a shared floor marked 'same arithmetic budget': a plain model, a looped model, and Recurloop in amber. They re-measure for each test: loss, grade-school math, tracked boxes, then training speed and memory. Last frame: the two sheets from chapter three, the ivory one in its glass case and the amber note on the other, with one line beneath.

0. “Now the largest test. Three models of the biggest size get the same arithmetic budget: a plain one, a looped one, and Recurloop, the two-copy design.”
   Three empty columns rise from a shared floor, labeled 'plain', 'looped' and 'Recurloop' in amber. On [Recurloop, the two-copy design] a small pair of sheets, one in a glass case, appears by the amber column. On [same arithmetic budget] a level bar across the floor lights up under all three.
1. “A plain model does the least arithmetic per token, so it goes over the training text again and again to spend the budget. A looped one goes over it fewer times. Recurloop does the most, so it goes over it once.”
   Beneath each column a stack of identical text pages appears: a tall stack of four on [again and again], a short stack of two on [fewer times] and a single page on [once].
2. “On loss, the looped model and Recurloop tie. But on grade-school math word problems, Recurloop solves 73 out of 100 and the looped model solves 60.”
   A short ruler appears above the columns. On [tie] two markers, grey and amber, sit on the same spot, labeled 1.30. The ruler slides away and the columns fill: the amber column rises to 73 on [73 out of 100], the grey looped column to 60 on [60]. A thin bracket marks the gap.
3. “Another test hides objects in seven boxes and moves some around. On boxes that were changed, the plain and looped models get 4.9 percent right. Recurloop gets 24.1.”
   Seven small boxes sit on the stage floor, each holding a colored item, and a few items hop between boxes. The 'changed boxes' columns fill: grey stops at 4.9 on [4.9 percent], amber reaches 24.1 on [24.1].
4. “Back on the small test, Recurloop did win on loss: 2.080 against the looped model's 2.098, on half the training tokens.”
   The loss ruler from chapter one slides back in, with the same numbered ticks (2.07 to 2.13) and the 'better' end on the left, still holding the earlier markers: 'looped model, no note' 2.098, 'adds the note' 2.102 and 'multiplies the note in' 2.118. On [Recurloop] an amber marker with the two-copy sheets lands at 2.080, left of all three, on the better side. On [half the training tokens] a tag 'half the training tokens' settles under the amber marker, and the two earlier markers (2.102, 2.118) stay in view, right of 2.098, until the ruler leaves.
5. “Recurloop is slower per token. But at 400 million parameters, the adjustable numbers inside a model, it reached the looped model's loss in 0.54 of the time. That is worked out from arithmetic and speed, not timed.”
   Two stopwatches appear. The grey one runs to full. The amber one stops a little past half on [0.54 of the time]. On [400 million] a small tag '400 million' appears under them. On [not timed] the amber stopwatch gets a dotted outline.
6. “The authors note a cost when generating text: run in two passes, Recurloop keeps twice the stored memory of earlier tokens. Nothing here goes past 1.3 billion parameters.”
   The columns slide aside. In their place, two stacks of small memory tiles: a single stack for the looped model and a double stack beside it, labeled 'Recurloop, two passes', on [twice the stored memory]. On [1.3 billion] a plain label '1.3 billion, the largest tested' is drawn beside the tallest column; no size axis and no ceiling line.
7. “So the answer is yes, with conditions. The token's own copy stays clean, the note goes on a second copy, filtered and rescaled, and training adds a second read.”
   The two sheets from chapter three return and settle at center: the left ivory and untouched in its glass case, the right carrying the amber note. On [stays clean] the glass case around the left sheet lights up. On [filtered and rescaled] the shutters and caliper from chapter two flicker over the right sheet. On [second read] two small tapes of five cards slide in beneath the sheets, labeled 'read 1' and 'read 2' as in chapter two, with notes running from the top row to the lower one; they hold about three seconds.
8. “In these tests, notes helped a model do math and track objects, as long as nobody wrote on the token's own copy.”
   Everything else falls away. The clean copy sits in its glass case and the amber note rests on the note copy beside it. On [nobody wrote on the token's own copy] a pen hovers over the clean copy and lifts away. Hold this clean last frame for a full second before the end card.
