# Memory Before Silence: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark background, few big shapes, every label at least a thumb tall so it reads on a phone. Never more than three or four words on a label. One large object fills most of the stage in each chapter and changes in place. Movement is steady and tied to the spoken word; when the ruler or the search is running, the viewer should see it running, not jump to the result. All example values (the question, the memories, the feelings) are marked as made-up examples; the numbers 100–200, 134, 430, 91.2 and the code's 200 ms and 300 ms are real and come from the paper or the code.

- **The question**: a big sound wave on the left that spells out one made-up spoken question word by word: “What did I say about the café?” (pale blue-white)
- **The silence ruler**: one long thick horizontal bar, marked in milliseconds, that fills from left to right while nobody speaks; tall tick marks for 200 ms (the bet) and 300 ms (confirm) (amber)
- **The search**: a fat green bar with a round head that slides along while a memory search runs; it turns red and drops when cancelled (green #2fbf71)
- **A memory**: a rounded square cell; dim grey when stored, teal when it is a candidate, bright green when it is picked for the reply (teal #198a8a, bright green when picked)
- **Left brain (facts)**: everything about facts in blue: blue cells, blue rail, blue label chips (blue #4a90e2)
- **Right brain (feelings)**: everything about the person's feelings and traits in orange: round nodes, orange rail, orange chips (orange #f2994a)

## 1. The Hundred-Millisecond Wager

One long silence ruler across the middle of the stage. It starts as the sound wave of the question “What did I say about the café?” and, when the voice stops, becomes a bar that counts milliseconds up to 300. Everything happens on this one bar: a green search runs along it, gets thrown away when the speaker cuts back in, then runs again and ends 34 ms past the 300 mark, with a turn waiting at the end of it. The last frame is the same ruler with the search bar, the 300 ms confirm and a faint 500 ms mark that the paper uses for a usual voice-activity wait.

0. “A voice assistant cannot wait for the question to end before it starts remembering.”
   The big sound wave of the question draws itself across the stage, and the words of “What did I say about the café?” appear under it one by one as the person [question] runs on. A thin amber band under the wave reads how much extra waiting is allowed: [cannot wait] makes a stopwatch sign pulse on it. The assistant's memory cell, still grey, sits at the right waiting.
1. “As the partial transcript grows long enough, the memory system launches a local classification and search.”
   As the words keep arriving, a small counter under the transcript counts characters; when it reaches 6, as the transcript [grows long enough] a green search bar slides out from the transcript to the right and the label appears: it [launches a local classification and search]. A tag on the bar says it runs on the device.
2. “If another word arrives, the stale task is canceled and a fresher search takes its place.”
   A new word, “I say”, drops into the transcript: [another word arrives]. The green search bar turns red and is [canceled], sliding off the stage, and a fresh green bar starts from the longer transcript right behind it.
3. “At two hundred milliseconds of silence, the system wagers that the turn is probably finished.”
   The voice goes quiet: the wave flattens into the thick silence ruler, which fills with amber from the left. At the 200 ms tick [two hundred milliseconds of silence] a coin flips on the tick and the label bet reads under it: the system guesses the person is done, and a new green search starts there.
4. “That leaves one hundred milliseconds to finish retrieval before voice activity detection confirms the boundary.”
   The stretch of the ruler between the 200 ms tick and a new tick at 300 ms lights up as a bright amber window labelled 100 ms: [one hundred milliseconds]. At the 300 ms tick a small ear icon with a check appears, [voice activity detection confirms the boundary], and its label says what it does in four words.
5. “If the speaker resumes, barge-in throws away the wager. Only a cheap local search was wasted.”
   Back at the 200 ms tick, a person's voice jumps up again: [the speaker resumes]. The ruler empties to zero, the running green search turns red with a cross, [barge-in] flashes over it (the label says what it is), and the [wager] coin lands face down. A small note shows what was lost: one local search.
6. “On the clean path, the wager survives. Retrieval takes about 134 milliseconds, so it can finish after the 300 millisecond mark.”
   The ruler fills again with no interruption: [the wager survives]. At the 200 ms tick a green search bar starts, exactly 134 ms long on the same scale; its head reaches the 300 ms tick and keeps going [retrieval takes about 134 milliseconds] until it ends, 34 ms past the confirm line. The overshoot is marked in amber.
7. “The confirmed turn takes the memory fetched during the silence. If the search is still running, the turn waits for it, and the pause grows only by the part still left.”
   At the 300 ms tick a turn token [the confirmed turn] arrives and reaches for the five memory cells the search is still fetching; the search bar is still running, so the token stands still at the tick and [waits] with a small amber clock until the green bar ends at 334. A label shows the extra pause. Then the ruler grows longer to the right, with a faint mark at 500 ms: the usual VAD wait the paper assumes, where a 134 ms search fits with room to spare.

## 2. The Left-Brain Funnel

One big grid of 60 memory cells, an example store. It starts all grey. A query marks a category band, a named-person match adds more cells (some outside the band), one-hop neighbors add a few more, and a similarity sweep passes over only those candidates. Five cells rise out of the grid into a reply strip; the other 55 stay in place, dimmed but intact.

0. “The factual store may hold thousands of memories, but a spoken reply cannot carry them all.”
   The grid fills with 60 grey memory cells, row by row, as the store [may hold thousands of memories]. A banner above reads the typical text-agent answer, top 100, against a small reply strip at the right that can hold only 5: the reply [cannot carry them all].
1. “The left brain first turns the query into schemas and entities, before touching vector ranking.”
   The question chip “What did I say about the café?” slides in from the left and splits into two tags as the left brain [turns the query into schemas and entities]: a blue tag “daily life” with the words a category of memory, and an orange tag “café” with the words a named person or thing. No cell changes yet; a red cross sits over a small “vector ranking” sign to show it has not started.
2. “Schema routing lights a broad factual band: enough recall to stay useful, narrow enough to avoid the whole store.”
   [Schema routing lights a broad factual band]: 20 of the 60 cells turn teal and are outlined in one dashed shape; the other 40 fade back. A counter reads the size of the pool. The band is [narrow enough to avoid the whole store].
3. “A fuzzy entity match then adds the people or things actually named to that band.”
   [A fuzzy entity match] lights the cells about the café in orange: 8 cells, 6 of them already in the band and 2 outside it. The 2 outside cells [adds] and the dashed outline stretches out to take them in. Nothing is cut away. The counter goes up.
4. “One-hop neighbors join at the edge, preserving relationships that a literal name match would miss.”
   Thin lines run from the orange café cells to six cells beside them, [one-hop neighbors], which light blue and join at the edge of the outline: they are a link away from the café. A label explains the term. The counter goes up again.
5. “Only now does semantic similarity sweep the candidates, not every memory. A wrong schema drops memories. With fewer than five hits, it searches the whole store.”
   A bright green line [sweep] left to right across the 28 candidates only, each cell brightening with its score; the 32 other cells stay dark and untouched. One dark cell outside the outline wears a dashed red ring: this memory about a dentist visit was filed in another category, so [a wrong schema drops] it, and it is never scored. Then a small banner shows a different example: only 3 hits, and for [fewer than five hits] the sweep spreads over all 60 cells to fill the two missing slots.
6. “The five strongest cells rise into the reply context. The rest remain stored, not forgotten.”
   From the 28 candidates, the [five strongest] cells glow bright green and lift out of the grid into the reply strip at the right, each leaving a faint ghost in its place. The remaining 55 cells stay where they are, dim: [the rest remain stored].
7. “That funnel is the point: spend the model budget on dense evidence, not a larger pile of loosely related text.”
   The grid shrinks to the left; [That funnel] has three steps that stack over it as a short funnel: 60 cells, 28 candidates, 5 picked. The strip of five bright cells, full-size, stands at the right under the words dense evidence, next to the earlier 100-item pile now crossed out: [dense evidence, not a larger pile].

## 3. The Affect Constellation

One big map of a single made-up person. It starts as two moments of the same café, then grows into a layered picture: small short-lived episode dots at the bottom, lasting trait nodes above them. An independent node sits at the top, a café entity from the left brain sits at the right, and an orange cross-entity node ties the person's feeling to it. Evidence dots feed the nodes, and a question lights up two nodes at once.

0. “Facts alone cannot explain why the same topic feels different to the same person over time.”
   Two panels of the same café appear side by side: Monday with a calm face, Friday with a tense one: the [same topic] feels [different] to the [same person]. A bar of plain facts, “café: where they go for coffee”, sits under both and is identical, to show that facts alone are the same on both days.
1. “The right brain records an emotion episode with acoustic and semantic evidence, while keeping it tied to its turn.”
   The Friday panel grows into one large card, an emotion episode, as the right brain [records an emotion episode]. Three fields fill in: voice evidence (“voice sounded tight”), word evidence (“I guess it's fine”), and the turn it belongs to (“turn 12”), a thick string tying the card to its turn: [tied to its turn].
2. “A transient feeling is not automatically a personality claim, so the architecture separates episodes from persistent nodes.”
   The map splits in two layers with a clear line: three small red episode dots stay low, labelled one moment; a wide empty layer opens above them, labelled lasting. As the architecture [separates episodes from persistent nodes], the dots rise only when a turn's words make a claim about the person. A sign over the line says a feeling is not automatically a trait.
3. “Independent nodes capture tendencies that belong to the person across topics, such as a stable response style.”
   In the upper layer a big orange-edged round node grows, [independent nodes], labelled “guarded with advice” (made-up), and a second smaller one “short answers”. A label says what this kind of node is: a tendency that holds across topics. Two chips from the code, “expression style” and “way of thinking”, show the kinds of tendency it stores.
4. “Cross-entity nodes capture something narrower: emotion or preference attached to a real entity from the left brain.”
   At the right a blue café cell, the left brain's entity (a named thing from the fact store), slides in. An orange node “uneasy in cafés” grows between it and the person, and a thick orange line ties it to the café: [cross-entity nodes], [narrower], attached to [a real entity]. The independent node has no such line.
5. “Repeated evidence adds to a trait's record. One turn can still start a trait, and retrieval ranks traits by similarity alone.”
   Three red evidence dots from three turns fly into the same node, which stays one node: [repeated evidence adds to a trait's record], and the record under the node grows by three rows. Beside it two pairs of Chinese claims are checked, shown here in English: “likes pour-over coffee” and “prefers pour-over coffee” score 0.964 and merge; “hates smacking while eating” and “hates being interrupted” score 0.934 and stay apart; the cut-off is 0.95. Then a single dot alone makes a new small node that is already lit: [one turn can still start a trait]. A last sign reads that search looks only at similarity: [ranks traits by similarity alone].
6. “Long-horizon attribution can consolidate that evidence into a trait while retaining the memory links that support it.”
   A calendar clock swings over the map: at the end of a session, [long-horizon attribution] looks at all the evidence under one kind of tendency and firms the node: it grows thicker and its edge goes solid. Thin lines stay from the node down to the small supporting memory cells in the blue fact layer: [the memory links that support it] are kept.
7. “At query time, the partial transcript activates both person-level tendencies and feelings connected to the current entity.”
   A transcript bubble “the café yesterday…” appears at the left. Two beams leave it as the partial transcript [activates both]: one lands on the independent node “guarded with advice”, the other follows the café cell to the orange node “uneasy in cafés”. Both nodes glow at once.
8. “The result knows two different things: who the person tends to be, and how this particular part of their world affects them.”
   The map shrinks and two large circles remain, joined by a dashed line: a lit orange-edged circle [who the person tends to be] (independent) and a second [how this particular part of their world affects them] (the café). Under them the two example nodes appear as the two answers.

## 4. Five Memories Before the Reply

One big reply ribbon that is built from the two kinds of memory the earlier chapters made: the five fact cells from the funnel at the top, the person-level and entity-level nodes at the bottom. The chapter opens with those two sets side by side, runs them on two rails at once, gathers them into two labelled sections, gates them to five, shows what that costs in tokens, and ends with the ribbon at the front of a timeline just before the turn is confirmed.

0. “Once the query is classified, factual ranking and affective retrieval can run on separate rails.”
   The stage opens as chapter 3 ended: the two big circles, who they tend to be and how the café affects them, now at the bottom, and the five fact cells from chapter 2 at the top. The query “the café yesterday…” is [classified] and splits into two long parallel rails: a blue one over the facts and an orange one over the feelings, both set to [run on separate rails] at once with two bright pulses side by side.
1. “The left rail ranks facts while the right rail follows activated entities into persona and emotional evidence.”
   On the blue rail, fact cells slide along as the rail [ranks facts]. A thin arrow bends from the activated entity on the blue rail down to the orange rail: the right rail [follows activated entities], and on it a persona chip and an emotion chip slide in.
2. “The reply builder keeps facts in one labelled section, and the right brain's notes on persona, emotion and how to speak in a second.”
   Both rails pour into one tall card, the reply context, with two labelled panels: a blue panel “what they remember” holding the fact cells, and an orange panel “how to speak to them” holding the persona, emotion and how-to-speak notes. [One labelled section] and [a second] each get a line of their own.
3. “A top-five gate turns those streams into a compact ribbon the speech model can actually consume.”
   A gate narrows the card's flow to a ribbon of 5 slots, [a top-five gate], with the fact cells and notes shrinking to fit. A caution tag hangs under the gate: five may leave a relevant memory out, the price of a ribbon the speech model can take.
4. “At the paper’s reported operating point, that ribbon uses four hundred thirty memory tokens and retrieval takes one hundred thirty-four milliseconds.”
   Under the ribbon two bars grow to the same scale: a short bar “VoiceMem: 430 tokens” and a long bar “EverMemOS (strongest baseline): 1,899 tokens”. Next to the short bar a stopwatch reads 134 ms: [four hundred thirty memory tokens] and [one hundred thirty-four milliseconds]. A small score chip puts the accuracy beside each: 91.2 against 83.13.
5. “The upper graph manages routing and streaming, while the lower memory engine remains replaceable.”
   The ribbon stays, and beneath it a base slab slides in: the upper layer, [routing and streaming], is drawn as the ribbon and its rails; the [lower memory engine] is a slab that lifts out and a different slab slides in, marked replaceable. A small result tag shows one swap: an existing memory system on its own scores 61.68, with the same index on top 91.20.
6. “That compact context is ready at about the moment of confirmation. The speech model gets it with the confirmed turn, carrying what happened and why it matters to this person.”
   A timeline appears under the ribbon with the 300 ms confirm tick at the right. The ribbon sits on it [ready at about the moment of confirmation], with a green ready light. At the tick the turn token arrives and the ribbon snaps onto it; together they travel into the speech model at the far right: [the speech model gets it with the confirmed turn], with both of its parts, what happened (blue) and why it matters (orange).
7. “Follow the path back: unfinished speech, an early wager, a factual funnel, an affect graph, and five memories ready for the reply.”
   The ribbon slides left along a thin path and each earlier stage lights in turn, with one small picture each: [unfinished speech] (the wave), [an early wager] (the 200 ms coin), [a factual funnel] (the grid funnel), [an affect graph] (the two nodes), and [five memories] (the ribbon). The ribbon ends at the right again.
8. “The memory system hides retrieval inside silence, so a real-time conversation can remember without sounding like it stopped to think.”
   The final frame is one long bar of silence marked 0 to 500 ms, the usual VAD wait in the paper, with the green 134 ms search bar sitting inside it and the ribbon of five memories at its end: [hides retrieval inside silence]. The person's wave at the left stops and the assistant answers at the right, so it [can remember without sounding like it stopped to think]. A small tag says what is claimed: this is the paper's setup, and a search that runs long still adds to the pause.
