# Four Tokens Ahead: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark, calm stage. Few things, drawn large; one big object per chapter. Text is big (a name, a number, a few words) and always sits right beside the thing it names. Everything keeps moving slowly: braces fold, beads slide, bars grow; nothing sits still for more than a second. Green means the concept model or a passed check; amber means approximate or not counted.

- **token**: a pale chalk-white rounded square, one per position, numbered; always the same size within a chapter (#e8e6df)
- **concept**: a larger round green bead that sits over a group of four tokens; glows when it is read or predicted (#3a8b3a)
- **codeword**: a small amber chip, one entry of a codebook (#e0a030)
- **baseline model**: a plain grey line or lane, labelled OLMo-3-7B (#8a8f98)
- **concept model**: a bright green line or lane, labelled NCP-ArchPreview (#3a8b3a)
- **check**: a round stamp: green tick when it passes, amber warning triangle when only approximate (#d9534f)

## 1. The Concept Clock

One long row of sixteen large token squares fills the stage, numbered 1 to 16. It starts as a plain row stepped through one token at a time, then gains a second, slower clock: braces form under each group of four, each group folds into one green concept bead, and the last frame holds sixteen tokens along the bottom with four green beads above them and a bold tick under every fourth token.

0. “A standard language model advances one token at a time, with its supervision fixed on the next position.”
   The row of sixteen token squares slides in. A pointer [advances one token at a time] along the row, square by square; at each step an arrow from the pointer lands on the very next square, which flashes as the target [supervision fixed on the next position].
1. “The concept model keeps that token clock, but asks the hidden states to carry a second, slower rhythm.”
   Under the row a thin ruler ticks once per token, fast: that is the [token clock]. The model [keeps] it. Then a second, much slower ruler fades in above the row with only a few big ticks, the [second, slower rhythm] riding in the hidden states.
2. “Sixteen encoder layers turn each token position into a four-thousand-ninety-six-dimensional hidden state.”
   A stack of [Sixteen] thin layers sweeps up through the row like a scanner. Each token square is changed: the layers [turn each token position into] a tall bar made of many small cells, its hidden state, with the number written on the first bar.
3. “Now place a brace under every four neighboring states. Those four positions become one unit of meaning.”
   A [brace] drops under every four neighbouring bars, four braces in all, each in a different tint. The four bars inside a brace pull slightly together and become [one unit of meaning].
4. “The implementation requires mean-pooled chunks, so each group folds toward its average rather than choosing a favorite token.”
   Inside each brace the four bars flatten toward a single bar whose height is their average: the group [folds toward its average], the four heights meeting in the middle one at a time. No bar is highlighted over another, so there is no [favorite token].
5. “Sixteen token states have become four concept states. Sequence length drops by exactly the compression factor.”
   The sixteen bars drop to the bottom row; above them four green beads stay, one over each brace. A counter between [Sixteen token states] and the [four concept states] reads sixteen to four.
6. “The concept clock ticks once whenever four token ticks complete.”
   On the slow ruler a marker walks: the fast ruler ticks 1, 2, 3, 4 and on the fourth tick the slow ruler gives one big green tick and its bead pulses. It repeats for the next group. The words [once whenever four] appear as a counter 1-2-3-4 then a green tick.
7. “Each concept summarizes a contiguous span, so the model gets an explicit target above the surface-token level.”
   Each green bead [summarizes] the span under it: the four tokens beneath it are shaded the same tint as a span, and an arrow from the previous bead points at the next bead as a new [target] above the row of single tokens.
8. “Nothing replaces the original stream. Token representations still travel onward to the decoder.”
   The token row stays in place and a long arrow from the tokens runs on to the right into a block marked decoder: [nothing replaces the original stream]. The beads sit above, not in the way.
9. “The extra scale simply makes the abstraction predictable, instead of leaving it as an accidental byproduct of token training.”
   On the left, a ghost grouping on the tokens flickers faint grey: grouping that only appears as an [accidental byproduct] of token training. It fades; on the right the solid green braces and beads are drawn firmly, the scale made [predictable] on purpose, with a target arrow aimed at them.
10. “The first invariant is the whole trick: token input, token output, and a concept clock ticking every four positions.”
   Final frame, held: [token input] sixteen tokens in along the bottom, [token output] sixteen tokens out on a decoder arrow to the right, and four green beads above with a bold tick under every fourth token: the [concept clock ticking every four positions]. A small tag explains the word invariant.

## 2. A Vocabulary of Products

A single concept, blown up from one green bead of chapter 1 into a wide bar of 4,096 cells lying across the stage. It is cut into 32 slices, each slice snaps to an amber codeword chip from its own codebook, the chips join into a new bar, and finally the bar is rebuilt as a scaled sum of chips.

0. “A continuous concept can drift almost anywhere in its representation space. That makes the next target hard to define.”
   One green bead from chapter 1 grows to fill the stage. Around it is a big empty field with faint dots scattered everywhere: the concept [can drift almost anywhere]. A ring labelled next target keeps jumping from dot to dot and cannot settle.
1. “The concept model gives that space a vocabulary by splitting every four-thousand-ninety-six-dimensional concept into equal pieces.”
   The bead unrolls into a wide bar of 4,096 cells. The bar is [splitting] into equal pieces: thin cut lines sweep across it one after another.
2. “There are thirty-two segments, each one hundred twenty-eight dimensions wide.”
   The cuts finish: [thirty-two] slices, numbered 1 to 32, each with a bracket [one hundred twenty-eight] wide. The sum is written under the bar.
3. “Each segment gets its own codebook with one hundred twenty-eight learned entries.”
   Beneath every slice a small stack of amber chips appears: its own [codebook]. One stack opens large to show [one hundred twenty-eight] entries, each chip a little 128-number pattern.
4. “During quantization, every segment finds its nearest codeword. The selected pieces light up row by row.”
   Slice by slice a thread runs from the slice to the codeword in its codebook that looks most like it, and that chip lights. The selected chips [light up row by row]: four rows of eight slices, top to bottom.
5. “Concatenate those selections and the full concept snaps onto a structured product vocabulary.”
   The 32 lit chips slide up and [concatenate] edge to edge into a new bar the same length as the original, which is dimmed above it. The new bar settles with a snap: the full concept [snaps onto] the vocabulary.
6. “Thirty-two small choices create an enormous joint space, without storing one impossible monolithic table.”
   Two things side by side. Left: 32 small codebooks of 128 chips each, the [thirty-two small choices]. Right: one huge table drawn as an endless wall that runs off the stage, the [monolithic table] nobody stores.
7. “Prediction does not take a hard winner. One linear head per codebook scores every entry, and the released code uses those raw scores as weights.”
   Under each codebook a small head appears; for the first codebook it is shown large. Instead of one chip winning, the head [scores every entry]: 128 bars of different heights, no highlight on a single winner. A split tag marks what the paper says versus the released code's [raw scores].
8. “The code adds codewords together, each scaled by its raw score. That keeps the prediction trainable, but it is no longer an average of the learned entries.”
   Each chip in the open codebook is [scaled by its raw score], taller chips for large scores, flipped for a negative one, and the scaled chips are stacked: the code [adds codewords together] into one predicted piece. A tag crosses out the word average: it is [no longer an average].
9. “In the released backend, product codebooks and their prediction heads are explicit model components, not a diagrammatic metaphor.”
   The picture pulls back so the 32 codebooks and the 32 heads sit as plain blocks inside a model diagram, each tagged as a real part: [explicit model components].
10. “The second invariant is structure: split, select, concatenate, and blend. A concept becomes a predictable vocabulary item.”
   Final frame, held: the 4,096-cell bar sliced in 32, with four tags running along it in order: [split], [select], [concatenate], [blend]. The bar ends as a single green [vocabulary item].

## 3. One Chunk Behind

A position strip of eight token squares (an example, positions 0 to 7) with a green concept lane above it. Over the chapter the lane is predicted, repeated four times, slid one position left with zeros filling the gap, added into a decoder stack, then the camera pulls back to show three bands (encoder 16 layers, concept module 8, decoder 16) joined by routes, and finally the strip alone with the zeros and the concept arriving at position 3.

0. “The concept module reads only concepts made from completed token chunks.”
   The green beads from chapter 1 sit in a lane above a strip of token squares; the beads drawn only over chunks that are [completed] are solid, and the bead over the unfinished chunk is a dashed ghost the module cannot read.
1. “Eight transformer layers process that shorter history and predict the next concept at the slower clock rate.”
   A tall block with eight thin layers rises on the lane; the short bead history flows in at the left, and at the right a new bead, drawn amber-ringed, is the slot where it will [predict the next concept] at the slower clock.
2. “One predicted concept must guide token positions again, so the model repeats it four times.”
   The predicted bead splits: the model [repeats it four times]. Four copies drop down and line up above four consecutive token squares of the next chunk (positions 4 to 7).
3. “But copying is not enough. Without a delay, a concept could leak information from the very tokens it is supposed to predict.”
   A red arrow loops from tokens 4 to 7 back up to the copies above them and is [leak]-stamped and crossed out: a concept that sees the tokens it is meant to predict. A red gate blocks the path.
4. “Each predicted concept is fed in at the last token of the chunk before the one it describes. The first three positions get zero.”
   The row of copies slides one position left. Positions 0, 1, 2 are left with a grey zero each: the [first three positions get zero]. Position 3 now holds the first predicted concept, [fed in at the last token of the chunk] before the one it describes, covering positions 3 to 6. A second concept begins at position 7.
5. “The shifted concept is added to token states before the sixteen-layer decoder, and the decoder reads it again after every one of those layers.”
   The decoder appears: a stack of sixteen layers standing on the token strip. The shifted concept lane is [added to token states] at the bottom with a plus sign, and then, again and again, small plus arrows from the lane enter as the decoder [reads it again after every one of those layers].
6. “Information also travels across depth. Intra-module routes can mix earlier layer states instead of accepting only the newest one.”
   The camera pulls back so the stack's layers show as small boxes in a column. Curved arcs jump [across depth]: from several earlier layers into a later one, each arc with a small coefficient, some drawn negative; not just the newest layer.
7. “Cross-module routes carry aligned encoder states into the concept module and both encoder and concept states into the decoder.”
   Three bands appear stacked over the same position strip: encoder (16 layers), concept module (8 layers), decoder (16 layers). Two thick arrows are drawn in turn: [aligned encoder states into the concept module], then a pair into the decoder, [both encoder and concept states into the decoder].
8. “Three objectives train the same machine: next token prediction, next concept prediction, and vector quantization.”
   Three gauges light on the three bands, one after the other: at the decoder output [next token], at the concept module [next concept], at the codebook [vector quantization].
9. “The token loss stays dense, while the concept loss teaches the encoder which multi-token information remains useful for prediction.”
   The next-token loss lights every position and every band: [dense]. The concept loss is a green arrow that runs back down through the concept module and into the [encoder], and only those two bands brighten.
10. “All these routes cost something. The paper's operation count leaves out memory traffic and kernel launches, so real runtime and memory may be higher.”
   The routes pulse once. Beside them, a solid bar labelled operations is the paper's count; stacked above it, two amber hatched bars, what it [leaves out memory traffic and kernel launches], are flagged as not counted, with real [runtime and memory may be higher] written over them.
11. “Predict, repeat, shift, and fuse. The concept arrives one chunk behind, exactly where causality says it belongs.”
   Everything else fades to the strip alone, held: three grey zeros at positions 0 to 2, and a green concept bead arriving at position 3 from the left, [one chunk behind], covering positions 3 to 6.

## 4. Proof Before Speed

One large claim card, 'The concept model is better', that is examined from several sides. It starts as a race between a grey baseline lane and a green concept lane, becomes a bench of benchmark bars, then a ledger of locked inputs, then a decoding lane with a drafter and a target, and ends as the same card with each claim stamped with the check it still needs.

0. “The paper trains both models on the same Stage One data, so the race begins on one shared token track.”
   The claim card slides in with two lanes on it: a grey baseline lane and a green concept lane, both fed from one shared stream of tokens running in from the left: the [same Stage One data] on [one shared token track].
1. “The concept model reaches the baseline final loss after consuming only fifty-one point three percent of the training tokens.”
   Two loss curves race down along the lanes. A dashed line marks the grey curve's final loss at the right edge. The green curve [reaches the baseline final loss] early and a marker drops at that point, [fifty-one point three percent] of the way along the token axis.
2. “Continue the run and its final loss lands zero point zero nine one lower, a one point nine five times token-convergence speedup.”
   The curves [continue] to the end. A bracket at the right edge shows the green curve ending below the grey one, labelled [zero point zero nine one lower]. A second marker pairs the sum with the speedup.
3. “Stage One also reports a two point four five point macro-average gain, including five point nine nine points on the math benchmark.”
   The card turns into a bench: two bars for the benchmarks, grey and green side by side, the green taller on average: [two point four five point macro-average gain], and one pair labelled as the math test with green ahead by [five point nine nine points on the math benchmark].
4. “Lower loss isn't always a better model. In Stage Two, three runs each had lower loss than the last, yet scored worse. So the released toolkit judges models by benchmark scores, and makes each score reproducible.”
   The card flips. Three columns, V1, V2, V3, from Stage Two: in each, a small loss arrow points down to [lower loss than the last], but a score arrow beside it points down, [scored worse]. A closing tag ties it to the toolkit that [judges models by benchmark scores].
5. “It records immutable model identity, source revision, prepared data, prompts, and the fixed seed before a benchmark can run.”
   The card becomes a ledger with five rows. As each is named it gets a padlock: [model identity], [source revision], [prepared data], [prompts], [the fixed seed].
6. “The same suspicion guards speculative decoding. A drafter may propose several tokens, but the target model owns the verdict.”
   A decoding lane replaces the ledger. A small drafter at the left may [propose several tokens], a row of five in pale outline; a large target model at the right holds the stamp: [the target model owns the verdict] on each token, left to right.
7. “Before a speculative pass that crosses a chunk boundary, the backend snapshots the pending encoder rows and buffer lengths.”
   As the proposal reaches a chunk line on the lane, a camera flash captures a small tray: the backend [snapshots the pending encoder rows and buffer lengths]. A note says at most one chunk of rows, and only when the pass [crosses a chunk boundary].
8. “Accepted tokens commit and rejected ones roll back. The tuned path is approximate, though: its output may differ, and the release's own check lost 0.91 points on GSM8K, 4.27 on HumanEval.”
   The first tokens the target accepts turn solid and [commit]; the rejected tail snaps back to the drafter, as the ones that [roll back]. Then an amber triangle lands on the lane: the tuned path is [approximate]. Two bars appear, each with both sides named, target alone versus with the drafter: [0.91 points on GSM8K] and [4.27 on HumanEval].
9. “Formal use requires a comparison artifact covering at least eight prompts and 1,024 forced generated tokens. Exact modes must match the target; approximate runs need an explicit opt-in.”
   A gate, drawn as a doorway, stands at the end of the lane with a checklist: [at least eight prompts], [1,024 forced generated tokens]. Two doors: exact modes [must match the target], shown with a failed run of 7 of 8 prompt streams matched and a red reject; the approximate door needs a switch flipped, an [explicit opt-in].
10. “With concept conditioning, the paper reports mean accepted length rising from five point nine three three to six point one eight zero.”
   Back on the card, two bars of a drafter's score, labelled with both sides: without concept conditioning [five point nine three three], with it [six point one eight zero]. Beside them a note says what the number counts.
11. “That is a 4.17 percent relative gain in tokens kept per check, with exact verification. It is not 4.17 percent faster: loading the draft added 14.82 seconds, which can erase a speed gain in a short run.”
   A green tag [4.17 percent relative gain] hangs on the taller bar, with a note for [exact verification]. Then a stopwatch appears: the tag is marked [not 4.17 percent faster], and two load bars show the drafter's [14.82 seconds] extra.
12. “Four tokens become one concept. A lower loss or a faster decoder is only a claim until it is checked against the answers.”
   Final frame, held: the claim card with three rows, each a claim paired with the check it still needs: four tokens as [one concept], then lower loss and faster decoding, each [only a claim] with a stamp: a tick on the first, amber triangles on the last two, each [checked against the answers].
