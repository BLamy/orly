# Proving Training Data: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark calm background, a few big shapes, big numbers. Purple is the thing being tested, teal is the trusted reference, green is accepted, amber is skipped or warning. Words are large: five at most on screen at once, never a paragraph. Things move slowly and always because of a spoken word. Dots are dots, not logos.

- **Chunk tile**: a rounded rectangle like a small page with a folded corner, big enough to read a word on; it is stamped KEPT (green check) or SKIPPED (amber dash) and never changes shape between chapters (#6a3f9e)
- **Ledger**: a narrow column of thin rows at the right edge of the stage, one row per chunk, each row holding a small stamp (#2e9e5b)
- **Candidate cloud**: a loose cloud of purple dots, one dot per data sample (#6a3f9e)
- **Proxy cloud**: a loose cloud of teal dots, the trusted sample of a domain, always opposite the candidate cloud (#1f9d8f)
- **Dolly-only line**: a dashed grey horizontal baseline labelled DOLLY ONLY; bars above it are wins, bars below it are losses (#8a8f98)
- **Skill bar**: a solid purple bar standing on a score axis next to the Dolly-only line (#6a3f9e)

## 1. Every Chunk Gets a Verdict

One tall column of chunk tiles standing in the middle of the stage, with the ledger running down its right edge. It starts as a single plain page, is cut into tiles, and each tile earns a stamp. The last frame is the whole column, every tile stamped, the ledger full, and a counter reading 0 unprocessed.

0. “A long source document enters the construction skill with one strict promise: every chunk will be accounted for.”
   A single tall plain page slides in from the top and fills the middle of the stage. A purple band across it reads the promise: a seal appears on its top corner at [every chunk will be accounted for]. A counter beside it reads 0 of 12 chunks with a verdict.
1. “Heading boundaries cut the document into section-aware pieces. Short neighbouring sections merge first, then whole paragraphs are grouped up to a character limit.”
   [Heading boundaries cut] the page: horizontal cuts appear at the heading lines and the page falls into sections. Two thin sections slide together and [merge] into one; a label says under 1,200 characters merges. Then paragraphs [grouped] like blocks stack into a tile until a limit bar at 3,000 characters; one paragraph taller than the bar sits alone, unbroken, in its own tile. The page ends as a column of 12 tiles.
2. “Each useful piece can teach a concept, a reasoning process, or a source-grounded case. Those are three different jobs.”
   Zoom onto one tile. At [a concept] a small lightbulb slot lights up, at [a reasoning process] a row of three steps lights up, at [a source-grounded case] a little scene card lights up. Each slot is a different colour and stays beside the tile as three little tags.
3. “A quality rubric rejects document trivia, unsupported leaps, and questions that only make sense beside the source.”
   A gate with the label RUBRIC stands in front of the tile. Three example samples try to pass and each is stopped with a red cross at its named word: [document trivia] (a page-number style question), [unsupported leaps] (an arrow jumping over a gap), [only make sense beside the source] (a question with a finger pointing at the page). A fourth sample that stands alone and matches the chunk passes through with a green check.
4. “A kept chunk must write supervision records. A skipped chunk must carry a concrete reason. Silence is not a status.”
   The tiles take stamps and each stamp also writes a row in the ledger. A tile with records gets [kept] in green with a small stack of records beside it. A tile with nothing useful gets [skipped] in amber with one word of reason (heading_only). One tile has no stamp at all and pulses red at [Silence is not a status]; its ledger row stays empty with a red question mark.
5. “The status ledger grows by appending records, so an interrupted run can see which chunks already have a status and which still need work.”
   New rows [appending] at the bottom of the ledger as tiles get stamped. The run stops partway: a broken-line mark across the column reads interrupted after tile 7. On restart the stamped tiles dim and the tiles with no ledger row glow, with an arrow marking the first one to [still need work].
6. “Validation checks required fields, accepted sample types, source anchoring, and suspicious placeholder language.”
   A scanner bar named VALIDATE sweeps down the written records beside the ledger and four check marks tick on in turn: [required fields], [accepted sample types], [source anchoring], [placeholder language]. Each check is drawn as a small icon on the scanner.
7. “Then the coverage sweep crosses every chunk. Completion means zero unprocessed chunks, no sample without a status, and no status that disagrees with its samples.”
   A line of light [crosses every chunk] top to bottom, tile against ledger row against samples. Three counters on the right turn to zero one at a time as the spoken conditions arrive: [zero unprocessed chunks], [no sample without a status], [no status that disagrees with its samples].
8. “The first lesson of Data Prep Bench is blunt: a dataset is not complete until every piece of source material has a verdict.”
   The column pulls back to the full picture: 12 tiles, each stamped, the ledger full beside them, the three counters at 0. Under 12 / 12 the word 'complete' lights up. At [every piece of source material has a verdict] the headline settles over it and the whole column shrinks slightly to the left to leave the card the room.

## 2. Make the Data Prove It

One big wheel. The finished, stamped column from chapter 1 shrinks into the hub as a single dataset card. Everything the experiment holds fixed sits in the hub (same raw books, the same Dolly-15k block, the same training recipe) and six spokes open outward, one per domain. Scores then grow on the spokes as bars against the dashed Dolly-only line. It ends on the finance spoke with two bars, 15.1 and 34.2.

0. “Training data can look polished and still teach nothing. Data Prep Bench asks the expensive question: does the model improve?”
   The stamped column from the last chapter shrinks into a single glossy card in the middle of the stage. The card shines at [polished] and a big question mark grows over it at [does the model improve?]. A hub circle forms around the card.
1. “Every method starts from the same raw books: a fixed workflow, a plain prompt, an agent, and an agent with a written skill. So the comparison is fair from the start.”
   A single stack of raw books sits at the left. At [the same raw books] four arrows leave it, one to each of four method cards around the hub. Each card's plain name lights up as it is said: [a fixed workflow] DataFlow, [a plain prompt] LLM prompt, [an agent] agent, [an agent with a written skill] Skill. The stack looks identical on every arrow.
2. “Each candidate output joins the same Dolly fifteen thousand anchor before fine-tuning. The shared base makes the data the variable.”
   At [the same Dolly fifteen thousand anchor] an identical grey block labelled Dolly-15k clicks onto each method card. A small tag beside the block says what it is. The block is the same size on every card, so only the purple part of each card differs.
3. “The released construction recipe trains for three epochs with cosine scheduling and Deep Speed stage three partitioning.”
   The cards feed into a training dial in the hub. At [three epochs] the dial makes three full turns and a counter reads 3. At [cosine scheduling] a curve falling smoothly like half a wave draws beside it. At [stage three partitioning] a row of GPU boxes appears and the training state is drawn split across them.
4. “Then six spokes open: math, general knowledge, science, finance, medicine, and law.”
   Six spokes [open] one after another around the hub, clockwise: math, general knowledge, science, finance, medicine, law. Each spoke ends in a small round label with its name.
5. “The runner serves the trained model, generates answers, and aggregates scores. A judge scores finance, medicine, and law. Math, general, and science use their own tools.”
   A small runner box slides along the rim of the wheel at [serves the trained model], [generates answers] and [aggregates scores], leaving a score dial on each spoke. At [A judge scores] a gavel badge lands on the finance, medicine and law spokes. At [use their own tools] a different grey badge lands on math, general knowledge and science.
6. “Training on domain data often hurts. On the Llama model, all twelve methods scored below Dolly alone in both math and science, the construction skill included.”
   The dashed Dolly-only line draws around the wheel like a ring. Score bars grow on the math and science spokes. At [all twelve methods scored below Dolly alone] the bars stop short of the ring, and a label counts them: 12 of 12 below. At [the construction skill included] a purple Skill bar on the science spoke ends under the ring, with both numbers beside it.
7. “The paper reports that the construction skill lifts the Dolly-only finance baseline by nearly twenty points on an eight-billion-parameter Llama model.”
   The camera swings to the finance spoke and the other spokes dim. Two bars stand on it against the dashed ring: Dolly-only at 15.1 and, at [lifts the Dolly-only finance baseline by nearly twenty points], a purple Skill bar growing to 34.2 with a bracket between the tops reading the gap. The text names the model.
8. “Prepared data earns its name only when a model trained on it can do more than the model trained without it.”
   The finance spoke stays enlarged with its two bars. The purple bar glows at [a model trained on it can do more] and the grey bar is labelled [the model trained without it]. The other spokes fade back in around it, each with its small bars, so the wheel is whole again.

## 3. Measure the Gap Between Clouds

Two clouds of dots facing each other across the stage, a purple candidate cloud on the left and a teal domain proxy on the right, with a gap between them. The clouds are the one large thing: they get sampled, lifted into many dimensions and shadowed back down, connected by threads, and finally the candidate cloud moves toward the proxy while the gap shrinks.

0. “Suppose a candidate dataset claims to belong in a domain. Distributional Alignment Score asks how its cloud compares with a trusted proxy.”
   The purple candidate cloud fades in at the left at [a candidate dataset], with a tag. The teal cloud fades in on the right at [a trusted proxy], with a tag. A bracket marks the gap between them at [Distributional Alignment Score], and a label under it says what the score asks: how close are the clouds?
1. “The released experiment takes five thousand samples from each dataset and shuffles them with seed forty-two.”
   Each cloud gets a tag: 5,000 samples. At [shuffles them with seed forty-two] a small shuffle icon spins the dots in each cloud and a tag explains the seed, then the dots settle into the same places again to show the pick repeats.
2. “Qwen three Embedding maps every sample into four thousand ninety-six dimensions. The screen shows a two-dimensional shadow.”
   One purple dot is pulled upward and turns into a long strip of tiny cells labelled 4,096 numbers at [four thousand ninety-six dimensions]. Then the strip folds back into a flat dot. The same is done to one teal dot. A faint grey sheet under the clouds is labelled as the flat screen at [a two-dimensional shadow].
3. “A radial basis kernel turns distance into soft similarity. Near neighbors pull a bright thread; distant points barely notice each other.”
   Inside the purple cloud two pairs of dots light up. At [Near neighbors pull a bright thread] a close pair is joined by a thick bright thread. At [distant points barely notice each other] a far pair gets a thin faint thread that nearly vanishes. The formula appears at [radial basis kernel].
4. “First, the biased estimator averages similarities inside the candidate cloud.”
   Threads light up between every pair of purple dots at [inside the candidate cloud] and the cloud glows evenly. A single purple number badge, the average of all those links, rises beside the cloud at [averages similarities]. A tag explains the word biased.
5. “Then it averages similarities inside the domain proxy, using the same kernel and the same scale.”
   The same happens inside the teal cloud: threads light up and a teal badge rises. At [the same kernel and the same scale] a ruler spanning both clouds appears labelled σ = 1.0, laid over each cloud in turn to show it is identical.
6. “Cross-cloud similarity is subtracted twice. What remains is maximum mean discrepancy: the gap between distributions.”
   Amber threads cross the gap between the two clouds at [Cross-cloud similarity]. The three badges (purple inside, teal inside, amber across) line up in a row, and at [subtracted twice] the amber badge is doubled and slides under a minus sign. The result badge reads MMD with a short label for the gap between distributions.
7. “Move the candidate toward the proxy and the gap contracts. Better alignment means a smaller distributional distance.”
   At [Move the candidate toward the proxy] the whole purple cloud drifts across the gap toward the teal cloud. The amber threads between the clouds thicken and the gap bar between the clouds shrinks. At [a smaller distributional distance] a score line shows DAS = −MMD, so the score rises as the gap closes.
8. “The score needs no model training of its own, but Data Prep Bench still judges it by whether it predicts downstream training utility.”
   The two clouds sit close together and the gap bar is small. A grey tag at [needs no model training of its own] says no fine-tune run is needed. At [still judges it by whether it predicts] a question mark and an arrow point from the DAS number toward a small box reading training utility, left open for the next chapter.

## 4. A Score Must Track Reality

One large scatter plot with the score on the horizontal axis and downstream accuracy on the vertical. It opens as the last chapter's candidate cloud collapses into a single dot on the score axis. Dots are added, paired up, fitted with a line, then the plot folds down into six bars of correlation, one per domain, with a 0.70 line across them.

0. “A data-quality score is only a hypothesis. It becomes useful when high scores reliably travel with high downstream accuracy.”
   The purple candidate cloud from the last chapter shrinks into one dot that slides onto the horizontal axis of an empty plot at [a data-quality score]. At [only a hypothesis] a dashed up-and-right arrow with a question mark hangs over the empty plot. At [high scores reliably travel with high downstream accuracy] the arrow gets a label.
1. “The evaluator asks each metric to score every named dataset, one candidate pool at a time.”
   More dots drop onto the score axis, each with a small name tag, and a bracket gathers them and reads one pool. At [one candidate pool at a time] a counter shows the pool size for a typical domain and for general text. Each dot gets a score.
2. “Each metric value is matched to the downstream accuracy stored under the same dataset name. The pair is the unit of evidence.”
   Each dot rises to its height on the accuracy axis; a thin line connects each dot to its own name on the axis at [stored under the same dataset name]. At [The pair is the unit of evidence] one dot is circled and the two numbers it holds are labelled score and accuracy.
3. “Pearson correlation asks whether the points follow a straight-line relationship.”
   A straight line sweeps through the dots at [straight-line relationship]; thin vertical drops show how far each dot sits from it. The big label r appears with the words for what it means, strong when the dots hug the line.
4. “Spearman correlation ignores spacing and asks whether the ranking order agrees.”
   The dots lose their spacing: each is numbered 1, 2, 3 by score along the bottom and by accuracy along the left, and equal ranks are joined by lines at [ranking order agrees]. The dots straighten into a staircase to show only order is kept. The label ρ appears.
5. “A linear fit adds slope and intercept, turning the cloud of pairs into a compact calibration story.”
   The dots return to their places and a line is fitted through them at [A linear fit]; at [slope and intercept] a small triangle marks the slope and a dot marks where the line meets the vertical axis. A formula tag appears beside the line.
6. “Across the six domains, the paper’s Distributional Alignment Score leads or ties for the strongest correlation in four.”
   The plot folds down into six vertical bars standing on one baseline at [Across the six domains]: math 0.86, medicine 0.77, science 0.72, general 0.68, law 0.36, finance 0.18. A big label above reads DAS, r averaged over three models. At [leads or ties for the strongest correlation in four] a light mark with its number appears on every bar: the best other metric of that domain. A badge reads 4 of 6 domains.
7. “It is also the only metric above point seven correlation in math, science, and medical data at the same time.”
   A horizontal line is drawn across the bars at 0.70 at [above point seven]. The math, science and medicine bars rise above it and are lit green at [math, science, and medical data at the same time]; the other three bars stay grey below it. A tag says no other metric clears the line in all three.
8. “But not everywhere. In finance and law, DAS correlates weakly. Each of those pools has one in-domain dataset and seven that are not.”
   At [finance and law] the two short grey bars (0.18 and 0.36) are circled in amber. A small row of eight dots appears under each, one purple and seven grey, at [one in-domain dataset and seven that are not]. At [correlates weakly] a note says DAS is weak here.
9. “Data Prep Bench makes every preparation method answer to the same thing: what the trained model can actually do.”
   The six bars pull back and the four steps of the book appear as four small tiles in a row above them: stamped chunks, a trained model, two clouds, and correlation. At [what the trained model can actually do] the last tile, the trained model, grows and glows.
