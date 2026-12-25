# Electric Stream Protocol: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Big, calm and mostly white. One huge object per chapter, with thick shapes and a few giant words. Cells are at least 90 px wide and numbers on them are large. Anything made up for the example (offsets, digest, names) wears a small 'example' tag. Things move continuously: the tape slides, flags glide, nothing sits still for more than a couple of seconds.

- **The stream**: a long horizontal tape of big square cells, each stamped with a four-digit offset (0001, 0002...), new cells sliding in at the right end (#5b86e5)
- **Offset flag**: a small amber bookmark flag standing on one cell, with its number on it (#f0a93b)
- **Reader**: a green round cursor with a ring that rides along the tape; it is the reader's own flag position (#3fae6a)
- **Writer**: a coral pen that drops one new cell at the tape's right end (#ee6c5a)
- **Digest chip**: a small rounded chip with a short hex string, '7a19', always labelled 'example digest' (#8a6fd6)

## 1. The stream is the product

One huge stream tape fills the width of the stage. It starts empty with a writer pen at its right end. Cells are appended one by one and numbered; a reader cursor joins and rides the live edge; a second reader arrives late and replays from the start; it is removed while the tape keeps growing; it returns with its flag and only the missing cells light up. In the last frame: the tape with a database box feeding it from the left, and two readers on it showing the same cells in the same order.

0. “Start with one mutation: an agent writes a new message, a file changes, or a user presses save. The important decision is where that mutation becomes real.”
   A single coral pen hovers over the empty tape. Three tiny icons [message], [file] and [save] each drop a glowing blob onto the pen in turn; after the last one, a big question mark pulses over the tape's right end at [becomes real].
1. “A conventional app treats the request as the moment of truth. Once the response leaves the server, the connection has done its job and disappears.”
   A request arrow flies in from the left into a small server box above the tape, and the response arrow leaves it. As the [response] leaves, the line between client and server snaps and fades out, leaving only [disappears] on a faint ghost line.
2. “Electric appends each change to a durable stream, at a known position called an offset. In a database app, the database write comes first. The stream then carries the result to clients.”
   A database box appears at the far left of the tape. The pen [appends] a new cell, which lands on the tape with offset 0001 stamped on it at [a known position called an offset]. Then the [database write comes first] label lights on the box, and a thin arrow runs from the box to the pen; finally the [stream then carries the result to clients] as small blue dots travel from the cell to two client icons on the right.
3. “Every append receives an offset. That offset is a bookmark: a reader can say exactly which prefix it has seen, and ask for the suffix after it.”
   The tape grows to eight cells, 0001 to 0008, each getting its number as it lands, [every append receives an offset]. An amber flag stands on 0005; the cells at or left of it turn solid with the tag 'seen' ([prefix]) and the cells to its right glow with 'still to read' ([suffix]), a bookmark, [ask for the suffix after it].
4. “That means one stream can feed many views. The first reader follows the live edge. A second reader can arrive later and replay the same events, without asking the writer to run again.”
   Two green reader cursors. Reader one rides at the right end of the tape and [follows the live edge] as new cells keep landing. Reader two drops in at 0001 and sweeps right, [replay the same events], lighting each cell green as it passes; the coral pen at the right never moves, [without asking the writer to run again], and stays faded.
5. “Now remove reader two. The reader is gone, but the stream is not. The writer keeps appending because a reader is a view of history, not the owner of history.”
   Reader two's cursor [is gone]: it dissolves with a small poof, and a ghost outline stays where it was. The tape does not flinch: the writer pen [keeps appending] and cells 0009, 0010, 0011 slide in. A caption under the tape appears at [a view of history, not the owner of history].
6. “When the reader returns, it presents its last offset. The stream replays only the missing suffix, then lets the reader catch the live edge. No duplicate mutation and no second request to reconstruct the past.”
   Reader two's flag reappears standing at 0008 [presents its last offset]. Only the cells after it, 0009 to 0011, light up green as the [missing suffix] replays; the older cells stay dim. The cursor then reaches the right end and locks onto the tail, [catch the live edge]. A 'x' fades on a second copy of the request arrow at [no duplicate mutation].
7. “This is why the stream matters. Every reader of one stream gets the same ordered history and can resume from any offset the stream still retains. In a database app, the database stays upstream of the stream.”
   Final composition: database box at far left, the full tape across the middle with cells 0001 to 0011, and two reader cursors on it, both showing the same row of numbers. Two matching rows [the same ordered history] appear stacked, identical. An amber flag slides along the tape to show [resume from any offset]. At [the database stays upstream] the arrow from the database box glows once.

## 2. One event, many views

One event is the large object: a big card that travels left to right. It passes a dispatch door and gets accepted, is stamped with an offset and stored as bytes on the tape, and then three view panels grow out of the tape, each rebuilding something from the same event. In the last frame: the tape in the middle, three views around it, a deleted view being rebuilt, and 'append once, derive many times' under it.

0. “Now follow one event through the system. It enters through a dispatch door, where it gets a name before anyone draws a screen. The door is our example design, not part of the protocol.”
   A large event card, 'evt-43', glides in from the left and stops at a big door frame in the middle of the stage. The card at [dispatch door] is stamped with its name and type before it passes, [gets a name]. At [example design] a small 'our example' tag appears on the door.
1. “Validation is not a second source of truth. It is a gate: accept the event, or reject it before it enters the durable history.”
   At the door, the event card is checked. One copy with a green check glides through, [accept the event]. A second copy with the wrong shape (a red tag, 'wrong content type') bounces back and fades before it touches the tape, [reject it]. The tape behind the door stays untouched.
2. “After acceptance, the event is appended once per writer session. Its offset and bytes then become the durable record, and the rest of the system reads that record.”
   The accepted card slides onto the tape and shrinks into cell 0043, [appended once]. A tag 'writer session' hangs over the cell. The cell is stamped with its [offset and bytes] as two big lines: 0043 and a strip of hex bytes. A glow ring marks it [the durable record], and thin lines go out from it to the rest of the stage at [reads that record].
3. “One projection turns the event into the current screen. Another keeps a human-readable audit trail. A third can replay the same log into a fresh state.”
   Three view panels grow up out of the tape, each fed by a line from cell 0043: a screen mock-up labelled [current screen], a scrolling list labelled [audit trail], and a third panel [replay] that rebuilds itself from a mini-tape. A small tag explains the idea: 'projection = a view built from events'.
4. “The views can look different, because they are disposable. If one is deleted, the stream still holds the events to rebuild it, unless retention or expiry has dropped them.”
   The three panels have different shapes. The audit panel [is deleted]: it crumbles away. A rebuild arrow runs from the tape back up and the panel regrows, [rebuild it]. Then a faint clock 'retention' appears and the leftmost cells on the tape fade; a small cross over the rebuild arrow shows [dropped them].
5. “Replay is more than recovery. It is a test: apply the same events in order twice, and you should get the same state.”
   Two identical mini-tapes run side by side, each feeding a state card. Cell by cell the events drop into each card in the same order [apply the same events in order twice]. At the end both cards hold the same three rows, and an equals sign pops between them [the same state].
6. “That gives the product a useful shape: append once, derive many times, and prove the derivation. Evidence is not a screenshot of a result; it is the history that produced it.”
   Final frame: the tape in the middle with its latest cell lit, three views around it, and a big line of words under it: [append once], [derive many times], [prove the derivation]. At [not a screenshot] a crossed-out phone screenshot fades in and is replaced by the glowing tape, [the history that produced it].

## 3. Convergence is visible

One stream tape across the middle with five client flags standing on it. At the start all five are lined up at 0038; as the commit lands four flags slide right to 0043 and glow; the fifth goes grey and stays at 0038. A big arc from 0038 to 0043 shows the gap; the fifth flag then rides the arc and catches up. In the last frame: five flags on one cell, one shared digest, and a short label list for quorum, offset, offline state and digest. The whole chapter wears an 'example, not Electric's protocol' tag.

0. “Convergence sounds abstract, so here is a made-up example, not Electric's protocol: five clients watch one stream, and a coordinator is about to commit one event.”
   The tape fills the stage with five client flags standing together on cell 0038, numbered 1 to 5. At [five clients] they pulse one after another. A coordinator badge sits above the tape, [a coordinator], holding a glowing cell 0043. A big tag 'made-up example, not Electric's protocol' appears under the title.
1. “First, every participant prepares. Preparation means the client has seen the event and can say whether it is ready to apply.”
   Each of the five flags lights green in turn, [every participant prepares], with a small tick that says 'seen the event, ready to apply'. The last tick completes and a row of five green ticks sits above the tape.
2. “The coordinator broadcasts a commit. The point is not that one machine is magically correct; the point is that every participant receives the same ordered event from the same stream.”
   From the coordinator, five identical copies of the cell fan out along the tape [broadcasts a commit], all labelled 0043, one per client. Behind them the single tape glows to show [the same ordered event from the same stream]. A small crossed-out 'magic machine' icon fades at [magically correct].
3. “Four of five are ready, and this commit needs a quorum of four: the fewest votes it must collect. The fifth client is offline, and the system says so.”
   A big gauge above the tape reads 4 / 5. First a bar marks the rule 'quorum needed: 4' [needs a quorum of four]. Four green ticks fill the gauge: [four of five are ready]. Client 5 turns grey and gets a red 'offline' tag, [the fifth client is offline], and the label stays on screen.
4. “Commit is now a shared state transition. The four connected clients converge at offset forty-three while the offline client keeps its old bookmark.”
   The four green flags slide right and settle together on cell 0043, [converge at offset forty-three], and a shared digest chip 7a19 appears over them. The grey flag stays on cell 0038 with its [old bookmark], and a gap bracket of five cells (0039 to 0043) opens between them.
5. “When the fifth client reconnects, it does not ask anyone to reconstruct the transaction. It presents its bookmark and replays the missing suffix from the stream.”
   The grey flag lights up again, [reconnects], and sends one small message up: just its offset 0038, [presents its bookmark]. The five missing cells 0039 to 0043 peel off the tape and slide toward it, [replays the missing suffix]. A crossed-out 'rebuild the transaction' box fades at [reconstruct the transaction].
6. “Catching up is boring by design: read the missing suffix, apply it, compare the digest, and rejoin the live edge. The stream makes recovery a normal read.”
   Along the arc, the fifth flag moves through four small steps drawn as stepping stones: [read the missing suffix], [apply it], [compare the digest] where its chip reads 7a19 against the group's 7a19 with a green equals, and [rejoin the live edge] where it lands on 0043 and glows with the others.
7. “That is the difference between “the app looks synced” and convergence you can interrogate. Quorum, offset, offline state, and digest are all part of the product state.”
   Final frame: five flags on cell 0043, one shared digest chip, and four big labels in a column that light in turn as spoken: [Quorum] 4 of 5, [offset] 0043, [offline state] with a small grey flag icon, and [digest] 7a19. A last tag reads 'an example you can interrogate'.

## 4. Branches are views, not copies

One stream shown as a big tape of eight cells (0 to 7), as in Electric's fork example. A fork peels off at offset 4: a second tape branches from it, sharing cells 0 to 3 with the first (drawn as the same cells, not copies) and growing its own new cells. Two view panels float above it: a filesystem and a key-value store. In the last frame: both tapes joined at offset 4, the fork's own cells in a different colour, and a fork URL of its own.

0. “Git gives us a useful picture of history: commits form a graph, and a branch is a name for a place in that graph. A stream has a similar move, called a fork.”
   A small Git commit graph sketch sits at the top: three dots joined in a line, a branch label at [a branch is a name for a place in that graph]. Below it the big stream tape appears, and a fork point splits the tape at cell 4 as a second lane at [called a fork].
1. “A stream can be shown as a shared filesystem, or as a key-value store. Each is a view over the same ordered events, not a separate copy of the data.”
   Above the tape two view panels grow, each linked to the same cells. The left one is a file tree, [shared filesystem], with 'server.ts' as a file. The right one is a small table of keys and values, [key-value store], with one row 'server.ts' and a value. A note between them reads 'one tape, two views'.
2. “Main and feature share the same prefix. The feature branch is not a copied repository; it is a second suffix attached to the same durable history.”
   Main is the top lane with cells 0 to 7; feature leaves it at cell 4 as a lower lane. The shared cells 0 to 3 are drawn once with both lanes running through them: [share the same prefix]. At [a second suffix] the feature lane grows its own cells 4' 5' 6' in a new colour, attached to the same history, with a label 'not copied'.
3. “Now feature writes a new version of server code. Shared objects stay shared; only the feature suffix and its derived tree move forward.”
   On the feature lane a new cell lights and a pen writes it, [writes a new version of server code], labelled 'server.ts v2'. The shared cells 0 to 3 stay still and grey, [shared objects stay shared], and the main lane does not move. Only the feature lane's cells and the file-tree panel above it update at [only the feature suffix].
4. “Suppose main changes the same object. A system built on streams could mark that conflict and keep both inputs for review. The protocol doesn't do this for you; it is a design choice.”
   Main's lane gets a cell 'server.ts v3' on the same file at [main changes the same object]. Both new cells point at server.ts and pulse red, [mark that conflict]. The two cells slide into two side-by-side panels labelled main and feature, [keep both inputs]. A tag at [design choice] says 'not built into the protocol'.
5. “Here is how that differs from "Git, but online." A fork is a stream of its own, with its own address, and it can even outlive its source.”
   The feature lane detaches completely from the main tape and becomes its own tape with its own address bar showing '/v1/stream/my-fork', [a stream of its own]. The main tape fades and disappears at [outlive its source] while the fork keeps its cells. A tiny crossed-out 'Git, but online' card flashes at [Git, but online].
6. “Git remains a great shape for exchanging code. The stream is a better authority for live collaboration because every client can replay the same mutation history and converge on the same state.”
   Final frame: both tapes, joined at cell 4, with the shared prefix in blue and the fork's own cells in a second colour. A flag at each tape's end shows the same row of numbers for 0 to 3, [replay the same mutation history]. A Git logo-less box labelled 'code exchange' sits at one side, [exchanging code], and the tapes sit at the centre, [live collaboration].

## 5. Git at the edge

One big folder icon, a working tree, sits at the left; the stream tape runs along the right. At first they are not connected. After clone a small bridge grows between the folder and the tape, edits in the folder drop cells on the tape, peers on the far side read them, and a Git snapshot box peels off as a mirror. In the last frame: folder, bridge and tape joined, with a mirror box at the side and a label for what the tape keeps.

0. “This does not require everyone to learn a new command line. Git can stay the front door: clone a repository, open the working tree, and start working.”
   A terminal line types out 'git clone', then the big folder icon is [clone a repository] filled with three file icons, [open the working tree]. A hand starts editing a file at [start working]. Nothing else on stage is connected yet; the tape on the right waits dim.
1. “After the clone, a small setup step finds the stream's address and installs the local bridge. Each team chooses how that step is started. Then the folder is a live participant.”
   A small setup card lands beside the folder [a small setup step]. A short line reaches out to the tape and reads its address [finds the stream's address], and a little bridge piece grows between the folder and the tape [installs the local bridge]. Two small start switches appear on the card, one for a Git hook and one for a person, and either one lights it [Each team chooses how that step is started]. The folder lights up with a small green dot [live participant].
2. “From then on, a Git-origin change is not a special side channel. The bridge turns it into the same validated event that every other writer uses.”
   A file edit icon in the folder turns into a cell and rides across the bridge, passes the same dispatch door from chapter two, [same validated event], and lands on the tape as cell 0044. Next to it a browser edit and a worker edit icon travel the same path to the same door, [every other writer uses].
3. “The peers do not pull a mysterious "latest branch." They receive an ordered event, apply it to their own state, and show the resulting offset.”
   Two peer boxes, A and B, sit at the far right. A crossed-out 'latest branch' card fades [a mysterious "latest branch."]. Cell 0044 slides from the tape into each peer [receive an ordered event], each peer updates its small state card [apply it to their own state], and both show offset 0044 [show the resulting offset].
4. “Git is still useful at the boundary. Export a snapshot for a code host, mirror a branch for a conventional review, or hand the working tree to a tool that only understands Git.”
   From the folder a snapshot box peels off to the side, [export a snapshot], and then travels to a code host cloud icon. A second copy goes to a review tool icon, [mirror a branch for a conventional review], and a third copy goes to a small tool box marked 'Git only', [only understands Git].
5. “But those exports are mirrors, not the authority. The stream keeps the mutation history, the evidence, and the convergence protocol even when a Git snapshot is moving between systems.”
   The three exported boxes get a faint dotted outline and a tag 'copy', [mirrors, not the authority]. The tape stays solid and glows; three small icons rise from it, [mutation history], [evidence] and [convergence protocol], while a Git snapshot box slides away from the tape without pulling anything with it.
6. “That is the practical compromise: keep the Git commands people already know, then let the stream add what Git does not: live readers, resumable reads, and a replayable history.”
   Final frame: the folder at the left with its Git command words, the bridge, and the tape at the right; mirror boxes at the side. Big words appear in turn under the tape: [live readers], [resumable reads] and [replayable history], each with a small icon: a green cursor, an amber flag, and a rewind arrow.
