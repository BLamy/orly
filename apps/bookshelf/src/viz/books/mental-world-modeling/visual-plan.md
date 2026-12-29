# Model the Mind: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

One big thing per chapter, drawn flat and large on a calm light background, filling most of the frame. Teal always means the physical world and amber always means a mind. Labels are few, big and readable on a phone (at least 28 px), and each appears when the word that names it is spoken. No small print: any longer idea is two or three words. Example data is marked 'an example' on the picture.

- **Target**: a plain round-headed person figure with two visible eyes that show where they look; always the one whose next action we predict (slate #2b3a4a)
- **Mug**: a small rounded mug with a handle (orange #e8833a)
- **World / physical state**: teal panels and cards, solid border; whatever is physically true (teal #0f5870)
- **Mind / mental state**: amber panels and cards, a faint dashed ghost of the room when it is a belief; whatever someone believes, wants or feels (amber #d9a21b)
- **Right and wrong marks**: a solid green check for a correct prediction, a red cross for a wrong one (green #2e9e5b / red #d64545)

## 1. The Right Scene, the Wrong Action

One large room: a desk on the left, a cabinet on the right, the target standing between them. It starts clear and complete. The mug moves from desk to cabinet while the target looks away. Then an amber ghost copy of the room, the room as the target pictures it, is laid beside the real one and stays. The room ends as two coupled layers, world and mind, joined by one solid arrow to the desk.

0. “A room can look perfectly clear and still hide the variable that decides what a person does next.”
   The room fills the stage: desk on the left, cabinet on the right, the target between them, no mug yet. It looks complete and tidy. [hide the variable] an amber thought bubble with a big '?' fades in over the target's head: something is there that the room alone does not show.
1. “The mug begins on the desk. Then someone moves it to the cabinet while the target looks away.”
   [The mug begins on the desk] the mug pops onto the desk; the labels 'desk' and 'cabinet' sit under their furniture. [Then someone moves it to the cabinet] a hand carries the mug along an arc to the cabinet [while the target looks away] the target's eyes turn to the far wall and a small crossed-out eye appears above them.
2. “The physical state updates immediately. The cabinet now contains the mug.”
   [The physical state updates immediately] a teal panel titled 'WORLD' slides up under the room, and its row flips from 'mug: desk' to 'mug: cabinet'. [The cabinet now contains the mug] the cabinet door glows teal.
3. “But the target’s belief does not move with it. In their mental state, the mug is still on the desk.”
   [the target's belief does not move with it] an amber panel titled 'MIND' slides in beside WORLD, holding a dashed ghost of the room with the mug still on the desk; the panel does not change when the real mug moves. [still on the desk] the ghost mug on the desk pulses once.
4. “A physical-only model follows the object and predicts a search at the cabinet.”
   [A physical-only model follows the object] only the WORLD panel stays lit and the MIND panel greys out; a teal dashed path draws from the target to the cabinet. [predicts a search at the cabinet] a ghost copy of the target leans at the cabinet and a red cross lands on it.
5. “Mental world modeling couples both layers, so the predicted action follows what the target believes.”
   [couples both layers] amber and teal threads tie the WORLD and MIND panels together and the greyed MIND panel lights up. [the predicted action follows what the target believes] the dashed path swings from the cabinet to the desk and turns solid green with a check.
6. “Mentis, the paper's program, makes the split explicit with typed physical state and mental state inside one world state.”
   [Mentis] a small tag reads 'Mentis = the paper's program'. [makes the split explicit] the two panels fold into one bracket, 'WorldState', holding two named slots: 'physical_state' in teal with 'mug: cabinet', and 'mental_state' in amber with 'believes: desk'. [typed] a tag on the slots reads 'typed = fixed, named fields'.
7. “The next action becomes predictable for the right reason: the model tracks the world and the world as the target understands it.”
   Final frame: the room as two stacked layers. [tracks the world] the teal layer reads 'world: cabinet'; [and the world as the target understands it] the amber layer reads 'target believes: desk'; both feed one solid green arrow to the desk, ending on 'searches the desk'.

## 2. Show Each Agent Only Their World

One large board of eight fact cards, four teal physical and four amber mental, as the simulator holds the world. A bright window, the target's view, slides across the board: some cards pass through into two boxes on the right, others bounce off its edge. It ends as one Observation card with two boxes, and one cue-based guess sitting inside it.

0. “Mentis begins with an omniscient world state: the physical facts and mental variables its parser pulls from the story, all in one place.”
   A short story strip across the top labelled 'an example story, made-up names'. [pulls from the story] an arrow marked 'parser' drops cards from the strip onto the big board: four teal physical cards (Alice at desk, Bob in hallway, gift in closet, Alice speaks) and four amber mental cards (Bob believes: kitchen, Bob goal: find gift, Alice intends: redirect, Alice knows: closet). [omniscient world state] a wide bracket over the board reads 'omniscient = sees everything'; a small note by the parser says 'parsing can slip'.
1. “The target agent never receives that god’s-eye view. Observation generation renders a first-person slice.”
   [The target agent never receives that god's-eye view] a badge 'target = Bob' appears and a lock sits on the arrow from the full board to him. [renders a first-person slice] a bright rectangular window slides over part of the board, and each card gets a dot: green for what Bob can access, red for what he can't.
2. “Visible people, audible speech, and reachable objects pass into the physical observation.”
   [Visible people] 'Alice at desk' slides through the window into a teal box on the right titled 'physical_observation'. [audible speech] 'Alice speaks' follows with a small sound-wave mark. [reachable objects] a small row under the box reads 'see - hear - reach' as the third kind of card would.
3. “The hidden gift location stops at the boundary because the target cannot see it.”
   [The hidden gift location stops at the boundary] the 'gift in closet' card slides toward the window and bounces off its edge with a thud; a small closed closet door appears next to it. [the target cannot see it] the label 'Bob can't see inside' sits on the door.
4. “The target’s own belief and goal pass through the mental side of the same observation.”
   [The target's own belief and goal] the cards 'Bob believes: kitchen' and 'Bob goal: find gift' slide through the window into an amber box below the teal one, titled 'mental_observation'.
5. “Another person’s private intention stays behind unless behavior, speech, gaze, or expression supports the inference.”
   [Another person's private intention stays behind] 'Alice intends: redirect' slides to the window and bounces off, 'Alice knows: closet' with it. [unless behavior, speech, gaze, or expression supports the inference] four small cue icons (a walking figure, a speech bubble, an eye, a face) sit in a gate beside the window; none is lit, so the gate stays shut.
6. “The repository preserves that boundary in two typed keys: physical observation and mental observation.”
   [two typed keys] the two boxes slide together into one card titled 'Observation', with the teal key 'physical_observation' above the amber key 'mental_observation'; the dimmed board falls behind it. A small caption on the card: 'the view Bob acts from'.
7. “Guesses backed by cues do get in, and the paper admits they're recorded as if seen. Its fix is to ask or defer when evidence is thin. Mentis doesn't do that.”
   [Guesses backed by cues do get in] a dashed amber card 'Alice wants to redirect (a guess from her tone)' slides through the window, past the lit speech icon, into the mental_observation box. [recorded as if seen] it takes the same solid border as the real cards, with a small flag 'a guess, stored like a fact'. [ask or defer] a ghost button 'ask / defer when unsure' appears beside the card, stamped 'not built'. Final frame: Bob's Observation card, the guess flagged inside it, and the stamped ghost button.

## 3. Fork Every Possible Future

One large fan of futures. The world-state block sits at the left; four option lanes, A to D, run to the right. Each lane builds its own successor world state, physical layer first and then the mental one, and the lanes never mix. At the right a scoring board compares them side by side, and only after all are built does a selection land.

0. “Mentis does not choose from the option text first. It opens a separate future for every candidate action.”
   The world-state block from the last chapter sits at the left, with Bob's Observation card beside it. [every candidate action] four option cards drop in a column: A 'hide the folder', B 'redirect Bob', C 'hand it over', D 'stay silent'. [It opens a separate future] a lane unrolls from each card toward the right, four separate tracks.
1. “Each option is decomposed into a physical carrier and a mental or social effect.”
   [Each option is decomposed] each option card splits in two halves: a teal top 'physical carrier' and an amber bottom 'mental or social effect'. A: 'moves the folder' / 'hides where it is'. B: 'speaks and points' / 'misleads the search'. C: 'hands the folder over' / 'reveals where it is'. D: 'does nothing' / 'Bob keeps his belief'. A tag reads 'carrier = the act that carries it out'.
2. “The branches run in parallel, at most six at once. Each starts from the same state and is simulated alone. Scoring then compares them side by side.”
   [run in parallel, at most six at once] all four lanes start moving at the same moment, and a slot meter above them reads 'at most 6 at once' with four slots filled. [Each starts from the same state and is simulated alone] each lane takes its own copy of the starting block and a thin wall stands between lanes. [compares them side by side] at the right end a scoring board appears with four empty rank bars A, B, C, D side by side.
3. “Inside every branch, the physical transition runs first: what moves, who speaks, and what the environment permits.”
   [the physical transition runs first] in each lane a teal block grows with three chips: [what moves] 'what moves', [who speaks] 'who speaks', [what the environment permits] 'what the room allows'. A tag reads 'transition = what happens next'.
4. “That predicted physical future becomes input to the mental transition, where beliefs, goals, emotions, and norms can change.”
   [That predicted physical future becomes input] in every lane a teal arrow runs from the physical block into an amber block [the mental transition] and amber chips light up one by one: [beliefs, goals, emotions, and norms] 'beliefs', 'goals', 'emotions', 'norms'. A tag: 'norms = what counts as acceptable'.
5. “The two results rejoin as one successor world state for that option, never as an untraceable rationale.”
   [The two results rejoin] in each lane the teal block and the amber block snap together into one card [one successor world state for that option] titled 'successor world state', with a physical part and a mental part. A tag: 'successor = the world after this option'. [never as an untraceable rationale] a crossed-out blob labelled 'just a rationale' fades away.
6. “Every surviving future is written into the successor states output, so a wrong choice can be inspected branch by branch.”
   [written into the successor states output] the four successor cards slide into a stacked list at the right titled 'successor_states', keyed A, B, C, D. [inspected branch by branch] a magnifier moves down the list and stops on one card, which opens to show its physical and mental parts.
7. “If one branch fails, its error is recorded while the remaining branches stay available for scoring.”
   [If one branch fails] lane C turns red and a tag 'error recorded' lands on it. [the remaining branches stay available for scoring] the scoring board's bars for A, B and D fill in as ranks; C's slot goes grey and empty.
8. “The design principle is strict: construct the future you are selecting before you select it.”
   [construct the future you are selecting before you select it] the four built futures sit side by side; only after they are all in place does a 'chosen' marker land on the highest scoring bar. Then a tally slides in beneath the lanes: '4 options = 12 model calls' with its sum '1 parse + 1 observation + 1 decomposition + 4×2 transitions + 1 scoring', beside '1 direct answer = 1 call'. Final frame: the built futures, one chosen, the tally.

## 4. Find the Bottleneck in the Branches

One large bar chart that rebuilds itself from the paper's results. It starts as a single bar for the 448 test records, turns into the ladder of seven setups, then the same bars are rearranged to show what removing a part costs, then a tall bar for the best single run takes four gold caps, and ends under a dashed line for the human score with a card about a right answer on a wrong state.

0. “The evaluation uses four hundred forty eight situated decisions across text, images, and sounding video.”
   [four hundred forty eight situated decisions] one wide bar labelled '448' fills the stage. [across text, images, and sounding video] the bar splits into three segments: 'text 320', 'image 100', 'sounding video 28'.
1. “Across eight tested models, scores climb a ladder of setups, from guessing with no story at all to the full Mentis pipeline.”
   [Across eight tested models] a small row of eight model chips slides in over the chart, with the tag 'average of 8 models'. [a ladder of setups] the 448 bar collapses into seven bars rising left to right like steps, tagged 'each step adds one more help'. [from guessing with no story] the first step is tagged 'guessing, no story'; [to the full Mentis pipeline] the last step is tagged 'full Mentis'. No numbers on the bars yet.
2. “Direct answering averages sixty three point three. The full Mentis pipeline reaches eighty seven point nine.”
   The seven bars get their scores, all in F1 points (the score for picking the right action): 31.3, 63.3, 74.6, 77.9, 80.3, 82.6, 87.9. [Direct answering averages sixty three point three] the second bar lights up, big, '63.3'. [The full Mentis pipeline reaches eighty seven point nine] the last bar lights up, big, '87.9', and a bracket between the two lit bars shows both together.
3. “Remove the mental channel and the average falls by twelve point one, to seventy five point eight.”
   The ladder bars glide aside, leaving the full-Mentis bar '87.9' tall. [Remove the mental channel] a second bar rises beside it, labelled '- mental' (the mind half of the state taken out), and settles at 75.8. [falls by twelve point one] a red bracket between the tops reads '-12.1' with the sum under it.
4. “Remove the physical channel and it falls farther, to seventy one point four.”
   [Remove the physical channel] a third bar, '- physical', sinks lower than the last, settling at 71.4; a deeper red bracket reads '-16.5' with the sum under it, and the first drop stays visible for comparison.
5. “Predict the two transitions independently and the score drops to eighty one point five. Their coupling is doing measurable work.”
   [Predict the two transitions independently] a fourth bar, 'decoupled', with a tiny icon of the physical and mental blocks unlinked, settles at 81.5; bracket '-6.4' with sum. [Their coupling is doing measurable work] in the icon the link between the blocks reappears and the 6.4 bracket pulses.
6. “To find the weakest stage, the paper gives one stage the right answer. Correct transitions help most: three point five F one points.”
   The bars fall away and one tall bar rises: 'best run 90.7 (one model)' (a single model, gpt-5.6-sol). [gives one stage the right answer] three stage chips line up under it (observation, state, transition) and a gold token, 'gold = the right answer', drops onto each in turn; each token pushes a small gold cap on top of the bar, shown as 'observation +1.7', 'state +2.8' and 'transition +3.5'. The action stage has no gold answer in this test, so it has no chip and no cap. [Correct transitions help most] the transition cap, the tallest, glows.
7. “The strongest predictive run reaches ninety point seven, while the human reference is ninety eight point five.”
   [The strongest predictive run reaches ninety point seven] the tall bar is marked '90.7, best single model'; the average-of-8 bar '87.9' sits small beside it so the two numbers are not confused. [the human reference is ninety eight point five] a dashed line at 98.5 rises across the chart labelled 'human'; a gap bracket between the line and the bar reads '98.5 - 90.7 = 7.8'.
8. “Mentis is a one-step, prompted baseline. And a right answer can still rest on a wrong state. The public release leaves out the gold annotations that would catch it.”
   [a one-step, prompted baseline] the chart dims; one big arrow icon '1 step' and a tag 'prompted, not trained' sit over it. [a right answer can still rest on a wrong state] a card slides in: a green check 'right answer' balanced on a cracked block 'wrong state'. [leaves out the gold annotations] the ablation and oracle bars from earlier fade to outlines stamped 'these tests: not in the release'. Final frame: the dimmed chart, the human line, and the card with the cracked block.
