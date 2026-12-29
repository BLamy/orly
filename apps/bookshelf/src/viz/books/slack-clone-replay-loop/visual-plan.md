# Looping the Slack Clone with Replay: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Big, calm and mostly empty. One large object per chapter fills most of the frame, with few words, in large type. Dark slate background, pale text, the book red used only for the thing the line is about. Things slide and grow in; nothing blinks. New words are two to four words, a few at most five. A term gets its plain meaning in small type beside it the first time.

- **The room**: one big rounded rectangle on a dark slate background, labelled 'one machine'; everything in a chapter-1 world lives inside it (slate #2b3142 fill, pale outline)
- **Streams emulator**: a rounded box with a horizontal log strip inside it, labelled 'durable streams' (blue #3b82c4)
- **Auth emulator**: a rounded box with a small key icon, labelled 'auth' (teal #2aa198)
- **Chat app**: a rounded box shaped like a chat window with two bubbles, labelled 'chat app' (book red #a01f3c)
- **Ada**: a round avatar with the letter A, always on the left (amber #e0a030)
- **Linus**: a round avatar with the letter L, always on the right (violet #8b6fd0)
- **Recording tape**: a thin horizontal strip with small tick marks that grows left to right, one under each witness (same colour as its witness, with a small red record dot)
- **The film**: a wide strip of two video frames side by side, with a vertical playhead line (pale grey frames, red playhead)

## 1. One Command, One World

The room: one huge rounded rectangle labelled 'one machine' fills the stage. Inside it, line by line, a command chip, two emulators, the chat app and a health check appear. Then its edges open on every side, an outside machine reaches in, and it ends with the room standing, a green 200, and a note that it is seeded alike but not identical byte for byte.

0. “In the last two books, the doctrine: a claim is cheap, a recording is evidence. This book is one full loop actually running, around a real app — a Slack style chat for two users.”
   The empty room fades in, labelled 'one machine'. Two old-book cards on the left, 'a claim is cheap' (struck through, grey) and 'a recording is evidence' (bright), slide in [the doctrine]. Then the room fills with a chat window, Ada's avatar on one side and Linus's on the other [a Slack style chat for two users].
1. “The whole loop hangs off one command. Run it, and a script starts building a world before a single test moves.”
   A single command chip drops into the room's top corner [one command] and then a small script box 'the loop script' unrolls beneath it [a script starts building a world]. The test area on the right stays dark and empty [before a single test moves].
2. “First it raises two emulators from a seed file: a durable streams service to carry the chat, and an auth service to sign users in. Both are local processes on local ports.”
   A small 'seed file' card slides in from the left. From it two boxes rise inside the room [two emulators]: the blue box 'durable streams' with a log strip [carry the chat], and the teal box 'auth' with a key [sign users in]. Each gets a port tag [local ports]: ':4100' on the streams box and ':4101' on the auth box, with a small caption 'base port, +1 per service (example numbers)'.
3. “Then the chat app itself, told where its dependencies live through environment variables. It never learns a real address — every wire points back into this room.”
   The red chat app box rises on the right [the chat app itself]. Two thin wires run from it back to the two emulators, labelled with their setting names [environment variables]; a small note beside them says 'environment variable = a setting handed to a program when it starts'. The wires end inside the room [every wire points back into this room]; no wire leaves the room.
4. “The script refuses to start testing on hope. It polls the health endpoint, round trip after round trip, until the app actually answers.”
   The script box sends a small ping to the app and waits [polls the health endpoint]. Three round trips, one after another [round trip after round trip]: first two come back grey 'not yet', the third comes back green [until the app actually answers]. A small note: 'health check = a page that says the app is up'.
5. “And around all of it, stand-ins. The world is meant to stay local: emulated auth and streaming, not the real services.”
   Two ghost boxes outside the room, dashed and crossed out, labelled 'real auth provider' and 'real streaming service' [not the real services]. The room's outline turns from solid to a dashed fence labelled 'stand-ins' [stand-ins]. A small caption: 'meant to stay local'.
6. “Watch what happens if anything reaches in from outside. The emulators answer on every network interface, so another machine can reach them and change what a run sees.”
   A small packet comes in from a cloud labelled 'the real internet' toward the room [reaches in from outside]. The room's dashed fence now shows open doors along every side [answer on every network interface], each door lit. A second laptop labelled 'another machine on the network' slides in below the room [another machine can reach them], and its packet walks through a door into the streams box, adding a new bubble tagged 'not in the seed' [change what a run sees]. Small note: 'host not given → every interface'.
7. “The health check goes green. The stage is standing, seeded the same way on every start. Not byte for byte: with no signing key given, the auth emulator makes a new signing key on first use.”
   The other laptop slides away. The health badge turns solid green 'GET /api/health → 200' [The health check goes green]. Two stamps appear on the room: 'seeded the same way on every start' [seeded the same way on every start], and beside it, in warm colour, 'not byte for byte' with a small key icon labelled 'new signing key on first use' [the auth emulator makes a new signing key on first use]. Two tiny key cards, 'start A' and 'start B', show two different key shapes.
8. “That matters because of what comes next: two browsers are about to record everything they see. A recording is only evidence if the world it recorded holds still.”
   The room dims slightly. Two small browser windows appear above it with red record dots [two browsers are about to record]. A card slides in under the room: 'the book's argument: a recording is evidence only if the world holds still'. The last frame: the standing room with green 200, the two record dots above, and the argument card.

## 2. Two Witnesses, One Room

Two big browser windows side by side, Ada's on the left and Linus's on the right, with a tall numbered log (the durable stream) standing between them. Under each window a recording tape grows. Messages are appended into numbered slots of the log and appear in the other window. It ends with the windows gone and the two tapes left.

0. “The test file declares two witnesses: Ada and Linus. The Playwright config runs them as two parallel workers, and each worker opens its own recording browser — Replay Chromium.”
   Two big browser windows rise side by side [two witnesses], Ada's with an amber A on the left, Linus's with a violet L on the right. Each carries a header 'Replay Chromium' [Replay Chromium] and a worker tag 'worker 1' and 'worker 2' [two parallel workers], with a small note 'worker = one test process, running at the same time'.
1. “Each browser lands on the chat route, gets bounced to a login form, and signs in against the local auth emulator from chapter one — seeded accounts, seeded password, nothing real.”
   In each window a login form slides in [bounced to a login form]; a small teal 'auth emulator' box sits above the windows and a line runs from each form up to it [signs in against the local auth emulator]. Each form fills in with example-looking dots, then the window switches to an empty chat screen. Beside the forms a caption: 'seeded accounts, nothing real'.
2. “Both sessions join the same room, and between them runs the thing under test: a durable stream. Every message is an append; every reader catches up from its offset.”
   A tall pale column grows between the windows [the same room]: the durable stream, drawn as a log of numbered slots 0, 1, 2, 3 (empty). A small note 'offset = a message's place in the log'. One arrow comes down into the first slot [every message is an append] and one arrow goes out sideways to each window [every reader catches up from its offset].
3. “And underneath each browser, a tape is rolling. Whatever happens on screen also lands on a recording — one per witness.”
   Under each window a thin tape strip slides in and starts to grow, with a red record dot [a tape is rolling]. Labels: 'recording 1' under Ada, 'recording 2' under Linus [one per witness]. Tiny ticks land on the tapes as the windows change [whatever happens on screen also lands on a recording].
4. “The conversation is staggered on purpose. Ada speaks first, and her message crosses the stream into a browser she has never touched.”
   In Ada's window a message bubble appears: 'Good morning Linus' [Ada speaks first]. It slides into slot 0 of the log, then out the other side into Linus's window, where it appears [crosses the stream into a browser she has never touched]; a small caption 'an example conversation'.
5. “Linus answers from the other seat, a little later. Two writers, one log: the stream orders appends by offset, and producer ids catch a retried write.”
   A second bubble, Linus's reply 'I can see it', appears a little later in the violet window [Linus answers from the other seat, a little later] and drops into slot 1 under slot 0 [orders appends by offset]. The log highlights 0 then 1. A small repeated arrow trying to drop the same reply again bounces off, tagged 'producer id + sequence number: retry not appended twice' [producer ids catch a retried write].
6. “Two more lines cross, each landing twice: once in the sender window, once through the stream in the other one. And every landing falls onto both tapes as it happens.”
   Two more bubbles, Ada's and Linus's, drop into slots 2 and 3 [two more lines cross]. Each shows up twice: once in its sender's window, once in the other window [each landing twice]. At each landing a small particle falls from the window onto both tapes [falls onto both tapes as it happens]; both tapes grow in step.
7. “Then comes the point of the test: each session asserts that every message from both sides is visible on its own screen. Ada proves the sync from her seat, Linus from his.”
   Each window gets a check strip, 'all 4 messages visible?' [each session asserts], and it ticks green in Ada's window [Ada proves the sync from her seat] and then in Linus's [Linus from his]. Each window shows its own four bubbles.
8. “When the workers exit, the green checkmarks evaporate — but the two recordings do not. Two independent witnesses saw the same conversation, and both wrote it down.”
   The two windows slide down and fade; the green check marks evaporate [the green checkmarks evaporate]. The two tapes stay, bigger, centred under the log: 'recording 1' and 'recording 2' [the two recordings do not]. A caption: 'two witnesses, one conversation, both written down'. Last frame: the log in the middle, both tapes full.

## 3. The Evidence Must Be New

One big ledger table of recording ids fills the stage. First it holds a few old rows, then the run adds two, then the old ones go grey and only the new ones glow. A gate counter fills to two, then the new rows travel to an upload slot and come back as links in a summary card.

0. “Here is a quiet failure mode: the test passes, you grab a recording, and it turns out to be last week’s. Stale evidence is worse than none, because it convinces you.”
   The big ledger appears with a single row 'last week's recording', stamped 'stale' in warm colour [it turns out to be last week's]. A green check floats above it, 'test passed' [the test passes]. A caption: 'stale evidence convinces you'.
1. “So before anything runs, the script lists every recording already on this machine and remembers their identifiers. This is the before set — the world as it was.”
   The ledger fills with three old rows with made-up ids '9f21…', '4be0…', 'c58a…' [lists every recording already on this machine]. A bracket wraps the three ids and a label 'before set: just the ids' appears [remembers their identifiers], and the label reads 'before set' [the before set].
2. “Then chapter two happens: two witnesses, one conversation. When the workers exit, the ledger has grown.”
   Beside the ledger two small browser windows flash by [chapter two happens]; as they close, two new rows slide into the ledger [the ledger has grown]: 'a7d3…' and '61f9…'. The row count goes from 3 to 5.
3. “The script lists again and holds the after list against the before set. Anything with a remembered identifier is old news. Only the rows with no match count as created.”
   The after list slides over the before set like a stencil [holds the after list against the before set]. The three rows whose ids match go grey with a tag 'old news' [anything with a remembered identifier]; the two with no match glow and get a tag 'created' [only the rows with no match count as created].
4. “And here is the gate: at least two new recordings, or the whole script throws. One witness could be a fluke. Zero means the run proved nothing at all.”
   A gate card rises: 'at least 2 new recordings, or throw' [at least two new recordings, or the whole script throws], with a counter 0 → 2. A red 'throws' branch shows first with the counter at 0 [zero means the run proved nothing] and then at 1 labelled 'one witness' [one witness]. A note 'needs 2: one per witness'.
5. “This run clears it: two fresh recordings, one per seat, both born in the last few seconds.”
   The gate counter reaches 2 and turns green [clears it]. The two glowing rows are lifted out, one tagged 'Ada's seat', the other 'Linus's seat' [one per seat], and both carry a 'new' glow.
6. “Uploading is deliberate, not automatic. The reporter is told not to upload; the script does it itself, one recording at a time, so nothing ships unless the gate already passed.”
   A small reporter box on the left with a switch 'upload: off' [the reporter is told not to upload]. On the right a cloud 'Replay' appears. After the green gate the script sends the first row alone to the cloud, then the second [the script does it itself, one recording at a time]. A lock icon on the cloud stays open only after the gate [nothing ships unless the gate already passed].
7. “Each upload comes back with a shareable address, and everything lands in one summary file: the room, the emulator endpoints, both recording links, and the path to the film.”
   Each uploaded row comes back with a link tag 'link' [a shareable address]. A summary card unrolls to the right of the ledger [one summary file] with four rows: 'the room', 'emulator endpoints', 'recording links ×2', 'path to the film' [the room, the emulator endpoints, both recording links, and the path to the film].
8. “That summary is the run's receipt. Whoever doubts the claim needn't take the author's word: the recordings went to a team, and the links lead to them.”
   The summary card is stamped 'receipt' [the run's receipt]. Two small link chips on it each get a small tag 'uploaded to a team' [the recordings went to a team]. A doubter figure beside it opens a link rather than asking the author [needn't take the author's word]. Last frame: the receipt card with two links and the team tag.

## 4. Proof You Can Watch

A wide film strip: two video frames, Ada's and Linus's, start separate, are welded into one very wide frame, and one red playhead sweeps across both. The recording card sits small beside it to show the two audiences.

0. “The two Replay recordings are the deep evidence — but you cannot glance at one. They are for interrogation, not for watching. So the loop also films itself.”
   A recording card on the left, tagged 'for interrogation' [the deep evidence] [you cannot glance at one], with two labels 'opens in DevTools' and 'analysed with MCP'. A blank film strip rises to the right [the loop also films itself].
1. “The Playwright config turns video on for every worker, at the same twelve eighty by seven twenty frame. Two browsers, two films, shot simultaneously.”
   Two video frames rise side by side, each with a red record dot, each labelled '1280 × 720' [twelve eighty by seven twenty frame]; small tags 'worker 1' and 'worker 2' [two browsers, two films]. A small note below: 'size set on purpose; default is the viewport scaled to fit 800 × 800'.
2. “Watch them side by side and you realize they are two halves of one event. When Ada’s cursor hits send on the left, the message blooms on the right.”
   The two frames play side by side. In the left frame a cursor presses a send button [Ada's cursor hits send on the left]; in the right frame a message bubble blooms [the message blooms on the right]. A thin line joins the two moments: 'two halves of one event'.
3. “So the script hunts down both capture files and hands them to a video welder, with one instruction: scale each to the same height and stack them horizontally.”
   A welder box slides in between the frames, 'ffmpeg' [a video welder], with two lines of instruction on it: 'scale to the same height' and 'hstack: stack side by side' [scale each to the same height and stack them horizontally]. A note 'hstack = side by side'.
4. “The two films slide together into a single wide frame — Ada’s seat on the left, Linus’s on the right, sharing one clock.”
   The two frames slide together into one wide frame [a single wide frame], Ada on the left under an amber A, Linus on the right under a violet L [Ada's seat on the left, Linus's on the right]. A single clock line runs under them [sharing one clock]. Width label: '1280 + 1280 = 2560 wide'.
5. “Now one playhead sweeps both witnesses at once. The stagger, the crossing and the arrival of each message are things you can watch happen on screen.”
   A red playhead sweeps across the wide frame [one playhead sweeps both witnesses]. Three small markers appear on the film as it passes: 'the stagger', 'the crossing', 'the arrival' [the stagger, the crossing and the arrival]. The frame shows only screens, no check marks.
6. “The loop now serves two audiences. The critic gets the recordings — every network hop and render, addressable to the millisecond. The human gets a film to watch.”
   The stage splits in two. On the left the recording card with a small magnifier and the label 'the critic: query it' [the critic gets the recordings]. On the right the wide film with 'the human: watch it' [the human gets a film]. The words stay short, no number.
7. “One is proof you can query. The other is proof you can watch. The earlier loop books ended by asking for exactly these two witnesses — here they are, produced by a single command.”
   The two halves get captions: 'proof you can query' under the recording and 'proof you can watch' under the film [proof you can query] and [proof you can watch]. A single command chip above both feeds them [produced by a single command]. Last frame: the chip, and the two proofs side by side.

## 5. The Loop, Closed

A big ring of six stops, lit one by one around one lap, with the single command at its top. Four artifact cards drop out of it. Then the world half of the ring powers off while the cards stay, and it closes on the full ring with the cards.

0. “Step back, and the whole book is one machine. Six stops, one lap, one command — and it is the same loop the previous two books taught, with a real app in the middle.”
   The ring rises, six numbered stops, the command chip on top [one machine] [Six stops, one lap, one command]. A small dot sits on stop 1 ready to run the lap. A caption: 'the example app in the middle'.
1. “The lap starts by building a world and refusing to move until it answers. Then two recording browsers hold one conversation across a durable stream.”
   The dot runs around the first three stops: 'world up + app', 'health check' with a green 200, 'two witnesses record' with two small windows [refusing to move until it answers] [two recording browsers hold one conversation]. A small durable stream strip sits inside stop 3.
2. “Then the skeptical half: count only recordings that did not exist before, demand two, upload them deliberately, and weld the films into one you can watch.”
   The dot runs on through stops 4, 5 and 6: 'diff: only new counts', a gate showing '2', 'upload the evidence', 'weld the film' [count only recordings that did not exist before] [demand two] [upload them deliberately] [weld the films]. Each stop lights up in turn with the word that names it.
3. “Every lap that passes deposits the same four artifacts: two recordings a critic can interrogate, one film a human can watch, and one receipt that points at all of it.”
   Four cards drop out of the ring into a tray beside it [four artifacts]: two recording cards 'a critic can interrogate', one film card 'a human can watch', one receipt card 'points at all of it'. A label under them: 'a lap that passes'.
4. “And then the world is destroyed on purpose. A finally block stops the app and emulators, pass or throw. A runner killed with SIGKILL never reaches it.”
   A 'finally' bracket appears on the ring's world side [a finally block]; stops 1 and 2 go dark one after the other, 'app stopped', 'emulators stopped' [stops the app and emulators], whether a green path or a red path leads there [pass or throw]. A small red lightning at the edge reads 'SIGKILL can't be caught: finally never runs' [A runner killed with SIGKILL never reaches it].
5. “That is the doctrine in one sentence: the world is disposable, the evidence is not. A green checkmark asks for your trust; this loop hands you two recordings and a film instead.”
   The world side of the ring is dark and faded, labelled 'the world: disposable' [the world is disposable]. The four cards in the tray stay lit, labelled 'the evidence: not part of the teardown' [the evidence is not]. A grey check mark beside 'trust me' crosses out, and the cards stand beside it [a green checkmark asks for your trust; this loop hands you two recordings and a film].
6. “You watched a command build a world, two witnesses share one room, a diff insist the evidence was new, and a welder make it watchable. Run the command again, and the loop closes again.”
   The ring relights completely, the four cards beside it. Under it a four-step recap strip: 'world', 'two witnesses', 'a diff for new', 'a welded film' [a command build a world] [two witnesses share one room] [a diff insist the evidence was new] [a welder make it watchable]. The command chip at the top glows and an arrow goes around the ring once more [Run the command again]. Last frame: the full ring, the four cards, the command chip.
