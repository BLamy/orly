# The World Compiler: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Big, calm and sparse. One large object fills most of the frame and every chapter changes that one object. Labels are one to three words in large type, never a list. Red means failed, green means passed, amber is the engine looking, purple is a person deciding. Things move on the word that causes them and then rest, so the frame is never still for long but never busy. Nothing sits within a hand's width of the frame edge.

- **the platform room**: one big lit rail-platform room seen from the front, flat and clean: a floor slab, a canopy overhead, a phone booth, a cabinet and a flower planter standing on it (deep navy room, pale slate floor)
- **the engine**: a warm amber scanning bar that sweeps across whatever is on stage, with small round dots that turn green or red as it passes (amber)
- **the developer**: a single big purple stamp with three faces: accept, reject, repair (purple #6a3f9e)
- **the phone booth**: a tall red box with a little handset window; it is the object that gets moved (red)
- **the cabinet and planter**: a wide amber cabinet and a green flower planter, drawn beside the booth (amber and green)

## 1. Make the World Executable

The platform room fills the stage. First it is a flat painted picture that only looks right, with a wall in it you can slip through. Then it is rebuilt from a plan, piece by piece, as a real room. The engine bar sweeps it, the booth and planter light up red, they slide to better places, and the second sweep ends all green with a stamp: this world runs.

0. “A plausible video can earn a fuzzy similarity score while hiding a wall you can walk through.”
   The big room appears as a flat, painted picture with a calm green bar beside it that fills almost full and reads 'looks right'. A faint dashed wall stands at the right end of the floor. [A plausible video can earn a fuzzy similarity score] the bar fills high; [hiding a wall you can walk through] a small figure strolls straight through the dashed wall and out the other side, and the wall flashes red once.
1. “The released generator samples a fresh scene plan and Unity runs it. A plan that exits with code 0 is a world the engine can execute.”
   The painted picture peels away. [samples a fresh scene plan] dashed outlines of the booth, cabinet, planter and canopy appear on the floor like a blueprint, with the words 'a fresh plan' above. [a world the engine can execute] a small Unity frame closes around the room and the outlines turn solid line, label 'Unity can run it'.
2. “Unity imports the objects, places them from the plan, and assembles one concrete rail platform, here just an example.”
   [Unity imports] the pieces drop in one at a time from above onto the floor: canopy, pillar, phone booth, cabinet, planter, each landing on its dashed outline with a small thud. [places them from the plan] each snaps exactly onto its outline. [assembles one concrete rail platform] the floor slab and canopy lock together and the whole room is lit, a solid platform.
3. “The run captures a screenshot and writes a scene snapshot, tying visible evidence to the exact generated state.”
   [captures a screenshot] a small framed photo of the room pops out at the top left with a green outline, label 'screenshot'. [writes a scene snapshot] a purple data card with the object names and positions pops out next to it, label 'snapshot'. [tying visible evidence to the exact generated state] a short bright cord ties the photo to the card.
4. “The engine runs its checks on that scene: collision, physics, whether a character can find a path, and a short playtest.”
   [The engine runs its checks] the amber bar sweeps slowly left to right across the whole room. Four large words sit along the top and each lights as the bar reaches it: [collision] two small boxes touch, [physics] a box falls and lands, [find a path] a dotted line threads from one end of the platform to the other, [a short playtest] a tiny figure runs a few steps and a clock icon ticks.
5. “Here the phone booth collides with a cabinet, while the planter slips beyond the platform edge.”
   The room zooms to the right half. [the phone booth collides with a cabinet] the booth and cabinet slide so they overlap and the overlap glows red with the word 'collision'. [the planter slips beyond the platform edge] the planter drifts past the right end of the floor slab and hangs over the edge, glowing red, with 'off the edge'.
6. “Because the failure is localized, the repair moves those objects and the engine reruns the identical checks.”
   [Because the failure is localized] only the booth and the planter stay red; the rest of the room dims slightly to show it is fine. [the repair moves those objects] the booth slides left and the planter slides back onto the floor along short curved arrows. [reruns the identical checks] the amber bar sweeps again over the same four words, and every dot turns green in order.
7. “The accepted world is no longer just media. It is an executable specification with a trace of what failed and what fixed it.”
   [The accepted world is no longer just media] the screenshot photo shrinks to the corner. [It is an executable specification] a green stamp 'this world runs' presses onto the room. [a trace of what failed and what fixed it] a short ribbon runs under the room: red 'collision' dot, an arrow labelled 'moved', a green 'pass' dot. Last frame: the repaired platform room with the green stamp and the ribbon beneath.

## 2. Two Judges at the Gate

One large gate stands in the middle of the stage, like a doorway. A tiny figure tests it, then the gate shuts on a bad scene so no reward gets through. The gate's frame fills with many small engine ticks, a single big purple stamp arrives from the developer, and the reward that comes out the far side is the mix of the two. At the end the gate holds one finished world and the two judges stand on either side of it.

0. “A game engine can prove that a door opens, but it cannot decide whether the room is worth keeping.”
   The big gate appears, a plain doorway with a door in it, and a small room is visible behind it. [prove that a door opens] a tiny figure walks up, the door swings open and a small green tick lands, label 'one test run'. [cannot decide whether the room is worth keeping] the room behind the door brightens and a big grey question mark hangs over it with the words 'worth keeping?', and the amber engine bar stops short of it.
1. “First comes a structural gate. If the scene fails execution, the candidate cannot collect a positive reward.”
   [First comes a structural gate] the door shuts and becomes a heavy bar across the doorway, label 'structural gate'. A broken scene arrives (the booth overlapping the cabinet) and [the scene fails execution] the bar turns red and the scene bounces back. [cannot collect a positive reward] a reward meter on the right side of the gate stays at zero and a small red tag appears: 'no positive reward'.
2. “Dense engine diagnostics point to collision, lighting, navigation, and playability problems that are cheap to check and easy to locate.”
   [Dense engine diagnostics] point to [collision], [lighting], [navigation], and [playability] problems that are [cheap to check and easy to locate].
3. “Then the developer supplies the sparse global signal: accept the scene, reject it, or ask for a repair.”
   On the far side of the gate a single big purple stamp rises, much larger than any tick, with three faces. [the sparse global signal] it is one stamp for the whole room, label 'one judgment'. [accept the scene, reject it, or ask for a repair] the stamp turns through three faces in turn: a green 'accept', a red 'reject', an amber 'repair'.
4. “Engine-only training misses design intent. Human-only training throws away the cheap, local evidence the engine already produced.”
   The gate splits in two halves side by side. Left half: only the dense ticks, the stamp missing, a good-looking but ugly room behind it, label [Engine-only training misses design intent] 'misses intent'. Right half: only the stamp, the ticks fading out and being swept away, label [throws away the cheap, local evidence] 'throws away the ticks'.
5. “Reinforcement Learning with Human-Engine Verification mixes both signals only after the gate passes. A cost can be subtracted too, but the main result sets it to zero unless a required gate rejects the candidate.”
   The two halves come together into one gate. [mixes both signals only after the gate passes] the gate bar lifts, the ticks flow in from one side and the stamp from the other, and they meet in one reward meter. The reward formula sits large under the gate. [A cost can be subtracted too] the last piece of the formula, the cost, comes in drawn with a dashed outline and marked optional.
6. “Across eight seeds, each a separate training run, the full method has the highest best-of-eight primary score on the scene benchmark, 0.098 ahead of the next method.”
   [Across eight seeds], each a separate training run, the full method has [the highest best-of-eight primary score] on the scene benchmark, [0.098 ahead of the next method].
7. “On fresh Unity generation, with 720 training examples, the same method also beats engine-only training on average quality. Two judges beat either judge alone, on this test.”
   Three tall bars rise out of the gate's doorway, one per judge setup, all for 720 training examples. [fresh Unity generation] label 'fresh Unity generation, quality'. The bars: [the same method] 'Full RLHEV 0.8197' in green, tallest; [engine-only training] 'engine only 0.7934' in amber; and a purple 'human only 0.7652'. [Two judges beat either judge alone] a bracket joins the two judges and the green bar lifts. Last frame: the gate with the three bars and the line 'two judges > one'.

## 3. Keep the Repair

One long filmstrip of a single scene's development runs across the stage, a few big frames wide. It starts as the finished screenshot alone, then grows frame by frame into the whole story of the scene: place, fail, reject, repair, accept. A thin bright thread for the phone booth runs through every frame. At the end the strip is cut into three kinds of lesson.

0. “If training keeps only the accepted screenshot, it throws away the decisions that made the scene work.”
   A single large frame of the finished room sits on stage with a green border, label [only the accepted screenshot] 'the final scene'. [throws away the decisions that made the scene work] a ghost strip of faded frames slides out behind it to the left, and they drain to grey and fall away, labelled 'why it works'.
1. “The paper stores each development step as a structured tuple, so intent, state, action, evidence, and review stay together.”
   The single frame stretches into the filmstrip. [stores each development step as a structured tuple] one frame lifts out and unfolds into a card with eight slots in two rows of four, each slot a small icon. [intent, state, action, evidence, and review stay together] the icons light in the order spoken, with only three named in big type: 'intent' on the first, 'engine result' on the evidence slot, 'review' on the last. A bracket binds all eight under the words 'one step'.
2. “A stable object identifier follows the same asset across states, instead of losing it between screenshots.”
   The card folds back into the strip, now showing four frames. [A stable object identifier] a small red tag 'phone_booth' (an example name) lands on the booth in the first frame. [follows the same asset across states] the tag slides along a thin red thread through the next three frames, riding the booth even as it moves. [instead of losing it between screenshots] a grey crossed-out screenshot sits below with no tag and no thread.
3. “Engine output and rendered evidence attach to that exact step, giving the learner both a diagnosis and what the developer saw.”
   Zoom onto frame two, where the booth collides with the cabinet. [Engine output] an amber result chip clamps to the frame's bottom edge reading 'collision: fail'. [rendered evidence] a small photo of the clash clamps to the top edge. [attach to that exact step] both chips are tied to this frame by short cords and nowhere else. [a diagnosis and what the developer saw] two labels beside them: 'what the engine found' and 'what the developer saw'.
4. “A rejection remains in the record. It is useful supervision, not a mistake to delete from the dataset.”
   Frame two gets a big red stamp: [A rejection] 'rejected'. The frame stays in the strip at full brightness. [remains in the record] a small label 'kept'. [not a mistake to delete] a ghost hand reaches to delete it and is stopped by a green outline; the words 'training signal' appear under it.
5. “The repair link folds that rejection back to the object and action that caused it, then points forward to the corrected state.”
   From the red frame, [The repair link folds that rejection back to the object and action that caused it] a dashed arrow curls back to the booth tag in frame one and to the move action that put it there. [then points forward to the corrected state] a second dashed arc leaps forward over the empty space to frame three, where the booth sits clear of the cabinet and a green tick shows 'collision: pass'.
6. “Accepted endings become generation targets. Failed checks with their repairs become repair-prediction pairs. Rejected traces supply the negative signal.”
   The strip is cut into three pieces that slide into three trays below. [Accepted endings become generation targets] the last green frame goes into tray one, 'generation target'. [Failed checks with their repairs become repair-prediction pairs] the red frame and its repair frame go together into tray two, 'repair pair'. [Rejected traces supply the negative signal] the rejected frame also drops a small minus mark into tray three, 'negative signal'.
7. “The public package keeps sanitized metrics, manifests, and provenance, while deliberately excluding raw prompts and reviewer traces.”
   [The public package keeps sanitized metrics, manifests, and provenance] the three trays slide to the left and a small box appears on the right, labelled 'public package', holding three tidy cards: 'metrics', 'manifests', 'provenance'. [deliberately excluding raw prompts and reviewer traces] two cards, 'raw prompts' and 'reviewer traces', stay outside on a grey shelf with a lock on it. Last frame: the filmstrip with its three trays, and the public box beside it.

## 4. Audit the Claim

One big evidence ledger fills the stage, a wide table with a row for each claim. At first the rows are empty. Line by line, each row gets its number and a stamp that shows where the number came from, and one row gets a bold grey 'not rerun' line at the bottom. The last frame is the full ledger with four stamps along the top: execute, two judges, repair, audit.

0. “A claim becomes auditable when its result tables, scripts, and provenance can all be checked together.”
   The big ledger appears with three column heads: [result tables] 'tables', [scripts] 'scripts', [provenance] 'provenance'. Under them three empty rows, [can all be checked together] a single green ring slowly closes around all three columns.
1. “The release verifier checks fifty-two file hashes, compiles ten Python scripts, inspects one shell script, and scans for private traces.”
   A big 'release check' band lowers over the top of the ledger. [checks fifty-two file hashes] a counter ticks up to 52, label 'file hashes'. [compiles ten Python scripts] ten small script icons light one by one, label '10 Python scripts'. [inspects one shell script] one more icon, label '1 shell script'. [scans for private traces] a magnifier passes over and a small green 'none found' tag lands.
2. “For the main benchmark, the report separates the eight-seed mean from the best of the eight, a picked top run used in one figure.”
   For the main benchmark, the report [separates the eight-seed mean] from [the best of the eight, a picked top run used in one figure].
3. “Fresh Unity generation quality is scored on plans that Unity ran with exit code 0.”
   The second row fills: 'fresh generation'. [Fresh Unity generation quality] a quality score slot, then [plans that Unity ran with exit code 0] 640 tiny squares pour into the row, each stamped with a small green '0' (the exit code) before it is counted. A label: '640 fresh plans, exit code 0'.
4. “Transfer rows stay explicit: adaptation raises the AI judge's score for held-out Unity, Unreal, and Godot targets in these released evaluations.”
   The third row opens into three paired bars. [Transfer rows stay explicit] label 'judge score, scratch vs adapted'. [held-out Unity] first pair, grey 0.25 then green 0.75, a bold '3×'. [Unreal] second pair, 0.25 then 0.35. [Godot] third pair, 0.15 then 0.35. Under each pair a small arrow reads 'adaptation'.
5. “The embodied diagnostics use different metrics, so each benchmark keeps its own metric.”
   The fourth row splits into three small gauges, each with its own unit. [use different metrics] the three needles each read on their own scale. [each benchmark keeps its own metric] each gauge keeps its own label: 'R2R: success rate +0.79%', 'MuJoCo: rollout return +9.96%', 'D4RL: normalized score +48.43%'.
6. “This quick verifier reproduces numbers from released artifacts. It does not rerun the full graphics engines or the original training jobs.”
   The ledger dims and a bold grey band slides across its bottom: [reproduces numbers from released artifacts] a green check with 'numbers from released files'. [It does not rerun the full graphics engines or the original training jobs] two grey crossed boxes beside it: 'graphics engines' and 'training jobs', each with 'not rerun'.
7. “That is the full loop: execute the world, combine two judges, keep the repair, and publish enough evidence to audit the claim.”
   The ledger brightens to full and four stamps land across the top in order. [execute the world] a platform-room icon, 'execute'. [combine two judges] a small gate with two marks, 'two judges'. [keep the repair] a filmstrip icon, 'keep the repair'. [publish enough evidence to audit the claim] the ledger itself, 'audit'. Last frame: the full ledger with the four stamps in a row above it, each connected to the next by a thin arrow.
