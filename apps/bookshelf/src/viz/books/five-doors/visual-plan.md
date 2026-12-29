# Five Doors: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark calm stage, one big object per chapter filling most of the frame, text large enough to read on a phone and never more than a few words at a time. Each environment keeps its own color in every chapter, so production green is never confused with preview violet. Everything is drawn from an example online shop with made-up names, and the picture says so. The same example journey (buy a product as a guest) and the same example checkout bug come back in every chapter. Things move when the voice says the word; nothing sits still for long.

- **QA browser**: a white dot with a teal ring and a small cursor arrow; it moves, clicks and replays (teal #1fb5b5)
- **Journey**: a thick white path through round numbered step dots on the app map (1, 2, 3...); a step shows a tick when it passes and a red cross when it fails (white)
- **Recording strip**: a long thin strip with small ticks and a play button, always attached under whatever it is evidence for (slate blue #6f86b3)
- **Bug card**: a red-edged card with a title, a severity chip and a recording strip underneath (red #d64545)
- **Production**: a rounded environment card with a PRODUCTION tag (green #3a8b3a)
- **Staging**: a rounded environment card with a STAGING tag (amber #d99a1e)
- **Preview**: a rounded environment card with a PREVIEW tag (violet #8a63d2)
- **CI job**: a box with a CI JOB tag that holds the app inside it (blue #2f7fd6)
- **Local**: a rounded environment card with a LOCAL tag, drawn as a laptop when it is a machine (magenta #d6458a)

## 1. Start With Production

A big map of an example online shop's pages (/, /catalog, /product/:id, /cart, /checkout, /account, /orders, /help) fills the stage under a green PRODUCTION tag. The QA browser explores it and pages light up; the purchase path becomes a journey; a failing step makes a bug card with its recording; two dials and a design document gather beside it; it ends as the same map with the journey, the bug and a four-stop loop around it.

0. “A Replay QA project for a deployed app starts the same way: point it at the app your users already touch, production, and let a browser go look.”
   The map appears faint, with a URL bar above it. The bar types [the app your users already touch], then a green PRODUCTION tag stamps onto the map as the voice says [production]. At [let a browser go look] the teal QA browser dot drops onto the home page and starts blinking, ready.
1. “An exploration is an agent driving your app in a real browser, discovering what it can do the way a new user would.”
   The QA browser [driving your app] moves from page to page along the edges, clicking; each page it visits lights up and stays lit. As [discovering what it can do] is said, two or three pages the old route skipped (/help, /orders) light up too. [the way a new user would] a small label sits beside the dot.
2. “Each path worth protecting becomes a journey. An agent follows its description until QA has run it and recorded the steps; later runs are faster.”
   A card [Each path worth protecting becomes a journey] pulls the purchase path (/, /catalog, /product/:id, /cart, /checkout) out of the lit pages as a thick white line with five numbered dots, named Buy a product. Beside it a note card reads the plain description. As [An agent follows its description] the browser dot walks the path reading the note. At [until QA has run it and recorded the steps] the five dots fill solid one by one, like steps being written down. At [later runs are faster] a small tag appears: faster, more repeatable.
3. “A test run replays those journeys against production or any other version of the app, and watches every step for anything that breaks.”
   The QA browser [replays those journeys] along the white path again; each step it clears gets a green tick, one tick per beat, steps 1 to 4. A label [against production] sits on the green tag. As [watches every step] is said, a thin scan line sweeps along the path ahead of the dot.
4. “When a step fails, QA checks the recording. A confirmed failure becomes a bug with the recording, unless it is a duplicate, so believing it costs a look, not a debate.”
   Step 5 at /checkout [fails]: a red cross, the dot stops. A recording strip unrolls under the map and a small magnifier slides along it as [QA checks the recording] is said. Then a red bug card rises from the strip, [a confirmed failure becomes a bug with the recording], with the strip still attached beneath it. At [costs a look, not a debate] the strip's play button pulses once.
5. “Two dials keep the loop honest: a budget of credits the project may spend, and a bug limit that stops QA from burying you.”
   The map slides left; two dials rise on the right. A gauge fills as [a budget of credits the project may spend] is said, with a label naming it. A counter of small red bug pips fills as [a bug limit] is said, then stops at its mark at [stops QA from burying you] and a pile of extra bug cards bounces off it.
6. “A design document tells QA what the app is supposed to do, so a judgment about whether some behavior is a bug has something to check against.”
   A document card slides in between the dials and the bug card. At [A design document] it is titled; at [what the app is supposed to do] two example sentences write in. At [has something to check against] a line connects the bug card to a sentence in the document with a checkmark.
7. “Your first environment is just production, run once or once a week. That is a fine place to start.”
   The dials and document shrink to the corner. Under the map a thin week strip, Monday to Sunday, appears with one green tick on it at [once a week]. [a fine place to start] the tag PRODUCTION glows.
8. “One environment, one loop: explore, record journeys, run them again, and file bugs with evidence.”
   The map returns to full size with the journey and the bug on it. A four-stop loop draws around it as each stop is spoken: [explore] (lit pages), [record journeys] (white path), [run them again] (ticks), [file bugs with evidence] (bug card and strip). The dot goes round the loop once. Last frame: map, white path, bug with recording, four stops named around it, PRODUCTION tag.

## 2. Add Staging, Test Every Night

One big week ring, Monday to Sunday, seen from above. It opens with production's single weekly tick from last chapter, gains a staging card and its cron line, grows five 9 pm ticks Monday to Friday, zooms into one evening to show the sweep hand and the queue, and ends as the full week with the longest waits drawn as arcs: a week for production, three days for staging.

0. “Once production has a baseline, the next question is what breaks before a release. So you add a staging environment.”
   The week strip from last chapter bends into a ring of seven day-sectors, Mon to Sun, with the single green production tick still on it and the green PRODUCTION card beside the ring. At [what breaks before a release] a question mark pulses at the gap before a release flag on the ring. At [add a staging environment] an amber STAGING card slides in next to the production card.
1. “An environment is a name, a kind, a target address, and a trigger. Staging inherits the project settings unless you override them.”
   The staging card opens four fields one by one as the voice names them: [a name] staging, [a kind] staging, [a target address] staging.shop.example.com, [a trigger] empty for now. Dotted lines from a small PROJECT SETTINGS card fill the blank fields at [inherits the project settings]; one field gets a pencil at [unless you override them].
2. “You can layer environment variables over the project saved logins by name, so staging signs in with staging credentials.”
   Two rows slide out under the card, sharing one name: LOGIN_EMAIL. The project's saved login qa@example.com sits on the left; at [layer environment variables over] the staging value stg-qa@example.com drops over it from above and covers it, matched by the name at [by name]. At [staging credentials] the staging card shows the staging address as the login in use.
3. “Set the trigger to a schedule. Nightly on weekdays becomes one cron line: nine in the evening, Monday through Friday, in your timezone.”
   On the staging card the trigger field flips to [a schedule]. A cron line types out in big monospace: 0 21 * * 1-5, with callouts. At [nine in the evening] the 21 lights and a 9 pm mark lights on the ring's Monday sector; at [Monday through Friday] five amber ticks light on Mon to Fri at 9 pm, nothing on Sat or Sun. At [in your timezone] a small label appears on the ring.
4. “A sweep wakes every fifteen minutes and asks each environment whether its cron is due.”
   The camera zooms into Monday evening. A clock jumps a quarter of an hour at a time: 8:30, 8:45, 9:00. At [A sweep wakes] the clock wakes with a small flash; at [every fifteen minutes] the jumps are labelled; at [asks each environment whether its cron is due] it asks the production card and the staging card in turn: production shows a dash, staging shows not yet at 8:45 and due at 9:00.
5. “When staging comes due, every approved journey that is not excluded for it is queued, and the nightly run starts.”
   At [When staging comes due] the staging card pulses amber. A queue lane opens beside the arc. At [every approved journey that is not excluded for it is queued] four journey cards slide into the lane one by one: Guest checkout, Sign in and view orders, Apply coupon, Search and filter. A fifth card, Live payment capture, stays outside the lane, dimmed. At [the nightly run starts] the QA browser dot starts down the first card.
6. “Excluding a journey for one environment keeps a production only flow, like a live payment, from failing every weekday night against staging.”
   The dimmed Live payment capture card gets a tag at [Excluding a journey for one environment]: excluded for staging; on the production card side it stays bright. At [from failing every weekday night against staging] ghost red crosses fall onto the five 9 pm ticks Mon to Fri and are wiped away by the exclusion.
7. “Be careful on production: QA submits forms and triggers whatever the app does. Use a test tenant where you can, and say what to leave alone.”
   The camera returns to the production card. The QA browser dot clicks a Place order button and a small receipt and a card icon pop out of it, with a red question over them: real people, real money. At [Use a test tenant where you can] a second copy of the shop, labelled TEST TENANT, appears and the dot moves there, and the same click does nothing real. At [say what to leave alone] an instructions card appears with one line: Leave alone: live payments.
8. “Production weekly, staging on weekday nights: the wait for a test drops from up to a week to up to three days.”
   The camera pulls back to the whole week ring. At [Production weekly] one long green arc from the production tick all the way round, labelled up to a week. At [staging on weekday nights] the five amber ticks light and the longest amber gap, Friday 9 pm to Monday 9 pm, is drawn as a short arc. At [up to three days] the sum is written on it. The green arc shrinks beside it as the voice says [from up to a week]. Last frame: the ring with both arcs and both sums.

## 3. Let Github Open the Door

One big pull request page for an example change, PR #128. It starts with the week ring from chapter 2 shrinking into the corner. Then a commit arrives, a check row spins, a gate parks the version until a preview address arrives, journeys run on the preview, one comment fills in, the check ends in a color, and the bug card gets a PR tag and fans out to trackers.

0. “Nightly is good, but a bug found at night is already merged. The next step is testing each change before it lands.”
   The week ring from chapter 2 opens the chapter exactly as it ended, with its amber Friday-to-Monday arc. At [a bug found at night is already merged] a MERGED chip lands on a commit on a lane that continues to a main branch, and the 9 pm tick finds a red bug after it. At [testing each change before it lands] the ring shrinks to the corner and a large pull request page rises, titled PR #128, with a test slot in front of the merge button.
1. “Install the Replay QA Github App, and point pull request testing at Github events.”
   On the right a card for the Replay QA GitHub App slides onto a repository card at [Install the Replay QA Github App]. At [point pull request testing at Github events] a switch labelled Pull request testing flips to Listen to GitHub events.
2. “When a pull request opens, QA records a version for that commit and posts a check that says it is waiting for a deployment.”
   At [When a pull request opens] the PR page fills in and a commit dot a1b2c3 drops onto it. At [QA records a version for that commit] a small tag, version, clips onto the dot. At [posts a check] a check row appears at the bottom of the PR page: Replay QA, with a spinner, and the words waiting for a deployment.
3. “The version parks until Github reports a preview deployment, from Vercel, Netlify, or your own workflow.”
   The version tag slides to a gate and parks there with a small padlock at [The version parks]. Three senders at the left of the gate flash in turn at [Vercel, Netlify, or your own workflow], each named, and send a deployment notice toward a Github box at [until Github reports a preview deployment].
4. “That deployment carries the preview address, and QA runs your journeys against it as a preview environment.”
   The deployment notice opens at [That deployment carries the preview address] to show a made-up address, pr-128.preview.example.com. The gate swings open and the version rolls through. A violet PREVIEW card forms at [as a preview environment] and the white journey path from chapter 1 draws over it with the QA dot running it, ticks appearing.
5. “One comment updates as results arrive. The check is red if bugs are found, neutral if not; with require approval on, a clean run is green.”
   A comment box opens on the PR page at [One comment updates as results arrive] and its rows fill in one by one, edited in place. Beside it the check badge turns red at [The check is red if bugs are found], with a small bug icon beside it. A second copy of the badge with no bug is grey at [neutral if not], and under it the switch 'Require approval: off'. At [with require approval on] the switch flips on and in the same moment the grey badge turns green: clean run: green. The red one stays red.
6. “Bugs found this way are tagged with the pull request number, and with issue filing on they land in Github, Linear, or Jira.”
   The red bug card from chapter 1 rises beside the PR page. At [tagged with the pull request number] a chip PR #128 stamps onto it. At [with issue filing on] a switch Issue filing flips on, and the bug card sends a copy out to one of three named boxes, [Github, Linear, or Jira].
7. “Now the loop closes per pull request, before anything reaches staging.”
   Back to the lane: commit, then the test on the preview, then the merge button, with staging dimmed after it. A ring labelled per pull request draws inside the staging ring from the corner at [closes per pull request]. Last frame: the PR page with the test in front of the merge, the check, and the staging ring behind it.

## 4. Bring CI Into the Tunnel

A big CI runner box holding the example app, with a tunnel pipe leading out to the QA browsers. It starts with the PR page having no public address, gains the proxy command and its gate, shows the tunnel and the preview run card, cuts the pipe when the command stops, and ends with results posted back to the PR while the app stays inside the runner.

0. “Some apps never get a public preview. They boot inside the CI job, and only that runner can reach them.”
   The PR page from chapter 3 opens with its preview address slot reading none and crossed out at [Some apps never get a public preview]. A blue CI JOB box rises from below at [They boot inside the CI job] with the example app inside it, localhost:3000. At [only that runner can reach them] a wall shows around the box and the QA browser dots outside it bump against it.
1. “So the runner brings the app to QA instead. It runs the Replay QA command line proxy, with a connection purpose of CI.”
   At [the runner brings the app to QA] an arrow leaves the box toward the browsers. A terminal opens in the runner and types the command: replayqa proxy --ci. At [with a connection purpose of CI] the flag --ci glows and a label reads this connection belongs to a CI workflow.
2. “The command uses your login, installs the tunnel client, and starts a local forward proxy that only allows the hosts you list.”
   A key icon flies into the terminal at [uses your login]; a small box labelled tunnel client unpacks in the runner at [installs the tunnel client]. At [a local forward proxy] a gate box appears on the runner wall with a one-line meaning: a gate for requests going out. Its allowlist writes in as a single list: the app's own host, localhost:3000, then api.internal.example and auth.internal.example, which are the ones typed after --allow, and anything else bounces off at [only allows the hosts you list].
3. “On the other side, Replay QA provisions a tunnel server for this connection, and its test browsers route through it into your runner.”
   A long pipe draws out of the gate at [On the other side], labelled authenticated tunnel, to a tunnel server box that pops up at [Replay QA provisions a tunnel server for this connection]. Three teal QA browser dots on the far side join it at [its test browsers route through it], and a request packet travels browser, server, pipe, gate, app.
4. “A CI connection creates a preview environment triggered by the Github action, and keeps the pull request on the run for provenance.”
   A violet PREVIEW card drops at [creates a preview environment], and a line on it reads trigger: GitHub Actions at [triggered by the Github action]. At [keeps the pull request on the run for provenance] a run card forms below it with source GitHub Actions and a PR #128 chip; a note beside the chip reads provenance = which pull request this run is for.
5. “Leave the command running for the whole test. Stopping it disconnects the browsers from your app.”
   The terminal blinks a steady green connected pulse at [Leave the command running]. At [Stopping it] the terminal closes, the pipe cuts in the middle, and the three browser dots show a red broken-link mark and the label app lost at [disconnects the browsers from your app].
6. “When the run finishes, the results post back like any other preview run, even though the app never left the runner.”
   The pipe heals and the run finishes. At [the results post back like any other preview run] a comment and a check slide from the run card back onto the PR page. The app stays inside the runner at [the app never left the runner], with a small lock on the box.
7. “Per pull request became per CI job, with no public deployment required.”
   The camera pulls back. A ring labelled [per CI job] draws inside the pull request ring. Last frame: the runner with the app inside, the tunnel out to the browsers, and the check on the PR page, with the text [no public deployment required].

## 5. The Tightest Loop: Your Laptop

A big laptop holding the example app, tunneled to QA. It starts with deployment crossed out and a paused project, connects, takes over the journeys from production, shows a fix and a passing rerun, and ends as five concentric rings, one per environment, drawn tighter each time, then five doors into the same app.

0. “The shortest loop skips deployment entirely: test the fix while it is still on your laptop.”
   A deployment pipeline from the last chapters shows at the top and a cross wipes it out at [skips deployment entirely]. A large laptop rises with the example app on its screen and the red checkout bug card beside it at [the fix while it is still on your laptop].
1. “A project onboarded for a local app starts paused, awaiting its first connection.”
   A project card for the local app appears at [A project onboarded for a local app] with a grey PAUSED tag at [starts paused]. A line beside it reads waiting for the first connection at [awaiting its first connection]. A note explains: paused = schedules nothing.
2. “Run the proxy command from the machine that hosts the app. It connects, the project sees your local computer, and QA can start.”
   A terminal on the laptop types the command at [Run the proxy command from the machine that hosts the app]: replayqa proxy with the project id and, on a second line, the local URL. A pipe draws from the laptop to QA at [It connects]. At [the project sees your local computer] the project card changes to Local computer connected and the PAUSED tag fades. At [QA can start] a QA status light lights.
3. “That connection creates a local environment, and the journeys you recorded against production now run against your working copy.”
   A magenta LOCAL card forms at [creates a local environment] beside the green PRODUCTION card. At [the journeys you recorded against production] the white journey path copies from the production card onto the local one. At [now run against your working copy] the QA browser dot runs it on the laptop's screen.
4. “Fix the bug, keep the command running, and rerun the journey. The recording tells you whether the fix held.”
   A small editor window opens at [Fix the bug] and a one-line example fix lights green. The terminal stays visible, still running, at [keep the command running]. At [rerun the journey] the dot runs the path again: step 5 turns from a red cross to a green tick. At [The recording tells you whether the fix held] the strip plays and the bug card gets a green fixed stamp.
5. “Each environment shortened the loop: weekly on production, weekday nights on staging, per pull request, per CI job, and now on your laptop, at each rerun.”
   Five concentric rings draw one after another from outside in as each is named: [weekly on production] green, [weekday nights on staging] amber, [per pull request] violet, [per CI job] blue, [now on your laptop, at each rerun] magenta. Each ring has its word on it. The wait on the two outer rings is written: up to a week, up to three days.
6. “Same journeys, same evidence, five doors into the same app. Start with production, and tighten from there.”
   The five rings open into five doors around the example app, each in its own color and named. At [Same journeys, same evidence] the white path and a recording strip appear inside every door. At [Start with production] the outer green door glows; at [tighten from there] an arrow runs inward through the others to the magenta door. Last frame: the app in the center with five named doors and the words same journeys, same evidence.
