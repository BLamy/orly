# Teach Without the Robot: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark, calm background. One huge drawn thing per chapter, filling most of the frame, with labels big enough to read on a phone (nothing smaller than a short word at large size). The picture is always moving slowly: cones sweep, ribbons grow, cards drift. Numbers appear big and one at a time, written the way the paper writes them. No paper-figure insets, no end cards ghosting over content.

- **The rig**: a large front-on figure of a person from the chest up, with a head-mounted stereo camera pair on the forehead and a handheld gripper in each hand; always the same outline, drawn in clean light lines on a dark ground (pale lavender #d9c9f0)
- **Camera**: a small filled circle with a short cone of view; head cameras are two cones from the forehead, each hand has two cones pointing in different directions (teal #3fc1b0)
- **Pulse**: a thin vertical flash line that travels outward from one point and touches every sensor at once (bright yellow #ffd23f)
- **Marker cube**: a small black-and-white patterned cube on top of each gripper (white with black pattern)
- **Trajectory**: a glowing ribbon in 3D tracing each hand's path; left hand and right hand are two ribbons (violet #6a3f9e for the left hand, orange #f28c38 for the right)
- **Episode**: a small rounded card; a good one is solid, a rejected one turns grey and drops away (violet #6a3f9e when kept, grey when discarded)
- **UMI vs teleop**: UMI is always the violet bar or mark, real-robot teleoperation is always the grey-blue bar or mark, each labelled with its name (violet #6a3f9e and slate #7a8ba8)

## 1. Six Views, One Instant

The rig: one huge front-on figure of a person from the chest up, wearing the head cameras and holding a gripper in each hand, in an ordinary room outline. It starts bare, gains cameras one pair at a time until six cones surround the motion, then a yellow pulse strikes every sensor at once, six sample strips line up on one time axis, and the figure ends labelled as one clean package leaving the device.

0. “Start with a human demonstration in an ordinary room. No target robot, teleoperation rig, or instrumented workspace is required.”
   A plain room outline fades in and the rig figure begins a slow pick-up gesture [human demonstration] with one hand. Three small struck-through boxes drift beside it, one at a time: a robot, a teleop rig, a tracking studio. Each is crossed out as the line says [No target robot, teleoperation rig, or instrumented workspace].
1. “One wrist camera can lose contact behind the hand or object, leaving blind spots and weak depth cues exactly where manipulation happens.”
   Zoom onto the right hand. One camera cone sprouts from the gripper [one wrist camera]. The hand and the held object swing in front of the cone and a grey wedge behind them goes dark [lose contact behind the hand or object]. Inside the wedge a flat question mark pulses as [blind spots], and a flat grey depth scale beside it reads as one thin bar [weak depth cues].
2. “High fidelity U M I uses two head views and two nonparallel fisheye views on each hand, for six views around the same motion.”
   Pull back to the full rig. Two teal cones open from the forehead [two head views], one pair at a time; a small counter reads 2. Then on the right hand two cones point in different directions [two nonparallel fisheye views on each hand], counter 4, and the same on the left hand, counter 6 [six views]. All six cones overlap on the one moving gesture.
3. “The four hand cameras cover roughly two hundred degrees around each gripper, so contact stays visible through more of the gesture.”
   Zoom to the right gripper. Its two fisheye cones swell until a bright arc wraps around the gripper [roughly two hundred degrees], a protractor-style arc with 200° written big. Contact point on the held object stays inside the lit arc as the hand rotates [contact stays visible]. The old dark wedge from line 1 is now filled in.
4. “But six sharp images still fail if each sensor describes a different instant. Software timestamps can leave action and observation out of step.”
   Back to full rig. Six small film strips, one from each camera, slide up beside the figure. At [a different instant] the strips are shown slightly shifted against each other, each stamped with a slightly different clock face; a red gap bracket shows the strips out of step [out of step]. A tag marks the old way as [Software timestamps].
5. “A single shared hardware trigger sends one pulse to every camera, inertial sensor, and gripper encoder.”
   A small hardware chip appears on the rig's chest. A single yellow pulse [a single shared hardware trigger] leaves it and fans out in one flash along thin lines to six cameras, then the inertial sensors on head and hands, then the two gripper encoders [every camera, inertial sensor, and gripper encoder]; each sensor lights as the pulse reaches it, all at the same moment.
6. “The six sample trains snap onto one time axis, with measured cross-sensor offset below forty microseconds.”
   The six strips from line 4 [snap] sideways until their tick marks sit on one shared time axis along the bottom. A tiny bracket between the tick marks shrinks until it reads under 40 µs; below it, a second line sets the old way beside it: millisecond-level for software timestamps [measured cross-sensor offset below forty microseconds]. Both sides are labelled.
7. “During capture, the device also warns about underexposure, motion blur, excessive speed, and hands leaving the tracking field.”
   A small operator-view panel appears beside the figure and the hand starts to leave the edge of the head cameras' view. Four warning chips light up one at a time with the words [underexposure], [motion blur], [excessive speed], [hands leaving the tracking field]; each chip has a tiny icon (dim bulb, smeared hand, speed lines, hand at the edge). A speech-bubble icon beside the rig shows the device speaks the warning.
8. “One human gesture now leaves as six synchronized views with measured gripper state and explicit quality signals, ready for reconstruction.”
   Everything settles. The rig sits in the middle with the six cones faint behind it; a single package leaves to the right, assembled from labelled parts as the line names them: [six synchronized views], [measured gripper state] (a small gripper-angle dial), [explicit quality signals] (a green check-flag), with an arrow ending at a box labelled reconstruction [ready for reconstruction]. Last frame: one clean package, 6 views + gripper angle + quality flags, on one time axis.

## 2. Reconstruct the Hands

One large 3D space seen from behind the rig, holding the two hand trajectories. It starts as six flat video frames, becomes two separate drifting ribbons that wander apart, then a single head path that anchors both ribbons in one frame so they lock together; it ends as two clean ribbons with a handwriting sample drawn by the right hand, and a scale showing 3 mm local error against centimeter global drift.

0. “Six synchronized videos still contain pixels, not the robot actions a policy needs.”
   Six video frames from the last chapter sit in a grid, showing pixels. A robot-arm joint-angle readout beside them is empty and reads a big question mark [not the robot actions a policy needs]. The word pixels is on the frames.
1. “Track each wrist independently and drift bends the path while the measured relationship between the two hands can wander.”
   The frames collapse into 3D space and two separate wrist paths are drawn from each wrist independently, each starting from its own origin. Each ribbon bends [drift bends the path] away from where it should be (a faint ghost of the true path is shown, dashed). A gap bracket between the two hands grows over time and is labelled as the relationship between the hands [can wander]. Time runs left to right with a clock.
2. “High fidelity U M I estimates a steadier head trajectory with offline stereo inertial mapping, using future observations as well as past ones.”
   The two drifting ribbons fade. A single bright head path grows through the space from the forehead camera pair [a steadier head trajectory]. A timeline under it shows a moving frame marker; at [using future observations as well as past ones] the optimizer's window spreads to both sides of the marker, one arm labelled past and one labelled future. Label: offline.
3. “The same head cameras see a marker cube on each hand, so both hands are localized in one shared camera frame.”
   From the head path, two lines reach out to the two hands, each carrying a black-and-white marker cube [a marker cube on each hand]. A single camera frame rectangle is drawn around both cubes at once [one shared camera frame] and both hands light up inside it.
4. “Compose the global head motion with each hand to head pose, and two globally consistent hand trajectories emerge.”
   The head path and the two hand-to-head lines slide together: at each step the head path is composed [Compose the global head motion] with the hand-to-head offset, drawn as small stacked arrows. As they combine, two ribbons, violet for the left hand and orange for the right, grow in the same space [two globally consistent hand trajectories emerge], locked to one world frame.
5. “Because both markers share that frame, intergripper pose is measured natively instead of reconstructed later from cross camera overlap.”
   A bracket now spans between the two cubes, labelled [intergripper pose], and it is drawn as already known, glowing, with the tag measured natively. Beside it, a greyed alternative path labelled reconstructed later from cross-camera overlap is crossed out [instead of reconstructed later].
6. “A dynamic sliding window protects local consistency while avoiding loop closure assumptions that moving objects would violate.”
   A small window slides along the right-hand ribbon [dynamic sliding window], with the ribbon inside the window drawn crisp. On the ribbon a person walks away and a box moves in the scene; a crossed-out loop arrow labelled loop closure appears with [moving objects would violate] its assumption that the world is static. The window keeps sliding.
7. “That local precision preserves millimeter scale handwriting even while long horizon global drift is only bounded to the centimeter level.”
   Two scales appear on the ribbon: a tiny ruler for the local accuracy [millimeter scale handwriting] and a wide ruler for the global drift [only bounded to the centimeter level]. The right hand writes a short word in handwriting on a page and the ribbon reproduces the letters, legible; beside the long path a loose band marks the centimeter drift bound. Both scales are labelled together: local mm, global cm.
8. “Against tracking ground truth in the evaluated workspace, the recovered end effector has three millimeters of mean local translation error.”
   The two ribbons stand as the final image, about 2 m of head path under them. A pale ground-truth ribbon from base-station tracking is laid beside the recovered end-effector path and a bracket between them reads 3 mm [three millimeters of mean local translation error]. Labels: recovered, tracking ground truth; a note says ground truth used only for this test.

## 3. Replay Before Training

A grid of 100 small episode cards, one for each raw capture, passing through two gates and ending as 96 solid cards; one survivor then grows into a full labelled episode card. The grid gets thinner at each gate, with the discarded cards dropping out grey, so the shrinking grid is the idea.

0. “A reconstructed trajectory is still only a claim that the motion can run on a robot.”
   A single ribbon trajectory floats in space beside an empty robot outline. The robot arm [still only a claim] is drawn as a dotted ghost, with a question mark: the motion has not been tried on it.
1. “Offline mapping and automatic cleaning form the first gate, recomputing abnormal estimates and removing detected failures.”
   The ribbon turns into a grid of 100 small cards, the raw captures, labelled 100 captures. The first gate, a wide frame labelled mapping + cleaning, sweeps over the grid. At [recomputing abnormal estimates] a few cards flicker and re-run and come back green; at [removing detected failures] a few cards go grey and drop out.
2. “About ninety-eight percent of raw captures survive trajectory reconstruction.”
   The grid below gate 1 now has 98 cards. The count reads 98 of 100 big, and a percentage 98% appears at [ninety-eight percent] beside it. The two dropped cards sit grey at the bottom.
3. “Every survivor is then retargeted onto the target embodiment and replayed in simulation.”
   A second gate, a simulated robot frame, appears below the grid. One at a time the 98 cards [retargeted onto the target embodiment] turn into a small robot-skeleton drawing in the gate and the skeleton plays the motion back [replayed in simulation]. Label the gate: gate 2: replay in simulation.
4. “Kinematically or dynamically infeasible motion is discarded before it can become a training label.”
   In the simulation gate a replayed arm tries a motion that its joints cannot reach, an arm bends past its limit, and a card goes red and drops out [kinematically] and another falls because the arm would need more force than it has [dynamically infeasible]. The dropped card never reaches the training pile; a training stack on the right stays clean [before it can become a training label].
5. “Replay passes about ninety-eight percent of reconstructed trajectories, so the two serial gates retain roughly ninety-six percent overall.”
   The grid shrinks again: 98 cards become about 96. A big multiplication appears under the grid as it is read out, 98% × 98% ≈ 96%, with the word [serial] on the line between gates. Final count: 96 of 100 raw captures remain.
6. “An annotation model drafts task text, subtask boundaries, object interactions, abnormal events, and an uncertainty score.”
   One surviving card is pulled forward and enlarges to fill the middle. A labelling pen, an annotation model, writes draft labels onto it one at a time as the line lists them: [task text] (a sentence line), [subtask boundaries] (tick marks along a timeline), [object interactions] (a highlighted cup), [abnormal events] (a red flag), and [an uncertainty score] (a small confidence bar, say low or high).
7. “Human reviewers concentrate on flagged captures and low confidence labels instead of inspecting every raw frame from scratch.”
   A reviewer silhouette steps in. Cards with a low confidence bar or a red flag glow and are pulled to the reviewer [flagged captures and low confidence labels]; the high-confidence cards pass by untouched. A strikethrough over a stack of full raw footage labelled review everything from scratch [instead of inspecting every raw frame from scratch].
8. “The final episode carries synchronized video, calibrated trajectories, gripper state, language, boundaries, and a traceable quality history.”
   The enlarged episode card is now fully assembled as the last frame: its labelled slots fill as the line names them, [synchronized video], [calibrated trajectories], [gripper state], [language], [boundaries], and a long strip along the bottom labelled quality history with small stamps (source of label, reviewer, corrections) [traceable quality history]. The 96-of-100 grid is faint behind it.

## 4. Remove the Robot Anchor

One large scoreboard showing a policy's real-robot success: it starts as a stack of training data with a slate-colored teleoperation block at the bottom, the anchor. The anchor is pulled out, and the stack, now violet only, is measured against it in three pairs of large bars, one pair per model. Then the same stack is shown with pre-training under it, and it ends on a plain picture of the result with its limits written under it.

0. “Robot-free demonstrations usually seed a policy, but deployment still keeps a small real-robot teleoperation anchor at the end.”
   A tall stack of training data labelled robot-free UMI data (violet) sits on a short slate block at the bottom labelled real-robot teleoperation [small real-robot teleoperation anchor]. The violet part is labelled pre-training (seeds the policy) [usually seed a policy], the slate block labelled post-training at the end.
1. “The high fidelity U M I experiment removes target-task teleoperation from post-training and asks whether fidelity can replace that anchor.”
   The slate anchor block is pulled out [removes target-task teleoperation] from the post-training slot and replaced by a violet block of UMI task demonstrations. A big question stays over it: can fidelity replace the anchor? A small gauge labelled fidelity rises from low to high as the violet block takes its place.
2. “Within each backbone, architecture, initialization, optimization, action representation, and deployment stay fixed. Only the task data source changes.”
   A frame with a padlock row appears around the stack: five locked items [architecture, initialization, optimization, action representation, and deployment] each with a padlock icon. One slot is left open, with two arrows, [Only the task data source changes]: UMI in violet or teleoperation in slate.
3. “On Star V L A Qwen P I, U M I post-training is two point five percentage points lower in aggregate success.”
   First pair of bars rises on the scoreboard, labelled StarVLA-QwenPI. A violet UMI bar rises to 51.3% and a slate teleop bar to 53.8% [two point five percentage points lower]; both numbers printed above their bars, and a small gap bracket reads −2.5 points. The UMI bar is the shorter one.
4. “On Open P I, U M I is three point one points higher.”
   Second pair rises next to the first, labelled OpenPI-π0.5. The violet UMI bar rises to 77.5% and the slate teleop bar to 74.4% [three point one points higher]; the UMI bar is the taller; gap bracket reads +3.1 points.
5. “On Ling Bot V A, U M I is zero point six points lower.”
   Third pair rises, labelled LingBot-VA. UMI bar 56.9% and teleop bar 57.5% [zero point six points lower]; bars almost the same height; gap bracket −0.6 points.
6. “The direction changes across models, so the paper calls this approximate aggregate parity, not superiority and not a pooled architecture comparison.”
   The three gap brackets line up on a single axis through zero: −2.5, +3.1, −0.6, pointing both sides, and the zero line glows [the direction changes across models]. A stamp over them reads approximate aggregate parity [approximate aggregate parity], and two struck-out labels below: UMI is better, and a crossed-out one pooled score [not superiority and not a pooled architecture comparison].
7. “Separately, on Star V L A Qwen P I, four thousand hours of U M I pre-training reduce mean action error on ten unseen tasks by forty-one percent.”
   Bars fade. The violet stack from the start returns, with a taller violet pre-training layer at its base, labelled 4,000 hours. A single model tag, StarVLA-QwenPI, is pinned to the stack [On Star V L A Qwen P I]. Beside it a bar of action error on ten unseen tasks falls by 41% [by forty-one percent] with before and after bars both drawn and named.
8. “On that same model, with the post-training recipe fixed, starting from that checkpoint instead of from Qwen V L with a randomly initialized action policy adds eighteen point one points of real-robot success overall.”
   Two StarVLA-QwenPI policies side by side on the scoreboard. One starts from [Qwen V L] alone (slate, labelled Qwen-VL start) and one starts from [that checkpoint] (violet, labelled UMI-pretrained start). Both share the same 3,200 task trajectories and the same fixed recipe [post-training recipe fixed]. A gap bracket between them reads +18.1 points [eighteen point one points] in real-robot success; the model tag StarVLA-QwenPI stays pinned.
9. “The boundary matters: four tabletop tasks, forty rollouts per task-policy pair, unequal sample counts, and no ablation of each fidelity component.”
   The scoreboard shrinks into a frame and a fence is drawn around it with four labelled posts as the line lists them: [four tabletop tasks], [forty rollouts per task-policy pair] (a row of 40 small tick marks), [unequal sample counts] (two stacks of different height, UMI and teleop), and [no ablation of each fidelity component] (a row of fidelity parts, trigger, wide view, native pose, each with a question mark). Last frame: the parity stamp in the middle of the fence, reading roughly equal success without the robot, inside these limits.
