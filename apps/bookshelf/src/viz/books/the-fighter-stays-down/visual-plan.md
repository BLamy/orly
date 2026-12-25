# The Fighter Stays Down: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Near-black stage. One wide courtyard frame seen from slightly above, the same angle in every chapter, with a faint stone floor drawn in thin lines. Anything the engine holds is gray, flat and tagged. Anything the video model paints is warm, soft and lit. Very little text on screen, and it is large.

- **Red fighter**: A stocky figure in a red jacket, always on the left of the courtyard. Painted: soft edges, warm light. (#e5484d)
- **Blue fighter**: A taller figure in a blue jacket, always on the right of the courtyard, always upright. Painted: soft edges, warm light. (#4a8fe7)
- **Gray box**: A plain, flat, untextured gray block standing where a fighter stands, with a small name tag (A for red, B for blue) and a status tag. No shading, hard edges. It is the engine's stand-in, never painted. (#8b8f98)
- **Timeline**: A thin bar along the bottom of the frame with one marker fixed at 0:04. The marker never moves between chapters. (#f2b84b)

## 1. Knocked Down at Four Seconds

One wide frame of a courtyard duel, kept on stage all chapter, with a timeline under it and a marker fixed at 0:04. Each fix the viewer hears about replaces the frame with a new wrong version of the same shot: the wrong fighter down, the right one back on his feet, both fighters stuck in studio poses, jackets swapped. The last frame is the courtyard frozen at 0:04 with red lying down and a faint ghost of red standing beside him, and the words 'Who decides?'.

0. “Picture two fighters in a courtyard, one in red and one in blue. At four seconds, red gets knocked down and has to stay down while the camera circles.”
   Black stage. The courtyard frame fades up: faint stone floor, a red-jacketed fighter on the left and a blue-jacketed fighter on the right. Along the bottom a timeline runs and its marker reaches 0:04 on [four seconds]. The red fighter drops flat on [knocked down] and the whole view starts a slow orbit on [circles].
1. “The first tool is a text prompt. It names who fights and who falls, loosely, and the model has to invent the faces, the moves and the timing.”
   A line of plain text types across the top of the frame on [text prompt]. The courtyard goes soft and half-formed on [invent], as if the faces, moves and timing are being sketched in by guesswork.
2. “Here is how it goes wrong. The wrong fighter falls, or the right one falls and then stands back up.”
   The frame replays twice. First the blue fighter drops flat on [wrong fighter falls] while red stays on his feet. Then red drops and, on [stands back up], rises again to standing while the marker sits at 0:04.
3. “Words can name a fighter without fixing a face. So you add a portrait of each one. The faces hold now, but the model copies each portrait's pose and background too.”
   Two portrait cards slide in from the sides on [portrait], one red-framed and one blue-framed. Both fighters' faces sharpen. On [pose and background] both fighters snap into the stiff, front-facing stance of the portrait photos, and a flat studio backdrop appears behind the courtyard floor.
4. “Next you add a clip of a real fight and a note that says red falls at four seconds. Now the outfits swap, and actors from the clip leak into the shot.”
   A small film strip and a note reading 'red falls 0:04' dock under the frame on [clip]. On [outfits swap] the red and blue jackets trade colors between the two fighters. On [leak] a third, unknown figure from the clip fades in at the edge of the courtyard.
5. “Each fix cures one problem and brings another. In all three versions the video model may override the prompt, the portraits and the clip, so none of them settles who falls.”
   The wrong versions of the frame stack up as ghosts behind the live frame, each tinted differently, on [each fix]. On [may override] three small tags, 'prompt', 'portraits' and 'clip', each with a thin dotted line, point at the video model, which sits at the stage edge. On [settles who falls] the live frame holds at 0:04 with a question tag over red, who is half down and half standing.
6. “So who should decide that red stays down: the video model, or something outside it?”
   Everything but the 0:04 frame falls away. Red lies flat; a faint ghost of red standing flickers beside him on [who should decide]. The words 'Who decides?' appear large over the courtyard on [something outside it].
7. “In traditional computer graphics, the renderer never decided that. An artist or a game engine builds the scene first, and a renderer turns it into pixels.”
   The courtyard frame slides to the right half of the stage. On the left half a rough construction of the same courtyard builds itself on [builds the scene]; a thin bright line carries it across to the frame on [turns it into pixels].
8. “Early video models did both jobs in one model: deciding what happens, and drawing how it looks. Newer systems are pulling the jobs apart again, handing the video model a scene to paint.”
   A single block labeled 'one model' holds the courtyard on [both jobs in one model]. On [pulling the jobs apart] a vertical crack opens through it, splitting the block into a left part, the rough construction, and a right part, the painted frame.

## 2. Build It, Then Paint It

The courtyard built from two flat gray boxes tagged A and B on a gray floor. As the chapter goes on, a layer of warm paint sweeps across and turns the boxes into fighters, while the boxes underneath keep their places and their tags. After the fall, box A is flat and tagged 'down'. The last frame is the painted courtyard with red lying down, the gray box still faintly visible under him, tag 'A: down'.

0. “A game engine can hold a fight as plain facts: who is where, who got hit, what the rules say. Making it look real is the expensive part.”
   Black stage. The courtyard appears as bare gray floor lines. On [plain facts] a small ledger of three gray tags pops up beside it: 'A: left', 'B: right', 'hit?'. On [expensive] a faint, heavy cost-weight sinks onto the empty floor, because nothing here looks real yet.
1. “So build the duel out of plain boxes: A for red, B for blue, each with a name tag. At the moment of the fall, the engine sets red's tag to down.”
   Two flat, untextured boxes rise on [plain boxes], tagged A on the left and B on the right. The A tag takes a red edge on [A for red] and the B tag a blue edge on [B for blue]. At the 0:04 marker, box A tips flat on [the fall], and its tag cross-fades from 'A: standing' to 'A: down' on [down] while box B stays upright.
2. “The engine draws the boxes into a picture for every frame of the shot, each box marked with which fighter it is. This rough stand-in for the scene is called a proxy. The model reads it as it paints.”
   The gray boxes are copied into a strip of small pictures on [a picture for every frame]: in each one the boxes stand where they stand at that moment, and in the later pictures box A lies flat. A tag A or B lands on each box on [marked with which fighter]. A label reads 'proxy' under the strip on [proxy]. The strip glides to a soft, dark shape at the edge of the stage, the video model, on [reads it]. On [paints] a band of warm color starts to sweep in from the model.
3. “A video model used this way is called a generative renderer. It is handed the scene, and it makes up the surfaces, the cloth and the light.”
   The sweep of paint crosses the boxes on [generative renderer]: box A becomes the red fighter's body, box B the blue fighter's, with a jacket texture appearing on [surfaces] and a warm light falling across the courtyard floor on [light]. The boxes keep their places underneath.
4. “Boxes decide that red falls, when, and where. The model decides how the fall looks: the arms, the jacket, the light.”
   At the 0:04 marker the painted red fighter crumples, landing exactly where box A lies, on [red falls]. On [how the fall looks] the painted arms fling out and the jacket folds in a way no box describes.
5. “One survey of this field sorts methods into a ladder. Each rung pins down more of the scene: words, then portraits, then clips. Only the top rung, a scene built by an engine, takes the decision from the model.”
   Four short rungs appear stacked along the left edge of the frame on [ladder], labeled in turn 'words', 'portraits', 'clips', 'built scene' as each is said. The top rung lights amber on [takes the decision from the model] and the gray boxes in the courtyard glow once.
6. “The top rung has one rule. The structure has to be built, not copied from footage, so that someone can edit it and run it again.”
   A strip of real-looking footage with a pose skeleton traced from it is stamped with a cross on [copied from footage]. The gray boxes are marked with a check on [built]. On [edit it] box A's start position slides a step to the left and the painted fight re-renders around it on [run it again].
7. “That is the point of building it. A director can say: same fight, one change, and the renderer draws it again from the revised boxes, instead of rolling the dice a second time.”
   Two dice sit at the stage's edge and fall away on [rolling the dice]. In their place, the box tagged A shifts a little to the left on [one change], and the painted fight replays from the revised boxes, with the same fall at 0:04, on [draws it again].
8. “A box is rough on purpose, and that is the catch. The model has to follow where it stands and when it falls, but not copy the box's flat gray shading.”
   On [rough on purpose] box A pulses once. On [follow] the painted red fighter locks to the box's position and to the moment it falls. On [flat gray shading] the box's flat gray surface is stamped with a cross while the painted fighter keeps his warm color and lighting. Last frame: painted red lying down, the box faintly visible under him, tag 'A: down'.

## 3. Each Side Keeps Its Lane

One large painted red fighter standing on his gray box, with the gray box visible beneath him like a stencil, and a row of twenty small ticks along the bottom. First the paint copies the stencil and the fighter goes stiff and gray. Then only the first five ticks light up and the fighter relaxes into a natural pose. Then the engine's tag flips to 'down' while a ghost of the standing red fighter, from memory, tries to pull him up and fades. The last frame is red lying down, painted, with two labels: the gray tag 'state decides what happens' and the warm 'memory decides how it looks'.

0. “Early versions trusted the stand-in too much and copied its flat gray look. After more training, the usual failure became copying its stiff placeholder motion.”
   The painted red fighter stands on his box. On [flat gray look] the paint drains out of him until he matches the gray box exactly. On [stiff placeholder motion] he drops in a rigid, plank-like fall at the 0:04 mark, arms locked at his sides.
1. “More detail doesn't fix it. A finer stand-in pins more down and leaves less to paint, and it carries more of its own look into the picture.”
   The gray box beneath the fighter swaps, on [finer stand-in], for a more detailed gray mannequin, with visible joints. On [leaves less to paint] the painted layer thins to a film. On [its own look] the mannequin's faceted edges show through the fighter's outline.
2. “One fix is about timing. In one study, the model started from random static and cleaned it up over twenty rounds, called denoising steps. The stand-in guided only the first five.”
   A row of twenty small ticks appears under the frame on [twenty rounds]. The fighter is a drift of static that sharpens tick by tick on [cleaned it up]. On [only the first five] the first five ticks glow amber and the gray box under the fighter is switched on only for those, then fades.
3. “After that the stand-in is dropped, while the text and a look reference stay. The layout is set early, and the model finishes the surfaces from there.”
   After the fifth tick the gray box beneath the fighter fades out on [dropped]. A line of text and a small swatch card showing the red jacket's color, labeled 'look reference' (an example), stay lit beside the frame on [text and a look reference stay]. On [finishes the surfaces] the fighter relaxes from the stiff stance into a loose, natural pose, still lying exactly where the box had put him.
4. “A model gave each clip a mark out of a hundred. Early-only got about eighty-six.”
   A scale printed 0 to 100 appears on the right of the frame on [mark out of a hundred]. A tall amber bar for the early-only run grows against it, labeled '86', on [eighty-six].
5. “Late-only, for just as many rounds, got about seventy-four. Always-on got about eighty-one, but it was on longer.”
   The bracket 'same 5 rounds, different time' joins the early and late bars on [just as many rounds]. A pale bar for the late run grows beside the amber one, labeled '74' and tagged 'last 5 rounds (same count as early)', on [seventy-four]. A third, middle-height bar labeled '81' and tagged 'all 20 rounds' grows on [eighty-one]. A small tag 'on longer' lands on the third bar on [on longer]. All three bars carry the caption 'one study, one score per setting'.
6. “The second trap is in a live game. The engine sends boxes in short chunks, and the model keeps what it drew as visual memory, so faces and light stay consistent.”
   A short strip of three just-drawn frames trails behind the fighter on [keeps what it drew]; a warm tint ties them to the fighter. A label 'visual memory' appears on the strip on [visual memory]. On [faces and light] the red jacket's texture pulses once in matching red across the strip, tagged 'an example', since the paper names no jacket.
7. “But that memory remembers a standing fighter. Old frames can pull a knocked-down fighter back to his feet, and the picture then disagrees with the engine.”
   At 0:04 the engine's tag on box A flips to 'down' and the fighter drops on [knocked-down]. A ghost of the standing red fighter rises out of the memory strip on [pull] and tugs at him, and he lifts partway on [back to his feet]. The tag and the picture now disagree, shown as a red mismatch bracket on [disagrees with the engine].
8. “So the paper draws a line. The engine's state decides what exists and what happens. The model's memory decides only how things look.”
   A thin amber line splits the stage into two lanes on [draws a line]. The upper lane, the gray tag and box, is labeled 'state: what exists, what happens' on [engine's state]. The lower lane, the memory strip, is labeled 'memory: how it looks' on [how things look]. The ghost standing fighter is pushed out of the upper lane and fades.
9. “Systems build this in. One hides a character's old look in its memory once the character changes. Even so, its authors note the picture drifts away from the boxes over long runs.”
   The memory strip carries the name 'Wizard' as a small tag from the start of the line (the system is named on screen, not in the words). On [hides a character's old look] an old, faded version of the fighter in the memory strip is covered by a solid gray mask when a transformation tag appears. On [drifts away from the boxes] the painted fighter slides a little off his gray box. Last frame: red lying down, painted, with the gray tag 'state decides what happens' above him and the warm 'memory decides how it looks' below.

## 4. What the Split Buys

The courtyard frame one last time, painted, with the gray box layer faintly beneath it like a tracing and red lying down. Beside it two thin bars measure 'does red stay down': the bar for the run that follows an engine's state is nearly full, the bar for the prompt-only run is a sliver. Later cracks and flickers appear in the painted layer as each limit is named, and the frame heals when the answer is given. The last frame is the courtyard with red down, the tag 'A: down', and the words 'engine: what happens, model: how it looks'.

0. “On CombatStateBench, a fighting test, the engine-driven Programmable World Model got 98 percent right. LingBot-World 2.0, told of changes only by prompt, got 8 percent.”
   Two vertical bars rise beside the courtyard frame, under the chart title 'CombatStateBench', which appears on [CombatStateBench]. On [Programmable World Model] the left bar, labeled 'Programmable World Model', appears, and its label 'follows the engine' lights up on [engine-driven]. On [98 percent] it fills nearly to the top. On [LingBot-World 2.0] the right bar, labeled 'LingBot-World 2.0: prompt only', appears, and it climbs and stops as a sliver on [8 percent]. Nothing else sits on either bar.
1. “Read that with care. It came from a few dozen clips, and the test is built around what an engine holds as true, which the paper says favors this approach.”
   A small label 'a few dozen clips' (the paper's number is 50, not spoken, so not shown) stamps itself under the left bar on [a few dozen clips]. On [favors this approach] the left bar's top edge gets a thin amber bracket that reads 'built around engine state', as if the ruler itself leaned toward it.
2. “A fairer test keeps the model fixed and adds only the stand-in. On ProxyGenBench, moving from one action to the next went from 89 percent right to perfect.”
   The two bars fade. A single bar for the same model appears on [keeps the model fixed], labeled 'ProxyGenBench' and 'action to action'. On [adds only the stand-in] the gray box layer slides under the courtyard frame. On [89 percent] the bar stands at 89%, and on [perfect] it rises to the top and is labeled 'perfect'.
3. “It saves effort too. In a user study using plain, untextured drafts of the scene, novices' attempts per shot fell from 18.6 to 5.1.”
   A stack of eighteen faint, discarded copies of the courtyard frame piles up at the stage's edge on [18.6], then shrinks to a stack of five on [5.1] as a plain gray 3D draft of the courtyard sits under the final frame. The stacks carry the label 'an example of the two averages'.
4. “The limits are real. Twelve checks ask if what the stand-in fixed is still there. Leading models pass them all at once in only about one case in seven.”
   The courtyard frame stays clean on [limits are real]; no cracks. A heading 'all 12 kept at once?' appears in its own band on [Twelve checks]. A row of seven small copies of the frame appears inside the panel beside the frame on [one case in seven]; exactly one, outlined green, stays whole and the other six, outlined red, show small errors, such as a swapped jacket or a missing prop. 'about 1 in 7' lands under the row on [about one case in seven]. A small tag 'Seedance 2.5 · Kling 4.0' names the leading models beside the row on [Leading models].
5. “Memory isn't solved either. Three systems tie each remembered look to an engine's object or surface, but none describes dropping it once the object is destroyed.”
   A made-up crate stands in the courtyard. The memory strip runs under the frame with three small tiles on it, 'A' (red), 'B' (blue) and 'C' (the crate), each tagged with its object's name, on [object or surface]. The crate is smashed and its box is struck out on [destroyed], and the strip's tile 'C' stays lit amber on [none describes dropping it], still tagged 'C', the name of an object that no longer exists.
6. “And a plain video model is the better choice when nothing has to persist, be edited selectively or be verified. A mood shot doesn't need an engine.”
   The gray box layer slides out from under the courtyard frame on [plain video model], leaving only the painted frame, calm and unmarked. On [mood shot] the courtyard dims to a single warm, loose, painted scene with no tags.
7. “The split would end if plain models stay consistent alone, if words and pictures become enough, or if boxes cost more than using a stronger model. So far the first two favor the split; cost is open.”
   The gray box layer slides back in beneath the frame. Three small tiles appear beside it on [would end if], labeled 'models stay consistent alone', 'words and pictures become enough' and 'boxes cost more than a stronger model', each with a question mark. On [the first two favor the split] the first two tiles dim and read 'not so far'. On [cost is open] the third tile keeps its question mark and flickers.
8. “So the engine decides that red falls at four seconds and stays down. The video model decides what the fall looks like.”
   The marker reaches 0:04 on [four seconds]. Red falls and the tag 'A: down' holds through to the end of the timeline on [stays down]. The painted arms and jacket settle in warm light on [what the fall looks like], and the ghost of the standing fighter does not return.
9. “The engine holds the facts. The video model paints the picture.”
   Final still: the courtyard painted, red lying down, the gray box faintly beneath, the tag 'A: down'. On [holds the facts] the engine icon at the left lights up with its label; on [paints the picture] the video model icon at the right lights up with its label.
