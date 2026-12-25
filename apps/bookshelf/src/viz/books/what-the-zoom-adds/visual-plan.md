# What the Zoom Adds: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Near-black stage, very little text, large shapes. Blocky always means detail lost; sharp always means detail kept. Sky-blue always means a chosen place. Gauges are thin, with the one number being spoken drawn big beside them.

- **the photograph**: one huge street photograph in fine pale grey-blue line detail, larger than the stage so its edges run off-screen, with a tiny shop sign far back in it (#9fb3c8)
- **the model's view**: the same photograph squeezed into a small square of big blocky cells, kept in one corner; the tiny sign is always a smudge here (#5c6b7a)
- **the box**: a thin sky-blue rectangle outline with corner ticks, always the same colour as the accent (#8fd3ff)
- **the crop**: a small sharp square with a bright white border, lifted out of the full-size photograph by a thin line; the sign is readable in it (#f2f8ff)
- **black square**: a flat black square with a thin grey outline, used when the crop is swapped for nothing (#2a2f36)

## 1. A Photo Too Big to See

One huge street photograph fills and overflows the stage. It is squeezed into a small blocky square in the corner, where a tiny sign turns into a smudge. A sky-blue box is drawn around the smudge, and the same box lifts a sharp square out of the full-size photograph. Last frame: the huge photo with its sky-blue box, the blocky view, the sharp crop between them, and the question in white underneath.

0. “Take a photograph of a street, far bigger than any screen. Somewhere deep in it is a small shop sign, and you ask a model to read it.”
   Black stage. One huge street [photograph] fades up and spills past the edges of the frame. Far back in it, a tiny [small shop sign] is drawn in fine line detail.
1. “A model can't take in every pixel. Before it reads anything, it squeezes the photo down to a fixed number of pixels.”
   A small coarse square, the model's view, appears in the corner as the big photograph [squeezes] into it row by row. A hard frame is drawn around the square to show the fixed size.
2. “Squeezing loses detail. The sign becomes a smudge, and a model that reads only the squeezed view can't bring it back.”
   Inside the small square the fine detail falls into blocky cells. The tiny sign turns into a [smudge] of two or three blocks. A faint arrow back toward the photograph is drawn, then crossed out on [bring it back].
3. “Your eyes don't work that way. Only a small spot of what you see is sharp, so you pick a place in the blur and look there.”
   A small bright circle, a sharp spot, sits on the blocky view while everything around it stays coarse. On [pick a place] it slides across the blur and settles over the smudge.
4. “Researchers taught models to do the same. The model draws a box on the squeezed photo where the answer should be. That step is called grounding.”
   On [draws a box] a sky-blue box is drawn on the blocky view around the smudge, corners first. The word [grounding] settles under it.
5. “Next, the box is cut from the original photo, not the squeezed copy, and resized to fit the model. That piece is called the crop, and the sign is sharp in it.”
   The same box appears on the full-size photograph, not on the blocky view, and a thin line lifts that patch out as a small square. On [cut from] it comes up sharp and is resized to the model's square, and on [crop] it takes its white border, with the readable sign, beside the blocky view.
6. “That sharp piece goes back to the model as a new image. The model reasons from it, then either answers or draws another box.”
   The sharp square slides back into the model's view as a second image. A small loop arrow leaves the model and ends either at an [answers] mark or at a fresh box drawn on the photograph.
7. “This loop is called thinking with images. The authors call it standard in image-reading models, and training it has raised scores on many picture-reading tests.”
   The box, the cut and the return are drawn once as a single circling arrow around the photograph while the name [thinking with images] types in. A short row of small score ticks rises on [raised scores].
8. “So here is the question this book follows. When a model zooms in on a photo, what is the zoom actually doing?”
   Everything dims except the photograph, its box and the sharp crop. White text types in on [what is the zoom actually doing].
9. “It could be a way of thinking: look, look again, reason in steps. Or it could just be a way to get back the pixels the squeeze threw away.”
   On one side of the crop a looping arrow labelled thinking circles, [reason in steps]. On the other the crop grows pixel by pixel as [pixels] drop into it from the photograph.
10. “The paper, Demystifying Thinking With Images, takes apart three models trained to zoom: Thyme, DeepEyes and Chain-of-Focus.”
   The paper's title types in small under the question, finishing as [Images] is said. Three small copies of the box fan out, one per [three models], standing on one slab tagged with their shared base model, which lands on [trained to zoom]. Each takes its name on its word, with one plain line under it: Thyme, DeepEyes, Chain-of-Focus. The three lines are not spoken, so they stay on stage, in body-size type, through the two seconds of quiet after the last word. Last frame: the huge photograph, its box, the sharp crop and the question, with the paper's title and the three names and their lines beneath.

## 2. Take the Zoom Away

The huge street photograph with its shop sign and sky-blue box stays on stage the whole chapter, and beside it a small outlined slot where the returned image lands. Over the chapter the slot's contents are swapped (the sharp crop, the whole photo again, a black square) while a thin accuracy gauge under the stage barely moves. A small everyday picture appears beside the street photograph, where switching the zoom off nudges the gauge up; back on the huge street photograph, switching it on lifts the gauge. Last frame: the small everyday picture with its zoom switch off beside the huge street photograph and its sign with the switch on.

0. “The authors take pieces away from models that are already trained. Nothing is retrained. The model just gets something different back.”
   The photo, its box and the sharp crop return. Beside them the returned-image slot is not empty: it holds the sharp crop from the first second, tagged 'normal: the crop'. On [something different back] the crop slides out of the slot, the slot is outlined empty and the tag changes to 'what comes back'. A thin accuracy gauge sits along the bottom of the stage.
1. “First, the model draws its box as usual. But what comes back isn't the crop. It's the squeezed view again, or a black square.”
   The box is drawn on the street photograph, over the shop sign. The returned slot fills one thing at a time: first the [squeezed view] again, then a flat [black square]. The whole-photo tile is the squeezed input, big blocky cells with the sign a smudge, not the sharp street, tagged 'whole photo, squeezed'.
2. “The logic: if zooming is a reasoning step, losing it should hurt everywhere. If it supplies pixels, it should hurt only where the photo was too big to see.”
   The gauge gets two predictions beside it: one bar that falls on every picture, [hurt everywhere], and one that falls only on the huge photograph, [hurt only where] the photo was too big.
3. “The tests come in two kinds: nine general ones, and four with huge photos. On the nine, swapping the crop for the squeezed view or a black square changes accuracy by only 0.04 points on average.”
   On [two kinds] the stage splits: a small ordinary picture (the cup and window) slides in, tagged [nine general ones], beside the street photograph, tagged [four with huge photos]. The street photograph then dims. On [On the nine] the slot in the small picture swaps between the sharp crop, the whole picture as the squeezed blocky view (not the sharp picture) and a black square, and the gauge needle stays put, moving a hairline tick of [0.04 points]. The swaps keep cycling, one every two seconds, until the next line says [black square], and the hairline gives a small pulse on each swap, so the stage never sits still.
4. “A trained model answers nearly as well even with a black square. The authors hypothesize that, once trained, the box it states is largely enough.”
   The slot holds the black square and the gauge barely moves. On [black square] the same swap moves onto the huge-photo tile and a second hairline lands on the gauge, just inside the 1 point tick, tagged 'huge photos too: under 1 point', which is what the viewer is told about the huge photos here. The sky-blue box on the picture glows on [box it states], as if the box itself carried the answer, under the hedged tag.
5. “Maybe extra rounds of looking help. Let a model look again with no zoom, and on the four tests with huge photos, DeepEyes and Chain-of-Focus gain under one point over a single look.”
   The slot closes and goes dark. The street photograph is tagged [four tests with huge photos]. A small loop arrow circles it [look again] with no box and no crop, and a tiny gauge bar nudges up by a hairline, [under one point], first for DeepEyes, then for Chain-of-Focus. The bar is measured from a small tag, 'baseline: answering directly, one look', which is the one name the stage uses for what the later lines call answering directly.
6. “On the nine general tests, answering directly, with no zoom, beats the full zoom loop by a little over a point, averaged over the three models.”
   The small picture, tagged [nine general tests], is back on stage, the dimmed street photograph beside it. A switch labelled zoom flips off for [no zoom], and the gauge rises by a short step, with no number on it.
7. “On huge photos it flips. There the full zoom loop beats answering directly by 6.45 points on average.”
   The huge street photograph returns with its box on the sign. The switch flips on for the [full zoom loop] and the gauge climbs to 6.45.
8. “So zooming isn't a general boost to reasoning. It pays off where the photo is bigger than the model can see.”
   Two pictures side by side fill the stage: the small everyday picture with its zoom switch off, and the huge photograph with it on. The box lights only on the huge one, where it [pays off].
9. “That hints at pixels. Yet swapping the crop changed little, even on huge photos. So test it: if pixels matter, gains should grow with how much bigger the photo is.”
   On [hints at pixels] a small tag 'a hint, not proof' lands beside the street photograph, and on [changed little] the sky-blue box glows with the tag 'box alone keeps most of the gain'. A thin double-headed bracket opens between the huge street photograph and the blocky view of it, on [how much bigger]. A gauge with a question mark waits beside it.

## 3. The Resolution Gap

The huge photograph with its sky-blue box fills the stage, and a small blocky copy of it, the model's view, sits in the corner beside a slider. As the slider shrinks the view, a tall gauge beside the photograph rises, until the view is so small it is a few near-black cells, the box lands off target and the gauge sags. Last frame: the photograph with its box on the sign, the blocky view, and the question of when a zoom is worth it.

0. “To test the pixels idea head on, the authors keep the photos fixed and change only the resolution of the input the model gets to see.”
   The huge street photograph and its sign sit unchanged, [photos fixed]. In the corner the model's blocky view appears with a slider beside it, ready to shrink or grow the [resolution] of the input.
1. “The first test uses 151 questions about huge photos. Each crop is cut from the original, 7,680 pixels on its long side, so it can hold detail the view lost.”
   A sky-blue box lands on the photograph and a sharp square lifts out of the [original]. The blocky corner view sits beside it, smeared at the same spot. The original is tagged with its long side.
2. “Take the long side of the original the crop is cut from, and divide it by the long side of the model's view. That ratio is the resolution gap.”
   A double-headed bracket opens between the photograph's long edge and the blocky view's long edge, and the words [resolution gap] appear over it with a plain 'original divided by view'.
3. “Shrink the model's view so the gap widens from 2 times to 15 times, and the zoom grows more useful.”
   The slider slides left. The blocky view carries its own size, printed on it in body-size type from the start: 3,840 px, with '7,680 px' still on the original, so the 2 times is plainly 7,680 over 3,840. The view then shrinks to a tag of 512 px and the bracket [widens]; its end label counts up from [2 times] to [15 times] as it goes, and the gauge beside the photograph rises. The 3,840 px tag stays until the 512 px tag replaces it on [15 times].
4. “For Chain-of-Focus, one of the three models, the gain over no zoom climbs from 1.99 points to 13.25 as the view shrinks and the gap grows.”
   The gauge beside the street photograph climbs from a hairline tick labelled [1.99] to a tall bar labelled [13.25]; the blocky view is by now a few big cells.
5. “Shrink the view much further and the gain falls back. The authors think the view is then too small to even find the target.”
   The view collapses to a handful of near-black cells. The box on the photograph drifts off to an empty corner; the gauge [falls back] as the model can no longer [find the target]. The bar stays down at 7.28, printed on it, with only the small dashed 'peak' mark above it, and it stays there, labelled, through the next line: it never climbs back up, dimmed or not.
6. “The authors suspect a zoom needs two things: a view clear enough to show where to look, and an original that holds detail the view lost.”
   Two small lamps stand beside the photograph. One lights over the [view clear enough] blocky square, one over the [original that holds detail]. With both lit, the box lands on the sign and the sharp crop lifts out. The gauge from the last line stays beside them, down at 7.28 with its label, and does not move; it is cleared only when the next line begins.
7. “Flip the test for Chain-of-Focus: keep the view fixed and shrink the copy the crop is cut from, until it is smaller than the view. The gain falls to 0.66 points, from 13.25.”
   The blocky view holds still. This time the [copy the crop is cut from] shrinks on the stage until it is smaller than the view; the crop lifted from it is no sharper than the view. The same gauge that stood at 13.25 sinks on [0.66 points] and stops at a small, visible stub, not at zero. The diagram is labelled: the dashed box is tagged 'view: 512 px, fixed', and the small mosaic that stands for the copy is tagged 'copy: 256 px'. The 'Chain-of-Focus' tag goes, to keep the stage at six labels; the bars read 'shrunk copy: 0.66' and 'full-size original: 13.25'.
8. “Now shrink the photos and stretch them back up. That helps only part of the way: DeepEyes scores 69.28 percent that way, against 82.72 on the full-size photo.”
   The blocky view is pulled bigger and smooths into a larger but still soft square on [stretch them back up]. Two bars grow from zero on one labelled scale: a grey one for the stretched view, printed 69.28 on [69.28 percent], and a taller green one for the [full-size photo], printed 82.72 on [82.72]. Both stand at full height before 'full-size photo' ends and stay until the line is over. Two small captions say what each bar is: under the green one 'full resolution', and on the axis title 'accuracy %; grey = avg of 256/512/1,024 px', which says the grey bar is the average of the three shrunk sizes.
9. “If zooming is for closing a gap, it should add little where there is none. So next, how often the models zoom anyway.”
   Last frame: the photograph and its box on the left with the sharp crop lifted out; on the right the small stub of the earlier flip test, with a copy smaller than the view, where the crop lifted out looks no sharper than the view, and a box hovers over [closing a gap]. The stub is tagged with the nearest case the paper measured, a gap of 0.5 times, and not with 'no gap'.

## 4. Zooming Only Where It Helps

The street photograph with its small shop sign stays at the side of the stage for the whole chapter. At the centre, a sharp, ordinary photograph with a tally in the corner. Again and again the sky-blue box is drawn and a crop lifts out that is no different from what the model already had. The tally climbs. Then one training photo is shown twice, a sharp full-size copy and a blocky shrunken copy, and only the blocky one gets a box; the tally slides down. Last frame: the huge photograph, its box on the sign, the blocky view and the sharp crop between them.

0. “The authors counted how often three trained models zoom, and how often the zoom was needed.”
   The street photograph and its shop sign stand dimmed at one side. At the centre a sharp, ordinary photograph has a tally in the corner. A box flashes onto it and a crop lifts out, again and again, ticking the tally on every [zoom].
1. “DeepEyes zooms on nearly every question, whatever the size of the picture.”
   The flashing box repeats on photos of every size, from a huge one down to a postcard-sized one, and the tally ticks on [nearly every question]. The tally carries its count in body-size type, 'zoomed on: 100.00% of questions', so the viewer sees how many ticks mean nearly all.
2. “Take the questions where it zoomed and have the same model answer them without a zoom. It was already right on about three in four of them.”
   The crops lift out one by one. For most of them a white tick appears beside the question before the crop arrives, on [already right], and a bar fills to about three in four. The rest of the bar, about one in four, is not left blank: it is marked in a different shade and tagged 'wrong without it: about 1 in 4', so the miss is on stage.
3. “Most of that zooming was unneeded. Each zoom adds another round and another image to the conversation.”
   The crops that matched the photo stack up beside it as a pile of identical [unneeded] squares, each one [another image] added to the conversation.
4. “In one run, the authors retrained Thyme. They shrank the training photo to a quarter of its width and height, but only for questions it can't answer without a zoom.”
   The word [Thyme] sits over the stage. One training photograph is shown twice: a full-size sharp copy, and a blocky copy tagged needs zoom, which is made to [shrank] down to [a quarter of its width and height], the two sizes drawn side by side and the small one tagged 'quarter size'. Only the blocky one gets the box. The 'easy' tag is not drawn yet.
5. “On those, the zoom is the only way to get the detail back, so that's where the model learns to use it. The easy questions keep the full photo and a direct answer.”
   On the blocky copy the crop from the original is the [only way] to get detail, and it lifts out. The sharp copy gets its 'easy' tag only when [easy] is said, then a [direct answer] and no box.
6. “Retrained this way, Thyme zooms 0.62 times per question. With its original training it zoomed 0.88 times.”
   A tally by the photograph, headed Thyme, reads [0.88] for the original training, then slides down to [0.62] as the box now appears only on the blocky copies.
7. “Pooled over its test sets, its accuracy was 70.9 against 71.5 for the original. The authors' statistical test can't tell that gap from chance.”
   Two bars stand beside the tally, labelled [original] and retrained, each with its number printed on top, 71.5 and 70.9, and a small step between their tops. A thin band over the step is marked as not separable [from chance]. The magnified strip that shows the two tops close up is tagged 'tops, magnified: 0.6 points apart', and the bar labels say 'original training', the same words as the last line, never just 'original'.
8. “And all of this comes from methods that all began with the same model, so treat it as a close look, not the last word.”
   The scene pulls back: small copies of the street photograph and its box, one per method, all standing on one slab labelled [same model]. On [not the last word] a small question mark in the sky-blue accent rises beside the slab with the tag 'open: would another base model agree?', a question the book asks, not one the paper answers.
9. “So here's the authors' answer. Zooming in is less a way of thinking than a way of getting back the pixels the squeeze threw away.”
   Everything else fades. The photograph, the box and the sharp crop remain, and the white words [getting back the pixels] settle between the blocky view and the crop.
10. “Think of the street photo: the squeeze took the sign, and the zoom is how the model gets it back.”
   Last image: the street photo, the blurred squeezed view laid over it with the sign a smudge, and the box around the shop sign opening like a window onto the sharp original. On [gets it back] the sign turns sharp. The only text is the line's own words.
