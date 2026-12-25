# The Shared Map: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Near-black stage, one big sphere, very little text. Matching things glide together and sit touching; wrong answers are pushed away and drift off. Closeness is shown by distance and brightness, never by arrows or boxes.

- **the map**: One large dark sphere with faint latitude lines, always centered, turning slowly. Everything in the book is a point or a card sitting on it. (#2a3a40)
- **the sentence**: A short ribbon of amber text. When it becomes a point it is a gold dot with a soft halo. (#f2c14e)
- **a photo**: A small square card with a teal border and a simple picture inside. When it becomes a point it is a teal dot. (#5ad1c4)
- **a video**: A strip of three small square frames in a row with a pink border. When it becomes a point it is a pink dot. (#e07a9a)
- **a wrong answer**: A grey dot, or a grey card of the same shape as the thing it is pretending to be. (#8a949a)

## 1. A Rabbit in the Grass

The dark sphere that is the map, turning slowly. A gold point (the sentence) glows on it. Cards for a photo, a video and an article drift in around it. By the end the article card has been torn in two, its words on one side of the sphere and its picture on the other, with a thin gold thread pulled tight between the halves.

0. “Someone in WeChat searches for a rabbit in the grass. Somewhere there is a photo, a video and an article that all match.”
   Black stage. The sphere fades up, turning. A gold ribbon of text lands on it on [rabbit in the grass] and becomes a gold point. A photo card, a three-frame video strip and a text article card drift in from the edges on [photo], [video] and [article].
1. “To compare a sentence with a video, a computer first turns each into a list of numbers. Things that match should get lists that sit close together. That list is called an embedding.”
   Each card shrinks into a dot on the sphere, a [list of numbers] flickering beside it for a beat, with the label a list of numbers beside the digits. The gold dot and a teal photo dot slide until they sit [close together] and touch. The word appears on [embedding].
2. “The older way used two specialists: one model for words and one for pictures. Each makes its own list, and training lines the two up.”
   The sphere splits into two small hemispheres side by side. Left: a model for text, labeled [one model for words]; right: [one for pictures]. A gold dot on the left and a teal dot on the right are nudged until they sit at matching spots, on [lines the two up].
3. “That works for one sentence and one photo. An article mixes both kinds, and two separate models don't naturally handle that mix.”
   The two halves return to one sphere. An [article] card appears: a paragraph of amber text with a teal photo embedded in it. On [don't naturally handle] a crack runs through the card and the text half and photo half are torn apart.
4. “Or take a video with its spoken transcript. Two separate models give two separate lists, and nothing says what the pair means together.”
   A pink video strip with a line of transcript text under it, labeled video on [a video] and transcript on [spoken transcript] as each is said. On [two separate lists] it splits: a pink dot jumps to one side of the sphere and an amber dot to the other, far apart, with no thread between them.
5. “Newer work starts from a language model that already reads text, images and video frames in a single stream.”
   The torn halves fade to grey. A long horizontal stream enters from the left carrying amber word tiles, teal picture tiles and pink frame tiles mixed in order; it flows as a [single stream] through a tall dim shape (the language model) in the middle of the stage.
6. “So a team at Tencent's WeChat built one family of models for all of it, in three sizes. They call it WeMM-Embedding. Hand it a sentence, a photo, a video or a mix, and it gives back one list.”
   The dim shape lights up as [one family] with the name written on it. A sentence, a photo, a video and a mixed card go in one after another; each time a single dot lands on the sphere. A single gold thread stretches between the dots on [one list].
7. “So here's the question for this book. How do you teach one small model to put a sentence, a photo and a video in the same right place?”
   Only the sphere is left, with a gold, a teal and a pink dot scattered at random far from each other. They begin to drift toward one spot and stop short on [same right place], hovering a hand's width apart.
8. “A map like that is learned from examples. In a small test of three training choices, the one that mattered most was how examples are grouped for training, which sets each example's wrong answers.”
   The three dots settle together. Around them a ring of grey dots lights up, each a near-miss. On [small test of three training choices] three small cards (one task per batch, task instruction, duplicate filter) appear beside the sphere and the first one glows. On [wrong answers] the ring brightens and the camera slowly pulls back to hold the whole sphere with the gold dot at its center. Last frame: the sphere, the cluster of three dots, the bright ring of grey near-misses.

## 2. One Blank Slot

The same sphere, now with a single tall column standing over it: the language model reading a row of tiles. A blank glowing slot waits at the end of the row. Whatever lands in the slot drops onto the sphere as a point. By the end a batch of sentence-and-photo pairs sits on the sphere, each pair being pulled together while the others are pushed away.

0. “It starts from Qwen, a family of existing language models that can already read text, pictures and video frames in one stream.”
   The sphere shrinks to the bottom of the stage. Above it a tall pale column rises, labeled [language model] on the side, with a row of mixed amber, teal and pink tiles waiting at its foot.
1. “The input goes in as it came: words, picture pieces and frames, in the order you gave them.”
   The tiles line up in a row at the foot of the column, keeping their original order, and slide in [in the order]: two amber words, a teal picture tile, three amber words, a pink frame.
2. “Then the authors add one blank slot at the very end. Because the model reads left to right, that slot can see everything before it.”
   A glowing empty slot snaps onto the end of the row on [blank slot]. Thin light lines run from every earlier tile into the slot on [see everything before it]; none run the other way.
3. “What the last layer holds at that slot is the answer: a long list of numbers that stands for the whole input.”
   The row runs up through the column. At the top, a column of small numbers pours out of the slot on [last layer]. Faint number-strings stand beside the slot as the [list of numbers].
4. “That list is then scaled to length one, so it lands on the surface of a sphere. Now every input, whatever its kind, is a point on that same sphere.”
   The number column is drawn as an arrow from the sphere's center; on [scaled to length one] the arrow stretches or shrinks until its tip touches the surface and becomes a dot. Several dots, gold, teal and pink, appear at once on [same sphere].
5. “On that sphere, closeness is the score. Two points near each other means the model thinks those two things match.”
   A gold dot and a teal dot; a bright arc is drawn along the surface between them. On [closeness] the arc is short and glows; with a far-off pink dot the arc is long and dim.
6. “Training uses pairs, each a sentence and its true photo. A batch is a group of pairs the model sees at once, and it scores every sentence against every photo.”
   Five gold sentence dots and five teal photo dots, each sentence tied to its own photo by a faint line, sit on the sphere inside a soft ring on [batch]. On [scores every sentence against every photo] a thin arc lights between each gold dot and each teal dot in turn, short arcs (close) bright and long arcs dim, until a five-by-five weave of arcs is drawn.
7. “The model is marked on how far each sentence's own photo outscores the rest. That pulls the pair together and pushes the other photos away, except near-copies of the right one.”
   The gold dot's own teal photo glows on [outscores the rest] as its arc brightens past the other four. The true photo is drawn in to the gold dot on [pulls the pair together]; the other four teal dots are shoved outward and take a grey tint on [pushes the other photos away].
8. “That's called contrastive learning. Nobody has to hand-label the wrong answers, because the rest of the batch supplies them.”
   All five pairs finish moving: every gold dot sits touching its own teal photo, with the other photos spread around at a distance. The label arrives on [contrastive learning]. The grey wrong-answer tint is applied to the other photos on [wrong answers].
9. “The first stage does this on several hundred million pairs of many kinds, so the map covers words, photos, video and mixes of them.”
   The camera pulls back. The small batch becomes a vast cloud of pairs filling the whole sphere in pairs of amber/teal/pink dots, thickening on [several hundred million]. The sphere now looks dense and organised, with the same kinds of things in the same neighbourhoods.
10. “The authors call that a strong starting map. But how a batch is built decides which photos count as wrong answers.”
   Last frame: the dense sphere, with one gold dot and its teal photo touching at center. The whole sphere brightens once on [strong starting map]. A ring of grey dots around the pair is highlighted, and it pulses once on [which photos count as wrong answers], as if a different set of grey dots could be chosen.

## 3. Choosing What to Push Away

One gold rabbit-sentence dot at the centre of the sphere, and the ring of wrong answers around it. Beside the sphere, a tray of three recipe cards (one task per batch, task instruction, duplicate filter) from which one card is taken out at a time, each time with a score bar growing for what was lost. The ring first tightens to near-misses that crowd the gold dot, or flies off as easy decoys when tasks are mixed. Next two near-identical teal photos appear and one is freed from the ring. Last, the ring's dots are shaded by how close each really is, as a bigger fixed 9B sphere behind the small one shows the scores to match.

0. “To see what matters, the authors left out one piece of the training at a time, in a small model.”
   The gold dot and its photo at the centre, wrapped in a ring of grey dots. A tray beside the sphere holds three recipe cards: one task per batch, task instruction, duplicate filter. On [left out one piece] the first card slides out of the tray and fades, and a score dial beside the sphere ticks down. On [small model] the label small model: 2B is drawn on the sphere.
1. “First design choice: one task per batch. Each batch comes from a single collection of examples, so every wrong answer is the same kind of thing as the right one.”
   The ring is rebuilt, and every dot in it is a teal photo card of the same shape as the true one. A single soft boundary closes around them on [single collection].
2. “For the rabbit sentence, the wrong photos might be a hare, a lawn, a cartoon rabbit: all photos, like the right one. The authors suggest that makes each push teach more.”
   The grey cards in the ring gain faces: a hare, a bare lawn, a cartoon rabbit. They crowd in around the gold dot at close range on [all photos], each push-away shown as a small outward shove on [teach more].
3. “Mix tasks in one batch and each push teaches less, they suggest: a bar chart is an easy no for the rabbit sentence.”
   The near-miss cards are swapped for unrelated ones: a bar chart, a receipt, a street map. On [easy no] they fly out to the far edge of the sphere with no push needed, leaving the gold dot with little to learn from; the label easy no = obviously wrong comes up beside them.
4. “When they mixed tasks, the score averaged over 78 datasets fell 3.4 points, the biggest drop of the three.”
   A bar for the full recipe stands on the stage. Beside it, on [3.4 points], the mixed-tasks bar is cut by a notch labeled 3.4 points lost. A small tag reads average of 78 datasets (score points) on [78 datasets]. Two shorter notches for the other removed pieces are drawn lighter beside it on [the biggest drop of the three].
5. “Smaller pieces mattered too. Dropping the task instruction, a note on each example saying what the job is, cost a little under a point.”
   On [task instruction] the task instruction card glows, and only that one; a short note-card flies off an example. A second, shorter notch appears beside the first bar on [a little under a point] as the notch drops.
6. “Dropping the duplicate filter cost about half a point. Two rabbit photos in one batch would each be a wrong answer for the other, so near-copies are left out.”
   The duplicate filter card glows only now, on [duplicate filter], and the task instruction card dims. A third notch, a little shorter than the second, appears on [half a point] with a small filter funnel being removed. A second teal photo, almost identical to the true one, drops into the ring and is shoved away by mistake on [wrong answer], arrow in red. On [left out] a light circle closes around the look-alike and the shove stops; the two photos sit side by side.
7. “In the second stage, the team retrains on a cleaner set about a tenth the size. Repeated patterns are sampled less, mismatched pairs are filtered out, and harder wrong answers are added.”
   The dense sphere of pairs shrinks to a sphere a tenth as thick on [a tenth the size]. On [filtered out] a few mismatched pairs, joined by a crooked line, fall off; on [harder wrong answers] extra grey dots slide in close to the gold dot, with the note hard negatives: not tested alone beside them.
8. “A plain push is all or nothing: the true photo is right, and a hare or a lawn is wrong. A bigger model scores how close each one is, so near misses count.”
   The hare card and the lawn card, both pushed away by the same length of arrow on [all or nothing]. A second, larger, fainter sphere fades in behind the stage on [a bigger model]. On it the hare sits near the gold dot and the lawn sits far off, a closeness number beside each, on [scores how close each one is], and the note keeps hare nearer than lawn comes up beside them.
9. “Their biggest model, held fixed, scores every sentence against every photo in a batch. The two smaller ones learn to match its scores. That's called distillation.”
   The big faint sphere behind the stage, labeled teacher: 9B, fixes in place on [biggest model, held fixed] and a grid of closeness numbers lights between its sentence dots and photo dots on [every sentence against every photo]. The small sphere in front, labeled students: 2B, 4B, takes its ring dots' brightness from the grid on [match its scores]: the hare glows warm and near, the lawn dims and cools. The word arrives on [distillation]. Last frame: a large faint sphere behind a small bright sphere, thin threads running from big to small, the small sphere's ring dots shaded by closeness, the gold dot and its photo touching at the centre.

## 4. What It Buys

A leaderboard drawn as a row of upright bars, each one a model, standing on the sphere's horizon. The small model's bar is almost level with a bar four times its size. Beside it a staircase shows the small model rising step by step. At the end one clean image remains: the small sphere with a gold dot, a teal photo and a pink video touching at one place.

0. “Now the scores. The public test covers images, video and visual documents. Higher is better.”
   The sphere sinks to the floor. A row of empty bar slots rises along the horizon behind it on [public test], with three small icons (photo, film strip, document page) above them. On [Higher is better] the note higher is better · points are units of the score stands by the axis, in place of the plain higher is better.
1. “The smallest version scores 77.9. An embedding model from Qwen, four times its size, scores 77.8.”
   A short teal bar rises to [77.9] with the small model's name. Beside it a bar four times as large in volume, a taller wider block, rises to [77.8] and stops a hair lower.
2. “Adding four second-stage steps, one at a time, lifted the smallest model by a little over two points.”
   A staircase appears beside the bars, drawn on the same zero-based 0 to 80 axis as the 77.9 bar before it, with only its 0 and 80 marks (no axis that starts at 75). The small model is a grey block labeled 75.7 reaching almost the full height, and on [one at a time] each stage-two ingredient is added in order as a bright sliver on top of it, up to 77.9. On [a little over two points] a small bracket over the slivers reads +2.2, which is plainly a thin slice.
3. “First, curated data added nearly a point. Then a re-ranker, a second model that orders near matches, added a tenth of a point, but only on some tasks, so it was used only there.”
   The first sliver glows on [curated data], labeled cleaner data: +0.9 at once, and not before. On [a second model] a small judge icon hands a ranked list of cards to the training. The second sliver is barely visible on [a tenth of a point], labeled re-ranker: +0.1, with a small caption that it was used on only some kinds of task, a few small tiles lit and no count shown, on [some tasks].
4. “The big teacher's closeness scores added nearly a point more. Last, sharper images and more video frames added a little.”
   The third sliver rises on [closeness scores], with the big faint sphere behind it, labeled teacher: 9B, +0.9 on those words and not after. On [sharper images and more video frames] the top sliver rises by a short stub, labeled sharper input: +0.3, and the staircase ends at 77.9.
5. “The biggest version ranked first on the public ranking when the paper was written, less than a point ahead of a closed entry whose model files aren't released.”
   A tall gold bar rises to the top of the row on [ranked first], labeled 80.6, and a crown-less marker sits on top. A bar just below it, labeled 80.2 and drawn hollow with a padlock on [closed entry], stops a hair short.
6. “On the authors' 26 WeChat tasks, the smallest version averages about 11 points above a same-size Qwen model. It leads in every task group, articles and videos included.”
   The row of bars is replaced by two bars on a WeChat-green floor, both drawn up from zero with no axis numbers: the small WeMM bar labeled WeMM 2B 72.0 and the shorter Qwen bar labeled Qwen 2B 60.9 (name and value together, one label for the pair: WeMM 2B 72.0 vs Qwen 2B 60.9), same width, under a tag reading WeChat's own 26 tasks on [26 WeChat tasks]. A bracket between their tops reads 11 points on [about 11 points]. On [every task group] five small unnamed bar pairs appear beside them with one note, ahead in all 5 groups, WeMM always taller than Qwen; on [articles and videos] only the article pair and the video pair glow and take one label with their values, articles 86.4 vs 75.5 · videos 68.8 vs 64.9, and the tag shrinks to the corner to make room. At most seven labels are up at once.
7. “The paper names its limits. The current models take no audio, so a newer test's audio tasks count as zero. The biggest has no bigger teacher, so its makers combined several versions.”
   A speaker icon is drawn beside the sphere and on [no audio] it is crossed out. On [count as zero] a bar for the audio group drops to the floor, labeled scored 0 on 11 audio tasks. On [combined several versions] several small spheres slide together into the big sphere in place of the missing teacher.
8. “So here is the answer. Start from a language model that reads all three kinds. Pull each match together and push the rest of its batch away, with each batch from one task. Then copy a bigger model's scores.”
   The small sphere comes to the centre of the stage with the tall dim language-model shape behind it on [language model]. A gold sentence ribbon, a teal photo card and a pink video strip each become a dot on [all three kinds]. The three dots glide together and touch on [pull each match together]; a ring of grey dots drifts outward on [push the rest of its batch away], held inside one soft ring on [each batch from one task]. The big faint sphere appears behind on [bigger model's scores], with threads of brightness running from it to the small sphere.
9. “Picture the rabbit search once more. Training aims to put its photo, video and article side by side, with the rest of the batch pushed away.”
   Last frame, one clean image: a single sphere at the centre of the dark stage, with no second sphere. The gold dot lights on [rabbit search], and on [photo], [video] and [article] a teal dot, a pink dot and a half-amber, half-teal dot arrive one by one and touch it at one place, their labels spaced apart so none touch. On [pushed away] a faint ring of grey near-misses, kept a little farther out, brightens once. On the last word a small line at the foot, code: github.com/Tencent/WeMM-Embedding, is complete, and the frame holds through two seconds of quiet.
