# Skip the Giant Model: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Pale warm paper background, big flat shapes, thick lines, very little text. One large object fills most of the frame in every chapter and changes in place. Blue is what the robot sees, amber is what it is told, green is what it does. Time is always a bar that grows left to right. Anything schematic or made up carries a small italic tag saying so. Nothing is tiny: the smallest text is about a twentieth of the frame height.

- **Picture tokens**: small blue rounded squares, each one a patch of a camera image (#1f6fb2)
- **Word tokens**: amber rounded pills, one per word of the instruction (#d98a1f)
- **State tokens**: two small purple diamonds, the arm's current pose (#7a5ab8)
- **Action moves**: green vertical slots, one per future step, each a short stack of 7 tiny bars (#2f9e6e)
- **The giant model**: one huge dark slate slab with the label giant language model; it only appears to be removed (#4a5260)

## 1. Remove the Language Model Bottleneck

One wide road runs across the whole stage from two camera frames and an instruction on the left to a robot arm on the right: the path one control tick takes from seeing to moving. A huge dark slab (the giant language model) first blocks the middle of the road and a time bar under it fills slowly; then the slab drops away, the blue and amber streams braid together, a compact green decoder sits at the end, and the time bar shrinks to a short one. A second, shorter bar and the size blocks sit under the road so both policies are always side by side with their names.

0. “A robot control tick begins with two camera frames, one instruction, and the need to move before the scene changes.”
   The road is empty and calm. Two camera frames slide in at the left, [two camera frames], tagged main view and wrist view, in blue. Under them the instruction appears word by word in amber, [one instruction]. At the right a robot arm holds a bowl over a plate; a clock ring around the arm starts to sweep and the bowl drifts a little, so the scene visibly changes while the ring runs [the need to move before the scene changes].
1. “A conventional vision language action policy routes every control step through a large language model before it can decode an action.”
   The huge dark slab grows in the middle of the road, [a large language model]. Blue picture streams and amber word streams pour into its left face and everything must go through it; the green decoder waits small and empty on the far side, [before it can decode an action]. The slab is clearly the biggest thing on the stage.
2. “In the paper’s table, a language model policy, pi zero point five, takes two hundred thirty eight point eight milliseconds, so the next ticks arrive before the first one finishes.”
   A time bar under the road starts to fill left to right and stops at 238.8 ms [takes two hundred thirty eight point eight milliseconds], labelled with the policy name. Along the same bar, evenly spaced tick marks of 31 ms each pop up one after another, seven of them, each stamped as a fresh unanswered tick [the next ticks arrive before the first one finishes] while the slab is still lit and working.
3. “Turbo V L A removes that central detour. Vision and instruction features meet directly, then flow into a compact action decoder.”
   The slab cracks and drops out of the road [removes that central detour]. The blue and amber streams slide together and braid into one two-colour stream [Vision and instruction features meet directly]. The braid flows straight into the small green decoder at the right, which lights up [a compact action decoder].
4. “The direct route produces a complete action chunk, a short run of moves, in thirty one point two milliseconds of policy time alone, fast enough for thirty two policy updates each second.”
   Under the 238.8 ms bar, on the same scale, a much shorter bar fills to 31.2 ms and stops [thirty one point two milliseconds]; both bars carry their names. A strip of twelve green slots pops out of the decoder at the same moment [a complete action chunk]. Then a one-second ring beside it fills with 32 small beats [thirty two policy updates each second].
5. “The whole policy is about two hundred million parameters in the paper's base setup, with nine tenths of a gigabyte of measured inference memory on the tested graphics card.”
   Below the road two blocks appear side by side whose areas match parameter counts: a big block for pi-0.5, 3.4 B, and a small one for TurboVLA, [two hundred million parameters]. Next to them two memory bars grow: a long one for pi-0.5, 7.7 GiB, and a short one for TurboVLA [nine tenths of a gigabyte of measured inference memory]. A small tag names the card [the tested graphics card].
6. “The repository makes the shortcut literal: visual tokens, text tokens, and two state tokens become one decoder memory.”
   The size blocks slide away and the road fills the stage again. Three strips glide in from the left and snap end to end into one long strip: blue picture tokens, amber word tokens [visual tokens, text tokens], and two small purple diamonds [two state tokens]. The joined strip is labelled as the decoder's memory and sits in front of the green decoder [one decoder memory].
7. “One tick now travels from perception to motion without asking a giant generative model to stand in the middle.”
   Everything settles into one clean image: the road with no slab, from cameras and words on the left, through the single memory strip, into the decoder, and out as a row of twelve green moves that the arm follows. The clock ring around the arm sweeps once and finishes with room to spare [without asking a giant generative model to stand in the middle]. The empty gap where the slab used to be is plain road.

## 2. Make the Tokens Look at Each Other

One large two-layer field fills the stage: camera patches as a grid of blue tokens on top and the instruction as a row of amber word tokens below. It changes in place: patches get tagged by camera, words stay as a full sentence, arrows start to run between the two layers in both directions inside one fusion layer, each token adds an update to what it had, the layer repeats into a stack of six, and finally the stack stands beside the four ablation bars. The last frame is the six-layer stack with blue patches carrying amber tint and amber words carrying blue tint, next to the bars.

0. “Two camera views become spatial patch tokens, and a learned view embedding keeps their evidence from blending into one anonymous image.”
   Two photos of the bench, main view and wrist view, fill the top of the stage. Each is cut by thin lines into a grid of small squares, [spatial patch tokens], and each square turns into a blue token. A small coloured tag is stamped on every token of one photo and a different tag on the other [a learned view embedding], so the two grids sit side by side as one field but stay two visibly separate groups [keeps their evidence from blending into one anonymous image].
1. “The instruction stays as a complete sequence of text tokens, preserving objects, attributes, and spatial relations for the control task.”
   Under the patch field the instruction appears as a full row of amber word tokens, one per word [a complete sequence of text tokens]: pick up the black bowl and put it on the plate. Three small brackets mark what the words carry: the bowl and the plate as objects, black as an attribute, on as a spatial relation [objects, attributes, and spatial relations].
2. “In each fusion layer, the instruction words look at the image patches, so every word takes in context from the scene.”
   A frame closes around both fields: one fusion layer [In each fusion layer]. From every word token a set of soft amber lines reaches up to the patches, thicker toward some patches than others [the instruction words look at the image patches]. As the lines land, each word token takes on a faint blue tint that grows [every word takes in context from the scene].
3. “At the same time, the image patches look at the words, so the picture features take on the meaning of the task.”
   Without the first lines going away, a second set of blue lines runs down from every patch to the words [At the same time, the image patches look at the words]. Patches tied to the task glow amber and the rest stay pale, [the picture features take on the meaning of the task], so both tints are on the field together.
4. “The code adds both attention updates back through residual paths, changing each stream without erasing where it came from.”
   The camera zooms to one patch token and one word token. Each is drawn as a solid bar of what it already held; a small coloured slice slides in at its end [adds both attention updates back], and the bar is now its old self plus the new slice [without erasing where it came from]. The solid part never shrinks.
5. “That two-way exchange repeats through six fusion layers, each followed by a text encoder layer: self-attention, then feed-forward.”
   That two-way exchange [repeats through six fusion layers], each followed by [a text encoder layer: self-attention, then feed-forward].
6. “The ablation matters: concatenation reaches ninety six point three percent, one-way attention reaches ninety six point eight, words to image, and ninety seven point two, image to words.”
   The stack tilts and shrinks to the left and three bars rise beside it, each over a tiny wiring picture. First, the two fields just glued together with no arrows [concatenation reaches ninety six point three percent]. Then arrows only from words to image [one-way attention reaches ninety six point eight], then arrows only from image to words [and ninety seven point two]. The bars sit on an axis that starts at 95, and that is noted.
7. “Bidirectional interaction reaches ninety seven point six percent, leaving vision instruction-conditioned and language scene-aware.”
   A fourth, tallest bar rises over a wiring picture with arrows in both directions [Bidirectional interaction reaches ninety seven point six percent]. The two streams in the stack end up tagged: the blue picture side says it knows the task, the amber word side says it knows the scene [leaving vision instruction-conditioned and language scene-aware]. Last frame: the six-layer stack with both tints, beside the four bars.

## 3. Ask for Twelve Moves at Once

One tall decoder column fills the stage. At the bottom lies the long memory strip. Above it a row of twelve empty action slots grows, reads the whole memory at once, and each slot turns into a short stack of seven bars, and the twelve bar stacks join into one flowing ribbon. After that the ribbon is cut, extended, and measured against its own length, always the same object. The last frame is the finished 12 by 7 ribbon with its one pass label.

0. “After fusion, enhanced visual tokens and enhanced instruction tokens form the decoder’s shared memory.”
   The long memory strip slides in along the bottom of the stage. A run of blue picture tokens and a run of amber word tokens glide in from the sides and press into one strip [enhanced visual tokens and enhanced instruction tokens form the decoder’s shared memory]. A bracket over it gives the name.
1. “Two projected robot-state tokens join only here, after fusion, going straight to the decoder so it knows where the arm is now.”
   Two purple diamonds drop in at the right end of the strip and lock on [Two projected robot-state tokens join only here]. A small tag explains what they are, and a gap line shows that they were not part of the fusion field from the previous chapter [only here].
2. “Above that memory sit twelve learned action queries, one slot for every future step in the action chunk.”
   Above the memory strip a row of twelve empty rounded green slots grows from the left, numbered 1 to 12, [twelve learned action queries]. A time arrow under the numbers shows step 1 is now and step 12 is furthest ahead [one slot for every future step].
3. “All twelve queries read the same memory in parallel through a compact transformer decoder, instead of waiting for earlier action tokens.”
   A single soft sweep of light rises from the whole memory strip and reaches all twelve slots at the same instant, [All twelve queries read the same memory in parallel]. Beside it a faded chain of 1 then 2 then 3 and so on is drawn dotted and crossed out [instead of waiting for earlier action tokens].
4. “Each query becomes a seven-dimensional action: six continuous arm values and one gripper value, effectively open or closed, bounded to the normalized action range by the final head.”
   Each query becomes [a seven-dimensional action]: six continuous arm values and one gripper value, effectively open or closed, [bounded to the normalized action range] by the final head.
5. “The twelve vectors weave into one short motion ribbon, produced by a single forward pass and ready for denormalization.”
   The twelve bar stacks lean together and a smooth line weaves through their tops into one short ribbon [weave into one short motion ribbon]. A single flash labelled one pass passes along it [a single forward pass]. A last small step stretches the ribbon from the normalized range to real units [ready for denormalization].
6. “Evaluation can execute the full ribbon or slice its first few moves, then ask the policy for another chunk from the new observation.”
   A dot runs the whole length of the ribbon [execute the full ribbon]. Then the ribbon is cut after its first few moves and the rest fades [slice its first few moves]. A new camera frame pops in at the cut and a fresh ribbon grows from there [ask the policy for another chunk from the new observation].
7. “The horizon sweep peaks at twelve steps, at ninety seven point six percent. At fifteen it falls to ninety six point seven. In these runs, a longer chunk means more steps before the next look.”
   The ribbon is measured against a number line of steps: it changes length between 8, 10, 12 and 15 steps, each stop showing its success score [The horizon sweep peaks at twelve steps]. The 12-step stop is highlighted at 97.6%. At 15 steps the three extra moves are tinted amber and a tag points at them [At fifteen it falls to ninety six point seven] and then the tag reads that more steps run before the next look [more steps before the next look].
8. “One control tick therefore ends with twelve coordinated moves, not twelve rounds of sequential generation.”
   Everything else fades. The finished twelve-move ribbon stays large and centred, seven bars thick, with one label for its one pass and the crossed-out chain of twelve rounds in the corner [not twelve rounds of sequential generation].

## 4. Put Speed on the Same Plot as Success

One large scatter plot fills the stage: latency from left (fast) to right (slow) and average success up the side, one dot per policy on the same graphics card. It changes in place: the dots first stand in a single column to show that success alone looks the same, then spread out by speed, then resize by parameters and gain a memory ring, and the TurboVLA dot opens up into its four suite scores, then shows what happens without language. The last frame is the plot with the TurboVLA dot alone and large, with three words and one fenced-off gap beside it.

0. “Success alone hides the deployment problem, so the paper runs every policy it compares on the same graphics card at batch size one.”
   The plot frame is empty, with axes drawn but not yet full. Twelve policy dots appear stacked in one narrow column by success alone and they all look alike, crowded between 72 and 98 [Success alone hides the deployment problem]. Then they slide sideways to their true latency, the column spreads into a diagonal-ish cloud, and a tag names the one card and batch size [on the same graphics card at batch size one].
1. “On latency versus average Libero success, Turbo V L A lands at thirty one point two milliseconds and ninety seven point six percent.”
   Crosshair lines run from the TurboVLA dot to both axes and land on 31.2 ms and 97.6% [lands at thirty one point two milliseconds and ninety seven point six percent]. The pi-0.5 dot is named in the same view with its own 238.8 ms and 96.9% so both sides of the comparison are on screen. All other dots dim.
2. “Now let point size show parameter count. The highlighted policy stays smallest at two hundred million parameters.”
   All dots brighten again and each swells or shrinks to match its parameter count [let point size show parameter count]. The TurboVLA dot becomes the smallest one on the plot. A small ladder at the side shows three sizes with their numbers [two hundred million parameters].
3. “Add a memory halo and the same point remains the lightest: nine tenths of a gigabyte for the complete online policy.”
   A thin ring grows round each dot whose width matches its memory use [Add a memory halo]. The TurboVLA dot keeps the thinnest ring of all [the same point remains the lightest]; a tag on it reads 0.9 GiB [nine tenths of a gigabyte], and the pi-0.5 ring is named at 7.7 GiB beside it.
4. “Its average comes from ninety seven percent spatial, one hundred object, ninety eight point two goal, and ninety five point two long-horizon success.”
   Every other dot fades and the TurboVLA dot unfolds into four bars, one per suite: spatial, object, goal and long-horizon [ninety seven percent spatial, one hundred object, ninety eight point two goal, and ninety five point two long-horizon success]. The long-horizon bar is visibly the shortest, and the four together read as the 97.6 average.
5. “This is not a language-free policy. Removing language drops the average to sixty eight point five and the goal suite to eight point six.”
   The four bars slump when a lid labelled no language drops over the amber words [Removing language]. The goal bar collapses almost to the floor, the others sag, and the average line falls to 68.5 [drops the average to sixty eight point five]. The goal bar is tagged 8.6 [and the goal suite to eight point six]. A pale ghost of the full bars stays behind each one for comparison.
6. “The working recipe keeps semantic instructions, six bidirectional fusion layers, twelve-step chunks, and masked behavior-cloning loss, which copies demonstrations and skips padded steps.”
   The bars fold back into the single TurboVLA dot, which swings to the upper left of the plot and moves clear of the axis. Four short tags orbit it one by one, each at its own place away from the plot's lower axis [semantic instructions, six bidirectional fusion layers, twelve-step chunks, and masked behavior-cloning loss].
7. “The result is an execution specialist: fast, compact, and language-conditioned, while high-level planning remains outside its claim.”
   The plot dims to a quiet backdrop. The TurboVLA dot, large and centred, carries three words [fast, compact, and language-conditioned]. On the far side of it a dashed outline of an empty box is drawn, labelled planning, with the note that this is not claimed [while high-level planning remains outside its claim]. Nothing else is on the stage in the last frame.
