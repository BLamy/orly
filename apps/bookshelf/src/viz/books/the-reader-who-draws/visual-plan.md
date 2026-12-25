# The Reader Who Draws: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Near-black stage, soft glow, nothing crowded. One big object per chapter. Static is always the same grey grain. Numbers are large and sit beside the thing they measure.

- **the reader**: a tall stack of thin glowing plates, seen from the side, always at stage left of centre (#5fd0c5)
- **the head**: a small bright block set on top of the reader's stack, about an eighth of its height (#ffd166)
- **the canvas**: a square of grey static that clears into a picture of a street with a sign (#8a93a6)
- **raw detail**: a thin orange pipe that carries fine grain from the canvas into the head (#ff8a5b)

## 1. The Reader Who Forgot

The reader, a tall stack of glowing plates, with a photo of a street in front of it. Six small score cards float beside it. Beside the reader a drawing machine is first bolted on, then replaced by a brush wired into the stack itself. As drawing is added the plates dim one by one and the score cards sink. The last frame: the dimmed stack with one card badly sunk.

0. “Some chatbots can read pictures. Show one a photo of a street, ask what the sign says, and it tells you. Let's call this kind of model the reader.”
   Black stage. The reader rises on [read pictures]: a tall stack of thin glowing plates. A photo of a street slides in front of it. On [sign] a small bubble pops out of the photo's shop sign and reads the word Open.
1. “Now ask it to draw a picture instead. That's a different job, and adding it to a reader turns out to be hard.”
   A blank square frame appears beside the photo on [draw]. The reader's plates flicker, as if searching, and nothing appears in the frame.
2. “One fix is to bolt on a second model that does the drawing. The reader only sends it guidance, and the second model paints.”
   A boxy amber machine slides in on [bolt on] and clamps to the side of the reader. A thin line of light passes from the reader to the machine on [guidance]. The machine fills the frame with a picture on [paints].
3. “So here is the question for this book. Can a model that reads pictures learn to draw them, without forgetting how to read?”
   The amber machine unclamps and drops away on [question]. The reader stands alone again. The question types across the top of the stage and stays there for the rest of the book.
4. “The other fix is to train one model to read and draw. Then nothing is bolted on. But the team measured what that costs.”
   A brush grows out of the reader's own top plate on [train one model]: no outside machine, just a brush wired into the stack. Six small score cards rise beside the stack on [measured].
5. “They tried it after 10,000 training steps, on six reading tests. With drawing added, the model scored lower on every one.”
   A small tag appears under the cards on [10,000 training steps]. All six cards sink a notch together on [lower on every one]. The reader's plates dim slightly.
6. “The biggest drop was on a test called HallusionBench, from 0.39 to 0.21, where higher is better.”
   The six cards stand in a row, each with its test name under it. On [biggest drop] the HallusionBench card lifts out and enlarges to fill the stage while the other five stay dim behind it. Its bar reads 0.39 on [0.39], then drops on [0.21] to 0.21.
7. “Across all six, the average fell from 0.60 to 0.53. Learning to draw had cost it some of its reading.”
   The six cards slide into one wide bar on [average] that drops from 0.60 to 0.53 on [fell]. On [cost it some of its reading] several of the reader's plates dim, though none go dark.
8. “A team at Baidu built a model called Beers to keep the reading while adding drawing. Its core choice is to keep the reader's own eyes and language model, not swap in new ones.”
   The title Beers is stamped under the stack on [Beers]. The brush retracts and the stack's plates relight to full glow on [keep the reader's own eyes]. Last frame: the full-glow reader alone, with the question still across the top.

## 2. Same Reader, Small Head

The reader stack stands at left with a small bright head on top. Above it a square canvas starts as grey static. Step by step, a guess of the finished street picture forms in the head, the static moves toward it, and the canvas clears. Last frame: the cleared street picture on the canvas, the head glowing on the stack.

0. “Beers keeps the reader it starts from: the part that looks at images, and the language model that thinks about them. Neither is swapped out.”
   The full-glow reader stands alone. On [the part that looks at images] the lowest plates light up in one tint, and on [the language model] the upper plates light up in another. On [Neither is swapped out] both tints stay put and the words appear.
1. “To draw, it starts from the opposite of a picture: a canvas of random static.”
   A square canvas of grey grain fades in above the reader on [static]. It shimmers. No shape is visible anywhere in it.
2. “The same eyes and language model take in that static, along with a note of which step it's on and your written request.”
   A beam runs from the canvas down into the reader's plates on [take in that static]. A small step tag on the beam shows on [which step it's on]. A caption line types beside it on [written request], for example a street with a shop sign, marked "an example".
3. “On top sits one new piece, a small drawing head. It takes what the reader understood and guesses the finished picture.”
   A small bright block settles on top of the stack on [small drawing head]. On [guesses] a faint ghost of the finished street picture appears beside the canvas, flickering.
4. “The head is small: half a billion new settings, next to the reader's four billion.”
   The head is held up beside the reader on [half a billion], and the stack's height beside it on [four billion]: the head is about an eighth of the stack.
5. “At each step the head guesses the finished picture. The model takes a small step toward that guess, looks again, and guesses again. Clearing static a step at a time is called denoising.”
   A ghost of the finished street picture flickers beside the canvas on [guesses the finished picture]. The canvas grain shifts a little toward it on [small step]. The beam runs down again on [looks again] and a new ghost appears on [guesses again]. Over the line the street picture clears. On [denoising] the word appears under the canvas.
6. “It draws in small square tiles of the picture, called patches. For each one, the head predicts the red, green and blue value of every pixel.”
   A grid of faint lines cuts the canvas into square tiles on [small square tiles]. One tile lifts out and is enlarged on [called patches], showing its pixels. On [red, green and blue] its pixels split into three tinted layers.
7. “Some image models draw a short code instead, made by a second model, a variational autoencoder, or VAE, that squeezes pictures down. They decode it later. Beers skips that and draws pixels directly.”
   A small side machine labelled with the word shown in text squeezes the canvas into a tiny code on [squeezes pictures down], then the code expands back on [decode it later]. On [skips that] the side machine falls away and the head's guess goes straight to the canvas.
8. “Ask this same model a question about a photo and the head stays out of it. The reader still answers, though some of its scores fell.”
   The street photo returns beside the reader on [question about a photo]. The head lifts off the top of the stack and slides aside, dark and idle, on [the head stays out of it]. A small answer bubble rises from the bare stack alone on [still answers]. On [scores fell] seven named pairs of bars appear (the starting model as an outline, Beers filled) and the four filled bars that sit below their outlines are marked.
9. “That's the whole design. But in pixel space, one dial inside the head found a way to cheat, and fixing it took the next idea.”
   The head slides back onto the stack and glows. The canvas now shows the cleared street picture. A small dial lights up on the head on [one dial inside the head]. On [cheat] a thin orange pipe snakes from the canvas straight into that dial, skipping the reader. Last frame: the finished picture with the orange pipe plugged into the head's dial.

## 3. The Gate That Cheated

The junction inside the head: a thick glowing tube of meaning from the reader runs left to right, and a thin orange pipe of raw detail joins it through a dial. The dial is stuck wide open early, then the pipe is narrowed and the dial behaves. Finally the head's output tiles are shown with seams, which three smoothing plates remove. Last frame: the narrowed pipe, a dial rising smoothly, and a seamless picture.

0. “The drawing head gets two kinds of input. The first is the reader's understanding of the scene: what the picture should mean.”
   The junction fills the stage. A thick teal tube arrives from the left on [reader's understanding], carrying the shapes of the scene. Label on the tube is shown in text.
1. “The second is raw detail, taken straight from the noisy picture before the reader has thought about it. Fine grain, in other words.”
   A thin orange pipe joins the tube from above on [raw detail], carrying speckled grain. A tiny crop of the noisy canvas sits at its source on [noisy picture].
2. “A dial called the gate sets how much detail gets in: one number per patch, set from the meaning by two small layers whose output starts at zero.”
   A round dial appears where the pipe meets the tube on [dial], marked shut at one end and open at the other. The word appears on [gate]. Under the junction a grid of tiny dials, one per patch, each show a single number on [one number per patch]. Two thin plates between the Meaning tube and the dial light up on [two small layers]. The needle rests at shut on [starts at zero]; training later moves it, but that is not spoken.
3. “Early on, the picture is mostly static, so the detail is mostly junk. You'd want the gate nearly shut, then opening as the picture sharpens.”
   The speckled grain in the pipe turns to coarse junk on [mostly junk]. The needle rests near shut on [nearly shut], then slowly rises as a tiny canvas in the corner clears on [sharpens]. Labelled as what we'd expect, in text.
4. “Without a limit on that detail, its share of the output peaked early, while the picture was still junk, then dropped sharply.”
   A line chart draws under the junction as the picture clears from left to right. On [peaked early] the detail's share spikes high at the start. On [dropped sharply] it falls away. Axis labels are shown in text.
5. “The authors say raw pixels carry so much detail that the gate leaned on it too hard and drowned out the reader's meaning. They call it a generation shortcut.”
   On [leaned on it too hard] the orange pipe swells and floods over the teal tube. On [drowned out] the teal tube dims to a trickle. The words shown in text appear on [generation shortcut].
6. “Their fix is a narrow pipe, a bottleneck: each patch's 1,024 detail numbers are squeezed down to 64, then expanded back.”
   The orange pipe pinches to a thin neck on [narrow pipe], with the figure 1,024 on the wide side narrowing to 64 on [squeezed down to 64], then flaring again on [expanded back]. The word shows under the neck on [bottleneck].
7. “With less room, the detail has less sway over the meaning. Now its share starts low and generally rises as the picture clears.”
   The teal tube regains full glow on [less sway over the meaning]. The chart redraws: the detail's share starts low and rises on [rises as the picture clears], the opposite of before. A faint line of the old curve stays behind it.
8. “A second problem was seams. The head's last step writes each tile's pixels separately, so tile edges can show. Three more layers look across all the tiles at once and smooth them.”
   The junction slides away. One plain picture (a smooth sky-to-ground gradient) is cut into a grid of tiles, each filled in on its own on [writes each tile's pixels separately]. A zoom lens opens on one tile boundary, where a bright step in shade runs along the edge, on [tile edges can show]. Three thin plates sweep across the whole grid together on [look across all the tiles at once]. The same zoomed boundary is shown beside the first, now with the step gone, on [smooth them]. Hold the before-and-after pair for a beat.
9. “After a short drawing-only run, English text in pictures scored 0.095 without those three layers and 0.275 with them.”
   Two made-up sample pictures of a sign sit side by side, labelled "an example". The left on [without those three layers] has garbled letters under the score 0.095. The right on [with them] is closer but still wrong in places: the letters are mostly readable, with one broken and one missing, under 0.275.
10. “Those two fixes were about drawing. Keeping the reading intact took a different trick.”
   The narrowed pipe, a dial rising smoothly, and the smoothed tile edges sit together on [two fixes]. The reader stack at the far left dims on [reading intact]. Last frame: the repaired junction with the dimmed reader behind it. Do not claim drawing is solved.

## 4. Keeping Both

The reader stack at centre, with the street picture it drew floating beside it. A photo is first masked in patches and refilled. Then score bars stand beside the stack: before drawing, after drawing, and after the fill-in game. Finally small rival bars appear for the comparisons. Last frame: the full-glow reader with the head on top, a drawn picture beside it, and the question answered across the top.

0. “In training, Beers plays a game: hide part of a photo, and ask the model to paint the missing part. That's called masking.”
   The street photo appears beside the reader. On [hide part of a photo] a few grey squares cover parts of it. On [paint the missing part] the head fills the squares back in. The word shows on [masking].
1. “To fill the gap, the model has to use what it can still see and what the caption says. So drawing leans on reading.”
   Beams run from the visible parts of the photo and from a caption into the reader on [what it can still see]. The refilled squares glow where the beams land on [drawing leans on reading].
2. “In that early run, adding the game brought the average on those same six reading tests back up, from 0.53 to about 0.62.”
   The wide average bar from chapter 1 returns beside the stack, sitting at 0.53 and marked with the run's size. On [brought the average] it climbs to 0.62 and the reader's plates relight.
3. “That's a little above the 0.60 of a model trained only to read. HallusionBench, the biggest drop, is back to 0.39. Only MMBench still scored lower than that model.”
   A marker for the reading-only model sits at 0.60, just under the new bar, on [0.60]. The HallusionBench card from chapter 1 returns, shown as the small drop it was, and on [back to 0.39] its bar climbs from 0.21 to 0.39, level with its old marker. On [MMBench] one other card, named MMBench, stays a hair below its own marker.
4. “The finished model beats the original reader on some tests and trails it on others. Reading text inside images fell the most, from 88.1 to 82.7, where higher is better.”
   Beside the reader a ghost copy of the original appears on [original reader]. Seven small paired bars rise on [some tests], each pair named underneath (MathVista, MMBench, RealWorldQA, MMStar, HallusionBench, AI2D, OCRBench): the original as an outline, Beers as a filled bar; three filled bars taller, four shorter. One pair is highlighted on [Reading text inside images] and falls from 88.1 to 82.7.
5. “On an English drawing test, Beers scores 48.58. Qwen-Image, a much larger model that only draws, scores 48.48. In Chinese it falls a little behind.”
   Two flat score bars of the same scale stand side by side: Beers on the left on [Beers scores 48.58], Qwen-Image on the right on [48.48], each with its name under it. They are nearly level. A separate small panel beside them, headed "size", shows two blocks, 4B + 0.5B and 20B, on [much larger model]. On [In Chinese] the Qwen-Image bar edges slightly ahead; no Chinese numbers on screen. Draw no block that stands taller than a bar.
6. “Editing is where it trails. On an image-editing test, ImgEdit, Beers scores 3.66. UniSpace, another model that reads and draws but is over three times the size, scores 4.28. Higher is better.”
   A made-up before-and-after edit frame of a car, labelled "an example", replaces the drawing pair on [Editing is where it trails]. Two flat bars of the same scale rise beneath it, each named: Beers at 3.66 on [Beers scores 3.66], UniSpace, clearly taller, at 4.28 on [4.28]. On [over three times the size] a small size panel shows 4B + 0.5B beside 8B + 8B, UniSpace's block visibly more than three times Beers'.
7. “The answer is mostly yes. Reading mostly held: higher on three of seven tests, lower on four, and text inside images fell most. It matched Qwen-Image at English drawing, and trailed UniSpace at editing.”
   The question across the top lights up and a single word, mostly, appears beside it on [mostly yes]. Beside the reader the seven named pairs of bars from earlier in this chapter return, original as an outline and Beers filled, on [higher on three of seven tests] and [lower on four]; the text-in-images pair is marked on [text inside images]. Then the two English drawing bars, level, on [matched Qwen-Image], and the two editing bars, Beers lower, on [trailed UniSpace].
8. “Beers didn't bolt on a second artist. A small head shares the reader's own eyes and language. It taught the reader to draw.”
   The stage empties to the reader with the head on top and the drawn street picture beside it. On [bolt on a second artist] the boxy bolt-on machine from chapter 1 flickers in beside the stack as a faint ghost and fades away. On [shares the reader's own eyes] the lowest plates light in the tint they had in chapter 2, and a thin line joins them to the head. The words appear on [taught the reader to draw]. Last frame: the full-glow reader, the head, a drawn picture, and those words.
