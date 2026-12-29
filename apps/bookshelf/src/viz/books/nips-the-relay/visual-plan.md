# The Relay: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark, quiet background. One big thing per chapter, filling most of the frame, with the cast small around it. Rose is for the relay and for whatever the relay says; blue for the client; amber only for keys and signatures. Text is large and sparse: a name, a number, a few words. Things move on the spoken word: slide, unfold, collapse, never flicker. No more than three small labels at once, never on top of JSON. Example values always carry a small 'example' tag.

- **The relay**: a tall, plain doorway with a small hanging sign; always rose, always the same shape, whatever it does in the chapter (#fb7185)
- **The client**: a small round dot with a short name tag, always on the left, always talking to a relay along a thin wire (#38bdf8)
- **An event**: a rectangular card with a rounded top edge and a few lines of JSON on it; tags are small chips clipped to its side (#f4f4f5)
- **The keypair**: a small key icon that sits on the client and stamps whatever it signs (#fbbf24)

## 1. The Front Door

One large rose doorway fills the stage. It starts as a bare door with a web address over it. A thin side door opens when the client asks the second way, and a card unfolds from it into the full relay information document, which then splits into its parts: identity block, a row of NIP chips, a row of gates. At the end it shrinks to a hand-painted sign on the door, which is ajar, with several faint other doors far behind it.

0. “A relay is just a websocket address. But before a single event crosses that socket, a careful client knocks on the front door a different way — and asks the relay to introduce itself.”
   A tall rose door stands large in the centre with the address over it [websocket address]. A blue client dot comes up and [knocks on the front door]: a second, narrow door opens in the same frame. A blank card slides out and pins to the door as it says [introduce itself].
1. “The trick is in the eleventh proposal. Take the same address, speak plain web instead of websocket, and send one extra header asking for the relay description format. The relay answers with a document.”
   Beside the same address the prefix flips from wss:// to https:// as the line says [plain web]. A header strip slides under it with the [extra header]. The pinned card then unfolds into a tall sheet as the relay [answers with a document]. A small badge reads NIP-11 on the door at [eleventh proposal].
2. “This is the relay information document. It is the relay describing itself, in one small structured file, before you commit a connection to it.”
   The sheet grows until it fills most of the door, titled as the [relay information document]. Its JSON keys settle in one clear column, fully bright. A plug icon beside it stays unplugged until the line ends, at [before you commit a connection].
3. “The top half is identity: a name, a description, and an administrator public key. You can message that operator, though they needn't answer.”
   The top block of the document lights up one row at a time: the [name], the [description], then the [administrator public key]. The key row grows a small envelope marked DM as the line says [message that operator]. A faint clock beside it stays empty at [answer], to show no reply is promised.
4. “Supported nips is the menu. Each number is one protocol proposal this relay actually implements — and this particular menu happens to be the table of contents of this book.”
   The supported_nips array lifts out of the document and becomes a row of eight chips, the [menu]. Under each chip a tiny label says where this book covers it, so the row reads as the [table of contents of this book]: 11 is chapter 1, 42 is chapter 2, 45 and 50 are chapter 3, 40 and 9 are chapter 4, 65 is chapter 5. Chip 1 is labelled as the base protocol.
5. “The limitation object is the house rules, machine-readable: at most twenty subscriptions per connection, filter limits clamped at five thousand, messages capped at a hundred thirty-one kilobytes — and two booleans saying whether authentication or payment is required.”
   The limitation block lifts out and becomes a row of gates in front of the door, one lighting per spoken limit. A gauge fills to 20 at [twenty subscriptions]. A ceiling bar clamps at 5000 at [five thousand]. A size bar caps at 131 KB at [thirty-one kilobytes]. Then two toggles appear side by side, each with its own name, at [authentication] and [payment], both set to no. Nothing covers the payment toggle.
6. “One honest caveat: every word of this document is self-reported. Nothing forces a relay to tell the truth here. It is a sign on a door, not a contract.”
   The whole document shrinks into a hand-painted sign hung on the door, the [sign on a door]. A stamp reads self-reported across it at [self-reported]. A paper marked contract appears beside the sign and is struck through at [not a contract].
7. “Still — read the sign before you walk in. Everything else in this book is a conversation with this machine, and the document tells you which conversations it can hold.”
   The client's gaze line runs to the sign as the line says [read the sign]. The door swings open a crack and a few small speech bubbles wait behind it for the [conversations]. Far behind the door, several other faint doors appear in the dark with a single question over them. Last frame: one ajar door with its sign beside it, and many faint doors behind.

## 2. Prove It Is You

The connection itself: a long wire from the blue client on the left to the rose relay on the right, with one large gate on it. The gate begins open, closes in front of private rooms, receives a signed proof card that is built up tag by tag and stamped, then opens and stays open. One more inner door behind it stays shut for a key that is not on its list.

0. “Most relays will talk to anyone. But some hold private rooms — direct messages, paid shelves — and for those, the relay needs to know who is on the other end of the socket.”
   A wire runs from the client to the relay with a large open gate in the middle; plain request tokens flow through, since most relays [talk to anyone]. Behind the relay two rooms appear, direct messages and a paid shelf, the [private rooms]. The gate swings shut and a question mark hangs over the client as the line says [who is on the other end].
1. “Ask for someone else's messages and the answer comes back closed, with a prefix a machine can read: auth required. Not an error. An invitation.”
   A request token marked with someone else's key flies to the gate and bounces back as a CLOSED card. A rose strip on it, the prefix, reads auth-required: and glows at [auth required]. A small outstretched hand beside it replaces an error cross at [An invitation].
2. “The relay opens the handshake by sending a challenge: one random string, fresh for this connection. It will never mean anything again.”
   A slip drops off the relay onto the wire as the relay sends a [challenge], a card marked AUTH with a random string on it. The characters shuffle in as the line says [random string]. A tag on the slip reads this connection only at [fresh for this connection], and the slip dims at [never mean anything again].
3. “The client answers with the strangest event in nostr: kind twenty-two thousand two hundred forty-two. It is ephemeral — not meant to be stored, never broadcast. Its only job is to be signed.”
   A large blank event card opens beside the client, the proof. Its kind field is stamped 22242 at [twenty-two thousand]. A tag on the card reads ephemeral at [ephemeral]. Two small stickers follow: not meant to be stored, and a broadcast icon struck through at [never broadcast]. A blank signature slot waits, to be filled as the line says [signed].
4. “Two tags do the work. The relay tag names which relay this proof is for, so it cannot be replayed elsewhere. The challenge tag echoes the random string, so it cannot be prepared in advance.”
   Two tag chips clip onto the event card in turn. The [relay tag] holds wss://relay.example; a line shows it fits only this relay's door, and a second faint relay door shows a red cross at [replayed elsewhere]. The [challenge tag] copies the string off the slip into the card, with a clock marked before that did not exist at [prepared in advance].
5. “And the timestamp must sit within about ten minutes of now — a third fence, this one against replaying yesterday's proof.”
   A created_at row fills in on the card at [timestamp]. A time band about [ten minutes] wide appears around now on a small dial. A third fence rises around the card, after the relay and challenge fences. Yesterday's copy of the card sits outside the band, blocked, as the line says [replaying].
6. “Sign it, send it back inside an auth frame, and the relay checks all three fences plus the signature. From this moment the connection itself is authenticated — every later request inherits it.”
   An amber [sign] stamp lands on the card and fills the signature slot. The card slides [back inside an auth frame] along the wire to the relay. At the gate four lights go green one after another: relay, challenge, time, and signature, which are [three fences plus the signature]. The gate swings open and the whole wire turns solid rose as the connection becomes [authenticated]. Later request tokens pass through freely [every later request].
7. “One more prefix completes the vocabulary: restricted. It means you proved who you are — and this key still is not allowed. Authentication is not authorization.”
   Behind the open gate, the private room's inner door stays shut with a plain label [restricted]. The client's key chip glows, proven, but the door's allowed-list does not hold it, as the line says [this key still is not allowed]. Two labels settle side by side at the end of the line: authentication, who you are, and authorization, what you may do [Authentication is not authorization].
8. “No cookies, no passwords, no session tokens to steal. The same keypair that signs your notes signs your way through the door.”
   Three small things fade off the wire: a cookie, a password field, a session token, as the line says [no cookies], [no passwords]. A single amber key stays at the client end with two lines running from it, one to a signed note at [signs your notes] and one to the proof card at [signs your way]. Last frame: one key, one wire, one open gate.

## 3. Ask Without Downloading

The answer pane: one large window in the middle of the stage showing what the relay sends back. It first floods with 140 dots, then collapses to one small count card, grows a flagged big number, takes a sketch merge, then turns into a ranked, cut-off list, and ends as two small answers side by side where the flood used to be.

0. “Suppose you only want a number. How many reacted to this note? The basic protocol has one answer: subscribe, and let the relay pour every single matching event over the wire.”
   A note card sits at the left with a big question mark: [How many reacted] to it, an example note. The client sends a REQ and the pane takes the stage as the line says [subscribe]. One hundred forty dots [pour] into the pane until it is nearly full.
1. “A hundred forty events downloaded, parsed, and thrown away — to learn the number one hundred forty. The forty-fifth proposal adds a verb for exactly this.”
   A counter ticks across the dots up to [hundred forty] and the whole heap dims, swept away as [thrown away]. Only the number 140 is left. A badge lands on the pane at [forty-fifth proposal] with the new word COUNT.
2. “Count takes the same filters a subscription would. The relay answers with one small object instead of a flood — and the whole downpour collapses into it.”
   The same filter braces from the REQ appear inside a COUNT message as the line says [same filters]. A small card holding the count comes back as the [one small object]. The 140 dots in the pane [collapses] into it and the pane shrinks around the card.
3. “For big numbers, honesty gets a field of its own: approximate, true. A relay counting ninety-three million events may be estimating, and it can say so.”
   The count card grows until a very large number fills the pane: [ninety-three million]. A flag slides in under it, [approximate], showing true. A small tag beside the flag says a relay may add this and it is optional.
4. “Counting across relays has a trick. Relays that support it send a small sketch of who they saw. Sketches merge into a reasonable estimate, without double-counting anyone.”
   Three relay doors line up across the pane: A, B and C. Relays B and C each send a thin strip of 256 cells, the [small sketch]; A has no strip and a tag says its events are counted by the client. The strips slide together and each cell keeps the larger value, a [merge]. Below, the merged result appears next to the plain sum, with the overlap crossed out: [without double-counting].
5. “The fiftieth proposal teaches filters one more word: search. A plain string, matched against event content — and suddenly a relay is a search engine.”
   The filter braces return in the pane and gain [one more word]: a new key search slides in with the string best nostr apps, a [plain string]. Events in the pane whose content matches the string glow, [matched against event content]. A magnifier ring settles over the pane frame as it becomes a [search engine].
6. “Search results break the oldest rule in the protocol: they come back ranked by relevance, not by time — and the limit is applied after scoring, so you get the best matches, not the newest.”
   The pane turns into a ranked list of four rows with scores 0.97, 0.81, 0.64 and 0.22, ordered [ranked by relevance]. A time arrow marked newest first is struck out at [not by time]. A cut line drops below the third row as [the limit is applied after scoring], so the 0.22 row falls outside; the three kept rows are the [best matches].
7. “Extensions ride inside the string as key colon value — language, domain, spam switches. Relays that understand them, apply them. Relays that do not, simply ignore them. Nothing breaks.”
   Extra tokens attach to the search string as the line says [key colon value]: language:en and include:spam, each in its own chip. Two small relays sit under the pane. The first [understand]s them, and its list narrows. The second [ignore]s them: the tokens grey out and its list stays the same, with a check mark showing nothing broke.
8. “One small verb and one filter word, one theme: ask the relay for the answer, not the raw material to compute it yourself.”
   Last frame: the faded 140-dot heap sits behind. In front, the pane holds two small answers side by side. On the left the count card marked as a verb, COUNT, at [One small verb]. On the right the top-ranked result marked as a filter word, search, at [one filter word]. A line under both reads the answer at [the answer].

## 4. Asking to Forget

One large note card, 'flash sale — one hour only', shown with its two copies in two relay frames. It gets an expiration ring that runs out, disappears from one relay but not the other, then a deletion request card lands on it, the note drops from one relay while the request stays, and finally copies appear in places no request can reach.

0. “Relays remember. That is their whole job — and sometimes it is exactly the problem. This chapter is about the two ways to ask a relay to forget, and the one word that makes both honest.”
   A large note card sits in the centre with two relay frames behind it, A and B, each holding a copy: [Relays remember]. Two buttons appear under the card, expire and delete, as the line says [two ways]. Over them hangs one empty slot with a question mark at [one word].
1. “The gentle way is to post with a death date. One tag — expiration, and a unix timestamp. This note carries its own funeral arrangements.”
   A tag chip clips on to the note: the [expiration] tag with the number 1700003600 at [unix timestamp]. A ring around the card starts to count down from one hour, the [death date]. A tiny label calls the arrangement the note's own [funeral arrangements].
2. “Two relays hold copies. Watch the clock run out: the relay that honors expiration drops the event and stops serving it. The word in the spec is should — not must.”
   The camera pulls back so both [Two relays] show their copy of the note. The countdown ring reaches zero at [clock run out]. In relay A the note fades and a tag says not served, the relay [drops the event] and stops serving it. Then the word SHOULD appears large over both relays and MUST is crossed out beside it at [should].
3. “The second relay never implemented the fortieth proposal. It keeps serving the expired note, entirely within the rules. Expiration is a request to the well-behaved.”
   Relay B is tagged no NIP-40 as the line says [never implemented] it. The note stays lit in B and a client request pulls it back out, [keeps serving] the expired note. A small stamp reads within the rules at [entirely within the rules]. The expired countdown ring around the note stays visible as a plain [request].
4. “The direct way is the deletion request — kind five. Its e tags name the events to remove, a k tag names their kind, and the content can say why, in plain words.”
   A second large card slides in over the note: the [deletion request], its kind stamped 5. A line runs from its [e tags] entry to the note's id. A [k tag] chip reads 1, the kind of the note. Then the card's [content] types out a reason in plain words.
5. “A relay that gets it should delete events signed by the same key. Clients must check that too, since relays often can't. You can only unsay what you said.”
   Two note cards sit in relay A, each with a small key swatch. The deletion request's swatch matches the first note, which fades out as the relay should delete [events signed by the same key]; the second note, with a different swatch, is not the relay's call. A client eye icon checks the swatches at [Clients must check]. A dim relay frame beside it says it cannot always check at [relays often can't].
6. “Here's the twist: the relay should delete the note but should keep the deletion request indefinitely. Clients may hold copies already.”
   The note drops out of relay A as the relay should [delete the note]. The kind 5 card stays pinned in relay A, the relay should [keep the deletion request]. A client dot outside the relay holds its own copy of the note at [hold copies]; the relay hands it the kind 5 card and the client may hide its copy.
7. “And the honest ending: the second relay ignores deletion requests too. Nothing in the protocol can reach into every database — or into a screenshot. Deletion is a request, amplified by convention.”
   Relay B still holds the note beside an unheeded kind 5 card, since it [ignores deletion requests]. A ring of other copies appears around the stage: other relays, a client cache, a phone screenshot at [screenshot], with no line from the request reaching them [every database]. The word request settles under the card at [request].
8. “So the protocol tells the truth instead of promising magic: expiration for things meant to fade, deletion requests for regrets — and the knowledge that publishing was the permanent act.”
   Last frame: the note in the centre with a faint scatter of copies behind it. On its left a fading ring labelled expiration, for things meant to fade at [expiration]; on its right the kind 5 card labelled for regrets at [regrets]. A single stamp across the note reads published at [publishing was the permanent act].

## 5. No Center

Alice's relay list, a kind 10002 event with three r tags, is the one large object. It begins as a card in the dark with several unlabelled relay doors behind it. It unfolds into a small network of three doors with Alice's name on each, then routes read arrows and publish arrows around you, trims itself to a short list, and folds back into the three-line card. The last frame zooms out: many doors woven together by cards like this one, with no centre.

0. “One question has haunted every chapter of this book: which relay? Four chapters of verbs, and never a rule for where to point them. The sixty-fifth proposal is that rule — and it fits in three tags.”
   Several unlabelled relay doors stand dim in the dark behind, with a question hanging over them: [which relay]. Alice's event card slides to the centre as the line reaches [sixty-fifth proposal], kind 10002, and the card is exactly [three tags] long.
1. “This is Alice's relay list — kind ten thousand and two. Each r tag is a relay, marked write or read. Write relays are her outbox: where her notes live. Her read relay is her inbox: where she listens.”
   Alice's card fills the stage with three [r tag] lines. The first two, nest.example and reef.example, light up marked [write] with an outbox label: where her notes live. The third, inbox.example, lights up marked [read] with an inbox label: where she listens. A small side note says the marker is optional and a missing one means both.
2. “Unfold the list into the network it describes: two outboxes, one inbox, and Alice's name on all three doors.”
   The tags [unfold] into the network they describe: three doors on the right, nest.example, reef.example and inbox.example, each with Alice's name above it, [Alice's name]. The two write doors are outlined as [two outboxes]; the third as the [one inbox].
3. “Now the routing rules. Rule one: to read Alice, go where she writes. Your client fetches her notes from her write relays — not from some relay you both happen to share.”
   A blue client dot, you, sits in the middle. As the line says [Rule one], arrows run from you to nest.example and reef.example and her notes flow back along them as the client [fetches her notes]. A third relay, one that you and Alice both use, sits to the side, crossed out at [not from some relay].
4. “Rule two: to reach Alice, go where she reads. A reply that mentions her gets delivered to her inbox relay, because that is the door she is actually watching.”
   As the line says [Rule two], you write a reply card with a mention tag naming Alice. The reply flies to inbox.example, her read relay, and lands at [delivered] while her eye icon watches that door at [door she is actually watching].
5. “And when you publish, you fan out: your own write relays get the note, and every mentioned person's read relay gets a copy. The relay list event travels to as many relays as viable, so everyone can find the doors.”
   Your note [fan out]s into copies: some go to your own write relays at [your own write relays], one goes to Alice's read relay at [mentioned person's read relay]. Then your small kind 10002 card copies out to a growing set of relays with a tag reading as many as viable; the line says the [relay list event] travels. The tag is not everywhere, only as many relays as viable.
6. “The spec's one piece of lifestyle advice: keep the list small — two to four relays per category. The point is not redundancy through bulk; it is a short, current answer to the question "where".”
   A long list of ten r tags on the card [keep the list small]: it shrinks to a short one, outbox with two to four relays and inbox with two to four, shown as two slots at [two to four]. A single line appears beneath it as the short, current answer to [where].
7. “Fold the network back into the list: no home server, and no directory everyone must use. Three tags tell clients where to go.”
   The three doors [fold] back into the three-line card. An empty box labelled home server dissolves at [no home server]. A small note appears beside the card: well-known indexers exist but none is required, the line's [directory everyone must use]. The three tags sit alone in the centre.
8. “That is the relay: a dumb pipe with a sign on the door, an auth handshake, a few honest verbs — and smart clients weaving thousands of them into something with no center to seize.”
   Last frame: the camera pulls back. Alice's three-line card shrinks to one small card among many, each card linking a few doors, until many doors are woven into one web: the [dumb pipe] doors with a [sign on the door], a small key for the [auth handshake], and the count and search marks for the [honest verbs]. No door or card is bigger than the others at [no center to seize].
