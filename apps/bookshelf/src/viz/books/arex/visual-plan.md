# The Answer Audits Itself: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Plain dark stage, very few things at once, everything big. One huge object per chapter fills most of the frame and is changed, never swapped. Labels are one to three words in large type; no tiny captions. Green means supported or kept, amber means still open, rose means rejected or lost, grey means clutter. Any number that is made up for the example is tagged 'made-up example' beside it; real numbers from the paper carry their name next to them.

- **the guess**: a solid green dot with a soft ring; in later chapters the same green is the answer card that comes off the tape (#3a8b3a)
- **date check**: a big dashed lens (ring) with the word 'date' above it; turns solid when its check has been run (#2f6fdd)
- **location check**: a big dashed lens with the word 'location' above it; turns solid when checked (#8a4fd6)
- **source check**: a big dashed lens with the word 'source' above it; turns solid when checked (#e08a00)
- **relation check**: a big dashed lens with the words 'required relationship' above it; turns solid when checked (#d6336c)
- **the tape**: one long ribbon of rounded cards in order, one card per message; the same ribbon is called the history in chapter 4 and the trajectory in chapter 5; slate grey cells, green for verified evidence, amber for what is still open (#5b6b7a)
- **paper-only**: anything the paper describes but the released code does not ship is drawn with a dashed grey outline and the two words 'paper only' (#8a8f98)

## 1. The Expensive Guess

One huge field of grey dots fills the stage, each dot a possible answer (a made-up example). Four big dashed lenses (date, location, source, relation) are laid over it so that only a tiny patch lies inside all four. A single search dot wanders the field, a green guess lands in the patch, the four lenses are used to check it, and the picture narrows to the lenses still open. The last frame: the field dimmed, the two checked lenses kept green, and a short green path running into the small open patch.

0. “A deep-research answer may need one candidate that satisfies several constraints at the same time.”
   A dim field of grey dots fills the stage, each one a possible answer. As the voice says [satisfies several constraints at the same time] four large dashed lenses fade in one after another, date, location, source, relation, and drift to overlap in the middle of the field.
1. “The valid overlap can be tiny. Discovery means searching a large space for that one joint fit.”
   The four-way overlap patch pulses green, and a magnifier ring shows how small it is next to the whole field [tiny]. One orange search dot starts hopping over the field, leaving a thin trail, passing hundreds of grey dots [searching a large space] before it touches the patch [that one joint fit].
2. “Longer search is not guaranteed progress. Early mistakes can survive while exhausted directions repeat.”
   The search trail continues. The first hop lands in a wrong spot and a rose pin stays on it [Early mistakes can survive]. Then the trail swings back along a part it already drew, and the old stretch is drawn again with a repeat mark [exhausted directions repeat].
3. “But once a provisional answer exists, each constraint becomes a direct question.”
   The trail fades. A solid green guess pops into the overlap patch [provisional answer] and the picture pushes in on the lenses. Each lens edge grows a small question tag [each constraint becomes a direct question].
4. “Check the date. Check the location. Check the source. Check the required relationship.”
   Four checks light up one by one with the words: the date lens turns solid [date], then the location lens [location], then the source lens [source], then the relation lens [required relationship]. Each shows its question tag next to a thin line running from the guess to the lens edge.
5. “Those checks reveal more than pass or fail. They show which claims are supported, and how strongly.”
   The question tags become verdicts instead of a plain tick or cross [more than pass or fail]. Date and location fill green [which claims are supported], each with a strength bar beside it, long for date and long for location. Source gets a short amber bar and relation an empty bar with a question mark [how strongly].
6. “The unresolved checks are not wasted work. They become the next, narrower research objective.”
   The two green lenses stay lit with a small 'kept' tag. The source and relation lenses stay amber [unresolved checks], and the picture pushes in on the thin region where only those two overlap. A narrower ring forms there [the next, narrower research objective].
7. “Verification turns a partially correct answer into a map of what to preserve and what to pursue.”
   The field splits into two clear halves on the same picture: the part supported by the green lenses gets a padlock [preserve]. The part inside the open lenses gets a forward arrow [pursue]. The whole is a map with two colours.
8. “That asymmetry is the core move: do not merely search longer. Audit the answer, then search where the audit points.”
   The long wandering trail from before flashes and is crossed out [do not merely search longer]. The four-lens verdict view comes back [Audit the answer]. A short bright arrow runs from the guess into the narrow open patch and a new small search dot hops inside it [search where the audit points]. Final frame: field dimmed, two kept lenses green, short path in the narrow patch.

## 2. Evidence on a Tape

One long tape of message cards runs across the stage and grows, card by card, as the research goes. Three tool doors sit at the right. A packet leaves the newest card, goes to a door and comes back as the next card on the tape. At the end the tape holds one plain-text answer and, beside it, two dashed 'paper only' cards.

0. “The public quickstart begins with two messages: a research policy and the question to investigate.”
   An empty tape strip appears. Two large cards slide onto it: the first says 'research policy' [a research policy], the second says 'the question' [the question to investigate].
1. “The model answers with a tagged tool call. A parser extracts the function name and its arguments.”
   A third card lands on the tape: the model's reply, which contains a tag 'function = search' [tagged tool call]. A scanning bar slides over it [A parser extracts] and pulls two chips out of the card, 'name: search' [function name] and 'arguments: the query' [its arguments].
2. “Three real actions are available: web search, scholarly search, and visiting a page.”
   Three tool doors rise at the right edge of the stage: 'search' with 'the web' under it [web search], 'google_scholar' with 'papers' [scholarly search], and 'visit' with 'open one page' [visiting a page]. The tag on the third card points to the search door.
3. “The runner dispatches the call, waits for the external service, and formats the returned evidence.”
   A packet leaves the card toward the search door [dispatches]. At the door a small clock turns [waits for the external service]. The packet comes back as a neat result sheet [formats the returned evidence].
4. “That observation is wrapped as a tool response and appended to the same growing message tape.”
   The result sheet gets a bracket label '<tool_response>' around it [wrapped as a tool response]. It slides into the next slot at the end of the tape [appended]. The tape grows by one card and the picture pans a little to keep the newest card in view [growing message tape].
5. “A page visit has another layer: long content is bounded, then an extractor keeps evidence that serves the current goal.”
   A fifth card calls 'visit'. A very tall page strip arrives at the visit door [A page visit]. A scissor line cuts it at a limit [long content is bounded]. A highlighter passes over what is left and keeps only a few lines tinted green [an extractor keeps evidence that serves the current goal]; that short piece goes onto the tape as the next card.
6. “Each new observation can change the next query. The loop can run six hundred rounds, but nothing checks the tape against the model's limit, so a long run can fail first.”
   Each new card changes what the next call asks [Each new observation can change the next query]: the next call tag shows a different query than the first. A counter appears, 'round 3 of 600 at most' [six hundred rounds]. Along the bottom a limit line is drawn, 'limit: how much text the model can read at once'. The tape keeps growing and slides past that line, while the red words 'no check' show on the runner [nothing checks the tape]. The tape crosses the limit before the counter reaches 600 [a long run can fail first].
7. “When the response contains no tool call, the runner strips hidden thinking and returns the plain-text answer.”
   The last card from the model has no tool tag, only text. On it a block '<think> … </think>' is cut off and falls away [strips hidden thinking]. The clean card lifts off the end of the tape as the answer [returns the plain-text answer].
8. “The released runner is the core of the inner loop: act, observe, append, repeat. The paper's context update and structured finish tools are not in it.”
   The four marks, act, observe, append, repeat, light up in order on the last cards of the tape [act, observe, append, repeat] and the tape closes into a loop. Two dashed grey cards appear beside the loop: 'update_context' and 'finish', each tagged 'paper only' [context update and structured finish tools are not in it]. Final frame: the tape as a loop, the answer card at its end, the two dashed cards beside it.

## 3. The Confidence Gate

One huge gate fills the stage. A confidence gauge with a pass mark sits above it, and three exits lead out: ACCEPT, REFINE, RESTART. The answer card from the tape arrives from the left carrying a score, and the score decides which exit it takes. The last frame shows the gate with a bar of the paper's wrong answers, showing how many of them slipped above 60.

0. “The paper adds a second loop beyond the public quickstart. Finishing research does not yet mean finishing the job.”
   The answer card from the end of chapter 2 sits at the left. A big loop arrow draws around the whole chapter-2 picture [a second loop], tagged 'outer loop, paper only'. The card stops in front of a closed gate [does not yet mean finishing the job].
1. “A structured finish exposes three things: the provisional answer, its supporting evidence, and a confidence score.”
   The answer card opens into three labelled slots: the answer [provisional answer], three small evidence chips with source marks [supporting evidence], and a gauge that runs from 0 to 100 with a needle [confidence score].
2. “Confidence summarizes completeness, consistency, provenance, and whether the evidence is still timely.”
   Four small lamps under the gauge light in turn: 'complete' [completeness], 'consistent' [consistency], 'provenance = where each fact came from' [provenance], 'still current' [timely]. The needle settles at the combined value.
3. “Above the threshold, the outer loop accepts the answer.”
   A vertical pass mark is drawn across the gauge, labelled 'pass mark (threshold)', with no number on it [threshold]. The needle for this card sits clearly right of it at an example score [Above]. The card slides through the top exit ACCEPT [accepts the answer] and leaves.
4. “Below the threshold, it asks a different question: does this trajectory contain useful progress?”
   A second answer card arrives with the needle left of the pass mark at an example score [Below the threshold]. It stops. Beneath it the whole run so far is shown as a thin strip. A tag reads 'the model itself judges' and a question appears over the strip [does this trajectory contain useful progress].
5. “If it is recoverable, reliable findings survive while remaining issues become a targeted objective.”
   The run strip is tinted: reliable parts turn green with 'kept' [reliable findings survive], the unresolved parts are amber [remaining issues]. The amber part is lifted into a new small card, 'next question' [targeted objective], and goes out through the middle exit REFINE, looping back to the start of the picture.
6. “If the trajectory is too noisy or misleading, the next round restarts from the original problem.”
   A third card arrives with a low example score and a run strip tinted a messy rose [too noisy or misleading]. It takes the bottom exit RESTART. The strip is wiped away and a fresh blank run starts with only the question card on it [restarts from the original problem].
7. “Recursive rounds are bounded. If none clears the threshold, the system returns the completed answer with the highest score.”
   The loop arrow gets a cap, a counter showing rounds that stops at a maximum [Recursive rounds are bounded]. Three small cards from earlier rounds line up, each with an example score. None is above the pass mark, and the one with the highest score lifts out [returns the completed answer with the highest score]. A small panel adds: in the paper, the same model scored 71.4 with one round and 82.5 with the outer loop on BrowseComp.
8. “The score can be wrong. In the paper's count, 39 to 45 percent of wrong answers still scored 60 or higher. The threshold itself is never given a value.”
   The gate goes dim behind and a clean bar chart takes its place. Two bars, each standing for all the wrong answers in the paper: the first split into 61.0% that scored below 60 and the rest in red, 39.0% [39 to 45 percent], the second split into 55.2% below 60 and 44.8% in red. The red part is labelled 'scored 60 or higher'. Under it, the pass mark with a '?' [never given a value]. Final frame: the two bars with the red parts.

## 4. Keep the State, Lose the Clutter

One long history ribbon spans the stage, all the messages of one example run as coloured cells in order. It grows heavy, then the model calls its update tool and the ribbon folds by meaning into one compact state card; new cells then grow after it. The last frame: the folded ribbon in the paper's row, and in the released-code row only a squeezed page.

0. “A long research run accumulates evidence, failed queries, conflicts, duplicates, and plans that no longer matter.”
   A ribbon draws itself across the stage, cell by cell. As each word is said a different kind of cell joins: green cells [evidence], grey cells with an X [failed queries], orange cells [conflicts], pairs of identical grey cells [duplicates], striped cells [plans that no longer matter].
1. “Keeping every message can bury the next useful action. Blind truncation can discard the evidence needed later.”
   The ribbon is now so long that cells are crushed together and the one cell that holds the next useful step is buried in the middle [bury the next useful action]. Then a blade slices off the oldest third [Blind truncation] and a green evidence cell in that piece turns rose with the tag 'lost'.
2. “The paper gives the model a learned context-update tool, invoked when the research state meaningfully changes.”
   A chip 'update_context' appears above the ribbon [context-update tool]. A tag beside it: 'learned: the model decides when'. A cell on the ribbon, a solved subproblem, glows and the chip pulses [when the research state meaningfully changes].
3. “Picture the history as a ribbon. It folds by meaning, not by message age. Verified findings and source identifiers stay together.”
   The ribbon lifts and folds [folds by meaning]: cells slide out of order and gather by kind, old and new green cells next to each other, not by position or age. Each green finding stays clipped to its small source tag [source identifiers stay together].
4. “Current candidates, unresolved constraints, concerns, rejections, and the next plan also survive.”
   The grouped cells settle into one compact state card with five slots lighting in turn beside the verified findings: [candidates], [unresolved constraints], [concerns], [rejections], [next plan]. The card is much shorter than the ribbon was.
5. “Duplicate observations, superseded conclusions, and obsolete plans fall away.”
   The grey leftovers drop out of the picture: the twin grey cells merge and fall [Duplicate observations], a struck-out conclusion drops [superseded conclusions], the striped cells fade [obsolete plans]. What remains is only the compact state.
6. “Fresh actions append after the compact state, so the model does not reconstruct progress from the full history.”
   The compact card sits at the left of a new ribbon. New cells grow to its right [Fresh actions append after the compact state]. The old full ribbon is a faded ghost that sinks away [does not reconstruct progress from the full history]. A panel adds: single-round BrowseComp accuracy, full history 59.6, compact state 71.4.
7. “The update may happen after resolving a subproblem, rejecting a candidate, reconciling a conflict, or changing the plan.”
   Four flags are planted on the new ribbon one after another: a solved box [resolving a subproblem], a rose cell [rejecting a candidate], two orange cells meeting [reconciling a conflict], a re-drawn arrow [changing the plan]. Each flag fires the update chip. A small panel adds: in the paper's BrowseComp runs the model updated in 80.3% of cases, at about 25,721 tokens on average, far below the 128K limit.
8. “This learned mechanism belongs to the paper's full system. The public quickstart only ships a separate page-extraction summary path.”
   A divider line slides across the stage. Above it, a row titled 'in the paper' holds the folded ribbon with 'update_context' [belongs to the paper's full system]. Below it a row titled 'in the released code' holds only one squeezed page card, 'page summary only' [only ships a separate page-extraction summary path]. Final frame: the two rows.

## 5. Reward the Turning Point

One long strip of cards, a made-up example of a teacher's research run, fills the stage. It is cleaned, scored, has a few turning points marked and rewarded, weighed against a longer run, and finally bends into a ring that stands for the whole recursive loop. The last frame: that ring with the two model sizes under it.

0. “Training starts with long teacher trajectories: actions, tool calls, observations, analysis, and a structured answer.”
   The strip draws itself across the stage. Its cards come in kinds: action cards [actions], search call cards [tool calls], page cards [observations], thought cards [analysis], and a final card [structured answer].
1. “The pipeline removes runs with invalid tools, ignored observations, unsupported claims, or answers that the evidence cannot reconstruct.”
   Rose flags land on some cards of the strip in turn: a bad call [invalid tools], a page that the next card ignored [ignored observations], a claim with nothing behind it [unsupported claims]. The last card gets a rose stamp because it cannot be built from the pages [answers that the evidence cannot reconstruct]. The flawed strip is greyed out and removed, and a clean strip takes its place.
2. “A final outcome reward can tell you whether the whole trajectory worked.”
   The clean strip turns one even green and a single big mark appears at its end [final outcome reward]: one check for the whole run [whether the whole trajectory worked].
3. “But that flat signal cannot say which turn found decisive evidence or corrected a bad direction.”
   A spotlight sweeps the strip card by card [which turn] and cannot tell any card from another: every card shows the same green and the same credit. Question marks over the card that found the evidence, the one that dropped a wrong path, and the one that updated the context [decisive evidence or corrected a bad direction].
4. “The paper marks a small set of those turning points and replays them during mid-training.”
   A few gold flags land on the strip [marks a small set of those turning points]. Three kinds: 'found evidence', 'dropped a wrong path', 'updated the context'. The gold cards are copied into a second row under the strip, tagged 'replayed in mid-training' [replays them during mid-training]. A panel compares: replaying key steps, 82.5; replaying the same number of random steps, 74.1.
5. “During reinforcement learning, successful trajectories give those marked steps a bounded auxiliary bonus.”
   The strip is tinted 'successful'. A small bar rises over each gold card [bonus]; a ceiling line stops every bar at the same height [bounded]. A second, failed strip next to it gets no bars [successful trajectories].
6. “Averaging first across steps, then across trajectories, stops longer runs from winning just because they contain more tokens.”
   A short run and a long run lie one above the other, each as its own strip of cards (a made-up example). Without care the long one would pile up more weight [longer runs from winning just because they contain more tokens]. Each run folds into one bar at its own average [Averaging first across steps] and the two bars are then averaged [then across trajectories]; the two runs now count the same.
7. “Turning points are labelled using a known right answer. The paper's stated next step is more general, autonomous ways to estimate how useful each step is.”
   Each gold flag on the strip is tied by a thin line to a box at the end, 'known right answer' [labelled using a known right answer]. Then a new strip, an open question with no answer box, appears with no flags and a big '?' [more general, autonomous ways]. A tag reads 'future work' [next step].
8. “Find a candidate, gather evidence, audit the answer, preserve the state, reward the turns that mattered. That is recursive research as a trainable loop.”
   The strip bends into a ring with five stops lighting in order: 'a candidate' [Find a candidate], 'evidence' [gather evidence], 'audit' [audit the answer], 'state' [preserve the state], 'turning points' [reward the turns that mattered]. In the middle: 'recursive research as a trainable loop'. Under the ring two big model tags: 'AREX-Turbo: 4B, dense' and 'AREX-Base: 122B total, 10B active'. Final frame: the ring with the two tags.
