# The Missing Layer: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark, calm board. Few things on screen and each one large. Labels are two to four words, big enough to read on a phone. Amber always means operating context and nothing else. When something is only an illustration it carries the small words 'an example'. Moves are slow and smooth, one change per spoken phrase.

- **Agent**: a wide rounded block split down the middle: the left half says Model, the right half says Harness. Always the same block, slate blue. (#41607f)
- **K**: an amber plate with a big letter K and the words operating context under it. It clicks onto the agent block as a third part. (#e0a030)
- **Skill**: a folder card with three stacked layers: SKILL.md on top and wider, references in the middle, scripts at the bottom with a small play triangle. Teal. Closed layers are dim, open layers are lit. (#2f9c95)
- **Run**: a small bright dot with a short fading trail. It is one attempt at a task, travelling over the board. (#e8eef5)
- **Dead end**: a red X at the end of a short dim path. (#c8553d)
- **Verified**: a green circle with a check mark. A thing that has passed its checks wears it. (#3a9a5c)

## 1. The Missing Layer

One large board. At first it is filled by the Agent block: Model on the left, Harness on the right. The block slides to the left edge and the board opens into a task terrain: dim paths, question marks, dead ends. A Run dot wanders it and pays at every dead end. Then K clicks onto the Agent and unfolds into a Skill card. The terrain comes back, the same Agent beside it, and an amber route lights up before the Run moves. The Run follows it to a green check. The last frame is the Agent with three locks (model, harness, budget) and the K plate switching on and off.

0. “An autonomous research agent already has two engines: a model that reasons, and a harness that plans, runs tools, remembers, and checks.”
   The Agent block fills the stage. The left half lights up as the voice says a model [that reasons]; the right half lights as it says a harness [that plans, runs tools, remembers, and checks], and four small icons appear in it one by one: plan, tool, memory, check.
1. “An unfamiliar machine-learning task still asks practical questions: which method, package, settings, and failure checks actually fit?”
   The Agent block slides to the left edge. The board opens on the right into an unfamiliar terrain with a pin labeled 'an unfamiliar ML task'. Three big question pills appear as they are spoken: [which method], [package, settings], [failure checks].
2. “Without that know-how, the task wanders through trials, discovers a dead end, and pays again.”
   A Run dot leaves the Agent and [wanders]: it tries one dim path, then a second, then a third. The third ends in a red X [dead end]. As it turns back, a cost counter ticks up [pays again] and the same dead end is paid for a second time.
3. “The paper names the missing layer operational knowledge: guidance that turns domain facts into actions.”
   The terrain freezes and dims. Over it, two plates appear side by side: 'what holds' (dim, grey) and 'what to do' (bright). An arrow turns the first into the second as the voice says [operational knowledge]. The words Operational knowledge glow amber across the top.
4. “Add K to the agent. It carries both capability and the policy for choosing and using that capability.”
   The amber K plate drops onto the Agent block [Add K] and clicks on as a third part. Two tags appear on K as they are spoken: [capability] and [the policy for choosing and using that capability].
5. “A skill makes that knowledge portable: an entry point, deeper references, and executable helpers that open only when needed.”
   The K plate, made [portable], unfolds into the Skill card in the middle of the stage. SKILL.md lights up as [an entry point]; references and scripts are labeled [deeper references] and [executable helpers] but stay dim and closed, with a small tag 'opens only when needed'. A hand-sized cursor opens one reference, which lights, then closes again.
6. “Now run the same task with the same model and harness. The relevant operating context lights a route before the expensive experiment begins.”
   The terrain returns, the same Agent block beside it, now with K attached. One small tag: [same model and harness]. The Run waits at the start and an amber route [lights] across the terrain, around the old dead ends, before the Run moves at all.
7. “The run reaches a verified result with a higher score. It spends more, not less: on FrontierCS, tokens per task rise from 2.46 million to 4.47 million.”
   The Run follows the lit route and arrives at a green check [verified result]. Beside it two numbers slide in with their names, [higher score] first: FrontierCS score 70.63 without skills, 77.14 with skills. Then, as the voice says [spends more, not less], two bars appear with their values: tokens per task, 2.46M without skills, 4.47M with skills. The skills bar is longer.
8. “That makes the idea testable: hold the backbone, harness, and budget steady, then change only the operating context.”
   Back to the Agent block, large. Three padlocks close on it as they are named: [backbone] on Model, [harness] on Harness, [budget] as a bar under it. Then the amber K plate flips between off and on [change only the operating context], and the terrain behind it flips between wandering and lit route.

## 2. Four Gates, One Skill Graph

One large object: a repository directory tree in the middle of the stage. First an anchor pin lands on it. A bright frame closes around the useful folders and leaves the rest outside. The framed evidence folds into a three-layer Skill, the entry card splits into focused component cards, and the whole graph is attacked by checks. A failing edge sends a red pulse backward to one node, which is repaired while every other node stays still. A record card collects the open gaps. The last frame is the finished green graph sliding onto a library shelf.

0. “Creator mode begins with an anchor: a source to distill ahead of time, or a task whose missing capabilities must be found on demand.”
   An amber pin [anchor] drops at the left of the stage. Two things can sit under it, and they appear as they are spoken: [a source to distill ahead of time] shows a repository folder tree (labeled 'an example repository'), and [a task whose missing capabilities must be found on demand] shows a task card with a magnifier hunting for gaps. The folder tree grows large and takes the middle of the stage.
1. “First, scope the capabilities worth exposing. A repository directory tree is not yet a useful skill boundary.”
   Three soft bubbles [scope] appear over the tree, each cutting across several folders. The folder outlines fade while the bubbles stay bright, as the voice says the tree [is not yet a useful skill boundary]. Label on the bubbles: 'worth exposing'.
2. “Next, ground those capabilities in admissible evidence: source, documentation, examples, tests, configuration, and repository-owned scripts.”
   A bright frame closes around six folders, each one lit and labeled in the order the voice says them: [source], [documentation], [examples], [tests], [configuration], [repository-owned scripts]. The frame is labeled 'evidence boundary'.
3. “Generated output, vendored dependencies, caches, and unrelated internals stay outside the evidence boundary, unless the workflow needs them.”
   Four items sit outside the frame, grey and crossed with a small bar as they are named: [generated output], [vendored dependencies], [caches], [unrelated internals]. Then, at [unless the workflow needs them], a dashed gate opens on the frame and one grey item is let in while an arrow labeled 'the requested workflow' points at it.
4. “Construction folds the retained evidence into three layers: the entry instructions, deeper references, and executable helpers.”
   The framed folders [fold] together into the three layers of the Skill card, stacked: [the entry instructions] on top, [deeper references] in the middle, [executable helpers] at the bottom. The tree behind them fades out.
5. “If one source covers several workflows, a concise entry skill routes to focused component skills for setup, evaluation, diagnosis, or repair.”
   The entry card shrinks to a small, short router card at the top [concise]. Four component cards drop below it and connect with lines as they are named: [setup], [evaluation], [diagnosis], [repair]. The whole thing now reads as a small graph of five nodes.
6. “Verification now attacks the candidate with assertion-backed usability cases, safe native checks, and static quality gates.”
   Three probes strike the graph from the right, one per named check: [usability cases] with a small 'assertion' tag, [safe native checks], and [static quality gates]. The static probe lists three tiny ticks: metadata, links, self-contained.
7. “When a check finds a skill gap, the failing edge travels backward and only its owning skill, reference, script, or route is repaired.”
   One edge flashes red [a check finds a skill gap]. A red pulse runs backward along the edges [the failing edge travels backward] and stops on one node, which glows as [its owning skill]. Only that node is redrawn; all the others stay completely still. It turns green and the edge re-checks green.
8. “Any unresolved limitation is written into construction record R instead of being smoothed over.”
   A ledger card slides in beside the graph labeled [construction record R]. It has three rows: evidence used, checks performed, unresolved gaps. One row under 'unresolved gaps' stays open and amber, written in, not hidden [instead of being smoothed over].
9. “Only the accepted graph G enters the library. Verification is what separates distillation from a summary.”
   The graph gets the green check [accepted graph G] and slides onto a library shelf with other closed spines. A grey stack of plain paragraphs, labeled Summary, is left outside the shelf. Two labels sit under them as the voice says [separates distillation from a summary]: 'Summary: nothing checked' and 'Distillation: verified'.

## 3. Only One Branch Opens

One large object: the whole library as a field of small dots. It first fills the stage, then sorts itself into twenty area tiles with families inside. An example request becomes a narrow beam that crosses the field, lights one or two areas, then one family, then one repository entry skill and one component skill. The rest of the field stays dark the whole time. The last frame is the full field with one thin lit branch and everything else closed.

0. “The public library holds more than five thousand verified skills distilled from one thousand machine-learning repositories.”
   A field of thousands of tiny teal dots fills the stage as the counter runs up to [five thousand verified skills]. Then the dots gather into a thousand small clusters, one per repository [one thousand machine-learning repositories].
1. “A fixed two-level taxonomy organizes them into twenty areas and one hundred seventy-eight capability families.”
   The clusters sort themselves into twenty tiles [twenty areas]. One tile opens to show small family cards inside it, and the count [one hundred seventy-eight capability families] runs across all tiles. A small tag says 'taxonomy fixed first'.
2. “Researcher mode does not pour that library into context. A concrete request becomes a beam that narrows the field.”
   A context box labeled 'the agent's context' sits at the bottom, empty. An arrow from the field to it is crossed out [does not pour that library into context]. A chip labeled 'an example request' appears on the left and a thin beam leaves it and [narrows the field], so most of the dots go dark.
3. “The router first chooses one or two likely areas, then compares families by capability, task surface, format, and runtime intent.”
   Two area tiles light up [one or two likely areas]. Their family cards slide forward and are compared against the request, each card showing four small tags as they are named: [capability], [task surface], [format], [runtime intent].
4. “Classification happens after verification. Every final assignment needs repository evidence, a rationale, and confidence.”
   A step marker 'verified' sits at the left, then [classification happens after verification]: a repository dot gets an assignment card with three fields written in one by one: [repository evidence], [a rationale], [confidence].
5. “A repository may take several exact routes, but keyword-only, dependency-only, optional, and example-only matches are rejected.”
   One repository dot draws lines to two or three different family cards [several exact routes]. Four stamps then land on rejected lines as they are named: [keyword-only], [dependency-only], [optional], [example-only].
6. “One exact family opens one repository entry skill, which then routes to only the component skill the task needs.”
   One family stays lit [one exact family] and opens a single repository entry card. The entry card shows its small component cards; only one lights [only the component skill the task needs] and the others stay dim.
7. “The updater rebuilds area and family pages from taxonomy, repository, and assignment indexes instead of hand-edited prose.”
   Three index cards slide into a small machine on the left, named as spoken: [taxonomy], [repository], [assignment]. The machine prints area and family pages. A pen icon with a red bar is crossed out [instead of hand-edited prose].
8. “The library manager stages the skill tree and router together, swaps them under a lock, and restores the prior state if installation fails.”
   Three steps run left to right along the bottom. [Stages the skill tree and router together]: two new stacks appear off to the side. [Swaps them under a lock]: a padlock closes and the new stacks take the place of the old ones. [Restores the prior state if installation fails]: a red flash, and the old stacks slide back into place.
9. “Progressive disclosure is the trick: one request opens only the routed branches it needs, and the rest of the library stays closed.”
   The full field returns, as at the start, almost all dark. A request enters, and only the [routed branches it needs] light, one thin branch and then a second, each with its component skill. A counter reads 'open: 2 branches'. The rest of the dots stay [closed].

## 4. Hold Everything Else Still

One large object: a paired-bar chart that fills the stage. A lock strip runs across the top the whole time. Four rows are drawn one at a time, each a grey bar (no skills) over a blue bar (with skills), with its own scale and its own value labels. Gain badges then land beside the bars. One row opens up into twenty small task ticks, two of them red. The chart then slides aside for a six-step route and the chapter ends on the Agent block with three locks and a glowing K.

0. “To test the missing layer, the paper locks the version five point five model, the harness, and the downstream execution budget.”
   A lock strip runs across the top of the stage. Three padlocks close in turn as they are named: [the version five point five model] (GPT-5.5, xhigh reasoning), [the harness] (Codex), [the downstream execution budget]. Under the strip the empty chart frame waits.
1. “Skill construction finishes before benchmark running begins, so the downstream comparison changes access to operating context.”
   A timeline appears under the strip with two blocks: 'Skills built' first, then 'Benchmarks run'. A vertical wall sits between them [finishes before]. Under the second block two lanes appear, 'no skills' (grey) and 'with skills' (blue); the only difference between the lanes is [access to operating context], marked with the amber K on the blue lane.
2. “On the full machine-learning engineering benchmark, the Any Medal rate rises from thirty-one point one one percent to seventy-two point eight nine percent.”
   Row one fills the chart: MLE-bench, full 75 tasks. The grey bar grows to 31.11, then the blue bar [rises] to 72.89. The values sit at the end of the bars, each with its name. The row's metric label reads Any Medal %, with a short gloss: 'share of runs that earn any medal'.
3. “On the paper replication benchmark, the average score rises from twenty-nine point four five to thirty-nine point five nine.”
   Row two appears under row one: PaperBench. The grey bar grows to 29.45, the blue bar [rises] to 39.59 as the voice gives the [average score]. Label: 'average replication score', and the note '20 tasks'.
4. “On the FrontierCS agent track, the score rises from seventy point six three to seventy-seven point one four across one hundred eighty-eight tasks.”
   Row three appears: FrontierCS Agent Track, with the note '188 tasks' [across one hundred eighty-eight tasks]. The grey bar grows to 70.63, the blue bar grows to 77.14. Four small tags under the label name its settings: exact-solution, heuristic, interactive, online.
5. “On the compiler pass benchmark, the aggregate score rises from one point three four three to one point five three one three, while failed samples fall from fourteen to five.”
   Row four appears: PassNet, on its own shorter scale marked 0 to 2. The grey bar grows to 1.343 and the blue bar to 1.5313 [aggregate score rises]. Then two chips appear at the right end of the row as the voice says [failed samples fall]: failed samples, 14 without skills, 5 with skills, out of 200.
6. “The relative gains are up one hundred thirty-four point three percent, thirty-four point four percent, nine point two two percent, and fourteen percent.”
   A gain badge lands at the right of each row, one per number as it is spoken: [one hundred thirty-four point three] on MLE-bench, [thirty-four point four] on PaperBench, [nine point two two] on FrontierCS, [fourteen] on PassNet. Each badge is amber, reads as a plus sign and a percent sign, and is labeled 'relative gain'.
7. “Each row keeps its own metric and scale. These bars compare conditions within a benchmark, not the benchmarks against one another.”
   Each row gets its own scale tag, [its own metric and scale]: 0–100 on three rows, 0–2 on the PassNet row. A bracket joins the grey and blue bars inside each row [within a benchmark]. Between the rows, an arrow that tries to join one row to another is crossed out [not the benchmarks against one another].
8. “The result is not uniform: skills lower two of the twenty paper replication task scores, a warning that retrieval precision still matters.”
   The PaperBench row grows and splits into twenty small task ticks, one per task. Eighteen tick up in green; two tick down in red [lower two of the twenty]. A short tag appears beside the red ones: 'retrieval precision still matters'.
9. “Now retrace the mechanism: choose an anchor, retain evidence, build a graph, verify it, route one branch, then execute.”
   The chart slides off. A single route runs across the stage with six nodes lit one at a time as the voice names them: [choose an anchor], [retain evidence], [build a graph], [verify it], [route one branch], [then execute]. The Run dot travels along it.
10. “Under this matched setup, the changed variable is operational knowledge: not a new backbone, not a new harness, but better context at the moment of action.”
   The last frame: the big Agent block. Model, Harness and budget wear their three locks, each marked 'same'. The amber K plate glows on the right, labeled [better context]; behind the block the lit route from chapter one runs to the green check [at the moment of action].
