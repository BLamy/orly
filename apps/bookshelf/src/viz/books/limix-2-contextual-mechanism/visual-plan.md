# The Masked Mechanism: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark background, few big things. The table is always the large object and fills most of the frame; every tile is big enough to read its value from across a room. No label smaller than a tile's value text. Motion is slow pulses along rows or columns; nothing sits still for more than a couple of seconds. Inactive things dim but stay readable.

- **Cell**: a large rounded tile with its value in big mono type; always has a coloured column badge on its top edge (slate tile, red #d6202b outline)
- **Blank**: an amber tile showing a big '?' where the value was; the same amber pattern every time, because all blanks share one token (amber)
- **Column badge**: a small coloured tab on top of every cell, carrying the column name; it moves with its column (one hue per column: age blue, income green, city violet, balance amber-gold, visits teal)
- **Context rows**: the upper rows of the table, outlined in teal (teal)
- **Query rows**: the lower rows of the table, outlined in amber (amber)
- **Task slots**: four small squares stacked in the target column; they can be joined into one wide bar (violet)

## 1. Every Cell Keeps Its Place

One big table, 5 rows by 5 columns of tiles (age, income, city, balance, visits), made-up values. It begins flat, then each tile gets its own column badge and its own value token; one blank is shown to still carry its column; two columns swap places with their badges attached. Last frame: the full table, every tile with value, badge and a line into the rows above and below, one amber blank still wearing its 'age' badge.

0. “A table looks flat, but every cell answers two questions at once: what value is here, and which variable does it belong to?”
   The table [looks flat]: 25 tiles drawn level, column names across the top. Then one tile, 34 under 'age', lifts out of the grid; beside it two questions appear, one aimed at the number [what value is here] and one aimed at the column name [which variable does it belong to].
1. “Many tabular models compress a whole row early. This model refuses that shortcut and preserves one representation per cell.”
   Row 2's five tiles [compress] into one grey bar labelled 'one vector' with a red cross; the bar [refuses] and bursts back into five separate tiles, then every tile in the table gets a glowing outline [one representation per cell].
2. “The numerical encoder maps each observed value into a two-hundred-fifty-six-dimensional token.”
   The camera pushes in on the 52k tile (row 1, income). As the voice says [maps each observed value], the tile unfolds into a long strip of 256 thin bars, each bar a different height, with the strip's length filling the screen. The other tiles dim.
3. “When a value is missing, its contents vanish into one shared learned embedding. The blank itself carries no column name.”
   Camera pulls back. A tile's value [vanish]: 38k dissolves and the tile becomes the amber blank '?'. A second tile elsewhere (visits, row 4) also turns into the exact same amber blank, and both connect to one amber token marked 'shared'. Where the column badge should be, [carries no column name], both blanks show an empty grey badge with a question mark.
4. “So discriminative feature encoding adds identity separately: a compact code, one quarter of the token width, projected into the embedding space.”
   A short strip of 64 bars [compact code] drops onto the empty badge above the income blank, labelled with its column name. Beside it the 256-bar strip from before, so the 64 strip is plainly a quarter of it. The 64 strip [projected] stretches by an arrow into a 256 strip. Two words of explanation appear beside the badge: 'the column's ID badge'.
5. “Value embedding plus column code gives the masked cell a place in the table even before its value is known.”
   Camera on the income blank. The amber blank and the green income badge [plus] sign slide together; the tile now reads '?' with a green 'income' badge on top, glowing, and a pin drops it into its slot in the grid: it has its place before its value is known.
6. “The code names the variable without treating neighboring columns as spatial neighbors. Permute columns with their codes, and the identity travels with them.”
   Camera back to the whole table. The 'income' and 'balance' columns [Permute]: they slide past each other and swap places, with every tile and its badge travelling inside its column. The badges stay attached; a thin dotted line between neighbouring columns fades to show no meaning in being next to each other. The amber blank is still in the 'income' column, wearing its badge.
7. “Now the model can compare cells within a row and statistics down a column without crushing either axis into a single vector.”
   A band sweeps across row 3 [within a row], tiles lighting one after another; then a band sweeps down the 'city' column [down a column], tiles lighting from top to bottom. The tiles stay separate throughout; they never squash into a bar [crushing].
8. “The first invariant is simple: every cell keeps its own value token, its own column identity, and its own route into context.”
   The table settles. Every tile shows [its own value token], a coloured badge on top [its own column identity], and a thin line out of its bottom edge [its own route into context] running to a long teal bar under the table. The amber blank in 'income' row 2 is among them, badge on.

## 2. Across Rows, Then Columns

The same table seen as one slab: four context rows on top (teal), two query rows below (amber), four feature columns, plus a target column on the right holding the four task slots. Attention is drawn as light pulses moving through the slab, first down columns, then across a row, then the slab is repeated into a stack of twenty-four. Last frame: the stack of 24 slabs, one table face on top, four task slots joined into one bar at the right.

0. “Once every cell has a token, the model must learn two different neighborhoods: other samples and other variables.”
   The slab appears with its context and query rows. Two highlights fade in one after another: a vertical band down one column [other samples], then a horizontal band across one row [other variables].
1. “Sample-axis attention moves down each feature, letting query rows borrow the distribution encoded by context rows.”
   A pulse travels [down each feature] column. From the context rows, thin lines run up into the query rows; the query tiles light as they [borrow] from the context rows.
2. “The gate is deliberate: context sees context, while each query can attend only upward into context, never sideways into another query.”
   Context tiles link both ways to each other [context sees context]. A query tile sends an arrow upward into the context rows [only upward]. A second arrow from one query row to the other tries to form [sideways] and is stopped by a red bar with a cross.
3. “Feature-axis attention then moves across a row, comparing variables without losing the sample that holds them.”
   The slab dims except for one row. A pulse runs [across a row] from tile to tile, left to right, and the row stays a whole lit band: the sample is never lost [without losing the sample].
4. “The target is not one overloaded token. Version two splits it into four task slots, joined into one vector in every block for sample attention and the task network.”
   At the right edge, the single target token [splits] into four small violet task slots stacked in a column. Then the four slots [joined into one vector] slide together into one wide violet bar, which is fed down the target column (sample attention) and into a small box marked 'task network'. A tiny counter 'every block' ticks beside it.
5. “Asymmetric feature attention gives the task slots keys and values from features. The task reads structure without becoming another ordinary column.”
   The four-slot target bar is drawn beside the table. Arrows run from the feature columns [keys and values] into the task slots; a single arrow from the slots back to the features is absent, drawn as a faint cross. The slots stay a separate violet strip, not another column of the table.
6. “Features and targets also receive separate gated feed-forward networks, so capacity can grow along the task pathway instead of widening everything equally.”
   Two feed-forward boxes appear below the slab, one under the feature columns and one under the task slots, [separate]. The task box is drawn taller than the feature box [capacity can grow] while the feature box stays its original size [instead of widening everything].
7. “This sequence repeats through twenty-four dual-axis blocks. Normalized queries and keys keep attention scores stable through depth. A length-scaled query handles longer context.”
   The slab [repeats]: copies fan out behind it into a stack of 24 slabs with a counter running 1 to 24. Beside the stack, two small dials: one labelled 'scores stay bounded with depth' ticks along the stack [through depth]; the other, labelled 'query scaled by log(n/400)', is turned up as the table grows taller [longer context].
8. “Rows supply evidence. Columns expose mechanisms. Four task slots collect the answer without erasing the table that produced it.”
   The stack collapses back to one slab. Down the columns the word 'rows' lights up as a sweep [Rows supply evidence]; across a row the word 'columns' lights up [Columns expose mechanisms]; the four task slots on the right fill with colour [Four task slots collect the answer] while the table stays fully intact beside them. Last frame: the table whole and bright, four filled violet slots at its right edge.

## 3. A Mask Becomes a Question

One 8-row by 8-column table of tiles, upper rows context (teal), lower rows query (amber). Different blanks are cut into it in turn: one entry, one whole query column, a block. Last frame: the table with a blank in it and the word 'question' over it, an answered value arriving in the blank.

0. “A normal predictor asks one fixed question: given the features, what is the label? Context-conditional masked modeling keeps changing the question.”
   The table appears, and a single arrow points from all columns to the last one: 'given the features, what is the label?' [one fixed question]. The arrow then [keeps changing]: it re-aims, from the last column to the first, then to the middle, flickering over several columns.
1. “Each episode divides one table into context rows that keep their observations and query rows that must infer what is hidden.”
   A dashed line [divides] the table: five rows above turn teal as [context rows] and keep their values in view; three rows below turn amber as [query rows] with a '?' hint over them: 'to infer what is hidden'.
2. “First, hide one entry. Its value becomes the shared missing embedding, while its column code still says what kind of evidence belongs there.”
   One query tile [hide one entry]: its number becomes the amber blank '?'. The blank keeps its coloured column badge [its column code still says] and a short note on the badge reads which column's evidence belongs here.
3. “Then hide an entire query column. The same network must use the remaining variables and the context table to reconstruct every blank.”
   The entry fills back in, and [an entire query column] turns amber: all three query tiles in column 6 become blanks. Arrows come from the other columns of the same rows and from the context rows above [remaining variables and the context table], and all three blanks fill in with numbers [reconstruct every blank].
4. “Finally, hide a block. Mixing entry, column, and block masks prevents the model from specializing to one easy reconstruction pattern.”
   Those three fill back in. A 2-by-3 block of query tiles [hide a block] turns amber. Then the three patterns, entry, column and block, flick past one after another as three thumbnails across the bottom [Mixing entry, column, and block masks], with a red cross on a single repeated thumbnail [one easy reconstruction pattern].
5. “Feature reconstruction attaches at a shallow layer, where local cell detail is still sharp. The missing values return as a coordinated patch.”
   Beside the table, a tall stack of layers is drawn; a short arrow leaves it at a [shallow layer] near the bottom of the stack and reaches the blanks. All six blank tiles of the block [return] together, filling in with numbers as one patch.
6. “Target prediction uses the final task slots. Classification and regression both mask the query target. A task tag and its own head choose the answer.”
   A target column appears on the right of the table with its query values blanked [both mask the query target] in amber. Two copies of the column appear one above the other, one tagged 'cls' and one tagged 'reg' [A task tag]; each ends in its own head, a box 'class probabilities' or 'a number' [its own head], reading the four final task slots.
7. “Query rows never exchange information with each other. For fixed context, a prediction stays unchanged when unrelated queries enter or leave the batch.”
   Two query rows side by side, each with its own answer. A third query row [enter]s the batch and the first two answers do not move; one [leave]s, and they still do not move. A bar from one query row to another is crossed out [never exchange information]; arrows from the context rows stay.
8. “One conditional interface now supports class probabilities, numeric prediction, and missing-value imputation without task-specific model updates.”
   Three outputs emerge from one box [One conditional interface] in a row: a row of class bars [class probabilities], a single number on a dial [numeric prediction], and a filled-in patch of the table [missing-value imputation]. A tag under the box: 'no task-specific update'.
9. “The mask is not damage. It is a question about the joint mechanism that could have generated the whole table.”
   The table returns with one amber blank at its centre, the rest of the table bright around it. The blank is [not damage]: it is drawn as a question mark with lines running in from every other tile [a question about the joint mechanism], and a value arrives in it. Last frame: the table, one blank filled with an arriving value, the words 'a blank is a question'.

## 4. Three Answers, One Model

One horizontal route, with a single checkpoint box at its centre. The table enters at the left, passes through a bank of thirty-two preprocessing pipelines, reunites in the one checkpoint, and leaves through one of three readouts at the right. Last frame: the same masked cell from chapter 1, now carrying a filled answer, in front of the one checkpoint with its three readouts.

0. “The public interface begins with support features, support targets, and aligned query features. The task name chooses the route.”
   At the left, two tables arrive: the support table (features and targets) [support features, support targets] and a smaller query table [aligned query features] beneath it. They join into one input. A dial with three positions, labelled with the task names, [The task name chooses the route] swings to one of three routes.
1. “Before the checkpoint sees a table, configured ensemble members rebalance distributions, encode categories, and shuffle feature order.”
   The table splits into a bank of small copies, and three steps stamp onto each: first the columns' distributions [rebalance] (a skewed histogram flattens), then categories [encode] (city names become numbers), then the column order is shuffled: the columns [shuffle] and their badges swap places.
2. “The default version-two classification configuration contains thirty-two such pipelines. Regression also has thirty-two; imputation has eight.”
   The bank is drawn as a grid of 32 small copies [thirty-two] for classification, counted up as they light. Two more banks appear under it: regression with 32 copies, and imputation with 8 copies [eight], a much smaller block.
3. “Their transformed tables reunite at the same version-two checkpoint, where context rows and query rows enter the dual-axis backbone.”
   All the copies stream to one box at the centre, labelled 'LimiX-2 checkpoint'; they [reunite] there, the same single box for every copy. Inside the box the context rows and query rows of one copy [enter] as two coloured strips.
4. “Classification reads final-layer task slots and emits class logits. The predictor turns the ensemble into rows of probabilities that sum to one.”
   The top readout lights up: four task slots [final-layer task slots] feed a row of class bars [class logits]. Several ensemble copies each produce a row; the rows are averaged into one row [turns the ensemble], then rescaled so that the bars add up to 1.0 [sum to one].
5. “Regression does not emit one raw scalar. It predicts five thousand ordered-bin probabilities and returns their weighted center.”
   The middle readout lights up. A wide row of thin bars, [five thousand] of them across an axis of ordered target values [ordered-bin], each a probability, with tall bars near the middle. A marker slides to the [weighted center] of the bars and a single number is read off there. A tag: not one raw scalar.
6. “Missing-value imputation reads a shallow feature decoder, preserving the local detail needed to fill cells rather than summarize a target.”
   The bottom readout lights up. A stack of layers is drawn inside the checkpoint with the readout arrow leaving from an early layer [shallow feature decoder]; a table with blanks fills in [fill cells] from there. A faint label beside the final-layer arrow reads 'for summaries of a target', unused here [rather than summarize a target].
7. “The wrapper changes preprocessing and readout, but the pretrained mechanism model does not receive a task-specific parameter update.”
   A small padlock appears on the checkpoint box [does not receive a task-specific parameter update]. The three routes pulse once: preprocessing on the left and readout on the right are highlighted as the two parts that change [changes preprocessing and readout]; the box in the middle stays the same colour.
8. “Our masked cell kept its identity, gathered evidence across both axes, and became one conditional answer from the table.”
   The masked cell from chapter 1, the amber blank with its 'income' badge, travels the whole route in a few seconds: it [kept its identity] (badge on), crosses [both axes] in the checkpoint (a column band, then a row band), and comes out the right [one conditional answer] as a filled tile with a value.
9. “That is the contextual mechanism network: model the dependencies first, then let prediction, regression, or reconstruction choose what to ask.”
   The three readouts at the right sit side by side, each fed from the one checkpoint, all three labelled. Under them a caption lights up in stages: [model the dependencies first], then the three readouts are marked [prediction, regression, or reconstruction choose what to ask]. Last frame: one checkpoint, three readouts.
