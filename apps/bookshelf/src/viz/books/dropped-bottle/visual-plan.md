# The Dropped Bottle: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Near-black stage, lots of empty space. Flat shapes and thick lines, no gradients except the glow of the critic ring. Teal means watching and success, amber means a failure was noticed. Motion is slow and deliberate, like a lab bench. Numbers appear large and alone.

- **the arm**: a pale grey robot arm with two flat fingers, drawn as simple thick line segments, always entering from the left of the stage (#c9ced6)
- **the bottle**: a tall dark-green wine bottle with a thin white highlight line (#3f9d6b)
- **the bowl**: a wide shallow cream-colored bowl seen from the side, fixed on the right of the stage (#efe6d2)
- **the critic**: a thin glowing teal ring around the gripper; steady when the grip is good, flashing amber when it is lost (#4fd1c5)

## 1. The Bottle Slips

One robot arm carries a green wine bottle across a dark stage toward a bowl on the right. Partway across, the bottle slides out of the fingers and falls out of the frame, and the arm keeps gliding, lowering an empty gripper over the bowl. The last frame holds that image: the empty hand over the bowl, the bottle lying far behind, and the number 10% beside it.

0. “A robot arm is carrying a wine bottle to a bowl. On the way, the bottle slips out of its fingers.”
   Black stage. The arm enters from the left holding the bottle upright and moves right toward the bowl. On [slips] the bottle tilts, slides out of the fingers and drops out of the bottom of the frame.
1. “The arm doesn't notice. It keeps gliding to the bowl, lowers an empty hand over it, and lets go of nothing.”
   The arm [keeps gliding] at the same speed to the bowl. On [lowers] it dips over the bowl with the fingers visibly empty, and on [lets go] the fingers open on nothing.
2. “The robot's brain is a model trained on demonstrations. It looks at the scene and picks the next motion. Engineers call it a policy.”
   A small frame labeled "scene" floats above the arm. A line runs from it to the arm's wrist. On [policy] a bold label "policy" sits above the wrist, and the line pulses once per motion.
3. “This brain plays its moves forward. It can't check whether the bottle is still in its hand.”
   The line from the camera frame to the wrist is drawn as a one-way arrow. On [can't check] a dotted arrow tries to run back from the fingers to the brain and fades out before it arrives.
4. “So a small slip often becomes a failed task. On a bottle task from a test called LIBERO-Pro, with the instruction redirected, the plain robot succeeded on ten percent of its twenty tries.”
   The bottle lies on the floor behind the arm. On [redirected] a small tag "new target" appears beside the bowl. On [ten percent] the number 10% appears large beside the bowl, with a thin bar under it filled one tenth of the way. On [twenty tries] a row of twenty small dots sits under the bar, two of them teal and eighteen grey. A small caption names the test and the brain: "LIBERO-Pro · pi-0.5".
5. “A big AI model is too slow to keep watch. The paper says the right move can change within milliseconds, faster than big AI models can decide.”
   A faint, slow speech-bubble outline tries to form next to the arm, labeled "AI model". On [milliseconds] a thin line of tick marks sweeps quickly across the stage, far faster than the bubble, and the bubble stays empty. No "1 ms" figure is drawn: the paper gives no exact number.
6. “Existing AI-agent systems for robots only look back once the attempt is over. By then the bottle is already on the floor.”
   A replay bar appears under the stage, labeled "replay", and only starts sliding on [over]. The bottle is already on the floor at the left edge of the frame.
7. “Robot data is scarce, and a brain trained on limited data can break when real-world conditions change.”
   A short stack labeled "robot data" sits beside the brain, thin and half empty. On [break] the brain label above the wrist cracks along one line, and a thin crack runs through the scene frame, as the bowl on the right shifts slightly sideways.
8. “So here is the question this book follows. Can a robot learn from its mistakes while its brain stays frozen, never retrained?”
   The brain label turns pale blue as if iced over on [frozen]. The question appears in large text and stays on stage for a beat.
9. “Something would have to watch the hand while it moves, and step in the moment the grip goes wrong.”
   Everything dims except the gripper. A thin empty ring outline appears around the fingers on [watch], waiting to be filled in the next chapter. Last frame: the empty hand over the bowl, the bottle far behind, 10% beside it, and the empty ring.

## 2. A Watcher in Code

The same arm and bottle, now with a thin teal ring around the gripper. The ring stays steady while the grip is good. When the bottle slips it flashes amber, the arm stops, lets go, backs up, grips again and carries on. Last frame: the arm lowering the bottle into the bowl with the teal ring steady around the fingers.

0. “The paper's fix is a piece of code beside the robot's brain. It runs faster than the brain, and checks the hand on every step.”
   The arm carries the bottle again. On [piece of code] the teal ring fades in around the gripper, with a tiny strip of code lines floating beside it. On [faster than the brain] a slow pulse on the brain label is overtaken by the ring's quick blinks. The ring blinks once on each [step], in time with the arm's small moves.
1. “It checks plain things: are the fingers touching the bottle, and is the bottle drifting from the gripper. That watcher is called a critic.”
   Two small tick marks light on the two fingers on [fingers touching]. A short line between bottle and gripper turns from solid to stretched on [drifting]. On [critic] the word "critic" labels the ring.
2. “When the bottle slips, the critic sees it that instant. It doesn't act. It only sends up a note that says the grip was lost.”
   The bottle slips again. On [sees it] the ring flashes amber. On [note] a small card reading "grip lost" rises from the ring and floats upward.
3. “An AI model called the orchestrator reads the note. Only if the evidence holds up is the robot's brain allowed to be interrupted.”
   A small stamp-shaped gate appears above the arm, labeled "orchestrator" with a tiny AI-model icon. On [reads] the note slides into it. On [evidence holds up] the gate turns teal and opens, and the line from the brain to the wrist is cut.
4. “Then a recovery runs, a short scripted repair. It stops the carry, lets go, backs up, and picks the bottle up again.”
   On [stops] the arm freezes mid-air. On [lets go] the fingers open. On [backs up] the arm retreats along its own path to a spot above the fallen bottle, and on [picks the bottle up] it closes on the bottle and lifts. The word "recovery" labels the arm during this.
5. “It tries a different grip from the ones that already failed. A grip that slipped once isn't tried again.”
   A faint ghost of the first grip, with a small cross over it, hangs beside the bottle. On [different grip] the fingers close on the bottle at a new angle, drawn solid next to the crossed-out ghost.
6. “The retries are limited. After a set budget of failed tries, the robot gives up and records the failure.”
   A row of small pips appears above the ring. On [failed tries] they go dark one by one. On [gives up] the last pip dims and a small card marked "failure record" drops into a slot at the bottom edge.
7. “The brain gets control back only when two things are true: the problem is cleared, and the grip has settled and is steady.”
   The cut line from the brain to the wrist is dotted. On [cleared] an amber mark on the ring turns teal. On [steady] a small shaking indicator on the fingers goes still. Only then does the dotted line become solid again.
8. “Handing back a shaky grip could cause a second failure. So control stays with the recovery until the forces on the bottle settle.”
   A faint version of the arm hands back control while the fingers tremble, and the bottle wobbles loose. It fades on [second failure]. The real arm waits with a steady grip, a small meter labeled "force on the bottle" beside it, until the wavy line on that meter goes flat on [settle].
9. “In one simulated kitchen run, the critics stepped in three times: after a lost grip, when a regrip pose was invalid and got replaced, and for the final placement. The brain drove the rest.”
   The arm carries an item along a long path drawn as a line across the stage, under a small label "simulated kitchen run". Three amber flags appear along it on [three times]. Between the flags the line is drawn in the brain's neutral grey, and each flag's segment is teal. It is a sketch of the paper's Figure 12, not the bottle task.
10. “Between runs, an AI agent wrote this code from the robot's failed attempts. People set the task's checkpoints. Repairs can call tools like GraspGen, which makes grasps.”
   The long path collapses back to the single arm over the bowl, the bottle held steady with a teal ring. On [Between runs] a small figure of a notebook with a magnifier sits at the bottom, labeled "AI agent", looking at a pile of small failure cards; the arm is paused. On [checkpoints] a small card marked "checkpoints" slides in beside the notebook. On [GraspGen] a card marked "GraspGen · makes a grasp" slides in. Last frame: the arm lowering the bottle into the bowl, the ring steady, and the notebook and two cards below.

## 3. Fix the Right Layer

One tall success gauge stands on the stage beside the bottle task: a glass tube with a bright liquid level marked in percent. A thin probe lowers down a ladder of six rungs on its side as the agent looks for the cause. The level starts at 10, ticks to 15 after the symptom patch, then jumps to 95 when the cause is fixed. Last frame: the gauge at 95 next to a small folder with four labeled files.

0. “The system runs the robot again and again on one task and keeps every failed try. Each full try, start to finish, is a rollout.”
   The gauge stands in the middle, its level at a low mark. Many tiny arm-and-bowl tiles flicker past behind it. On [failed] some tiles go amber and stack up at the base of the gauge. On [rollout] the word "rollout" labels one tile.
1. “An AI agent sorts the failures into groups. Each run goes into the group where it first drifted away from the successful runs.”
   The amber tiles sort into three small piles on [groups]. Within each pile, the tiles line up by a small notch showing where each run first leaves a grey band marked as the healthy path, on [first drifted].
2. “Early repairs often patch whatever symptom is visible. On the bottle task, the first patch aimed at the robot's approach, and success went from ten percent to fifteen percent.”
   A patch labeled "approach" slides into the arm on [first patch]. On [fifteen percent] the gauge level ticks up a hair from 10 to 15 and stops. The numbers 10 and 15 are shown together on [ten percent].
3. “That barely helped. The patch targeted the approach, but the bottle was still lost on the way.”
   The arm approaches neatly and grips well, then the bottle slips mid-carry exactly as in chapter one, on [lost on the way]. The gauge stays at 15.
4. “So the agent searches top down through six layers: success rules, critics, object positions, planning, recovery, and fine-tuned numbers last.”
   On [top down] a thin probe starts at the top of a six-rung ladder on the side of the gauge. The rungs are not drawn in advance: each rung and its label appears only when its word is spoken, and the probe touches it. First [success rules], then [critics], then [object positions], then [planning], then [recovery], and last, dimmer than the rest, [fine-tuned numbers].
5. “Nudging low-level numbers to fix one failure is risky. The fix may work only on that case and hurt the brain elsewhere.”
   A single bottle position is circled. A tiny dial at the wrist is turned until that one case succeeds on [one failure]. On [hurt] the dial's turn makes the brain label above the wrist crack, and a row of unseen cases to the right goes amber.
6. “Here the cause was a missing check. Nothing made sure the bottle stayed in the hand during the carry. So the agent wrote that critic.”
   The probe stops on the critic rung, which lights teal on [missing check]. On [wrote that critic] the teal ring from chapter two appears around the gripper, with the label "holds the bottle?" in a small tag.
7. “Success had stayed low through the early rounds. Then it jumped from fifteen percent to ninety-five percent.”
   The arm carries and, on a slip, repairs and finishes placing the bottle. On [stayed low] the gauge level sits flat near the bottom. On [jumped] it shoots from 15 to 95 in a single move and stays, and a small spark flares at the top of the level.
8. “Another task stalled while the agent fixed a late symptom, the moment of letting go. It rose sharply only once the agent fixed the approach.”
   A second, smaller gauge appears beside the first. It sits at 5 while a release gate patch slides in on [late symptom], and shoots to 90 on [rose sharply] as the label "approach" lights on the ladder.
9. “No repair is kept yet. It must pass a fresh run, fix every failure in its group, and then pass new runs the agent never saw.”
   A patch hovers over a three-step gate on the right of the gauge. It passes a single fresh arm tile on [fresh run], then a whole pile of amber tiles turn teal on [every failure], then a row of tiles with a small lock icon on [never saw] turns teal too.
10. “Only then is it saved as a skill: a folder of plain files holding its tools, plans and settings.”
   The gate opens and the patch drops into a small folder beside the gauge on [saved]. Four labeled files appear on [files]. Last frame: the gauge at 95 next to the folder with four file names.

## 4. What It Buys

A wall of eighteen thin vertical columns, one per kitchen task, each capped by a grey tick at the plain robot's score. Each fills with teal up to the new score. A panel then switches to the second benchmark, where some columns stay level, and the whole wall sits inside a faint box labeled "simulation". Last frame: the wall in its box, the average marked at 73.56 on the grey ticks and 93.56 on the teal.

0. “Now the results. The authors tested eighteen kitchen tasks in simulation, like turning on a faucet or closing a fridge.”
   A wall of eighteen thin empty columns rises on [eighteen]. Two of them are labeled "faucet" and "fridge" on [faucet].
1. “Each task was scored on kitchen setups that the agent never saw while it learned.”
   Each column gets a small lock icon on [never saw]. A pile of setup tiles stays outside to the left, unused, and a separate block of tiles to the right feeds the columns, with a small tag "50 unseen setups per task" beside it.
2. “On the RoboCasa tasks, the robot's brain was the same throughout. Alone, it averaged about seventy-four percent across the tasks. With critics and repairs added, about ninety-four percent.”
   A small caption "RoboCasa · brain: GR00T, frozen" appears on [RoboCasa]. Grey ticks settle across the columns first, each at that task's own plain-brain score from Table 2, and a grey average line sits at about 74 on [alone]. On [critics and repairs added] each column fills with teal up to its own score from Table 2 and the average line climbs to about 94.
3. “Every task improved. And the average climbed with each round of finding and fixing failures.”
   All eighteen columns show teal above their grey ticks on [every task]. A small staircase of four steps appears under the wall, and the average line steps up once on each [round].
4. “Skills even carried over. Ones learned on a stove task went to three other tasks of picking up an item and moving it, with no extra learning. Their average rose from sixty-four percent to eighty-four percent.”
   A small bundle of three skill tiles lifts from a stove-labeled column on [carried over] and drops onto three other columns labeled sink, cabinet and toaster. On [sixty-four percent] their grey ticks sit at 64, and on [eighty-four percent] the teal fills to 84.
5. “They carry over, the authors say, because their checks watch hands and objects, not the stove: is the grip firm, is the item drifting away.”
   The stove label on the source column fades out while the hand-and-object ring from earlier stays. On [hands and objects] the ring is drawn around a gripper with a small item, identical on every column.
6. “On LIBERO-Pro, a second suite of tests with changed instructions and moved objects, the overall average rose from thirty-two percent to seventy-one percent.”
   The wall of columns slides away and a second, shorter wall appears with a different set of columns. On [thirty-two percent] a grey average line sits at 32, and on [seventy-one percent] the teal average line rises to 71.
7. “Eight of the forty task settings didn't change at all. Some were already at the top, and others stayed at zero.”
   The second wall shows its forty small columns on [forty]. Eight of them stay flat, with grey and teal at the same height, marked on [didn't change]. Three of the eight stand full height and are tagged on [at the top]; four sit at zero and are tagged on [zero]. The other columns rise by different amounts.
8. “All of this ran in simulation. Real robots are listed as future work.”
   A faint box labeled "simulation" draws around the whole wall on [simulation]. On [future work] a dashed outline of a real robot arm appears outside the box, drawn in thin grey.
9. “So, can a robot learn from its mistakes while its brain stays frozen? In these simulated tests, yes: an AI agent rewrote the code around it. The bottle task went from rarely working to almost always.”
   The brain label above the wrist stays pale blue, iced as before, on [frozen]. The notebook-and-magnifier AI agent from chapter two sits below it; on [rewrote the code] the ring and folder pulse and a small pen marks the folder. On [bottle task] the bottle task's gauge from chapter three returns beside the arm and fills from 10% to 95% on [rarely working] and [almost always], with its 20 dots, two teal and then nineteen teal.
10. “The robot's brain never changed. What changed was the code around it.”
   The stage empties except for the arm gripping the bottle with the steady teal ring, the iced brain label above. On [code around it] the ring brightens once. Last frame: the wall in its simulation box, grey ticks at 73.56 on average, teal at 93.56, with the arm and ring in front.
