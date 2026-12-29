# State-Space Models: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark, calm background (#14111c). One big thing per chapter fills at least two thirds of the stage; everything else is small and quiet. Text is big and short: a name, a number, a few words, never more than three lines on screen at once, and never smaller than a headline. Numbers appear in large type the moment they are spoken and stay until the next change. Nothing sits still for long: a dot is always moving, a bar always settling, a needle always swinging. Every made-up example says so ('an example', 'made-up values'). Captions are not drawn: the narration carries the sentences.

- **the signal**: a thin white line drawn one step at a time by a small white dot; the dot is the 'now' marker (white #f2f2f2)
- **the state**: a violet box of cells or bars labelled 'state'. It is always the same size inside a chapter and never gains a cell, whatever the length of the input (violet #9b6fd6 (accent #6a3f9e as its outline))
- **the cache**: a stack of orange slabs, one slab per saved token, labelled 'KV cache'. It only grows (orange #e07a2f)
- **the readout / the recalled answer**: a teal line or needle that tries to match the truth; the truth is always the white line (teal #2fb5a8)
- **the flagged token**: one tile with a gold flag on it; every other token is a plain grey tile (gold #f2c14e)
- **a gate**: a small round dial with a needle, labelled 'keep' or 'write', needle 0 to 1 (light grey #cfcfd6)

## 1. The Compressed Past

The six-number state, drawn as six wide violet bars that fill the middle of the stage, under the white signal line that scrolls across the top. It starts empty, takes in the 48-step replay and moves, then gets labelled with how far back each bar remembers. For the measurement the bars slide down and shrink to a small group, and the signal line takes the stage with the teal readout drawn over it. The last frame is the six bars with a gate dial hovering over each, and the words 'next: let the input decide'.

0. “Here is a signal arriving one step at a time — forty eight steps of it. A model that wants to use this history has to keep it somewhere.”
   The white signal line starts drawing across the top of the stage [one step at a time], its dot stepping, a step counter ticking up to 48 [forty eight steps]. Under it an empty violet box labelled 'memory' pulses at the end of the line [keep it somewhere].
1. “A transformer keeps all of it, verbatim. A state-space model promises less: a fixed summary of the past, six numbers here, that fades with distance.”
   A tall orange stack of 48 slabs builds beside the signal, one slab per step, each a copy [keeps all of it, verbatim]; label 'transformer: all 48 steps'. Then the stack stays small at the side while a violet box of six bars slides in [promises less]: label 'state-space: 6 numbers'. A fade arrow runs along the signal from old to new [fades with distance]: older steps lighter.
2. “The rule is one line. At every step, each of the six numbers decays a little, then absorbs a share of the new input. That is the entire memory system.”
   The six violet bars fill the stage, each labelled with its own number. One step plays: every bar [decays a little], shrinking by its own factor, then a new bar-piece from the signal's current value drops in on top [absorbs a share of the new input]. The formula stays under the bars [the entire memory system].
3. “Watch the six numbers move as the signal replays. They never grow in count. However long the sequence runs, the state stays exactly this size.”
   The signal replays, dot moving, and the six bars rise and fall with it [Watch the six numbers move]. A small counter beside the bars reads '6 numbers' at step 10, step 30 and step 48 [never grow in count]; a dashed outline around the bars stays exactly the same size [stays exactly this size].
4. “Each one is a decaying sum of the past, with its own horizon: one forgets in a few steps, one keeps about twenty.”
   Each bar gets a small tag with a mini decay curve. The fastest bar is highlighted [forgets in a few steps]: after 3 steps only 8% of a poke is left. The slowest bar is highlighted [keeps about twenty]: after 20 steps 37% is left. Under the bars: 'a decaying sum of the past, older input counts less'.
5. “Together they are a bank of overlapping windows onto the history — a lossy recording, taken at six different speeds.”
   Six faint curves, one per bar, are drawn behind the signal, each a window that is strong at 'now' and fades into the past [overlapping windows], the short ones narrow and the slow one wide. The windows glow together into one band [a bank of]. A tag appears on the band: 'lossy = some detail is thrown away' [lossy recording]. The six curves are labelled fast to slow [six different speeds].
6. “Lossy how, exactly? Let us measure it. From just the six numbers, a fixed linear readout tries to reconstruct what the input was.”
   The bars slide down and shrink into a small group at the bottom; the signal line takes the stage. A teal pen is attached to the bars by six thin lines [a fixed linear readout]: label 'readout = one fixed weighted sum of the six numbers'. A ruler appears: 'error = size of the miss ÷ size of the signal' [Let us measure it].
7. “The present is easy: in this example, the readout recovers the current input to about two percent error. The teal curve sits right on top of the truth.”
   The teal curve is drawn over the white signal and lands right on it [sits right on top of the truth]. A big badge fades in at [two percent error]: 'now: error about 2%'.
8. “In this example, ask for the input four steps ago and the error grows to about seventeen percent. Twelve steps back, the error reaches about a third of the signal's size.”
   The white line is shifted: the target becomes the input 4 steps back. The teal curve peels away from it, with the gap shaded; badge 'four steps back: about 17%' [error grows to about seventeen percent]. The target moves to 12 steps back: the shaded gap widens to about a third of the signal's height; badge 'twelve steps back: about 33%' [about a third of the signal's size].
9. “That is the state-space bet: trade a perfect, ever-growing record for a fixed-size summary that fades gracefully with distance.”
   On the left an orange stack grows without end [ever-growing record], labelled 'perfect record'. On the right the violet six-bar box stays the same size [fixed-size summary] with a gradient from bright (recent) to faded (old) [fades gracefully with distance]. A balance scale tips between them: [trade].
10. “But this model fades everything at the same fixed rates, no matter what the input says. The next chapter is about letting the input decide.”
   The six bars return to the middle of the stage, all fading at the same fixed rates [same fixed rates]. A gate dial appears above each bar, its needle stuck. A token tile slides toward the dials and the needles start to twitch [letting the input decide]. Last frame: six bars, six dials, and 'next: let the input decide'.

## 2. Selectivity

One big violet state box of eight cells in the middle, with a vertical teal recall meter next to it, and a row of twenty token tiles passing over it. Twice the same twenty tokens go through the same box: first with fixed gates (the meter climbs to 0.67 then sinks to 0.05, the cells turn grey), then with the gates set so the flagged token is kept (the meter jumps to 1.00 and stays, the gold cell stays bright). The last frame shows the box small and bright, the two meters 0.05 and 1.00 beside it, and a convolution curve ticked for the fixed model and crossed for the selective one.

0. “Here is the simplest memory test there is: twenty tokens stream past, one of them is flagged, and at the end you must repeat the flagged one back.”
   Twenty small tiles slide across the top of the stage [twenty tokens stream past]; the fifth lights gold with a flag [one of them is flagged]. At the right a blank gold-bordered tile labelled '?' appears [repeat the flagged one back]. The empty eight-cell violet box sits in the middle.
1. “First, the model from last chapter: fixed gates. Every token decays the state by the same amount and writes in with the same weight — the model cannot tell signal from filler.”
   Two gate dials appear above the state box, labelled 'keep' and 'write', both fixed at one setting for every tile [fixed gates]. Each token tile enters the box: the cells shrink a little [decays the state by the same amount] and the tile adds half of itself [writes in with the same weight]. The gold tile and the grey tiles are treated identically [cannot tell signal from filler].
2. “Watch the recall meter. The moment the flagged token lands, similarity jumps to about point six seven. Then fifteen more tokens pile in, each one diluting it.”
   A tall teal meter beside the box, labelled 'recall: 1 = exact copy, 0 = unrelated'. When the gold tile lands in the box [flagged token lands] the needle shoots to 0.67. Then fifteen grey tiles enter one by one [fifteen more tokens pile in], a counter ticks 1 to 15, and the needle sinks with each one [diluting].
3. “By the end of the stream, recall has collapsed to about point zero five. Essentially noise. The answer was blended away by tokens that never mattered.”
   The needle settles at 0.05 [collapsed to about point zero five]. The eight cells turn a grey mush [Essentially noise]; a ghost of the gold tile dissolves into the grey [blended away by tokens that never mattered].
4. “Now the fix, and it is the core idea in Mamba: let the input set the gates. A boring token gets the door slammed on it. The flagged token gets the whole state.”
   The grey and the gold tiles each get their own small gate dial under them [let the input set the gates]. Under a boring grey tile the write dial snaps to 0 and a door shuts in front of the box [door slammed]; under the gold tile the write dial snaps to 1 and the door opens wide, the whole box lighting up gold [gets the whole state]. A tag: 'Mamba: the gates are computed from each token'.
5. “Same twenty tokens, same fixed-size state. But now the write gate opens only for the flagged token, and the forget gate protects it afterwards.”
   The same twenty tiles stream again over the same eight-cell box. A label: 'this demo: gates set by hand; Mamba computes them from each token'. On the gold tile the write dial opens [write gate opens only for the flagged token] and the box cells fill gold. On all later tiles the keep dial sits at 1 and a shield outline wraps the gold cells [forget gate protects it afterwards].
6. “Recall jumps to one point zero when the flag lands — and stays there. Fifteen distractors later, the stored value is untouched. Perfect recall.”
   The needle jumps to 1.00 as the flag lands [jumps to one point zero] and stays flat while fifteen grey tiles pass [fifteen distractors], the gold cells never changing [untouched]. Big badge: '1.00 = perfect recall'.
7. “Same twenty tokens, same task: 0.05 against 1.00. The selective gates were set by hand to the flag's position, so 1.00 is what a perfect gate gives.”
   The screen splits into two meters. Left: 'fixed gates 0.05'. Right: 'gates set by hand 1.00' with a small hand icon [set by hand to the flag's position] over the dials. Under them: 'same 20 tokens, same task'; the right meter is labelled 'what a perfect gate gives'.
8. “That is what selective means in a selective state-space model: compression you can steer. The state is still small — but now it holds what the input asked it to hold.”
   The two meters shrink to the corner. The violet box stays the same small size, now with one bright gold cell pattern [compression you can steer]; a steering wheel icon turns beside it. Tags: 'small state' and 'holds what the input asked it to hold' [holds what the input asked].
9. “Next: the fixed-gate recurrence can also be computed as one giant convolution. The selective one cannot.”
   The row of token tiles bends into a long curve that sits beside the box [one giant convolution]. A green tick lands on a card 'fixed gates: also a convolution'. Then the gate dials start moving with every tile and a red cross lands on a card 'selective: it cannot' [The selective one cannot]. Last frame: small bright box, meters 0.05 and 1.00, the tick card and the cross card.

## 3. The Convolution Duality

The long output curve of a four-number model, drawn across the full width of the stage. It is painted twice. First a yellow dot paints it step by step from left to right (the recurrence), then a green sweep paints all 32 values at once (the convolution) and lands exactly on the yellow curve. The input curve and the kernel curve are small panels above. The last frame is the one output curve with both painters' names on it and the gap number 6.7 × 10⁻¹⁶.

0. “A state-space model has a secret identity, and this chapter is about catching it in the act. Here is one input: a sine wave with a spike dropped on step ten.”
   A card with two faces, 'recurrence' and 'convolution', lies face-down at the side [secret identity]. The white input curve draws across the top: a sine wave, and at step 10 a gold spike pops up [spike dropped on step ten].
1. “Path one is the machine you already know: a tiny four-number state chews through the sequence one step at a time, and we read an output off it at every step.”
   A small violet box of four cells sits at the left [four-number state]. The input dot steps along; at each step the four cells update and a yellow output dot is placed on the big output curve [an output off it at every step]. Label: 'recurrence: one step at a time'.
2. “Thirty two steps, in order: each needs the step before. A plain loop is slow on modern hardware, though a parallel scan can speed it up.”
   A counter 1 to 32 runs along the bottom of the output curve; each step's arrow leans on the step before it, like a chain [each needs the step before]. A badge: 'plain loop: slow on modern hardware'. Then a small second tag lights up: 'a parallel scan can speed it up' [parallel scan].
3. “Now the trick. Because the update is linear, you can unroll it: the output is just each past input, weighted by how much survives the decay. Those weights form a fixed curve.”
   The four-cell box melts into a single decaying curve [unroll it]. Under the output curve, each past input gets a bar whose height is its weight [each past input, weighted by how much survives the decay]. The curve stays on screen as a fixed shape [a fixed curve].
4. “That curve is a convolution kernel, computed once from the model itself. Slide it across the whole input in one shot — no state, no order, no waiting.”
   The curve flies up to the kernel panel and is labelled 'kernel' [convolution kernel], computed once. Then it slides across the whole input [Slide it across], and the green output curve fills in all at once, not left to right [no state, no order, no waiting].
5. “Same model, two completely different computations — and the outputs land exactly on top of each other. We checked every one of the thirty two values.”
   The yellow curve and the green curve are drawn on top of each other and coincide [land exactly on top]. A counter lights up value by value: 32 of 32 [every one of the thirty two values].
6. “The largest disagreement is about seven times ten to the minus sixteen. That is floating point dust. The recurrence and the convolution are the same function.”
   A magnifier zooms on the gap between the two curves, which is too small to see. Big number: '6.7 × 10⁻¹⁶' [about seven times ten to the minus sixteen], labelled 'largest gap'. Beside it a label: 'double precision keeps about 16 digits: floating-point dust'. The words 'same function' appear [the same function].
7. “This duality is why these models train fast: at training time you use the parallel form across the whole sequence, and at inference you flip to the tiny recurrent state.”
   Two lanes. Top lane 'training': the green convolution fills the whole sequence at once [parallel form across the whole sequence]. Bottom lane 'inference': the small four-cell box ticks one token at a time [tiny recurrent state].
8. “One honest caveat: last chapter we let the input set the gates — and that breaks the fixed kernel, because the weights now change with the data. Mamba pays for selectivity with a parallel scan instead.”
   The gate dials from chapter 2 reappear on the kernel panel. As they twitch with each token the kernel curve wobbles and scrambles [breaks the fixed kernel], and a tag lands: 'selective: weights change with the data'. Then a new tile slides in: 'Mamba: parallel scan instead' [parallel scan].
9. “One model, two faces: a recurrence when you want cheap steps, a convolution when you want parallel training. Verified here to fifteen decimal places.”
   Last frame: one output curve across the stage, with two names on it: 'recurrence: cheap steps' and 'convolution: parallel training' [two faces]. The gap number '6.7 × 10⁻¹⁶' sits under it as the check.

## 4. The Long-Context Trade

The KV cache of a 32-layer transformer, drawn as a tall orange stack of 32 layers that grows token by token until it fills the stage at 128,000 tokens. Beside it the violet state box of the state-space model, which never changes size and at 128,000 tokens is a tiny speck next to the stack. The last frame shows the full orange stack and the speck with '64 GiB' and '64 MiB', and the question of who needs the expensive kind.

0. “Time to talk about the bill. Take a thirty two layer transformer with a model width of four thousand ninety six, running at sixteen bit precision.”
   A tall stack of 32 thin layers fills the middle of the stage [thirty two layer transformer]. Three tags: 'width 4,096' [model width of four thousand ninety six], '16-bit = 2 bytes per number' [sixteen bit precision].
1. “Every token it reads leaves a key and a value in every layer. Multiply it out and each token costs half a megabyte of cache, held while its request is decoding.”
   One token tile enters at the left. At each of the 32 layers it leaves two small orange cells, a key and a value [a key and a value in every layer]. A sum appears: '2 × 32 × 4,096 × 2 bytes = 512 KiB' [half a megabyte]. The orange cells stay and a tag says 'held while its request is decoding'. A label: 'KV cache = the keys and values saved for every earlier token'.
2. “Now stretch the context. At four thousand tokens the cache is two gigabytes. At thirty two thousand, sixteen gigabytes. At a hundred twenty eight thousand, sixty four.”
   Tokens stream faster and the orange stack grows to three marked levels: [four thousand tokens] 2 GiB, [thirty two thousand] 16 GiB, [a hundred twenty eight thousand] 64 GiB, where it fills the stage. Each level has its number big beside it.
3. “A serving box holds one cache per conversation in the batch. With long contexts and big batches, caches can outgrow the weights. At short ones, the weights are bigger.”
   The camera pulls back: a row of orange stacks, one per conversation [one cache per conversation in the batch], next to one big grey block for the weights. First at short context, tiny stacks beside a larger block [at short ones, the weights are bigger]. Then the stacks lengthen and a crowd of them towers over the block [caches can outgrow the weights]. Two small notes: 'vLLM, 13B model: ~65% weights, ~30% caches' and '500B+ model (Pope et al.): batch 512, context 2048: cache 3 TB = 3× the model'. A label: 'batch = conversations served at once'.
4. “Here is the same bill for a state-space model of the same width and depth. Its state is thirty two layers of fixed size — in this example, sixty four megabytes. And that line does not move.”
   The orange stacks slide to the right edge. At the centre a small violet box with 32 thin layers appears: the state of a state-space model [Here is the same bill for a state-space model]. The sum is written under it: '32 × 8,192 × 128 × 2 bytes = 64 MiB' [sixty four megabytes]. A flat horizontal line runs out from the box to the right [does not move].
5. “Four thousand tokens of context: sixty four megabytes. A hundred twenty eight thousand: still sixty four. The memory is flat because the state never grows.”
   A context slider runs from 4,096 to 131,072 tokens. As it moves, the orange stack beside grows from 2 GiB up to 64 GiB, while the violet box under the slider reads 64 MiB at 4,096 [Four thousand tokens of context: sixty four megabytes] and still 64 MiB at 131,072 [a hundred twenty eight thousand: still sixty four]. The flat line stays flat [the state never grows].
6. “Side by side at the longest context, the difference in this example is a factor of one thousand twenty four. Much of that gap is headroom: bigger batches, longer sessions, cheaper serving.”
   At the longest context the orange stack fills the stage and the violet box is a speck beside it [Side by side]. The sum is written between them: '64 GiB = 65,536 MiB; 65,536 ÷ 64 = 1,024 times' [a factor of one thousand twenty four]. Under the speck: 'headroom: bigger batches, longer sessions, cheaper serving' [bigger batches, longer sessions].
7. “But say the trade out loud. The cache is expensive because it is exact — any token, however old, can be recalled perfectly. The state is cheap because it is lossy.”
   Two tags. On the orange stack: 'exact: any token, however old, recalled perfectly' [expensive because it is exact]. On the speck: 'lossy: a fixed-size summary' [cheap because it is lossy]. The words 'the trade' appear between them.
8. “That loss is real. On recall-heavy tasks, state size limits recall, so researchers mix attention layers back in.”
   The orange stack and the violet box are redrawn as one stack of 32 layers, some layers orange and the rest violet [attention layers back in]. A label on the stack: 'hybrid = some layers attention, some state-space (an example mix)'. A needle labelled 'recall-heavy tasks' is pinned to the violet layers with a note 'state size limits recall' [state size limits recall].
9. “There is no free lunch here — only a price list. The interesting question is which conversations actually need the expensive kind of memory.”
   Last frame: the full orange stack '64 GiB at 128k tokens: exact' beside the speck '64 MiB: a summary', and a big question mark over the pair: 'which conversations need the expensive kind?' [only a price list].

## 5. Where This Sits

One large memory square of 16 × 16 cells in the middle of the stage. It starts as attention's exact list, rows added one after the other, then becomes a fixed-size grid. For the rewrite test it splits into two copies side by side: the state-space way (add on top) and the delta-rule way (erase, then write). Cosine bars hang under each. The last frame is three labelled rows, one per design, with the delta rule's collision limit and the words 'next: the delta rule'.

0. “Last chapter of the book — time to place state-space models on the map. There are three big designs for machine memory, and they differ in one question: how do you forget?”
   Three empty cards slide over the large square, labelled 'attention', 'state-space', 'delta rule' [three big designs]. Over them in large type: 'how do you forget?' [how do you forget].
1. “Attention never forgets: it keeps the exact list and searches it. You met this in the transformers book. Perfect recall, and a cache that grows without limit.”
   The large square becomes a list: exact rows appended down the page one after another, a magnifier hunting through them [keeps the exact list and searches it]. The list keeps growing out of the frame [a cache that grows without limit]. A tag: 'attention: never forgets'.
2. “The fixed-state designs both compress — but watch how differently they handle one everyday event: a fact that changes. We store a key with a value, then write a new value to the same key.”
   The list squashes into a fixed 16 × 16 square [fixed-state designs both compress]. Then a key 'k' with a value 'v' is written into it and a second arrow writes key 'k' with a new value 'v′' to the same place [write a new value to the same key]. The square is labelled 'a fact that changes'.
3. “The state-space habit is to accumulate: add the new pair on top and let decay clean up eventually. Here comes the second write, onto the same key.”
   The square duplicates; the left copy is labelled 'state-space'. The second write lands on top of the first and the old one fades slowly [add the new pair on top and let decay clean up eventually]. The two writes overlap in the same cells.
4. “Now read that key back. The answer is a blend — cosine point six five with the new value, and point six five with the old one. Both facts, smeared together. Neither one trusted.”
   A read arrow asks the left square for key k. Two teal bars appear under it: 'cosine with new value' at 0.65 and 'cosine with old value' at 0.65 [both facts, smeared together]. A smudged mix of two colours fills the answer box. Label: 'cosine: 1 = same, 0 = unrelated'.
5. “The third design fixes exactly this. Before writing, the delta rule reads what the state already says about that key, and subtracts it. Erase first, then write.”
   The right copy is labelled 'delta rule'. Before the second write, a read arrow asks the square what it says about key k [reads what the state already says about that key], the answer is pulled out like a drawer [subtracts it]: the cells under k empty to blank [Erase first]; then the new value is written in [then write].
6. “Same rewrite, same sized state — computed for real. Read the key back now: cosine one point zero with the new value, and minus point one six with the old. The stale fact is gone.”
   The read arrow asks the right square for key k. Two bars: 'cosine with new' 1.00 [cosine one point zero] and 'cosine with old' −0.16 [minus point one six]. A small note: '−0.16 = the two example values overlap by chance'. The old fact is gone [The stale fact is gone].
7. “So the map looks like this. Attention forgets nothing and pays in memory. State-space models forget by time, with gates deciding what survives. The delta rule forgets by content, replacing exactly what changed.”
   Three labelled columns slide in over the squares: 'attention: forgets nothing, pays in memory' [forgets nothing], 'state-space: forgets by time, gates decide what survives' [forget by time], 'delta rule: forgets by content, replaces the value under the key being written' [forgets by content]. A clock icon over the second, a pencil icon over the third.
8. “But keys can collide. A state holds only so many separate facts, so exact retrieval suffers. Old facts are a second problem: Gated DeltaNet adds a decay gate that can clear them.”
   Back to the square. Two different keys are drawn as arrows that land on overlapping cells [keys can collide]; the overlap lights red and a read of one key returns a blur. A counter: 'at most 16 exact pairs, with keys at right angles' [only so many separate facts]. Then a gate dial labelled 'decay gate' [decay gate] is fitted beside the square and the red cells clear [can clear them]; tag 'Gated DeltaNet'.
9. “You now hold the whole trade: exact and expensive, compressed and steerable, or corrected in place. The delta rule earned its own book — that is where we go next.”
   Last frame: three rows on the dark stage, one per design: 'exact and expensive', 'compressed and steerable', 'corrected in place' [the whole trade]. The third row glows and an arrow runs off the stage: 'next: the delta rule' [its own book].
