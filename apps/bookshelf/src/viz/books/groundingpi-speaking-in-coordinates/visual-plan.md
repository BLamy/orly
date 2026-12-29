# Speaking in Coordinates: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark, calm, spacious. One big picture, few big shapes, text at least headline size. Everything that moves is tied to a spoken word; nothing sits still for more than a second or two: crosshairs slide, chips fly into rows, the camera leans in and pulls back. No tiny captions, no source-code labels on screen, no dense grids of text. The picture is an example drawing, never a real model result.

- **the street picture**: one wide flat street scene, dark navy sky and grey road, with a big red side-view car on the left and a smaller muted blue car on the right; the same picture and the same two cars in every chapter, always the largest thing on the stage (#162440 sky, #e0484f red car, #3b5f8f blue car)
- **coordinate token**: a rounded amber chip with a number in angle brackets, like <500>, in a big mono font (#f0b429)
- **marker token**: a rounded teal chip holding a short signpost label such as 'box start', in the same big mono font (#2bb3a3)
- **phrase chip**: a rounded lilac chip with plain words, 'the red car' (#b79cff)
- **the box**: a thick blue rectangle outline (#1f6fb2) hugging the red car, with square corner ticks (#1f6fb2)
- **visual embedding**: a tall thin bar made of small colored stripes (a list of numbers), always violet, never drawn like a word chip (#8b7cf6)

## 1. The thousand-step ruler

The street picture fills most of the stage, with a ruler along its top edge and one down its left edge, and a single row of answer chips growing underneath it. At the start it is bare. By the end it carries a blue box around the red car, and the row below it holds the whole answer: phrase, markers and four amber coordinates. It is an example picture (1000 wide, 600 tall), not a model result.

0. “Finding the red car means choosing both an object and a place in the image.”
   The street picture draws on from left to right. A lilac chip 'the red car' appears above it. A crosshair slides to the red car. [choosing both an object and a place]: the chip glows on 'object' as it touches the car, and the crosshair settles on the car's middle on 'place'.
1. “The grounding model describes that place with a shared vocabulary of coordinate tokens.”
   Under the picture an empty row of dashed slots appears. A scrolling shelf of chips slides in beside it: ordinary word chips ('the', 'red', 'car') sitting in the same shelf as amber chips <0> <1> <2> … The shelf gets one bracket [shared vocabulary of coordinate tokens]. The word 'token' gets its plain meaning beside the shelf.
2. “Each axis uses one thousand positions, numbered from zero through nine hundred ninety-nine.”
   A ruler draws along the top edge and another down the left edge. [one thousand positions]: ticks fill in and only the end labels 0 and 999 come on. A small magnifier circle opens on the left ruler near its middle and shows a few single steps as separate unlabelled notches. [zero through nine hundred ninety-nine]: the first tick '0' and the last tick '999' pulse in turn.
3. “A point needs two coordinates: one across the image, and one down.”
   The crosshair sits on the red car at its middle. [one across]: a dashed line runs from it up to the top ruler and an amber chip <300> lifts off and drops into the first slot of the row. [one down]: a dashed line runs to the left ruler and chip <425> drops into the second slot. The two slots are bracketed 'point'.
4. “A bounding box needs four coordinates, marking its top-left and bottom-right corners.”
   The point's two chips fade. [A bounding box]: the single crosshair splits into two blue corner ticks. [top-left]: one corner flies to the red car's top-left and chips <100> <200> drop into the row. [bottom-right]: the other corner flies to the bottom-right and chips <500> <650> drop in. The four slots are bracketed 'box'. The blue rectangle draws itself between the corners.
5. “These numbers are atomic tokens, so each coordinate takes one place in the output sequence. On the paper's average score, tokens reach 73.68; typed digits reach 71.21 and run at a quarter of the speed.”
   The camera pushes in on the third chip, <500>, which glows. [atomic tokens]: the chip is shown as one solid block that cannot be split, with '= 1 token' beside it. [one place in the output sequence]: a numbered position marker '1' sits under the chip. Then two score bars appear side by side, each labelled with its name: 'coordinates as tokens' and 'coordinates as typed digits', showing the paper's two averages. A small '¼ speed' tag sits on the digits bar.
6. “The phrase and its coordinates travel together, wrapped in explicit boundary markers.”
   Camera pulls back. The lilac chip 'the red car' flies from above the picture into a row of its own, just above the coordinates. [wrapped in explicit boundary markers]: teal marker chips snap on at both ends of the phrase and at both ends of the four coordinates, one at a time, so the answer reads as two bracketed groups.
7. “When the requested target is absent, the same format carries the word none instead of coordinates.”
   The red-car answer dims. A new yellow phrase chip 'the yellow car' appears and a yellow crosshair sweeps left to right across the picture [absent], finding nothing. A new row appears under the dimmed one with the same two teal markers around a single white chip 'None'.
8. “Each step is about a thousandth of the picture's width or height, so a few steps move a small box a lot. The paper says tiny-box precision is still a clear gap.”
   The yellow row fades; the red-car answer returns. The camera pushes in on a made-up tiny box in a corner of the picture, drawn as a thin outline with its grid width written on it. [a thousandth]: a bracket spans one step between two ruler notches. [a few steps move a small box a lot]: the box's right edge slides five notches and the box visibly bulges, with the sum written beside it. Then a quiet tag fades in.
9. “A location has become a short, structured sequence that a language model can learn to generate.”
   Camera returns to the full picture. The tiny box vanishes. Everything else fades back so the last frame is clean: the street picture with the blue box round the red car, and directly beneath it the whole answer as one tidy row, phrase and markers and the four amber chips. [short, structured sequence]: a thin line under the row measures it as one short strip. One big label fades in.

## 2. An image becomes a sentence

The street picture again, exactly as chapter 1 ended: the red car with its blue box and the answer row beneath. The box and the answer row clear away, and the picture itself is then cut into a grid of tiles, which merge into groups and stream upward as violet bars into a long input row beside the word chips. The picture ends as the input row, with the answer row growing out of it one chip at a time, and the whole thing sketched as image and phrase in, answer out.

0. “The released client sends an image and a referring phrase together to the model service.”
   The picture sits as chapter 1 left it: red car, blue box, the answer row beneath. The box and the answer row fade out, leaving the plain picture. A lilac chip 'the red car' slides up beside it. [sends an image and a referring phrase together]: both slide as one pair into a plain panel on the right labelled 'model service'.
1. “A vision encoder turns the image into a grid of visual features.”
   The picture is brought back out of the panel and a grid of 10 columns by 6 rows of tiles draws over it. [A vision encoder]: a violet frame 'MoonViT-V2' sweeps over the picture and each tile fills with its own color, the way a mosaic does. [grid of visual features]: the tiles are labelled as a whole 'features'.
2. “The projector groups neighboring features in squares of two by two.”
   [groups neighboring features]: thick lines draw around squares of four tiles, two across and two down, and the whole mosaic regroups into a smaller grid of 5 columns by 3 rows. One square is lifted out and shown as four tiles folding into one slot. A tag names the part doing this.
3. “Two learned layers transform each merged group into the language model’s embedding space.”
   One lifted group runs through two stacked plates, 'layer 1' then 'layer 2' [two learned layers]. Each plate visibly reshapes the group's colours. [language model's embedding space]: it comes out the far side as a tall thin violet bar, and the same happens in quick sequence to the other groups, until a row of violet bars stands there.
4. “Those visual embeddings fill image positions in the input sequence, alongside the words of the query.”
   A long input row builds across the middle of the stage. [fill image positions]: the violet bars drop into the first slots of the row, in reading order. [alongside the words of the query]: word chips for the phrase ('the', 'red', 'car') drop into the next slots. A bracket over the violet part reads 'image', over the words 'query'.
5. “The language decoder predicts the next output token using the image, the query, and the tokens already written.”
   A large block labelled 'decoder' sits over the right end of the input row. [predicts the next output token]: an empty output row starts under it and a cursor blinks at its first slot. [the tokens already written]: the first chips drop in one at a time, and each time a thin line from the finished chips loops back into the decoder's input before the next chip appears.
6. “Labels, boundary markers, and coordinates all come from that same output vocabulary.”
   The output row fills to the full answer: lilac phrase chip, teal markers, amber coordinates <100> <200> <500> <650>. [labels, boundary markers, and coordinates all come from]: three coloured brackets under the row, then a single wide bracket joins all three and is labelled with one name.
7. “In the paper’s supervised stage, examples teach the model to match locations and follow the output format.”
   The decoder block shrinks to one side and a small stack of example cards slides in, each a little picture with its answer row under it, drawn as a sketch. [supervised stage]: cards feed in one by one. [match locations]: a card's blue box lights up beside its coordinate chips. [follow the output format]: the markers on its answer row light up.
8. “Reinforcement training then scores sampled answers for localization, target coverage, and structured output quality.”
   The cards clear. One picture with its phrase sits at the left and [sampled answers] eight small answer rows fan out to its right. Each row gets a score bar. [localization, target coverage, and structured output quality]: each bar is split into three coloured parts with those three names. The best rows' bars grow, the others shrink. A tag gives the idea.
9. “The released inference path uses those learned weights to generate a grounding answer for the image and phrase.”
   Everything fades except a clean left-to-right sketch. [released inference path]: the picture and the lilac phrase chip on the left, a block 'learned weights' in the middle, and the answer row with the four amber coordinates on the right. [generate a grounding answer]: a single arrow runs left to right through all three and the answer row's chips light up in turn. This is the last frame: image and phrase in, answer text out.

## 3. A box must survive the parser

One long strip of answer chips runs across the middle of the stage, large, with the street picture beside it. A reading head scans the strip from left to right, and the strip is stopped, passed, or rejected by what the head finds. At the start the strip is plain text beside a picture with no box. At the end the passed strip's four numbers have flown back onto the picture and a box sits around the red car.

0. “A generated answer is still text. The client checks its structure before treating it as a prediction.”
   The picture sits to one side as before, with no box. The finished answer strip arrives from the left, as chapter 2 left it: lilac phrase chip, teal markers, amber coordinates. [still text]: a plain grey label 'just text' sits over the strip. [checks its structure before treating it as a prediction]: a gate frame labelled 'client' draws round the strip's end, with an empty tray beside it marked 'prediction'.
1. “The parser reads the whole response, requiring the phrase and coordinate boundaries in the right places.”
   A reading head, a bright vertical line, sweeps the strip from the first chip to the last. [phrase and coordinate boundaries in the right places]: each teal marker lights green as the head passes it and a small check appears. [the whole response]: the head ends at the very last chip and a 'reached the end' tick appears.
2. “For a box, four coordinates must stay within the grid and describe corners with positive width and height.”
   The head stops on the four amber chips. A small copy of the picture's grid appears with the box's two corners. [stay within the grid]: each chip gets a green check against a bar marked 0 to 999. [positive width and height]: two short sums light up beside the corners.
3. “A missing target remains a valid structured answer, with no box to draw.”
   The strip is replaced by the yellow-car strip: markers around a white chip 'None'. The reading head runs it and everything checks green. [valid structured answer]: the strip slides into the prediction tray. [no box to draw]: the picture beside it stays bare, with the empty tray beside it.
4. “An out-of-range coordinate stops the parse, and the client clears the predictions.”
   A new strip with the same phrase and markers but the third chip reading <1000> in red [out-of-range coordinate]: a red bar marked 0 to 999 shows the chip landing beyond its end. The reading head hits it and stops with a thud and a red X. [stops the parse]: the rest of the strip greys out. [clears the predictions]: the tray empties and the picture stays bare.
5. “Even a well-formed answer is rejected when generation ends without the normal stop signal.”
   The good red-car strip returns and passes every check, all green. [Even a well-formed answer]: a stamp 'well formed' lands on it. [generation ends without the normal stop signal]: a tag at its end shows the writing was cut off, with the place where the stop signal should be drawn as a dashed empty slot. A big red 'rejected' lands on the strip and the tray stays empty.
6. “Accepted coordinates scale back to pixels using the image width and height: divide by 999, then multiply by the size minus one.”
   A fresh good strip passes both gates and the four amber chips lift off it and fly across to the picture. [scale back to pixels]: the picture gets a ruler on top reading 0 to 999 pixels wide and one down the side reading 0 to 599 tall, and each chip becomes a number on it with its sum written beside it. [using the image width and height]: the picture's width 1000 and height 600 are written on it.
7. “The visualizer draws the recovered box onto the original image.”
   [draws the recovered box]: a blue rectangle draws itself on the picture corner by corner at the pixel positions just found. The scale sums and rulers fade, leaving the picture with a clean box around the red car.
8. “Passing these checks proves the answer is well formed and complete, not that the right object was found. Training scores that by overlap: the area two boxes share, divided by the area they cover together.”
   The picture is still showing the blue box. Two green ticks light up beside the strip: 'well formed', 'complete'. [not that the right object was found]: a third slot, 'right object?', lights up grey with a question mark, and then a second example box, labelled 'an example of a wrong box', appears around the blue car; it gets the same two green ticks. Then a short tag appears for the parser's limit and a second for how the model is scored.
9. “The phrase becomes tokens and the image becomes visual embeddings. The answer's tokens pass a strict parser, and their coordinates return to the image.”
   The wrong box and the question tags clear. The last frame is the full journey in one clean image: on the left the picture and the lilac phrase 'the red car', then the strip in the middle with the passed checkmark gate, and on the right the picture again with the box on the red car. [The phrase becomes tokens]: the phrase chip splits into small word chips along the strip. [the image becomes visual embeddings]: the picture beside it turns into a row of violet bars, not chips. [The answer's tokens pass a strict parser]: only the strip goes through the gate. [their coordinates return to the image]: the four amber chips fly back to the picture.
