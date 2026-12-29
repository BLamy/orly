# TanStack DB: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark background, large shapes, at most four words on any label, and text big enough to read on a phone. Every row, name and id is made up and says so. The picture never shows measured times, except the few numbers the docs print. Things that are not moving dim down so the one thing that moves is obvious.

- **The store**: One big rounded box with a thick magenta outline, always in the middle of the stage, holding collections as stacks of row cards (#b0277a)
- **A row**: A wide white card with one short title in dark text. A synced row has a solid edge. An optimistic row has the same card with a dashed pink edge (#ffffff)
- **The backend**: A grey server block at the right edge of the stage, labelled 'backend'. In chapter 5 Postgres and Electric sit beside it (#8a94a6)
- **A request**: A thin blue bar or dot that travels between the app and the backend (#3b82f6)
- **A delta**: A small yellow chip that says +1 or −1, glowing, travelling alone through the pipeline while everything else is dimmed (#facc15)
- **A transaction**: A pill with a state word inside: pending, persisting, completed or failed. Failed is red, the others are grey or green (#22c55e)

## 1. The Waterfall Problem

One big app screen on the left (a list panel, a filters panel, a stats panel) and the backend at the right edge, with the network between them. The network first holds a staircase of request bars. Then the store slides in and takes the middle of the stage, the staircase collapses into a single long bulk-load bar, and the panels read from the store with tiny local ticks. Last frame: app, store (two collections, todos and config) and backend in a row, labelled 'loaded once', 'queried locally', 'synced in the background'.

0. “Here is an ordinary app: a list, some filters, a few stats. It feels fast everywhere — right up until it needs data.”
   A large app screen appears at the left, with three panels: list, filters, stats. They are drawn full and tidy [an ordinary app]. A small smooth pulse runs across all three [feels fast everywhere]. Then every panel turns into a grey shimmer and a thin wire grows from the screen toward the backend block at the right edge [right up until it needs data].
1. “Each component fetches for itself. The filters wait on the config, the list waits on the filters, the stats wait on both. Requests queue up behind requests.”
   Each panel sends its own request bar to the backend [each component fetches for itself]. The bars fall into a staircase: first 'config' [the filters wait on the config], then 'filters' starts only when config ends [the list waits on the filters], then 'list', then 'stats' starts only after the others end [the stats wait on both]. Each bar starts exactly where the one above ends [requests queue up behind requests].
2. “That staircase has a name: a network waterfall. Every step is a full round trip your user sits through before the screen settles.”
   The whole staircase is outlined and named [a network waterfall]. A small clock icon rides the left end of every bar [a full round trip]. At the bottom of the last bar a tiny figure sits with a clock, 'you wait here' [your user sits through].
3. “And it gets worse quietly: two of those components want the same rows, so the same data crosses the wire twice.”
   The 'list' bar and the 'stats' bar each get a tag 'todos' [want the same rows]. The two tagged bars glow and two identical blocks of rows cross the wire one after the other [crosses the wire twice].
4. “Meanwhile the backend grows a bespoke endpoint for every screen. That is endpoint sprawl — more routes to maintain, and each one still ends in another waterfall.”
   At the backend block, route tags stack up one per screen [a bespoke endpoint for every screen]. The stack grows until it fills the block [endpoint sprawl]. A small staircase stub hangs off the end of each route [each one still ends in another waterfall].
5. “Tan Stack makes a different bet: put a real client store between your components and the network, and let both sides talk to it instead.”
   The staircase dims. A big magenta-outlined box slides into the middle of the stage, between the app and the backend [a real client store]. Both sides draw an arrow into the box instead of to each other [let both sides talk to it].
6. “You load data once, in bulk, into normalized collections. Here that means two of them: the todos, and the config.”
   One long bar travels from the backend into the store [load data once, in bulk]. The store splits into two stacks of rows [normalized collections]: 'todos' and 'config' [two of them]. Each fills with row cards as the bar passes.
7. “Now the components stop fetching. They query the store, which usually answers from memory in under a millisecond. Eager loading suits under 10,000 rows of mostly static data; big sets use on-demand.”
   The request arrows from the panels fade out [stop fetching]. Short arrows run from each panel to the store and back [query the store]. A small tick chip pops beside them [usually answers from memory in under a millisecond]. The backend and the wire to it dim. Two chips appear on the store [Eager loading suits under 10,000 rows of mostly static data; big sets use on-demand]: 'eager: <10k rows' and 'on-demand: >50k rows', with a few words under the second one: 'each query fetches only its rows' [big sets].
8. “Look at the timing chart again. The whole staircase collapses into one bulk load up front, and instant local reads ever after.”
   The old staircase comes back for a moment at the top, small [look at the timing chart again]. Its four bars slide together and merge into one long bulk-load bar [collapses into one bulk load up front]. Beneath it a row of tiny ticks appears along the store [instant local reads ever after].
9. “Writes get the same treatment: they land in the store instantly, and handlers you write send them on to your backend behind the scenes. That trick has its own chapter.”
   A new row card, 'new todo', drops straight into the store [land in the store instantly]. A dotted arrow runs from the store to the backend [handlers you write send them on to your backend behind the scenes]. Three small labels sit on the arrow. A tag 'chapter 3' sits beside the arrow [its own chapter].
10. “One store, loaded once, queried locally, synced in the background. Hold that shape — the rest of this book is the machinery that makes it safe.”
   The stage empties to one clean picture: the app, the store with its two collections, and the backend, in a row. Under them three captions come on one by one: 'loaded once' [loaded once], 'queried locally' [queried locally], 'synced in the background' [synced in the background]. The whole row glows magenta as one shape [hold that shape]. A caption: 'the rest of the book = what makes it safe'.

## 2. Live Queries

A tall column of 10,000 todo dots on the left feeds a four-stage pipeline (todos, filter, join users, project) that runs to a result list on the right. A query on a card turns into the pipeline, the filter slides ahead of the join, every dot streams through once, then one dot flips and a single −1/+1 chip ripples through while all other dots stay dim. Last frame: the result list is itself the source of a second pipeline, and the whole chain glows inside a browser-tab frame.

0. “Here is a query you will write once and never run again. Not because it dies — because it never stops being right.”
   A code card fills the stage with the query, four short lines [a query you will write once]. A green pulse dot beats beside it [never stops being right]. The card never gets a 'run' button.
1. “It reads like a query builder: take the todos, keep the unfinished ones, join each to its user, and project the fields the screen needs.”
   The four lines light up one at a time: 'from todos' [take the todos], 'where not done' [keep the unfinished ones], 'join users' [join each to its user], 'select' [project the fields the screen needs]. A small tag on the card: 'a query builder, like Kysely or Drizzle'.
2. “But it does not execute top to bottom. The builder compiles it into a dataflow pipeline: each clause becomes an operator wired to the next.”
   The four lines peel off the card and unfold sideways into four boxes joined by wires [compiles it into a dataflow pipeline]. The boxes get the tag 'operator' [each clause becomes an operator wired to the next]. A crossed-out arrow runs top to bottom with 'not call order' [does not execute top to bottom].
3. “An optimizer rearranges the graph before it runs. Watch the filter slide upstream, ahead of the join, so rows are dropped before the expensive work.”
   The 'where not done' box lifts out and slides left, in front of the join box [filter slide upstream, ahead of the join]. Rows that the filter drops fall off the wire before they reach the join [rows are dropped before the expensive work]. A small tag: 'filter first, join later'.
4. “The first run is ordinary: every row streams through once, and the results land in a new collection. A component renders the list.”
   The column of 10,000 dots streams through the pipeline left to right in one sweep [every row streams through once]. The output pours into a new box 'result' [results land in a new collection]. A list card appears at the right and fills from it [a component renders the list].
5. “Now the interesting part. One todo gets checked off. One row, out of ten thousand.”
   The stage goes still, with the 10,000 dots dim. One dot lights and its checkbox ticks [one todo gets checked off]. A counter beside it reads '1 of 10,000' [one row, out of ten thousand].
6. “The change enters the pipeline as a delta: this row, minus one. Each operator transforms just that delta and hands it on. The other rows sleep through the whole thing.”
   A single yellow chip leaves the lit dot: 'this row −1' [enters the pipeline as a delta]. It goes into the first operator and comes out changed, then into the next and comes out changed [each operator transforms just that delta]. Every other dot in the column dims and shows 'zzz' [sleep through the whole thing]. A small tag beside the chip: 'delta = one change, +1 or −1'.
7. “That is why an update usually lands in under a millisecond: the work follows the change, not all the data.”
   A timer chip next to the result list: 'usually < 1 ms' [usually lands in under a millisecond]. A docs card slides in: 'docs: one row in a sorted 100,000-item collection, ~0.7 ms on an M1 Pro'. The lit path from the delta is drawn as a thin bright line against the dim column [the work follows the change, not all the data].
8. “The join keeps an index of every row it has seen, so a new delta looks up its matches. The cost is memory: the index grows with the data, though each change is cheap.”
   The join box opens to show a stack inside: 'users seen so far' [keeps an index of every row it has seen]. The yellow chip goes to the stack and one row lights [a new delta looks up its matches]. Then the stack grows taller and a meter beside it, 'memory', climbs with it [the cost is memory, the index grows with the data]. The chip still touches only one row [each change is cheap].
9. “Even an edit is just two deltas: the old row leaves as a minus one, the new row arrives as a plus one. Same rails, no special cases.”
   The edited row appears as two cards. The old one, 'title: before', is marked with a yellow −1 and slides out [the old row leaves as a minus one]. The new one, 'title: after', is marked +1 and slides in [the new row arrives as a plus one]. Tag: 'same rails'.
10. “And because the result is itself a collection, you can hang another live query off it. Pipelines feeding pipelines, all staying current together.”
   The result box stays lit and a second pipeline grows to its right with its own result list [hang another live query off it]. A pulse runs through both pipelines at once [pipelines feeding pipelines, all staying current].
11. “This engine is differential dataflow, running in your browser tab. Write the query once; the pipeline keeps the answer fresh for as long as something is watching it.”
   A browser-tab frame is drawn around the whole chain of two pipelines [running in your browser tab]. The tag 'differential dataflow' sits on the frame, with 'a TypeScript implementation' under it [This engine is differential dataflow]. The query card sits at the left, and a pulse beats along the whole chain with the result list updating at its end [write the query once; the pipeline keeps the answer fresh].

## 3. Optimistic Writes

One collection drawn as two stacked glass layers: a solid bottom layer 'synced' and a dashed top layer 'optimistic', with a view line looking down through both onto the list the user sees. A transaction pill beside it moves pending, persisting, then completed or failed. Last frame: both endings, success and rollback, shown side by side with the list steady in the middle.

0. “Tap a checkbox in a well-built app and something suspicious happens: the screen updates before any server could possibly have answered. This is the machinery behind that.”
   A phone-sized list at the top of the stage with three todos. A checkbox ticks at once [updates before any server]. Beside it a grey server block holds a small clock, 'server: no answer yet' [before any server could possibly have answered]. The camera tilts down and the list lifts off to reveal the layers beneath it [the machinery behind that].
1. “A collection is really two layers. The bottom layer holds synced truth — rows your backend has confirmed. The top layer holds your optimism: writes that have not been confirmed yet.”
   Two layers slide in under the list. The bottom one is solid with three rows [the bottom layer holds synced truth] and the caption 'synced: confirmed by the backend'. The top one is clear glass with a dashed edge, empty [the top layer holds your optimism] and the caption 'optimistic: not confirmed yet' [writes that have not been confirmed].
2. “Every read looks down through both. A row written up top wins. A row deleted up top is gone. Otherwise, you see the synced row underneath.”
   A view line drops from the list down through both layers [every read looks down through both]. An edited 'walk dog' sits in the top layer over the bottom 'walk dog' and the list shows the top one [a row written up top wins]. 'pay rent' is struck through in the top layer and disappears from the list [a row deleted up top is gone]. 'buy milk' has nothing above it, so the view line stops at the bottom row [otherwise you see the synced row].
3. “So when you insert a todo, it lands in the top layer and nowhere else. The list re-renders without waiting for the server, and the mutation handler starts in that same call.”
   A new card, 'call Sam', drops into the top layer only, the bottom layer unchanged and highlighted as such [lands in the top layer and nowhere else]. The list instantly shows it [re-renders without waiting for the server]. At the very same moment a chip 'mutation handler' lights up beside the layers and a thin blue request dot leaves for the server [starts in that same call].
4. “Behind the scenes that write opened a transaction. It starts out pending, and on commit your mutation function carries the change to the server.”
   A pill appears beside the layers: 'pending' [opened a transaction] and [starts out pending]. Then an arrow runs from it through a box 'your mutation function' to the server [on commit your mutation function carries the change to the server].
5. “While the request is out, the transaction sits in persisting. The interface is not waiting — it is already showing the new row.”
   The pill changes to 'persisting' [sits in persisting] while the blue request dot is out on the wire. The list above keeps showing 'call Sam' with a dashed edge [the interface is not waiting].
6. “The server says yes, and the row syncs back into the bottom layer. Then the rule fires: synced data wins, so the optimistic copy up top simply evaporates.”
   The request dot returns with a green tick [the server says yes]. A solid 'call Sam' row grows in the bottom layer [syncs back into the bottom layer]. The dashed copy up top fades away [simply evaporates]. Tag: 'synced data wins'.
7. “Watch the list during that swap: nothing moves. Only a hidden flag flips — the row now reads as synced instead of optimistic.”
   The list above is pinned in place and 'call Sam' does not move [nothing moves]. A tiny flag beside the row flips from 'still optimistic: yes' to 'still optimistic: no' [a hidden flag flips].
8. “Now the other ending. An edit goes out the same way — but this time the server says no.”
   The pill resets to 'pending' beside an edit. 'walk dog' is changed in the top layer to 'walk dog (edited)' [an edit goes out the same way], the pill goes to 'persisting' and a blue dot leaves. The dot returns red with a cross [the server says no].
9. “The transaction fails, and the top layer is rebuilt from the transactions still alive. The rejected write vanishes, and the list falls back to the synced truth underneath.”
   The pill turns red: 'failed' [the transaction fails]. The top layer empties and is redrawn from the pills still alive, a short row of grey pills, none of them the failed one [rebuilt from the transactions still alive]. The edited row vanishes and the list shows the plain bottom row again [falls back to the synced truth].
10. “One more safety. If two pending transactions touched the same row, rolling back one rolls back the other. They share a key, so their stories cannot be untangled.”
   Two pills, 'pending A' and 'pending B', both point at the same row 'walk dog' [two pending transactions touched the same row]. A is marked failed and a red line links it to B, which turns red too [rolling back one rolls back the other]. Tag: 'same row = same fate' [their stories cannot be untangled].
11. “That is an optimistic write: the interface never waits, and the truth always catches up — one way or the other.”
   The two layers fade to a small outline. The list stays steady in the centre [the interface never waits]. Two arrows meet at the list from either side: left 'server says yes: row becomes synced', right 'server says no: write rolled back' [the truth always catches up]. Last frame: list, with both endings either side of it.

## 4. Loading from Your API

The collection's synced store sits in the middle as a ledger of rows. A snapshot array arrives from the backend on the left, and each incoming row is compared with its stored row and stamped same, update, insert or delete. Later an optimistic layer sits on top of the ledger, and finally the left side is a socket where different sources plug in. Last frame: one unchanged query card with two write handlers beside it.

0. “Most collections do not invent data — they sync it. And the plainest place to sync from is the backend you already have.”
   An empty collection box in the middle of the stage. On the left a block 'your backend' [the backend you already have], with an arrow pushing rows toward the box [they sync it]. A small label on the arrow: 'sync'.
1. “You describe the source once: a query key, a fetch function, and how to pull a key out of each row. Tan Stack Query does the fetching; the collection does the rest.”
   Three tags slide onto the arrow, one by one: 'queryKey' [a query key], 'queryFn' [a fetch function], 'getKey: row id' [how to pull a key out of each row]. A badge 'TanStack Query' lights over the queryFn tag [Tan Stack Query does the fetching]. The collection box glows [the collection does the rest].
2. “When the fetch lands you get a plain array back — a snapshot of the truth as the server sees it.”
   A plain array of three row cards drops in from the left onto a pad labelled 'snapshot' [a plain array back] and [a snapshot of the truth]. The collection box holds three rows from before. The pad is drawn as the server's current view.
3. “Here is the clever part: the collection does not replace its contents. It compares each incoming row with the rows it holds.”
   A big crossed-out 'replace' arrow [does not replace its contents]. Thin lines link each incoming card to the stored card with the same id [compares each incoming row with the rows it holds].
4. “Unchanged rows pass through in silence. A changed row becomes an update. A brand new row becomes an insert. And a row that stopped coming back becomes a delete.”
   Stamps land on the rows, one by one. Row 1 gets a faint 'same' and fades [unchanged rows pass through in silence]. Row 2 gets 'update' and its text changes [a changed row becomes an update]. Row 4 gets 'insert' and slides into the ledger [a brand new row becomes an insert]. Row 3 gets 'delete' and is struck off [a row that stopped coming back becomes a delete].
5. “Only those deltas enter the store, so only those deltas ride the live query pipelines to your screens. A refetch that changes nothing repaints nothing.”
   The three stamped rows, and only those, travel as small chips from the ledger into a pipeline on the right and on to a screen card [only those deltas ride the live query pipelines]. A second snapshot arrives with every row marked 'same'. Nothing moves, the screen card stays still [a refetch that changes nothing repaints nothing].
6. “Writes run the same loop in reverse. Your insert lands in the optimistic layer instantly, and the insert handler posts it to the backend.”
   A dashed pink layer appears on top of the ledger. A new card 'new todo' lands in it [your insert lands in the optimistic layer instantly]. An arrow runs from the layer to the backend, labelled 'onInsert: POST' [the insert handler posts it].
7. “Then the handler refetches. The fresh snapshot contains your row, the diff writes it into synced truth, and the optimistic copy retires.”
   A second arrow goes from the handler back to the backend: 'refetch' [the handler refetches]. A fresh snapshot comes back and now includes the new row [contains your row]. The compare lines write it into the solid ledger [the diff writes it into synced truth] and the dashed copy fades [the optimistic copy retires]. Tag: 'you write the refetch'.
8. “One guard makes this safe: while a write is still in flight, incoming refreshes wait at a gate. A stale snapshot never gets to wipe out your optimism.”
   A gate bar stands between the backend and the ledger. A pill 'persisting' sits on the write. A stale snapshot, without the new row, waits in front of the gate [incoming refreshes wait at a gate]. The dashed 'new todo' stays safe in the top layer [A stale snapshot never gets to wipe out your optimism]. Tag: 'sync waits while a write is persisting'.
9. “And this whole loading strategy is a plug. Swap it for a real-time sync engine, a local database, or plain browser storage — the collection interface never changes.”
   The left side of the store becomes a plug socket. The query plug 'query fetch' pops out and others click in, one after another: 'sync engine, like ElectricSQL' [a real-time sync engine], 'local database' [a local database], 'browser storage' [plain browser storage]. The store, ledger and screen on the right do not change [the collection interface never changes].
10. “Load from what you have today, and upgrade the plumbing when you need to. Your queries stay the same; your write handlers change to wait for sync.”
   A query card sits at the top, unchanged, with a green tick [your queries stay the same]. Beneath it the plug swaps from 'query fetch' to 'sync engine'. A handler chip next to the plug changes with it: 'handler: await refetch' becomes 'handler: await awaitTxId(txid)' [your write handlers change to wait for sync]. Last frame: the query card, and both handler chips.

## 5. Sync in Production

The production wiring drawn as one wide pipe: Postgres on the right, Electric beside it, the browser collection with its optimistic layer on the left, and your app server above. One write travels the loop. Last frame: the full machine with the transaction-id wait shown as a ring that gives up at 15 seconds.

0. “So far, your backend answered when asked. In production, a sync service reads the database's change log and pushes changes to every client.”
   The end of chapter 4 stands as it was: the collection and a blue request arrow to your backend, drawn with a question mark [answered when asked]. A box 'Electric' slides in beside the database, and a log strip flows out of 'Postgres' into it [a sync service reads the database's change log]. From Electric, arrows fan out to three browser tiles [pushes changes to every client].
1. “Meet the production wiring. Your app server keeps its job — handling writes. Beside Postgres runs Electric, a sync engine that reads the database replication log.”
   The wiring settles. The 'your app server' block sits above and is labelled 'writes' [keeps its job, handling writes]. 'Postgres' and 'Electric' sit side by side [beside Postgres runs Electric] and a log strip labelled 'replication log' runs between them [reads the database replication log]. Under Electric, the words 'a sync engine'.
2. “You point a collection at a shape — a filtered slice of one table. Electric streams everything in that slice to the browser: the first load, and every change after it.”
   A table is drawn inside Postgres. A frame cuts out a band of its rows [a shape, a filtered slice of one table], tagged 'shape: table + where'. The browser's collection is joined to that frame [point a collection at a shape]. Rows flow out of the frame: a big first batch [the first load] and then single changes one by one [every change after it].
3. “A write starts exactly like before. The row lands in the optimistic layer, the screen updates, and a post goes out to your backend.”
   A new dashed row 'new todo' lands in the optimistic layer of the browser collection [the row lands in the optimistic layer]. The list above it updates [the screen updates]. A blue request dot goes up to your app server, labelled 'POST' [a post goes out to your backend].
4. “Your server does one extra thing. Inside the insert transaction it asks Postgres for the transaction id, and it returns that number with the response.”
   The app server block opens. Inside is a transaction box with two steps: 'insert row' and 'ask Postgres: pg_current_xact_id()' [Inside the insert transaction it asks Postgres for the transaction id]. A response card 'todo + txid 123' leaves for the browser [returns that number with the response].
5. “That number is a claim ticket. The client keeps its optimistic row on screen and simply waits for the same transaction id to appear in the stream.”
   The 'txid 123' card becomes a ticket stub held at the optimistic row [a claim ticket]. The dashed row stays on screen [keeps its optimistic row]. An eye icon watches the shape stream: 'waiting for 123' [waits for the same transaction id to appear in the stream].
6. “Moments later the change flows out of the replication log, through Electric, into the shape stream — carrying its transaction id. Ticket matched: the overlay swaps for synced truth.”
   A change leaves the replication log, passes Electric and enters the shape stream [flows out of the replication log, through Electric, into the shape stream]. It carries a small tag, 'txids: 123' [carrying its transaction id]. The tag lines up with the ticket stub [ticket matched] and the dashed row turns solid [the overlay swaps for synced truth].
7. “Why the ceremony? Without the ticket, the optimistic row would be dropped before its synced copy arrived, and the screen would blink. The ticket makes the swap seamless.”
   Two small lists show the same row side by side. Left, 'no ticket': the row vanishes for a moment and a gap blinks, then it returns [the optimistic row would be dropped before its synced copy arrived] and [the screen would blink]. Right, 'with the ticket': the row stays put and just turns solid [the ticket makes the swap seamless].
8. “And here is the payoff: every other browser subscribed to that shape gets the same message. Their live queries update in the same breath. Multiplayer, and you wrote none of it.”
   Three browser tiles, A, B and C, each have a small copy of the shape. The same new row travels from Electric to each [every other browser subscribed to that shape gets the same message]. Their lists each gain the row [their live queries update]. A small label on the stage: 'you wrote none of it' [multiplayer, and you wrote none of it].
9. “And that is the whole machine. Load your data once, into collections. Query them with pipelines that update only what changed. Write into an overlay the interface can trust instantly.”
   Three short bars stack up as a summary on the stage: 'load once: collections' [load your data once], 'query: pipelines' [query them with pipelines], 'write: overlay' [write into an overlay the interface can trust instantly]. Each bar has its small icon: a bulk bar, a delta chip, a dashed row.
10. “Then let sync settle the truth: a refetch in the simple case, a pushed transaction id in the fancy one. If the id never shows, the wait gives up after 15 seconds by default and your handler decides.”
   Two paths run into the synced layer: 'refetch' from the simple setup [a refetch in the simple case] and 'pushed txid' from Electric [a pushed transaction id in the fancy one]. Then the ticket stub is drawn with no matching tag, and a ring around it counts around to '15 s' [If the id never shows, the wait gives up after 15 seconds]. The ring ends in a fork with two arrows: 'roll back' and 'keep the optimistic row' [your handler decides]. Last frame: the whole machine with the ring and the fork.
