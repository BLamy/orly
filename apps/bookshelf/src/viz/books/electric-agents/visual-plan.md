# Electric Agents: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark background, a few large shapes, big plain text (nothing small). Event colors stay fixed in every chapter: run and step slate-blue, text green, tool call amber, inbox sky blue, custom state pink, wake teal. Things move on the beat of the spoken word and stay on screen long enough to read. The tape is always the biggest thing.

- **The stream**: One long, thick red tape running across the stage, with a glowing tip on the right where new events are added. Events are chunky colored blocks on it, in order, each with a short big label. Offsets are small numbers under the blocks. (#d6202b)
- **The runner**: A dark slate machine shaped like a tape player, with a small read head that rides the tape. It is the thing that crashes and gets replaced. (#334155)
- **The model**: A small purple round badge labelled model, sitting on the runner's read head. It is never bigger than the runner. (#7c3aed)
- **Readers**: Phone, teammate and supervisor drawn as three simple outline icons docked under the tape, each with its own little triangle marker at its own position on the tape. (#0ea5e9)
- **Tables**: Pale rounded panels under the tape, each with a bold title and one or two big rows. They are the projections of the tape: they can be wiped and rebuilt. (#f1f5f9)
- **Wake entry**: A teal block on the tape with a small bell mark. It stays pinned on the tape until it is delivered. (#0d9488)

## 1. Turning the Agent Inside Out

One large laptop at the start, with the agent's log hidden inside it. As the chapter goes, the log is pulled out of the laptop and the laptop is turned inside out: the log becomes a huge red tape across the whole stage, with a small model badge on its read head and three readers docked underneath. The last frame is that tape, big, with the words 'The agent is the durable stream'.

0. “You start an agent on your laptop. It runs for ten minutes. Then you close the lid to go to a meeting, and the session stays on this laptop.”
   A big laptop fills the stage with a small timer counting up to [ten minutes] and an agent's session scrolling on its screen. The laptop lid shuts as you [close the lid] and the screen goes dark. The session's last lines stay as a small card locked inside the closed laptop [the session stays on this laptop].
1. “You can't check on it from your phone. You can't share it with a colleague, or point a supervisor agent at it. The state is trapped.”
   Three icons sit around the closed laptop: phone, colleague, supervisor agent. Each gets a big red cross as it is named: [phone], [colleague], [supervisor agent]. Then a padlock closes over the laptop on [trapped].
2. “These feel like separate missing features, but they're one problem. The session log is dumped in a hidden file, or guarded behind an interface. It isn't addressable.”
   The laptop screen opens and a thin strip of log falls out into a dark box labelled 'hidden file' on [hidden file]. A second version shows the log behind a gate on [guarded behind an interface]. Then a blank address tag with a red 'none' hangs on the strip: it [isn't addressable].
3. “A decade ago, Martin Kleppmann pointed at the commit log inside a database and said: that is the database. Indexes, caches, views — all just projections over the log.”
   The laptop slides left and shrinks. A database cylinder takes its place, then its front opens and the thin log tape inside lights up as [Martin Kleppmann] [pointed at the commit log]. Three small panels hang below the tape and are named in order: [indexes], [caches], [views]. They fade slightly to show they can be rebuilt from the tape.
4. “Electric Agents applies the same move to agents. Turn the agent inside out: take the hidden log and expose it, as a durable stream.”
   The big laptop returns at centre. You [turn the agent inside out]: its hidden log is pulled from within and laid on the outside as a bright red tape that stretches across the stage. A label on the tape reads 'durable stream' on [durable stream].
5. “Now the stream is the agent. Messages, model calls, tool calls — every event lands in order on one append-only tape that lives online, outside any process.”
   The tape is now the biggest thing on stage, with a small cloud mark above it to say it lives online. Blocks drop onto it one after another in order as they are named: [Messages] (sky blue), [model calls] (slate-blue), [tool calls] (amber), then more in the same pattern. Small numbers 1, 2, 3, 4 count under the blocks. The tape is labelled 'append-only' on [one append-only tape].
6. “The stream gets its own address. Spawning this coding session returned a stable entity path — something you can talk to, from anywhere.”
   An address tag grows on the tape as the stream gets [its own address]. It reads the example path from the docs. A hand reaches in from the edge of the stage to prompt it: [talk to, from anywhere].
7. “And the model? It's demoted. The model is just the current subscriber doing the thinking. Swap it mid-session, and the agent persists.”
   A big purple model badge starts at the centre of the tape and [demoted]: it shrinks to a small badge riding the read head at the tape's tip, labelled 'thinking'. On [Swap it] the badge changes from 'model A' to 'model B' and the tape does not change at all: it [persists].
8. “Other readers dock alongside it. Your phone, a teammate, a supervisor agent — each one holds its own read position on the same live tape.”
   Three outline icons dock under the tape as they are named: [phone], [teammate], [supervisor agent]. Each has its own triangle marker at a different place on the tape, on [its own read position], while the tape above keeps growing.
9. “One inversion buys the whole feature list: sessions that survive crashes, agents you can observe from anywhere, resume from any point, share, and fork.”
   The tape stays. Five labels light up along it in time with the words: [survive crashes], [observe from anywhere], [resume from any point], [share], and on [fork] a second tape branches off from the middle of the first and carries on alone.
10. “That's the thesis this book unpacks: the agent is the durable stream. Everything else is a projection, or a subscriber.”
   The camera pulls back to one clean image: the big red tape, the small model badge on its read head, three readers docked underneath. On [the agent is the durable stream] the tape glows and big words appear above it. On [projection, or a subscriber] the tables under it are tagged 'projection' and the model and the three readers are tagged 'subscriber'.

## 2. One Stream, Twenty Projections

The agent's stream as one big red tape across the top of the stage. Events land on it in order, then three pale tables appear underneath and are filled by the events, one row at a time. In the end every table is wiped, a replay head sweeps along the tape, and every row comes back.

0. “Chapter one made a promise: everything the agent is lives on one stream. So what actually lands there while an agent works?”
   The red tape draws itself across the stage, empty, with a big question mark above its tip: [what actually lands there].
1. “Watch one run. The runtime appends typed events as the agent operates: a run opens, a step calls the model, and text streams out, delta by delta.”
   On [a run opens] a slate-blue block lands at the start of the tape, labelled 'run'. On [a step calls the model] a second slate-blue block lands, 'step'. Then on [text streams out, delta by delta] a row of small green blocks land one at a time, 'text_delta'.
2. “A tool call joins them, a message arrives in the inbox, and the entity's own custom state rides along — ordinary events on the very same tape.”
   An amber block lands on [a tool call], a sky-blue block on [a message arrives in the inbox], and a pink block on [custom state], all on the same tape, in between the green ones.
3. “But a raw log isn't ergonomic. You don't want to scan events — you want tables. The runs. The messages. The tool calls. Typed, current, queryable.”
   The tape is now dense with mixed blocks. A magnifying glass sweeps along it and gives up at [scan events]. Then three pale tables slide in under the tape on [tables]: [The runs], [The messages], [The tool calls]. Each is empty. A tag on them reads 'typed, current, queryable'.
4. “That is Stream DB. It projects collections over the stream: every event carries a type and a key, and those two fields route it to a collection, and to a row.”
   A comb-like bar called 'Stream DB' sits between the tape and the tables. Each event on the tape shows two tiny tags: its [type] and its [key]. A line runs from the block's type to the right table, and from its key to a row inside it. A real example event is shown big: type tool_call, key tc_01.
5. “Follow one tool call through. The model starts a web search — the first event inserts a row, with status started.”
   The camera moves in on the tool-calls table. On [starts a web search] the amber block on the tape flies down and a new row appears: key tc_01, tool web_search, and a big amber status pill reading 'started' on [status started].
6. “Arguments finish streaming, execution begins, the result returns. Three more events with the same key — so they land on the same row, flipping its status each time.”
   Three more amber blocks land on the tape one after another and each flies to the same row without adding a new one. The status pill flips in place on each: [Arguments finish] shows 'args_complete', [execution begins] shows 'executing', [the result returns] shows 'completed' in green. The row count stays at one.
7. “That is the trick everywhere: a lifecycle on the stream becomes a row that updates in place. The log stays append-only; the table stays current.”
   The camera pulls back to show both sides together. Over the tape a counter reads '4 events' and over the tool-calls table a counter reads '1 row'. On [append-only] the tape's blocks all stay in place; on [current] the table row glows.
8. “Messages and state work identically. An inbox event becomes a message row. Your own collections, declared on the entity definition, become state rows.”
   The sky-blue [inbox event] drops from the tape into the messages table as one new row. Then the pink state block drops into a fourth small table on [Your own collections], titled 'notes', and becomes a row there.
9. “Twenty built-in collections come free with every entity: runs, steps, texts, tool calls, errors, wakes, signals, child status, and more.”
   The tables are replaced by a full grid of twenty names that fill in one by one as [Twenty] counts up in a big counter '20'. The ones named aloud glow: [runs], [steps], [texts], [tool calls], [errors], [wakes], [signals], [child status]. The last twelve are dimmer under '+ 12 more'.
10. “Stack the layers: the durable stream at the base, typed collections over it, and live queries on top, feeding interfaces and agent context. Each layer is a view of the one below.”
   The grid folds into three wide slabs stacked like floors. The red tape is the base, [the durable stream at the base]; on top of it, [typed collections]; on top of that, [live queries]. Two arrows leave the top slab, to a box 'interfaces' and a box 'agent context'. A bracket beside the stack reads 'each layer is a view of the one below'.
11. “And none of those tables hold the truth. Wipe them all, replay the stream, and every row comes back. Hold that thought — chapter four cashes it in.”
   The stack opens back out to the tape and the three tables. On [Wipe them all] every table goes blank at once. On [replay the stream] a bright head sweeps along the tape from left to right. On [every row comes back] the rows return one by one as the head passes: the run, the message, the tc_01 row ending at 'completed'. The last frame shows the tape and the three restored tables with the words below.

## 3. Asleep Between Wakes

One large dark ring is the agent, with its red tape laid underneath it. The ring is dark and idle at the start and only lights when a wake arrives; it goes dark again at the end. The tape underneath keeps every wake entry and the saved position.

0. “Here is the strangest thing about an Electric agent. Between actions, no process runs for it. No loop spinning, no memory held. Just its stream, at rest.”
   A big dark ring sits above the red tape. Three labels fly in and each is struck through with a red line: [no process runs], [No loop spinning], [no memory held]. On [its stream, at rest] the tape underneath glows softly and the ring stays dark.
1. “So how does it ever act? Wakes. A wake is one invocation of the entity handler, triggered by something outside it.”
   A bolt of light comes in from outside the stage on [Wakes] and the ring lights up for a moment. A big label appears next to it: 'wake = one handler call'. It comes from [something outside it], so the bolt starts outside the ring.
2. “Seven things can produce one: a message, a child finishing, an observed entity changing, shared state changing, a schedule firing, a webhook, or a Postgres row arriving through sync.”
   Seven big, high-contrast labels appear in a ring around the dark entity, one at a time as they are named: [a message], [a child finishing], [an observed entity changing], [shared state changing], [a schedule firing], [a webhook], [a Postgres row arriving through sync]. A counter '7' sits in the corner.
3. “Follow one message in. Before any of your code runs, the runtime persists a wake entry to the entity stream. That write is the durability guarantee.”
   One sky-blue message packet flies in [Follow one message in]. Before it reaches the ring, a teal wake entry block lands on the tape on [persists a wake entry]. Only then does the ring light up. The label 'written first' hangs on the teal block, and 'durability guarantee' appears on [the durability guarantee].
4. “A wake that was written will eventually be delivered — through restarts, network blips, and crashes. The doorbell note is pinned to the door, not shouted down a hallway.”
   The teal wake entry stays pinned on the tape and glows. Three icons pass over it and cannot move it: [restarts], [network blips], [crashes]. On [pinned to the door] a pin appears on the block. At the end the entry flies into the ring on [delivered].
5. “Then the handler runs. It receives a wake event describing exactly what happened: the source stream, the type, the range of new offsets, and how many events arrived.”
   The ring lights up on [the handler runs]. A card unfolds from it with four fields, filling in as named: [the source stream], [the type], [the range of new offsets], [how many events arrived]. The card is titled 'WakeEvent'.
6. “The handler is called fresh every time. It carries nothing over from the last run — whatever it needs, it reads back from the stream collections.”
   The handler on the ring is drawn as an empty box with empty hands on [called fresh every time]; a faded copy of last time's handler dissolves beside it, [carries nothing over]. An arrow then runs from the tape up into the box on [reads back from the stream collections] and the box fills with rows.
7. “While it slept, three more messages arrived. They don't spawn three handlers. The runtime coalesces them into a single wake covering a contiguous range of offsets.”
   The ring goes dark again. Three sky-blue packets arrive in a row at the tape: [three more messages]. Three handlers do not appear. On [coalesces] the three packets merge into one teal wake entry that carries a bracket over a stretch of the tape, [a contiguous range of offsets]. The card shows 3 events.
8. “Delivery is at least once, so the same wake can arrive twice. Handlers stay safe by writing idempotently: key each write by something stable, and let the primary key dedup.”
   The wake card appears twice on [the same wake can arrive twice]. The handler writes a row keyed 'reply-1' on [key each write by something stable]; the second delivery writes the same key and lands on the same row, so only one row exists on [primary key dedup].
9. “When the work is done, the handler calls sleep. The acknowledged offset is persisted, and the entity goes dark again.”
   The handler box dims on [calls sleep]. A bookmark flag drops onto the tape at the end of the range just handled, on [the acknowledged offset is persisted], labelled 'ack 16' (example). The ring goes dark on [goes dark again].
10. “That is the execution model: no idle cost, no held resources — an agent that can sleep for a month and pick up mid-conversation like nothing happened.”
   The last frame is the dark ring above the tape, with the bookmark flag on it. On [no idle cost] a small tag on the ring reads 'no process, no memory held'. On [sleep for a month] a calendar page flips to 'a month later' and a new message lands. The ring lights up and starts exactly at the bookmark on [pick up mid-conversation].

## 4. The Crash That Didn't Matter

The red tape runs across the whole stage and the runner rides on it like a tape player. The runner crashes and is gone, the tape does not change, a new runner boots and re-reads the tape from its saved position, and a phone docks at the same tape. The last frame is the big tape with the harness drawn outside it.

0. “An agent is ten minutes into a job. The model is streaming, a web search is mid-flight — and the process running all of it is about to die.”
   The big tape runs across the stage with the slate runner on its tip. Green text blocks stream onto the tape and an amber 'web_search' tool call is drawn mid-flight beside the runner. A timer shows [ten minutes in]. On [about to die] the runner starts to flicker red.
1. “In a classic harness, the context lived in process memory and the transcript in a file on the laptop. Kill the process, and the run stops. The saved transcript can be resumed where that file lives.”
   The runner is split open: inside it a box 'context' sits in its memory, and next to it a laptop holds a file 'transcript'. On [Kill the process] the runner shatters, the context box disappears and the run stops, while the transcript file on the laptop stays, tagged 'resume it where it lives'.
2. “Here, the process was never the agent. The runner is a tape player: it reads the stream, does the thinking, and appends what happens.”
   The runner is reset and the camera pulls out so that the tape is the large central object. On [the process was never the agent] the runner shrinks to a small tape player. Three short arrows flow around it in order: [reads the stream], [does the thinking], [appends what happens].
3. “Every event it appends sits at an offset — opaque, monotonic, forever. And each reader tracks its own position. The server keeps no per-client session state at all.”
   Numbers appear under each block on the tape as [Every event it appends sits at an offset], ascending, shown in the real format. The word [monotonic] is shown by a rising arrow. The runner and a phone each have their own triangle at a different place on [each reader tracks its own position]. A small server box above the tape holds nothing: 'no per-client state'.
4. “Now the crash. The runner dies mid tool call. No goodbye, no cleanup, no flush.”
   The tool call is shown at 'executing' on the tape. On [dies mid tool call] the runner shatters into shards. Three small labels appear and each is struck out: [No goodbye], [no cleanup], [no flush].
5. “Look at what survived: the whole stream. It was never in the process. The tape doesn't care what happened to the tape player.”
   The shards fade away and the tape is not touched. On [what survived] the whole tape glows, every block still in place, including the amber tool call at 'executing'. A label under it reads 'the stream: intact'.
6. “A new runner boots. Different machine, different region — it makes no difference. It asks the stream one question: give me everything after the offset I last processed.”
   A new slate runner boots on the far side of the stage and a label tags it 'another machine, another region' on [Different machine, different region]. A speech bubble opens from it, [give me everything after the offset I last processed], with a small flag on the tape at its saved offset marked 'X'.
7. “The events replay, and the projections rebuild: the runs, the messages, the half-finished tool call — status executing — exactly where things stood.”
   A bright read head sweeps along the tape from the start and the pale tables below fill as it goes: [The events replay], [the projections rebuild]. Three rows come back: the run (started), a message, and the tool call tc_01 with its amber pill reading 'executing' on [status executing]. The pill is not green.
8. “Replaying the projection is how recovery works. The log is re-read, and a pending wake is delivered again, so writes must be safe to repeat.”
   On [Replaying the projection] the read head sweeps the tape once more and the tables rebuild. On [a pending wake is delivered again] the teal wake entry on the tape pulses and a copy of it flies into the new runner. On [writes must be safe to repeat] a row keyed tc_01 is written twice and still there is only one row.
9. “The read head reaches the tip of the log. The wake that was pending is delivered, not lost.”
   The read head reaches the glowing tip on [reaches the tip] and the new runner's triangle sits at the end of the tape, level with the newest block. On [The wake that was pending is delivered] the teal wake entry lands in the runner and its pin turns green. The tool-call row stays as it was rebuilt, 'executing'; nothing new is claimed about it.
10. “And because resuming is just reading from an offset, your phone can do it too. The session follows you — not the machine.”
   A phone icon docks under the tape on [your phone can do it too] with its own triangle at its last saved offset and a thin line to the tip on [reading from an offset]. A label shows the tape staying put while the reader changes: [The session follows you], with a laptop on one side and the phone on the other, and the tape between them unchanged.
11. “That is the bet the whole platform makes: keep the log outside the harness, and nothing in the harness needs to survive a crash.”
   The last frame: a big red tape across the middle with a small box labelled 'harness' beside it, outside the tape. A crossed-out old harness fades on one side and a new one docks on the other on [nothing in the harness needs to survive a crash]. Large words sit above.
