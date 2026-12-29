# Replay QA: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark navy stage, one large object per chapter, drawn big. Text is huge and short; nothing smaller than a short phrase. Violet means the recording, red the failure, green the proof. Things move one at a time on the spoken word and then stay still long enough to read. Every chapter ends on one clean image.

- **The tape**: A long, thick, rounded horizontal strip made of tightly packed violet ticks, time running left to right. It is a Replay recording, and the same tape object is in every chapter. (#a78bfa)
- **A moment**: A small round dot: grey when nobody has looked, green when it was checked and fine, red when it is the bad one. (#64748b)
- **The 500**: A red rounded chip with the number 500, always sitting on the tape at the payment step. (#f87171)
- **The 200**: A green rounded chip with the number 200, drawn in the same spot as the 500 but on a newer tape. (#4ade80)
- **The finding card**: A tall rounded white-on-dark card with a severity chip at the top, a title, and numbered steps. (#e2e8f0)
- **Acme store**: A small browser window with a plain checkout page. It is the book's own example app, made up for this story. (#38bdf8)

## 1. The Expensive Claim

One huge cloud of 340 dots fills the middle of the stage, one dot for every moment the app can be in (a toy number, said so on screen). It starts scattered and grey. One dot turns red and is pulled out to a 'broken' card; twelve turn green and the rest stay grey; at the end the whole cloud lines up, in order, into one long violet tape with the red dot still on it.

0. “Someone tells you the checkout is broken. Someone else tells you it works. Those are opposite claims — and you should not pay the same price to believe them.”
   Two big cards fade in at the top, facing each other: on the left 'Checkout is broken', on the right 'Checkout works'. [opposite claims] a thin double arrow pulses between them. [not pay the same price] a small price tag drops under each card: 'cheap' under the left, a question mark 'cost?' under the right.
1. “Picture every moment your app can be in. Every page, every click, every request in flight — each one is a dot.”
   A big cloud of grey dots rains into the middle of the stage. [every page] a burst of dots rains in; [every click] another burst; [every request in flight] a third burst. When it settles a small label points at one dot: 'one dot = one moment'.
2. “To believe the checkout is broken, one bad moment is enough. One witness, anywhere in the cloud.”
   The camera drifts through the cloud. [one bad moment] a single dot turns red with a soft ring. [One witness, anywhere] the red dot stays lit while the rest dims.
3. “So a bug report is cheap to accept. You can look at that one moment first, and it may be fine. Believing broken costs little to start.”
   A small window pops open beside the red dot showing the moment itself: a checkout screen with a green tick, 'it is fine'. [cheap to accept] a stamp 'cheap to start believing' lands on the left card.
4. “Now the other sentence. It works is a claim about every moment in this cloud — each one of them has to come out fine.”
   The camera swings right to the 'Checkout works' card. [every moment] the whole cloud outlines itself in a thin ring that pulses once around every dot, and a counter appears under the card: '0 / 340 checked'.
5. “A manual pass turns a few dots green and leaves the rest unexamined. That is why works, fixed, and the run is green are the expensive claims — they need evidence, in bulk.”
   [A manual pass] twelve dots flash and turn green, one after another; the counter reads '12 / 340'. The other 328 stay grey under a faded stamp 'not examined'. [works] [fixed] [the run is green] three chips appear under the card, one on each word; [evidence, in bulk] the chips are all stamped 'needs evidence'.
6. “That gap is what Replay QA exists to close. You hand it your app's address, plus a test login if the app needs one.”
   The cloud shrinks back a little. [address] a single address bar slides in at the bottom with 'https://acme-store.example.com' and a violet 'Replay QA' badge on its left. [a test login] a second, smaller field appears under it: 'a test login, if it needs one'.
7. “It sends an agent to walk that app in a real browser — and every run produces a Replay recording of the entire session.”
   A browser window with a plain checkout page opens above the address bar. [real browser] a small 'real browser' label sits on its frame. [a Replay recording of the entire session] a red record dot lights on the frame and a violet strip begins to grow along the bottom of the window.
8. “The moments stop being hypothetical. They are captured, in order, on a tape you can re-open — including the bad one.”
   The browser fades. [captured, in order] all 340 dots slide down and pack into three tight rows, left to right in time order, becoming one long violet tape across the middle; a time arrow 'start → end' runs under it. [the bad one] the red dot sits near the right end, still red. [re-open] a playhead sweeps from the start and stops on the red dot.
9. “So the promise is not we find bugs. The promise is stricter: nothing gets believed working without a recording behind it.”
   The 'Checkout works' card gets a violet tape badge. [nothing gets believed working] the three chips from before (works, fixed, the run is green) each slide to the tape. [a recording behind it] each chip is stamped 'recording behind it'. The 'broken' card stays small and dim.
10. “The tape is the spine of everything that follows. Next: how one run lays it down.”
   Everything else fades. [the tape] the tape stays alone, large, across the middle with its red tick near the right end. Small text under it: 'next: how one run lays it down'.

## 2. Every Run Is a Recording

The tape, drawn huge across the lower half of the stage, filling from left to right as the agent works inside a small browser window above it. It begins as the same tape the last chapter ended with, now blank and ready; ticks for page changes and network requests drop onto it as they happen; a red 500 lands near the right end; at the end the browser closes and only the full tape remains.

0. “A test run starts with a journey — a named flow described in plain words. This one belongs to the Acme store: browse, add an item to the cart, check out, and pay.”
   The blank tape sits across the bottom, a dark 'REC' lamp at its left end. A journey card appears at the top: its title is typed in, then a one-line description beneath. [browse] a first line appears; [add an item to the cart] a second; [check out] a third; [and pay] a fourth.
1. “The agent opens a real browser against the project’s target URL. Not a model of the app — the app.”
   A browser window slides in above the tape. [real browser] a label 'the real app' on the frame; the address bar reads 'acme-store.example.com'. [Not a model of the app] a faded sketch of a mock-up slides out the side.
2. “And from the very first navigation, a recorder is rolling underneath it. Watch the bottom of the screen.”
   [a recorder is rolling] the 'REC' lamp on the tape lights up red and the left end of the tape starts to glow violet. [bottom of the screen] a bright arrow points at the tape, which is drawn thick and clear.
3. “Every change the page makes goes in the recording, at a cost of about three percent in speed. Replaying re-runs the same execution, so any moment can be looked at again.”
   [every change the page makes] the page's top row of the tape fills with fine ticks. [three percent] a small label gives the price: 'about 3% slower'. [Replaying] the playhead jumps back on the tape and the browser shows that moment again. [any moment] the playhead moves to another point and the browser follows.
4. “Every network request goes on the tape too — what was sent, what came back, and exactly when. Nothing depends on anyone remembering it.”
   A second row of the tape lights up for network. Small request chips fly from the browser onto it, one for each request; [what was sent] a chip shows an arrow out, [what came back] an arrow in, [exactly when] a time stamp on the chip. [Nothing depends on anyone remembering] the chips stay on the tape.
5. “The agent moves through checkout and types in a card number. Every action lands twice: once in the app, once on the tape.”
   In the browser the checkout form is filled in. [types in a card number] a fake card number types itself into a field, with a small label 'made-up card'. [Every action lands twice] each click or key press makes a dot in the browser and a tick on the tape, side by side, with a thin line linking them.
6. “Step four: submit payment. The request goes out, and comes back a five hundred. The page shows no order confirmation. Whether the card was charged is a separate question.”
   A step list at the top shows the journey's steps; the fourth, 'submit payment', lights up. [request goes out] a chip leaves the browser and lands on the network row of the tape. [five hundred] a big red chip '500' lands on the tape near the right end. A small label beside the chip: '500 = the server failed'. [no order confirmation] the browser shows no order confirmation. [Whether the card was charged] a second label under it: 'card charged? the 500 doesn’t say'.
7. “Here is the part that matters: the agent did not have to notice. The failure is on the tape whether anyone was watching or not.”
   A small agent figure turns its back to the screen. [did not have to notice] the 500 chip stays on the tape and glows. [whether anyone was watching or not] a faded eye icon with a slash beside the tape.
8. “The run finishes and files itself: test run one, completed, four minutes — with a recording that names the whole session.”
   A run card slides in beside the tape and its fields fill in one by one: 'run-001', 'completed', '4m00s'. [recording that names the whole session] a thin line joins the card to the tape, labelled 'recording b5f2a3c1…'.
9. “The browser closes, and the container will be retired. The tape is the only witness that survives — and next, the agent sits down to read it.”
   The browser window shrinks and closes. [only witness that survives] the tape glows alone, full length, its ticks packed, the 500 near the right end. [next, the agent sits down to read it] a small agent figure walks up and stands at the tape's left end.

## 3. The Agent Reads the Tape

The same tape from the last chapter, now taken to a table: it is cut into a 12 by 4 grid, twelve 20-second slices by four kinds of events. The playhead sweeps and the cells fill with heat; one network cell blazes; it opens into a request; a pin on the tape and a bug card hang from it.

0. “The run is over. The browser is gone. What remains is the tape — and one question: what actually happened in there?”
   The tape from the last chapter lies across the top, with its red 500 near the right end and 'recording b5f2a3c1…' above it. The stage below is empty. [what actually happened] a big question mark pulses under the tape.
1. “The agent could just tell you what it remembers. But a memory of a run is a summary, and a summary is where the details go to die.”
   A memo card slides in under the tape with two short lines of blurred grey bars: 'the agent's memory'. [a summary] the memo shrinks to a small note. [where the details go to die] bits of the card crumble away and the bars disappear.
2. “So it does something stricter. It puts the tape back in the machine and re-reads the recording, moment by moment.”
   [puts the tape back in the machine] the tape slides into a slot on a box labelled 'Replay'. [re-reads] a playhead starts at the tape's left end and moves along it; a label 'time-travel through the recording' sits above.
3. “Slice the session into moments, and sort what each one contains: changes to the page, network traffic, console output, errors.”
   The tape unrolls into a grid. [Slice the session] twelve vertical cuts appear, labelled 0s, 20s, 40s … 220s. [sort what each one contains] four rows appear with names: 'page changes', 'network', 'console', 'errors'.
4. “As the playhead sweeps, the grid fills with heat — where the app was busy, where it was quiet. Most of it is ordinary.”
   [the playhead sweeps] it moves left to right across the grid and each cell it passes fills with a warm colour, from cool to hot; busy columns glow stronger. [Most of it is ordinary] most cells end up cool and pale. A small legend 'busy' to 'quiet'.
5. “Then, near the end of the tape: one network cell burning hotter than everything around it.”
   The camera pushes in on the right end of the grid. [one network cell] in the 'network' row, the last slice (220s) turns blazing amber and then red, with a pulse around it. The rest stay pale.
6. “The agent asks the recording directly: what was this request, and what came back? A request to the payment endpoint. Status five hundred.”
   [asks the recording] the hot cell unfolds into a panel. [what was this request] the first line types in: 'POST /api/payment'. [what came back] under it a big red 'status 500' with 'headers · body · timing' beside it.
7. “That moment gets a point link — an address into the tape that a human can click, and land on the exact instant it happened.”
   A pin drops from the panel to the tape at 'point @ 3m41s'. [point link] a long address strip grows from the pin: 'a point link = an address to one exact moment'. [a human can click] a cursor clicks it and the playhead on the tape jumps to the pin.
8. “Now, and only now, does it become a bug: critical — checkout fails with a five hundred on payment submission — anchored to that moment on the recording.”
   [only now] a bug card slides down from the pin: a red 'critical' chip, then the title 'Checkout fails with a 500 on payment submission' typed under it. A line joins the card to the pin on the tape, and a small label reads 'bug-001 · run-001 · recording b5f2a3c1…'.
9. “Notice what was never needed: trust in the agent’s recollection. Every fact came off the tape. Next: what a finding carries with it when it leaves the system.”
   The grey memo card from earlier is a faded ghost at the side, crossed out. [Every fact came off the tape] a violet thread runs from each part of the bug card back to the tape. Beside the card a small stamp: 'a judge model checks the evidence supports the conclusion'.

## 4. A Finding Carries Its Proof

The finding card, drawn large in the upper half of the stage, built field by field above the tape: severity, title, four numbered steps each with a screenshot, then the request and its response, then its payload for a webhook, then the duplicate check against the project's other bugs, and last the 'open · critical' stamp with the recording attached.

0. “Believing an app is broken costs little to start. But checking a bug report can cost an afternoon. So a finding has one job: survive the checking.”
   The tape sits at the bottom, with the bug card from the end of the last chapter at the top. [Believing] a short bar grows under 'believe: little'. [checking a bug report] a long bar grows beside it, labelled 'an afternoon'. [one job] the card gets one line: 'survive the checking'.
1. “Not every report is a real bug. If it describes intended behavior, mark it invalid and write that into the design document. Later runs stop reporting it.”
   A second card slides in, labelled 'a report', and is stamped 'invalid'. [intended behavior] a small label 'the app does this on purpose' hangs on it. [mark it invalid] the card slides onto a shelf. [design document] a document opens beside it with the line added: 'the app is meant to do this'. [Later runs stop reporting it] a faded copy of the same report fades out of a later run.
2. “It starts with a severity and a title. Critical: checkout fails with a server error when payment is submitted.”
   The real finding card appears, large, above the tape, with the tape drawn under it. [severity] a red 'critical' chip lands in its top-left corner with a small note 'critical = complete feature failure'. [title] the title types in: 'Checkout fails with a server error when payment is submitted'.
3. “Then the reproduction steps — and each numbered step is anchored to the exact moment on the tape where it happened. The words point at the evidence.”
   [the reproduction steps] four numbered lines slide in, one at a time, each with a small screenshot thumbnail beside it taken from the recording: 1 Open the products page, 2 Add an item to the cart, 3 Open checkout and submit payment, 4 The page shows an error. [The words point at the evidence] a thin violet line runs from each thumbnail down to the tape.
4. “Step three is the heart of it: the payment request goes out, and the server answers with a five hundred.”
   Step 3 grows to fill the card. [the payment request goes out] a chip leaves the line; [answers with a five hundred] a big red '500' chip lands beside it. Text: 'POST /api/payment → 500'.
5. “A skeptic never has to take those words on faith. They open the recording, jump to the anchored moment, and interrogate it themselves — the request, the response, the console at that instant.”
   A person icon labelled 'skeptic' walks up to the card. [open the recording] a button 'open recording b5f2a3c1…' presses and a viewer opens above the tape. [interrogate it] the viewer shows three small panels in a row, one by one: 'the request', 'the response', 'the console at that instant'.
6. “If the project has a webhook, the same finding ships as a payload: title, severity, the reproduction steps, the recording id — and a callback URL for the day someone claims a fix.”
   The card's right edge unfolds a code panel, drawn like a small box of lines. [webhook] a label beside it: 'webhook = a message sent to your URL'. The lines fill in one by one on the spoken words: [title], [severity], [reproduction steps], [recording id], [a callback URL].
7. “One more gate before filing: is this bug already known? Replay QA matches the new report against the project's existing bugs.”
   The card slides to the right toward a column of the project's other bugs, drawn as four small cards with made-up titles ('Product image missing on search', 'Cart badge lags one item', 'Coupon accepts expired codes', 'Login loses email on bad password'). [already known] a magnifier sweeps down the column, comparing each card with the new one.
8. “A duplicate is not filed twice. It is recorded against the existing open, wontfix or invalid bug. A fixed bug that comes back is filed as a new bug. This report is new.”
   Three rules appear under the column. [not filed twice] a ghost copy of a report melts into an existing card with a 'seen again' mark. [open, wontfix or invalid] three small chips 'open', 'wontfix', 'invalid' sit on those old cards. [A fixed bug that comes back] a card with a green 'fixed' chip is left alone, and a new card appears beside it. [This report is new] the checked report lands in the list as its own card.
9. “So it is filed: open, critical, with the recording attached. Not a story about a bug — a claim that arrives holding the evidence a skeptic will ask for.”
   The camera pulls back. The whole finding card sits above the tape with its violet thread. [filed] a stamp lands: 'open'. [open, critical] 'critical' stays in the corner. [with the recording attached] the recording id 'b5f2a3c1…' clips onto the card. [a claim that arrives holding the evidence] a small hand holds the card up to the skeptic.

## 5. Green Must Be Proven

The checkout tape twice: the old tape with its red 500, and a fresh tape laid under it that ends in a green 200. At the end both shrink into one tile of a large map of 128 tiles (an example), most dark and unexplored, some lit, with a violet thread from each lit tile to its tape.

0. “A callback arrives: someone says the checkout bug is fixed. Notice what kind of claim that is. Fixed is the expensive kind — it gets recorded, but it does not get believed yet.”
   The old tape with its red 500 lies across the top, with the finding card hanging from it (open, critical). [someone says the checkout bug is fixed] a speech bubble 'it's fixed' lands on the card. [the expensive kind] a heavy price tag 'expensive claim' hangs on the bubble. [it gets recorded] a stamp 'recorded' lands, and [does not get believed yet] a grey 'not believed yet' appears beside it.
1. “The callback flips the bug’s status to fixed. But a status is a label. Evidence is a recording — and there is no recording of this fix yet.”
   The card's status chip flips from 'open' to 'fixed'. [a label] a small tag 'just a label' hangs on the chip. [Evidence is a recording] under the old tape a dashed empty strip appears, labelled 'recording of the fix: none yet'.
2. “So the platform reruns the checkout journey. A paused project schedules nothing, but this project is active, so the journey is queued to run again. The claim has earned a test, not belief.”
   A small checklist pops up at the right: one line, 'project active?', [this project is active] with a green tick. [the journey is queued] an arrow runs from the card down to the dashed empty strip, labelled 'queued'. [earned a test, not belief] the strip gets a small test-tube icon and a grey 'belief' stamp stays crossed out.
3. “A fresh container spins up and a fresh run begins, with a brand-new Replay recording as its spine — because yesterday’s tape cannot prove today’s claim.”
   The dashed strip becomes a new tape: a red 'REC' lamp lights and the strip begins to fill. The old tape fades to grey and is labelled 'yesterday'. [fresh run] the new tape is labelled 'run-002 · new recording' with an example id 'e91c7a40…'. [cannot prove today's claim] a cross on the old tape.
4. “The agent walks the same journey, step by step: browse, add to cart, check out, pay — and every second of it lands on the new tape.”
   Four stepping stones appear along the new tape: 'browse', 'add to cart', 'check out', 'pay'. [step by step] they light up one after another as the new tape fills behind each one, the playhead moving with them.
5. “And at the moment that used to fail, the new tape shows a two hundred where the five hundred lived, and the journey runs on to its end. That, not the callback, is what green means here.”
   [the moment that used to fail] the two tapes line up so the 'pay' step sits at the same x on both. The old tape shows its red '500'; right under it, [a two hundred] a green '200' lands on the new tape, with a small label '200 = the request succeeded'. [runs on to its end] at the end of the new tape a mark appears: 'journey passed'. [not the callback] a message bubble 'checkout is fixed' is crossed out; [green means] a green seal 'green = this recording' lands under the tape.
6. “If the fresh recording had shown the bug again, Replay QA would reopen it, or file it again as a new bug. It didn't. This fix has a recording behind it.”
   [If the fresh recording had shown the bug again] a ghost red tick flickers at the 'pay' step of the new tape, with an arrow to the card reading 'reopen, or file a new bug'. [It didn't] the ghost fades; the card's chip stays 'fixed'. [a recording behind it] a violet thread joins the card to the new tape.
7. “Pull back. Nothing tests the parts nobody explored. Replay QA runs only the journeys it has found, and an exploration can end blocked.”
   [Pull back] the camera pulls far back. The two tapes shrink into a single tile of a large map of 128 tiles, 16 across and 8 down. Most tiles are dark. [Nothing tests the parts nobody explored] the dark tiles get a small label 'no journey, no tape'. [only the journeys it has found] the lit tiles have violet threads. [can end blocked] one dark tile gets a padlock labelled 'blocked'.
8. “Each exploration can find new pages and journeys. Test runs replay the journeys already known. Coverage grows over time.”
   [Each exploration] a glowing scout dot sweeps over the dark tiles and a few light up one by one, each getting a thin violet thread: 'exploration = the agent roaming the app to find journeys'. [Test runs replay] a pulse runs over the already lit tiles, labelled 'test run = replays known journeys'. [coverage grows over time] a small bar 'covered' grows.
9. “A hot cell means the area was exercised and recorded. The recording may show it working, or a bug, so read the recording before trusting the cell.”
   [a hot cell] two lit tiles glow brighter and grow toward the camera. [exercised and recorded] each opens onto a small tape. One tape ends with a green tick, the other with a red 500. Text between them: 'hot = exercised and recorded', and under it, [read the recording] 'then read the recording'.
10. “That is the whole loop. Broken is cheap to believe, so it gets checked. Works, fixed, green — those are the expensive claims, and every one of them ends the same way here: on tape.”
   The map settles. [Broken is cheap to believe] the left side of the stage shows a short tag 'broken: cheap to start, still checked'. [Works, fixed, green] on the right three chips 'works', 'fixed', 'green' are attached by violet threads to tape ends. [on tape] one big tape runs along the bottom of the stage holding it all.
