# The Tilted Room: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Near-black stage, sparse and quiet. One large object at a time, drawn with thin lines and soft glow. Amber is only ever the window and its pin, so the eye can follow one direction through every picture. Motion is slow and physical: the ball turns, the map peels off, blocks slide in.

- **Room ball**: A glass ball with a thin bright rim and a simple drawn room on its surface: a wall, a door, a ceiling lamp, and one window with a warm amber frame. The same room in every chapter. (#e8eef5)
- **Flat map**: The ball's surface unrolled into a 2:1 rectangle with faint latitude and longitude lines. The top and bottom rows are the poles. The window is always the amber shape on it. (#9fb3c8)
- **Window pin**: A small glowing amber pin stuck in the middle of the window. It marks one direction in space, and a thin amber thread joins its two places on two maps. (#ffb454)
- **Teacher map**: A flat map of the room kept upright and whole, with a calm teal outline. (#5ad1c5)
- **Student map**: A flat map of the same room tilted a quarter turn, so it looks stretched near the top and bottom, with about half of it covered by dark blocks. Coral outline. (#ff7a6b)
- **Score bar**: A slim vertical bar with a number on top that fills and drains to show a score out of 100. (#e8eef5)

## 1. The Window That Smears

One glass ball holding a drawn room, with an amber window on its wall. It unrolls into a flat map. Then the camera tilts: the ball turns a quarter turn, the room on it is unchanged, but the flat map beside it rewrites itself and the window slides to the top edge and smears into a long stripe. The last frame is the upright map and the tilted map side by side, the amber pin on the window in both, joined by one thread.

0. “Take a photo that sees in every direction, from the middle of a room. To store it flat, the sphere is unrolled into a rectangle, like a world map.”
   Black stage. A glass ball floats at the center with a simple room drawn on it and an amber window. On [unrolled] its surface peels off and flattens into a 2:1 rectangle, with the window in the middle.
1. “Now tilt the camera a quarter turn. The room hasn't changed, and nothing is hidden. Every direction still sees exactly what it saw before.”
   The flat map slides back onto the ball. The ball [tilt]s a quarter turn about a horizontal axis. The room on its surface is simply carried round: same wall, same window, nothing appears and nothing disappears.
2. “But look at the flat map. The window that sat in the middle slides up to the top edge, where it's stretched into a long smear.”
   The ball unrolls again beside its old flat map. On the new map the amber window [slides] up toward the top row and [stretched] across the whole width into a long pale-amber smear. The old map fades to a ghost behind it, and the smear stays on stage unchanged for the next two lines.
3. “An image model trained on ordinary photos reads the flat map, not the room. So the same window no longer looks the same to it.”
   A faint grid of small square patches is laid over the tilted map, next to the upright map with its window. The smeared window's patches [flat] go dim and wrong-looking: a red flicker runs over them, and a small key beside the map reads "red = reads differently".
4. “V-JEPA, a video model run on single pictures, outlines a room's parts. A match score measures overlap with the right labels. It scores 43 out of 100 when the room is upright, and 29 once it's tilted.”
   Beside the upright map, a slim score bar appears, titled "match score" with the caption "overlap with the right labels". The model's outlined regions are drawn over the right labels' regions, in two colors, and the overlapping part is lit. On [upright] the bar fills to 43 and the number 43 appears and stays. On [tilted] the map turns, a second bar of a different color rises beside the first to 29, and both bars and both numbers stay on stage together until the next line.
5. “Near the top and bottom edges of the map, where the stretch is worst, the match is far worse. There it scores 4 out of 100.”
   The tilted map's top and bottom bands light up with a thin coral outline. The score bar drains again, to a sliver, and the number [4] appears on it.
6. “One fix is to rebuild the model for spheres. But that throws away what ordinary models already learned from huge piles of ordinary photos.”
   A second, new ball model is drawn as a bare empty frame next to the ball. On [throws] it a stack of faint photo thumbnails, which had been feeding into the old model, slides away and vanishes.
7. “Another fix is to have specialist models label every room from many angles first. That preparation is costly, and it inherits their habit of expecting everything upright.”
   Many small flat views of the room, like tiles, are cut from the ball in a ring. Each gets a tiny label tag from a [specialist]. A coin stack grows beside the ring to show the cost, and every tile is upright.
8. “So here is the question. Can a model learn, with no labels, that a tilted room is still the same room?”
   Everything clears except the tilted map with its smeared amber window and the upright map beside it. The words appear above them as the [question].
9. “Here's something to hold on to. On the sphere, the window is the same direction in both maps. Only the flat maps disagree about where it sits.”
   An amber pin lights in the middle of the window on the upright map. An amber thread stretches across the gap to the smeared stripe on the tilted map and ties there, while the two flat maps [disagree] and the window sits in a different place on each. Last frame: both maps side by side, one pin on the window in each, one thread between them.

## 2. Ask an Upright Teacher

The room ball sits at the center of the stage with its amber pin. Two flat maps come off it. The teacher map is upright and whole. The student map is tilted a quarter turn and half hidden by dark blocks. The amber thread from the pin reaches each map at the window's place on that map. In the last frame the thread from the student's window to the teacher's window is lit, and the student's patches are glowing to match the teacher's.

0. “Here's the handle. A camera that only turns sees the same things from one spot. So every point in one view has a match in the other, and you can work out where.”
   The room ball with its amber pin. Two maps peel off it, one upright and one tilted, both drawn inside their own frames, and on [match] the same few small dots (door corner, lamp, window pin) light up on both maps at once, joined by thin amber threads.
1. “So a bit of arithmetic can say where any spot on the tilted map lands on the upright one. No depth. No guessing.”
   A single patch on the tilted map pulses. A small [arithmetic] rotation symbol turns it back along a thread, and the thread lands on one spot on the upright map, which pulses in answer.
2. “Now make two copies of a finished model. The teacher sees the whole room, upright. The student sees it tilted, with half of the map hidden behind blocks.”
   Two copies of one model appear as small glowing labels. The [teacher] label sits above the whole upright map in teal. The [student] label sits above the tilted map in coral, and dark blocks slide in until half of it is covered.
3. “Each copy turns small patches of the picture into lists of numbers that describe them. Those lists are called features.”
   A single patch on each map is lifted out and drawn as a short vertical strip of glowing bars of different heights: its [features]. The teacher's patch makes a teal strip and the student's makes a coral strip. The bars are labelled "made-up values".
4. “The student's whole job is to guess the teacher's features for the same direction. It never has to redraw the pixels, only describe them.”
   The coral strip of the student's patch and the teal strip of the teacher's patch, joined by the [same] amber thread, are pulled together. The coral bars grow or shrink until they match the teal bars one by one.
5. “Nobody trains the teacher directly. It's a slow average of the student's own past versions, so it changes only gently. That's why it's called a momentum teacher.”
   A faint trail of the student's earlier versions fades behind the coral map; the teal teacher label slowly [average]s them: its color takes a small step toward the student at each beat, never jumping. Label it momentum teacher.
6. “The tilt is random every time: any axis, anywhere up to a quarter turn. The student never gets to learn one fixed angle.”
   The student map [random]ly tilts to a different angle at each beat, around a different axis each time. The ball behind turns with it, always by less than a quarter turn. The teacher map stays upright and still.
7. “It starts from a model that is already trained, and makes just one pass over a pile of panoramas. None of their labels are used.”
   A single [pass] of panoramas streams under the pair of maps like a conveyor, each one a small thumbnail with an empty tag slot that stays empty. The tilted and upright maps keep updating as it goes.
8. “So the student must describe each direction the way the upright teacher does. What's left to decide is which directions to grade: the hidden ones, or the ones it can see.”
   Last frame: the student map with its dark blocks and the teacher map above it, thread joining the two windows. Half of the student's patches are the [hidden] ones behind blocks and half are visible; a faint grading mark waits above each half.

## 3. Grade the Part You Can See

The student's tilted map, half hidden by dark blocks, stays on stage the whole chapter. A score bar beside it rises as each grading switch is turned on: first a baseline at 33, then the hidden half alone, then the visible half alone with 46 against a faint 42 mark, then both at 47. In the last frame both halves glow teal-and-coral and the score bar stands at its highest.

0. “The obvious thing to grade is the hidden half. Guessing what sits behind a block means filling a gap from the context around it.”
   The tilted student map with its dark [hidden] blocks. Arrows from the surrounding visible patches curve into one block, and a question mark flickers inside it. The score bar is empty.
1. “But look at a patch the student can see. The tilt has smeared it, so it describes the smear. The teacher, looking upright at the whole room, describes the same patch differently.”
   One visible patch near the top of the student map is [smeared]. Its coral strip of bars forms one pattern. The thread runs to the same direction on the teal teacher map, whose strip of bars forms a clearly different pattern.
2. “Researchers call that mismatch feature drift: one window, two descriptions. Grading the visible patches is how you push it away.”
   The two strips of bars from the last line, coral and teal, sit side by side with a gap bracketed between them labelled [feature drift]. On [push] the coral strip slides toward the teal one and the gap closes.
3. “To test it, the authors switched each half on and off, averaging three runs. The baseline tilts the teacher too, and scores 33. That's a new run, not chapter one's untouched model.”
   The teacher map starts upright, and only when [tilts] is spoken does it turn to the student's angle, with a label "baseline: both tilted" arriving at that moment, not before. On [scores] the score bar next to the student map fills to a middling level and the number 33 appears beside it, left there as a faint baseline mark. On [new run] a dashed ghost line lower on the bar, labelled "untouched model: 29", shows it is a different starting point.
4. “Now keep grading the visible half against the tilted teacher, as in the baseline. Grade only the hidden half against the upright teacher, and the match score climbs.”
   The second teacher label disappears and the teal teacher stands upright again. Thread arrows run from only the dark [hidden] blocks to the teacher map, and the score bar climbs well above the baseline mark. No number is shown.
5. “Do it the other way. Grade only the visible half against the upright teacher, and it climbs to 46, against 42 for the hidden half.”
   The thread arrows swap sides: now from only the [visible] patches to the teacher map. The score bar climbs past the hidden-only mark, with the number 46 on top of it, and the hidden-only mark stays as a faint line below, labelled 42.
6. “Grade both halves, and the score reaches 47. Once the visible half is right, the hidden half adds only about half a point, and even that is borderline.”
   Thread arrows run from [both] halves. The bar creeps up a tiny step above the visible-only level and the number 47 appears on it, labelled "both halves". A small bracket marks the step above visible-only, labelled "about half a point".
7. “The kind of turn matters. Moving the target upright helps little when the camera spins sideways, because the map just slides. It helps far more for a quarter-turn tilt, which smears the window.”
   Two small versions of the map. On [spins sideways] the first map slides sideways with the window intact, its gain bar tiny. On [quarter-turn tilt] the second map smears the window to the top, and its gain bar is tall. No numbers are shown.
8. “So most of the lesson sits in the half the student can already see. A tilted picture distorts things in a specific way, and the upright teacher gives the student a target that corrects for it.”
   Last frame: the student map with its blocks, both halves lit, the visible half glowing brightest. A thick thread of amber runs from the visible patches to the teal map above, and the score bar stands at its highest. The glow is strongest on [the half the student can already see].

## 4. What One Pass Buys

The upright map and the tilted map of the same room, side by side, with a score bar under each. The gap between the two bars is large at first and shrinks as the chapter goes: 43 and 29 become 48 and 47. The window on the tilted map stays smeared and unchanged; only the bars move. Later the maps shrink to make room for a short wall of small labelled tiles for the sixteen models, one dim, and then a closing frame where the tilted map and the upright map are shown with matching bars.

0. “Take the model from chapter one, the one that lost so much when the room was tilted. After this training, the gap between upright and tilted nearly closes.”
   Two score bars, upright on the left and tilted on the right, drawn at the old heights. A bracket between their tops, the [gap], shrinks until the bars nearly match. No numbers are shown.
1. “With both halves graded, its match score on tilted rooms goes from 29 out of 100 to 47. The window is still smeared. What changed is the model, not the map.”
   The tilted map's score bar rises from 29 to [47], the 47 appearing only when the bar reaches it. The smeared window on the tilted map does not change at all, drawn exactly as in chapter 1; only the bar moves.
2. “Near the top and bottom edges, where the stretch is worst, it scored 4 before. Now it scores 39.”
   The top and bottom bands of the tilted map light up again in coral. A small polar score bar beside them rises from [4] to 39.
3. “All of that took one pass over 85 thousand panoramas, without using any labels. On a single graphics card the run took under half an hour.”
   The conveyor of unlabeled thumbnails from chapter two passes under the maps [one pass] only, with a counter on the right showing 85k. A small clock face sweeps a bit less than [half an hour]. The maps themselves keep holding their new bars.
4. “And you pay nothing extra when you use it. What comes out is the same size and speed as the model that went in.”
   On [nothing extra] the teacher map and the little predictor block fall away from the scene and fade. Only the student stays on stage, and its frame is drawn exactly the same size as before training, with a faint copy of the old frame outlined behind it to show they match.
5. “The same recipe was tried on 16 different models. It raised the tilted match score on 15 of them.”
   The ball shrinks to a corner and a wall of 16 small tiles appears, each a tiny pair of bars, before and after. On [raised] fifteen of them flash a rising bar in teal.
6. “On tilted rooms, one model got worse: a large depth model, Depth Anything, which judges distance. Its tilted score slipped a little, but its upright score and depth accuracy fell much further.”
   One tile, the last, [worse], turns coral and grows to fill the stage. Under it, three pairs of bars on one shared scale, each a pale "before" bar with a coral "after" bar beside it: tilted score (a notch shorter), upright score and depth accuracy (both far shorter). Each pair has its name and its two values printed. Its name, Depth Anything 3 Large, is written under the tile.
7. “It is built for a camera that turns in place. Walk through the room, or let things move, and the views no longer match exactly. The paper leaves that for later work.”
   The ball returns at center with its amber pin. A little walking figure steps [walk] to the side of the ball's center, and the amber thread between the two maps snaps and frays at the window. A small tag beside the figure reads "left for later work".
8. “On another model, repeated passes over mostly indoor rooms cost a street-scene test about ten points, unless updates were gentle.”
   A row of small indoor room thumbnails feeds in on a belt. Beside it two bars for a street-scene test (100 street panoramas) stand on one scale: "before" and "after ten passes", and the after bar [cost] drops by about ten points. A second "after" bar, labelled "gentle updates", stays almost level with the before bar.
9. “So yes, for a camera turning in place. On one model, V-JEPA, an upright teacher cut tilting's cost from about a third of the score to a few percent.”
   The upright map and tilted map come back side by side, the pin on each window, the thread between them taut again. Above the bars, on [one model], the label "V-JEPA 2.1 (large)" appears. Beneath the maps the two score bars from chapter 1 return: ghost bars at the old heights, 43 and 29, bracketed "a third lost", and solid bars beside them, nearly level at 48 and 47, bracketed [a few percent] lost. Both brackets are labelled in words.
10. “The camera turned. The room didn't. And now the model agrees.”
   The last frame. The ball [turned] a full slow turn while the room drawn on it stays itself, and on [agrees] the pin glows once on both maps; beside it the upright and tilted maps hold side by side, the amber pin in the same window on both, joined by one steady thread.
