# Electric Internals: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Big, calm and dark-on-light. One large object per chapter, filling at least two thirds of the stage. Text is large (a name, a number, a few words), never small labels. Things move all the time: cells slide in, playheads travel, rows flash when they change. Every chapter ends on one clean, still image. Anything invented for illustration carries a visible 'example' tag.

- **The tape**: One long strip of big square cells, each about a tenth of the stage wide. New cells slide in at the right end, which glows as the write head. It is always the widest thing on the stage. (#41607f)
- **Bookmark**: A tall amber flag planted on the line between two cells, with its offset written large beside it. (#d99a2b)
- **Producer**: A coral rounded box at the left edge that pushes new cells onto the tape. (#d9604c)
- **Reader**: A teal rounded box with a playhead bracket that sits over the cell it is reading. (#2a9d8f)
- **Ghost row**: A table row with a dashed amber outline and half-strength fill. When confirmed the outline turns solid and the fill goes full. (#d99a2b)

## 1. The Tape

The tape. It starts as a thin gray wire across the whole stage, snaps, and is replaced by a thick strip of big cells that fills the middle of the stage. A producer and a reader sit on either side. By the last line the tape is the one thing in the picture, with four block names hanging from it.

0. “Here's the problem this whole platform starts from. A model is streaming you an answer, and your connection is a wire.”
   A thin gray wire runs across the stage from a coral box 'Model' on the left to a teal box 'You' on the right. Word-shaped dots stream along it. The word [streaming] makes the dots flow, and [wire] makes the line glow once.
1. “Kill the tab, drop the network, and the wire snaps. Whatever was in flight is just gone.”
   The right box [Kill the tab] goes dark. [The wire snaps] in the middle with a crack. The dots that were mid-wire fade to nothing, and a big red 'lost' stamps over the gap [just gone].
2. “Reconnect, and the only move is to start over: re-run the request, re-generate every token, and pay for all of it again.”
   [Reconnect]: a new wire draws itself. The whole stream of dots starts again from the very first one [start over], and a big counter beside the Model box ticks twice [pay for all of it again]: 'paid once' then 'paid twice'.
3. “Electric's answer is to stop streaming over a wire and start appending to a tape. A durable stream is an append-only tape that lives at a URL.”
   The wire [stop streaming over a wire]: it thickens into a long strip of big square cells that fills the middle of the stage: [a tape]. New cells slide in on the right end, glowing. An address bar appears above it [lives at a URL].
4. “Every write lands at an offset. Offsets are opaque tokens, but they always sort in order, so any position on the tape has a name.”
   A cell lands and a big label appears on it [every write lands at an offset]. The labels are short odd codes, and they read in sorted order left to right [sort in order]: a3, b7, c1, d9, e4. A small note says the codes are opaque.
5. “Readers don't tap the wire; they play the tape. Every read returns the next offset, which is the bookmark for the read after that.”
   The teal reader sits at the left of the tape [play the tape]. Its playhead moves over cells one by one. Each read plants an amber flag on the line after the cell it just read [the next offset], labelled 'next offset'. The flag moves forward with each read [the bookmark].
6. “Now run the same disaster. The reader dies mid stream, and nothing upstream cares. The producer keeps appending; the tape keeps growing.”
   The reader box [dies] and goes dark. The amber flag stays pinned where it stopped. The coral producer [keeps appending]: cells keep sliding in on the right, and the tape visibly grows to the right of the flag [the tape keeps growing].
7. “The reader comes back, hands over its last bookmark, and resumes exactly where it left off. Catch up at your own pace, then ride the live edge.”
   The reader lights up again and [hands over its last bookmark]: it jumps to the flag. It plays fast through the cells it missed [catch up at your own pace], then slows down at the right end and glows green [ride the live edge].
8. “Two special offsets round it out: minus one means play me everything from the start, and now means skip to the tail and only show me what lands next.”
   Two big pins. One at the very left of the tape reads '-1' [minus one]: the playhead leaps there and sweeps the whole tape [everything from the start]. The other at the right end reads 'now': the playhead leaps to the tail and only the next new cell lights up [skip to the tail].
9. “That's the whole primitive: durable, ordered, resumable, over plain web requests. It doesn't sound like much.”
   The three words stamp one at a time across the top of the tape: [durable], [ordered], [resumable]. Beneath it a line reads 'plain web requests'.
10. “But this book is about what that one primitive can carry. A model response. A database. A shared filesystem.”
   The tape stays fixed. Three simple icons rise above it, one per phrase, each with a line down to the tape: a row of word-dots [a model response], a small table [a database], a folder [a shared filesystem].
11. “Four building blocks, one tape. Let's build them.”
   The tape fills the middle of the stage. Four names hang from it on short lines, left to right as each is [four building blocks]: Durable Proxy, Durable State, StreamDB, StreamFS. Underneath: 'one tape'. This is the chapter's last frame, held still.

## 2. Durable Proxy

The proxy: one big gate in the middle of the stage, with the client on the left, the model provider on the right, and the tape running out underneath the gate. We travel with one request through it, then watch the tape fill while the client is gone, then come back to the full tape.

0. “Most model endpoints already stream. The durable proxy makes them durable without changing them — you sit it between your client and the provider.”
   A teal 'Client' box on the left and a coral 'Model provider' box on the right, already joined by a streaming line of dots. A big empty slot opens between them and the proxy gate drops into it [sit it between] with the word 'proxy' on it. The provider is tagged 'an existing SSE or streaming endpoint' [already stream].
1. “The client calls durable fetch, which wraps a normal request. The real destination and method travel in headers, and your authorization is relabeled for the upstream.”
   A request card leaves the client, labelled 'durable fetch' [wraps a normal request]. Two header tags pop onto it: 'Upstream-URL' with the real destination [travel in headers] and the user's authorization tag sliding across and relabelling itself 'Upstream-Authorization' [relabeled for the upstream].
2. “First, the gate. The proxy only forwards to hosts on its allowlist — anything else bounces before a single byte leaves.”
   The request card reaches a gate in the proxy with a short list of allowed hosts on it, tagged 'allowlist'. A second, unlisted card [bounces] straight back with a red stamp 'not in allowlist' before anything crosses to the provider [before a single byte leaves].
3. “For an allowed upstream, the proxy mints a fresh stream on the durable streams server, and calls the provider itself.”
   The allowed card goes through. Under the gate a new empty tape grows out to the right [mints a fresh stream], and a coral arrow goes from the gate to the provider [calls the provider itself].
4. “The client immediately gets back a pre signed read location — a signed, expiring URL for that stream. That's its ticket.”
   A ticket flies back from the gate to the client [pre-signed read location]. It is large, stamped with 'signed' and a small clock face for 'expires' [signed, expiring URL]. The client holds it up: 'its ticket'.
5. “As bytes arrive, the proxy batches them. It flushes at four kilobytes, or when a chunk lands fifty milliseconds after the batch began, and appends each batch.”
   Provider bytes stream into a bucket inside the gate [As bytes arrive, the proxy batches them]. A fill bar reaches the top line labelled '4 KB' and the bucket flushes a block onto the tape [four kilobytes]. A second round: a small amount in the bucket, then the next chunk lands with a clock reading '50 ms since the batch began' and the bucket flushes [a chunk lands fifty milliseconds after the batch began]. Each flush appends a block to the tape [appends each batch].
6. “And the client? It never touches the upstream wire. It reads the tape through its ticket, trailing the write head by a beat.”
   The client's line to the provider is drawn as crossed out [never touches the upstream wire]. A new line runs from the client down to the tape and reads it through the ticket, with the playhead one block behind the glowing write head [trailing the write head by a beat].
7. “Kill the tab mid generation. The upstream keeps talking, the proxy keeps appending, and the tape keeps growing. Nothing is lost.”
   The client box goes dark [kill the tab]. Provider dots keep coming, the bucket keeps flushing and the tape grows block after block on the right [keeps appending, and the tape keeps growing]. A big counter 'nothing lost' stamps over the gap.
8. “When the client returns with the same request identifier, its saved ticket is still there. It reads the tape again from the start, catches up, and rides live.”
   The client comes back with the same request identifier [same request identifier] and takes its ticket from a pocket on its side [its saved ticket is still there]. Its playhead goes to the left end of the tape [from the start], runs through all of it fast [catches up], then slows to ride the glowing right end [rides live].
9. “When the upstream finishes, the proxy closes the stream. Any number of readers can replay the full response until its time-to-live runs out, a day by default.”
   The provider box goes quiet and a 'closed' latch snaps on the end of the tape [closes the stream]. Three small readers read the full tape at once [any number of readers]. Under the tape a countdown bar labelled '24 h by default' starts to shrink [until its time-to-live runs out, a day by default].
10. “One fork, and any streaming endpoint becomes durable. The provider never even knew you left.”
   Final frame: the Client, the proxy gate and the Provider in a row, with one tape beneath the gate. The provider is shown as a normal streaming line with a small 'never knew you left'. Caption: 'one fork' [One fork]. The provider line carries 'never knew you left' [never even knew you left].

## 3. Durable State

The tape, and under it the map it folds into. Typed cells arrive one by one on the tape and the map beneath changes row by row as each one lands. Late in the chapter a second reader builds an identical map, and a reset wipes it and refills it. The last frame is the tape with the map under it.

0. “Raw bytes are perfect for token streams. But most of what agents share isn't prose — it's state. Rows that change.”
   The gray byte tape from chapter 1, now carrying cells that look like table rows scrolling by [rows that change]. A word-dot paragraph [prose] on the left is set against a growing table of rows on the right [state].
1. “So Electric layers a state protocol on top. Create the stream in structured mode and every append is a discrete, typed message instead of a byte soup.”
   The gray cells on the tape each [a discrete, typed message]: they snap into a block with a color and a symbol. A label reads 'structured mode' [structured mode] and 'one typed message per append' [discrete, typed message].
2. “Each message is a change event. It names an entity type and a key, carries a value, and declares an operation: insert, update, or delete.”
   One cell zooms up to the middle of the stage, large, as a card [each message is a change event]. Its three lines light one at a time: 'type: user' [entity type], 'key: 1' [a key], 'value: { name: Alice }' [carries a value], and a badge '+ insert' [operation: insert, update, or delete] flips through '+ insert', 'Δ update', '× delete'.
3. “Different types share one stream. Users, messages, reactions — all interleaved, all in one strict order. That ordering is the whole trick.”
   The card shrinks back and ten cells line up on the tape in three colors, interleaved: users (blue), messages (green), reactions (orange) [users, messages, reactions]. A numbered ruler 1 to 10 runs under them [strict order]. A big word: 'order'.
4. “To get current state, you fold the tape. Materialized state is a map from type and key to the latest value — start empty, apply every event in order.”
   A big empty table fills the lower half of the stage, headed 'the map: type + key → latest value' [a map from type and key to the latest value]. A playhead starts at the first cell [start empty] and steps right, and each cell it passes drops its row into the table one by one [apply every event in order] while a counter 'events applied: 0…10' climbs.
5. “An insert adds an entry, an update overwrites it, and a delete removes it. Each reader rebuilds the map in memory from those events.”
   The fold replays at a calm pace. An [insert] event drops a new row in with a green flash. An [update] flashes amber and the value in the same row changes in place: Alice becomes Alice Smith [overwrites]. A [delete] flashes red and the row slides away. At the bottom a caption: 'the tape holds events. each reader rebuilds the map in memory'.
6. “That makes state reproducible. A second reader folding the same tape builds the exact same map, every time, on any machine.”
   A second teal reader appears, on a second machine drawn as a second laptop outline [on any machine]. Its playhead sweeps the same tape and builds a second map beside the first. A big '=' stamps between the two maps and both turn the same color [the exact same map, every time].
7. “Control events manage the stream itself. Snapshot markers bracket a full dump of current state, so late joiners can skip the deep history.”
   Two bracket cells appear on the tape, '⟦ snapshot start' and 'snapshot end ⟧' [snapshot markers], with the current rows as a block of cells between them [a full dump of current state]. A late reader's playhead skips the older cells and starts at the opening bracket [skip the deep history].
8. “And a reset tells every reader: clear your map and start again. The tape stays the source of truth; the map is just a cache of the fold.”
   A red 'reset' cell lands on the tape [a reset]. The map under it wipes row by row to empty [clear your map] and the playhead jumps back to the offset the reset names and refills it [start again]. The tape is outlined bold, 'source of truth', and the map is outlined thin, 'a cache of the fold'.
9. “Database semantics, with no database server — just typed events on the same durable tape. Next: making that fold reactive.”
   [Database semantics]: everything dims except the tape with its typed cells and the map under it. A label across both: 'no database server' [no database server]. Last frame, still. A small arrow to the right says 'next' [Next: making that fold reactive].

## 4. StreamDB

The database: the joined 'messages with their authors' table as one big panel in the middle, fed from the tape on top through a dispatcher into two collections (users, messages). We watch one insert arrive, then a write go out as a ghost row and come back confirmed, then a second ghost fail and vanish. The last frame is the tape on top and the result table below.

0. “A folded map is nice. A database you can query is better. That's the stream database layer — and it starts with a schema.”
   The folded map from chapter 3 is shown at the top left as a plain table, then a bigger panel slides in beside it: a table with a search box [a database you can query]. Above it, a card headed 'schema' appears [it starts with a schema].
1. “Each collection names an entity type, a validator, and a primary key. Creating the database wires a dispatcher to the stream, routing events by type into typed collections.”
   The schema card lists two big rows. Each [collection] has three chips: an entity type, a validator, and a primary key: 'users: type user · validator · key id' and 'messages: type message · validator · key id'. Then a funnel labelled 'dispatcher' lands under the tape [wires a dispatcher to the stream], and events fall through it into two boxes, users and messages [routing events by type].
2. “Preload replays the tape from the beginning. Collections fill in order, and when the stream reports up to date, the database marks itself ready.”
   The tape fills from the very first cell [replays the tape from the beginning] and four example events drop through the dispatcher in order: user 1 Alice, user 2 Bob, message m1 'hi' by 1, message m2 'hello' by 2 [collections fill in order]. Writes wait in a buffer until the stream reports 'up to date', then a big green 'ready' lights on the database [marks itself ready].
3. “Queries are standing lenses. This one joins messages to their authors — and it's built on differential dataflow, so it never recomputes from scratch.”
   The lower half of the stage becomes the query panel: a join drawn as two lanes (messages, users) meeting at a table [standing lenses]: it [joins messages to their authors]. It shows 'hi — Alice' and 'hello — Bob'. A small label on the panel: 'differential dataflow' with the words 'updates incrementally' [never recomputes from scratch].
4. “Watch one insert land on the tape. It flows through the dispatcher, into a collection, and only the affected row of the join updates.”
   A new cell lands on the tape: message m3 'and now?' by user 2. [Watch one insert land]: it drops through the dispatcher into the messages box, then only one row of the query lights up and appears, '"and now?" — Bob', while the other two rows stay still [only the affected row of the join updates].
5. “Now the write path. An optimistic action applies your change locally, instantly. That ghost row is real in your interface — but not yet on the tape.”
   The write path begins from the query panel. A new row slides into the table at once with a dashed amber outline, '"the plan" — Alice', labelled 'ghost' [applies your change locally, instantly]. Under it: 'on screen, not on the tape yet' [not yet on the tape]. The tape's end is empty.
6. “In the background, the same change is appended to the stream, tagged with a transaction identifier.”
   A copy of the change flies from the ghost row up to the tape's write head [In the background, the same change is appended to the stream], tagged with a small chip 'txid: 7f2c' [a transaction identifier]. The ghost stays dashed meanwhile. A note beside the chip: 'a unique id for this write'.
7. “The event comes back around — through the dispatcher, into the collection — and when the awaited identifier matches, the ghost hardens into truth.”
   The cell comes back around: it travels along the tape and down through the dispatcher into the messages box [the event comes back]. A magnifier checks the chip 'txid: 7f2c' against the one the write is waiting for [when the awaited identifier matches]: a match. The ghost's dashed outline turns solid and the fill goes full [the ghost hardens into truth].
8. “If the append fails, the ghost rolls back. The row counts as confirmed only once the tape carries it back.”
   A second example write goes out the same way: another dashed ghost row '"oops" — Bob' (made-up). This time a red cross hits the arrow to the tape [if the append fails]. The ghost shrinks and disappears and the table goes back to the confirmed rows [the ghost rolls back]. Caption: 'confirmed = the tape carried it back'.
9. “Reads are folds, writes are appends, and reactivity is a loop through the stream. One more layer, and we've got files.”
   The picture settles into a loop drawn in one ring around the stage: query → write (append) → tape → dispatcher → collection → query. The words 'reads = folds' and 'writes = appends' sit on the ring. The last frame is the tape on top and the table of four confirmed rows beneath, still. At the edge a hint of one more layer: a folder icon [files].

## 5. StreamFS & the Stack

A directory tree grown from two kinds of tape. A big file tree fills the middle of the stage, built by folding one metadata tape on top, with a content tape per file below. A second agent watches, a stale write bounces, and then the whole picture pulls back and shrinks into a five-layer tower that is the last frame.

0. “Agents working together need one more thing: files. A workspace they can all see. The stream filesystem builds one out of nothing but streams.”
   Two agents on either side of an empty big panel [a workspace they can all see]: a folder outline with the label 'shared files'. The panel is built up out of three tape strips [out of nothing but streams] and labelled 'StreamFS'.
1. “It keeps two kinds of tape: one metadata stream that records every file event, and a content stream per file for the bytes.”
   Two kinds of tape appear. A single wide tape at the top labelled '/_metadata' [one metadata stream], where every file event will land. Below it, short individual tapes, one under each future file, labelled '/_content/…' [a content stream per file for the bytes].
2. “Create a file and both tapes move: bytes land on a fresh content stream, and a metadata event announces the path. Fold the metadata tape, and you get the directory tree.”
   Agent A will [Create a file]: bytes fall onto a fresh content tape '/_content/a1f4' (example id) and, at the same moment, a cell 'add /notes.md' lands on the metadata tape [a metadata event announces the path]. Then 'add /docs/spec.md' follows. A playhead folds the metadata tape and the file tree grows in the middle of the stage: '/', 'notes.md', 'docs/', 'spec.md' [you get the directory tree].
3. “Because it's a stream, watching is free. Another agent subscribes to the metadata tape and gets add, change, and unlink events in order, as they land.”
   Agent B appears on the right, a teal box, with a magnifier on the metadata tape [Another agent subscribes to the metadata tape]. Event cells light on its side one at a time as they land: 'add', 'change', 'unlink' [add, change, and unlink events], numbered 1, 2, 3 in the order they were written [in order]. A change to notes.md goes through.
4. “Two writers, one file? The filesystem detects the stale write and rejects it with a precondition failure. The loser re-reads and retries — the tape stays consistent.”
   Agent A and a third agent C both reach for notes.md [two writers, one file]. A's change lands. C's write arrives carrying an out-of-date copy: a red 'stale' stamp [stale write] and it bounces off the tape with the label 'PreconditionFailedError' [precondition failure]. Nothing is added to the metadata tape for it. C re-reads the file, gets the fresh copy, and sends again, this time it lands [re-reads and retries].
5. “So the second agent isn't polling a disk. It replays the same tape, holds the same tree, and sees each change shortly after it lands.”
   Agent B's side: a disk icon with a crossed-out 'polling' loop [isn't polling a disk]. Instead its playhead sits on the same metadata tape and its own copy of the tree matches the main one. When a new cell lands on the tape, a short delay mark slides in before B's tree updates [shortly after it lands]; the label says 'eventually consistent'.
6. “Now step back, because you've seen the whole machine.”
   The tree, tapes and agents slide back and shrink into the bottom half of the stage, leaving a clear wide space above [step back]. A slow pull-back to show the whole machine.
7. “One durable tape at the bottom. The proxy pipes any streaming endpoint onto it. The state protocol types its cells. The database folds and queries them. The filesystem grows trees out of them.”
   A five-layer tower builds from the bottom, one slab per sentence [one durable tape at the bottom]: a plain slab drawn as the tape itself, with no text; then [the proxy] 'Durable Proxy — any streaming endpoint → the tape'; then [the state protocol] 'Durable State — typed insert, update, delete'; then [the database] 'StreamDB — schema, dispatcher, live queries'; then [the filesystem] 'StreamFS — metadata + content streams, watch'.
8. “Durable proxy, durable state, a stream database, a stream filesystem. Four blocks, one primitive — and every layer is just readers and writers of the tape.”
   The four upper slabs light up one at a time as their names are said [durable proxy, durable state, a stream database, a stream filesystem]. Then a band runs through all of them: 'readers and writers of the tape' [every layer is just readers and writers of the tape].
9. “That's Electric's bet: get the tape right, and the rest of the platform is composition.”
   Final frame, still: the tower fully lit with the tape slab at the bottom glowing brighter than the rest. Big text above: 'get the tape right' [get the tape right]. Smaller under it: 'the rest is composition' [the rest of the platform is composition].
