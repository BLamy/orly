# ORLY Loop: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark slate background, big white type, very few things on screen at once. One huge object per chapter fills most of the stage and does the work. Labels are short and large; nothing smaller than a headline-sized word. Green means passed, red means stopped, amber means a person. Something is always moving: a thing slides, a bar fills, a tick lands.

- **The Issue**: A tall rounded card with a teal edge and a white title bar. It starts as a blank form, then becomes the issue thread. (#198a8a)
- **Station ring**: A small ring of five dots in the top right corner, numbered 1 to 5. Each dot lights teal when the book reaches that station. A sixth tiny arc closes the ring. (#198a8a)
- **Gate**: A thick vertical bar across the path that a thing must pass. It turns green with a tick when it lets something through and red with a cross when it stops it. (#d9534f)
- **Human**: A simple amber person badge with a hand. It appears only where a person decides something. (#f0a830)
- **The Book**: A small teal book with a snake biting its tail on the cover. It is what travels the loop. (#198a8a)

## 1. The Issue Is the Interface

One huge GitHub issue card. It begins as a blank form, fills its fields, is submitted, becomes an issue thread, passes a gate that checks who opened it, gets a label stamped on it, and finally opens a run panel beside it where a comment lands. The last frame: the issue card on the left, a run panel on the right, and the first dot of the station ring lit.

0. “Nobody edits files to put a book on this shelf. The whole request is a form on the repository — a few fields and a submit button.”
   The Issue card slides up, large, as a blank [form] titled "New book". Rows appear under it one by one as the voice says [a few fields]: three carry the words Repo or source, What to explain and Cover animal; the rest are plain grey bars. A big teal Submit button glows at the bottom on [submit button]. Beside the card, a crossed-out file icon marks "edit files" at [Nobody edits files].
1. “You name a repo, the subsystem to explain, a cover title, even the cover animal. The last field says which models do the work: one plans the book, another animates it.”
   The form fills in, example values typing themselves in: the repo field gets a repo address [You name a repo], then the explain field, then the title. The [cover animal] field gets an animal and a small snake drawing pops beside it. At [The last field] the Model row, the last one, glows teal and shows its single option.
2. “Submit, and the form becomes an issue with a label on it. From here on, no human edits a single file.”
   The Submit button is pressed [Submit]; the form card flips and the same card turns into an issue thread, with a teal pill label "new-book" stamping onto its title [a label on it]. Then a strikethrough hand: the Human badge shrinks to a corner with a cross over it at [no human edits a single file].
3. “Anyone can file one, but only the owner, a member or a collaborator can start a run. The agent is told to read the issue as the request, not as commands.”
   A turnstile Gate slides in at the issue card's left edge on [Anyone can file one]. Three small people badges queue up and the gate lets in only three tagged ones, lit as they pass: Owner, Member, Collaborator [owner, a member or a collaborator]. A fourth plain badge stays outside. Then the issue card opens a small note "read as a request, not as commands" at [not as commands].
4. “A stranger's issue just waits at the gate. When someone allowed to label issues applies one small label — build — that is the approval, and the same machinery starts.”
   A stranger's issue card, grey, sits parked in front of the Gate on [just waits at the gate]. A teal pill "build" floats in and the Human badge, with a small tag "triage or write access", presses it onto the card on [applies one small label]. The gate turns green and the card slides through on [the same machinery starts].
5. “On the other side, a workflow wakes up in continuous integration. One run per issue — relabeling cancels the old run and starts fresh.”
   On the right a Run panel opens, a box showing a workflow starting, with the words "a server that runs the build" under it on [continuous integration]. A second identical run starts, then the first is crossed out and fades on [cancels the old run], leaving one fresh run on [starts fresh].
6. “Soon after it starts, the run answers: a comment lands back on the issue, so you can watch the build live.”
   A speech bubble flies from the Run panel back onto the issue thread: a bot comment reading "On it — generating in CI" [a comment lands back on the issue]. A small live dot pulses next to it on [watch the build live].
7. “That form was station one. The book you asked for is about to travel a loop — and every station on it is a machine we can watch.”
   The issue card and Run panel slide to the left and shrink; the first dot of the Station ring in the top right lights teal with the label "1 form" on [station one]. A long dotted arrow leaves the card toward the right edge on [travel a loop]. The last frame is that card, the lit dot, and the arrow pointing on.

## 2. Captions Are the Script

One huge timeline editor fills the stage. A stage panel sits on top and holds one shape; a timeline panel lies underneath with coloured tween bars and a bottom row of caption blocks. The playhead scrubs across it. The last frame: the same editor, the caption row lifted out as a numbered list, the second dot of the ring lit.

0. “Inside that run, a planner reads the target repository first — real files, real names. Everything the book will claim has to trace back to them.”
   A big Run panel from chapter 1 stays as a thin strip at the top. A Planner icon opens a stack of files labelled with real-looking file names from the target repository on [reads the target repository]. A thread runs from each file name to a small sticky note that says "claim → file" on [trace back to them].
1. “Then, before any code, the rule this shelf lives by: plan the pictures first. Each chapter gets one visual idea — a machine you can watch working.”
   The file stack slides aside. A blank wide canvas appears and a pencil sketches onto it a single big picture outline on [plan the pictures first]. A numbered row of chapter cards follows, each with a sketch of one machine, and a banner "ONE visual idea per chapter" on [one visual idea].
2. “This chapter drew the strangest card of the five: build a tiny editor, and let it explain itself. A stage on top, a timeline underneath.”
   The sketch grows into the huge editor: a dark Stage panel fills the top two thirds, with one big teal circle on it, and a Timeline panel fills the bottom third on [a stage on top, a timeline underneath]. A label calls the whole thing "a tiny editor that explains itself" on [let it explain itself].
3. “A scene is just channels — named values that change over time. Each colored bar is a tween: take this value from here to there, with this easing.”
   On the timeline, rows named by value appear on [channels]: a row named "x" with the plain words "a named value that changes". A coloured bar lights on the row on [Each colored bar is a tween]. Its two ends are tagged "from 0" and "to 300" and a curve icon labelled "easing" sits on it on [from here to there, with this easing]. The circle on the stage slides along as the playhead passes the bar.
4. “The stage never keeps secrets between frames. Ask for any moment and it computes that picture from scratch — sample the time, draw the values.”
   The playhead jumps to a point; a bracket drops from the playhead down to the Stage and a small formula reads "picture = f(t)" on [Ask for any moment]. The circle redraws from scratch at that spot, with a clean flash, not by moving on [from scratch]. A tag "nothing kept between frames" sits by the stage.
5. “Which means you can scrub anywhere. Jump back, jump forward — the same time always gives back the exact same picture.”
   The playhead is dragged far right [Jump forward], the circle shows its position there; then dragged back to the first spot [Jump back]. A ghost copy of the earlier picture appears beside and the two match exactly with a green "same" tick on [the exact same picture].
6. “Now the bottom row. Those blocks are captions — and each one is a full spoken sentence, sitting at the exact moment it should be heard.”
   The camera drops to the bottom row of the timeline. Blocks sit along it, each stretched at its own moment on [captions]. One block zooms open to show a whole sentence in it on [a full spoken sentence], and a pin marks the exact moment on [the exact moment it should be heard].
7. “And here is the trick that holds the whole pipeline together: those captions are the narration script. There is no second copy to keep in sync.”
   The caption blocks lift off the timeline and stack into a numbered script page on the right on [those captions are the narration script]. A crossed-out "second copy" page appears behind it and is torn away on [no second copy to keep in sync].
8. “The generator never opens the app. It bundles the scene, reads its timeline, and lifts the captions out in order — that ordered list is the script.”
   A machine labelled "generator" slides across the editor with a net: it never opens the app, so the Stage panel dims on [never opens the app]. It bundles the scene file into a box on [bundles the scene], reads the timeline from the box, and pulls the captions out in order on [lifts the captions out in order] into the numbered script list. Sorting arrows reorder them by start time.
9. “And yes — the scene you are watching right now is one of those files, written the same way, extracted the same way. Station two lights up.”
   The editor zooms out and the Stage shows a miniature of this very chapter's editor, inside itself [the scene you are watching right now]. A file name tag reads "a scene file, like any other". The second dot of the Station ring lights teal on [Station two lights up], tagged "2 script". The last frame: editor, script list, and two lit dots.

## 3. Written for the Ear

One huge caption strip, a long ribbon, travels the chapter. It enters a rail of six gates, is bounced, is rewritten, goes through, then turns into a sound waveform whose every character gets a time mark, then pins for each line are planted and the end is trimmed. The last frame: the waveform ribbon with three cue pins, a manifest tag, and three dots of the ring lit.

0. “Station three: the voice. Eleven Labs reads every caption, with a few words respelled for the ear. After that, the build refuses to narrate anything a voice would mangle.”
   A long caption ribbon appears in the middle of the stage with a sentence on it. A microphone icon named "Eleven Labs" sits at the right end of a rail. The ribbon slides along the rail toward the mic on [reads every caption]; on [refuses to narrate anything a voice would mangle] a rail of gates unrolls in front of the mic.
1. “Before a cent is spent on audio, every line runs this gauntlet: no web addresses, no code punctuation, no hex, no identifiers, no alphabet soup.”
   The rail has a row of gates, each lighting as the voice names it: [web addresses] url, [code punctuation] code punct, [hex] an unlabelled hex-colour icon, [identifiers] camelCase, a function-call icon with no label, and [alphabet soup] acronym. A thin coin icon above the rail, with no words, marks [Before a cent is spent].
2. “Here comes a line with a function name inside it. It reads fine on screen — but a narrator would choke on it.”
   A new ribbon slides in carrying the example text "Then registerSlot() fires again." with registerSlot() in monospace. It rolls along the rail until it sits in front of the camelCase gate on [a function name inside it]. A small tag says "fine to read, bad to hear" on [would choke].
3. “Bounced. The gate flags the identifier, the build exits with an error, and no narration is bought until it's fixed.”
   The camelCase gate flashes red and a cross lands on it on [flags the identifier]. The ribbon bounces back, and a terminal strip underneath prints "build exits with an error" on [exits with an error]. A coin purse labelled "narration" stays shut with a lock on [no narration is bought].
4. “The fix is not to delete the name — it is to move it. The exact code goes on screen, where text belongs. The voice gets plain words.”
   The identifier registerSlot() lifts out of the ribbon [it is to move it] and slides into a code label chip on the visual above the ribbon, sitting by the thing it names on [on screen]. The gap in the ribbon closes with plain words on [the voice gets plain words]. A tag "code → on screen, words → voice" sits between them.
5. “Same line, rewritten for the ear. This time it clears every gate.”
   The ribbon now reads "Then registering the slot fires again." and runs the whole rail, each gate turning green one after the other on [clears every gate]. A big green tick lands at the end.
6. “The clean lines are joined with paragraph breaks — a natural breath between sentences — and sent to the voice in one request per chapter.”
   Three clean ribbons (one per caption) from the chapter stack and join into one long ribbon with a gap between each on [joined with paragraph breaks]; a tag "≈0.6 s breath" marks one gap on [a natural breath]. The long ribbon is then packed into one envelope labelled "one request per chapter" and sent to the mic on [one request per chapter].
7. “The answer comes back with a timestamp for every single character. Not every word — every character.”
   The microphone returns a waveform that fills the lower half of the stage along with a row of tiny tick marks under every single letter of the caption text on [a timestamp for every single character]. The letters of one word zoom so each shows its own small time number, tagged "not every word — every character" on [Not every word].
8. “So finding where each caption begins is just a lookup — the second its first character starts. Those three numbers are the cues.”
   A magnifier slides along the characters until it lands on the first character of each caption, planting a coral pin on the waveform there [the second its first character starts]. Three pins show example times 0.00 s, 6.31 s and 12.85 s on [those three numbers are the cues]. A tag marks them "example cues".
9. “The cues ship in the book's manifest. At playback the recording is the clock, and every caption waits for its own first word.”
   The three cues fold into a small file card labelled "manifest" [ship in the book's manifest], which means "the book's data file" in a few plain words beside it. The waveform plays: a playhead moves along it as the clock, and each caption block fires when the playhead reaches its pin on [every caption waits for its own first word].
10. “One last trim — the voice sometimes mumbles past the end, so the file is cut where the alignment stops. Station three is done: the book can speak.”
   Junk scribble extends past the end of the waveform on [mumbles past the end]. A scissors cuts the file exactly where the character times stop on [cut where the alignment stops] and the scribble drops away. The third dot of the Station ring lights teal on [Station three is done], tagged "3 voice", and a small speaker icon glows on [the book can speak]. The last frame: trimmed waveform, three pins, manifest tag, three dots lit.

## 4. Evidence, Not Confidence

One huge browser window shows the finished book playing, with a scrubber under it and a checklist on its right. Checks tick one at a time. The last frame: the browser window with a mid-chapter screenshot pinned to a pull-request tag and four dots of the ring lit.

0. “By now the book exists and can speak, and it claims it plays. That is the expensive claim — the one that needs evidence, not confidence.”
   The manifest card and the speaker from chapter 3 fall away. A big browser window opens, blank, and a stamp "it plays" with a question mark hovers over it on [it claims it plays]. Beside it a pair of scales: "evidence" outweighs "confidence" on [evidence, not confidence].
1. “So the built shelf is served for real, and a headless browser opens the book the way a reader would — chapter by chapter, every chapter.”
   A shelf-shaped server box labelled "built shelf" feeds the browser on [served for real]. A tag says "headless = no screen" on [headless browser]. The browser's chapter tabs light up in turn as it opens each on [every chapter].
2. “First check: the scene actually mounted. A real drawing on the stage — not a blank panel, and not a spinner that never leaves.”
   The browser stage first shows a grey spinner, which fades and gets replaced by a real teal drawing on [A real drawing on the stage]. A first checklist row "scene mounted" ticks green on [actually mounted]. A cross appears over the spinner on [not a spinner that never leaves].
3. “Then the gate seeks to the middle of the chapter. Anyone can render frame zero.”
   The scrubber under the browser jumps from the start to its midpoint on [seeks to the middle]. A sum appears beside it: "60 s × 0.5 = 30 s", tagged "an example". A frame-zero thumbnail is crossed out on [Anyone can render frame zero].
4. “Now the hard question: is it actually animating? Take a snapshot, wait seven hundred milliseconds, take another. If the picture changed, it is alive.”
   Two snapshots of the stage sit side by side: the left one labelled "snapshot" on [Take a snapshot]. A stopwatch counts up to 700 ms between them on [wait seven hundred milliseconds]. The right one appears and is slightly different, with a green "different → alive" tick on [If the picture changed, it is alive].
5. “A frozen scene fails right here — identical pictures, and a clock that isn't moving. That is exactly the bug this gate exists to catch.”
   The second snapshot is replaced by an exact copy of the first on [A frozen scene fails right here]. A red cross lands with the word "identical" and the stopwatch hand stops, labelled "no clock moving" on [a clock that isn't moving]. A tag below: "the bug this gate exists to catch".
6. “But the test is generous: a playing sound counts as alive too. A frozen picture over live audio still passes, and only a person watching the preview would catch it.”
   The snapshots pair slides aside. Under the browser appear two tiles: a picture tile frozen with a snowflake, a speaker tile with moving sound waves on [a playing sound counts as alive]. A green tick still lands on the test on [still passes]. Then an amber Human badge opens the preview in a browser and a red flag marks the frozen tile on [only a person watching the preview would catch it].
7. “And the console has to stay silent. One error — anywhere, in any chapter — and the whole book fails the gate.”
   The checklist grows a console box under the browser reading "console: 0 errors" in green [the console has to stay silent]. A red error line then drops into it in chapter 3's tab on [One error — anywhere, in any chapter]. The whole row of five chapter tabs turns red and the word "FAILS" stamps over the whole book, not just that tab, on [the whole book fails the gate].
8. “Each chapter leaves a screenshot behind, taken mid-play. The evidence ships with the pull request, so a human sees what the gate saw.”
   The browser snaps a picture: a thumbnail drops from the window into a stack of five thumbnails, one per chapter, on [Each chapter leaves a screenshot behind]. The stack flies onto a pull-request tag on [ships with the pull request], where the amber Human badge looks at it on [a human sees what the gate saw].
9. “A flaky browser never loses the book — a failure here becomes a warning on the pull request, not a deleted branch. Station four: proven to play.”
   The checklist is shown with a red failure on it, but instead of a gate slamming shut it turns into a yellow warning triangle pinned on the pull-request tag on [becomes a warning on the pull request]. A branch line stays intact beside it on [not a deleted branch]. The fourth dot of the Station ring lights teal on [Station four], tagged "4 proven to play". The last frame: browser, thumbnail stack, warning tag, four dots.

## 5. The Loop Closes

One huge pull request card sits in the middle: a preview link, a comment thread and a merge button. A change request circles back to it. At the end it is surrounded by the whole ring. The last frame: the full ring around the card, with the snake biting its own tail, and all five dots lit.

0. “One station is left, and it makes the whole machine safe to run: the pull request. The run commits everything it made — even if it died halfway, the partial work is saved.”
   The pull request card rises in the middle, empty at first on [the pull request]. The work files of the run fall into it on [commits everything it made], including a half-finished stack of scenes with a broken edge on [even if it died halfway], and the card keeps them with a green "saved" tag on [the partial work is saved].
1. “And the pull request stays open on purpose. Publishing is a human decision — merging is the approval, and nothing ships without it.”
   A big merge button on the card has a padlock and the amber Human badge hovering over it on [stays open on purpose]. Beside it a production shelf waits dark. A tag between them reads "merge = approval" on [merging is the approval]. Nothing moves to the shelf on [nothing ships without it].
2. “Meanwhile a preview deploys to its own live address, and the link lands right on the pull request. Every push updates the same link.”
   A second panel opens on the card, a preview site in a small browser with its own address bar on [its own live address]. A link lands as a comment on the card thread on [the link lands right on the pull request]. A new push arrow arrives and the same link refreshes in place, with the address unchanged, on [Every push updates the same link].
3. “So you watch the finished book in a real browser, at a real address, before deciding anything at all.”
   The preview browser grows to fill the card, the finished book playing inside it on [the finished book in a real browser]. The Human badge sits in front of it watching, and the merge button stays locked on [before deciding anything].
4. “Want a change? Reply on the pull request, mention the bot by name, and describe the edit in plain words.”
   The Human badge types a reply under the card's thread: "@claude make the title shorter" shown with the bot's name highlighted on [mention the bot by name], and a plain-words sentence under it on [describe the edit in plain words]. A tag marks the sentence "an example".
5. “That comment sends the book around again with the same scenes and voice, and pushes the change to the very same open pull request.”
   An arrow leaves the comment and loops back through three small tiles: scenes, voice, and a push arrow on [the same scenes and voice]. It lands back on the same open card on [the very same open pull request]. The tiles carry no browser check; the loop is drawn without a gate on [pushes the change].
6. “Every lap ends at the same gate: a fresh preview, and a human deciding. It runs as many times as it takes.”
   The card cycles: comment in, a new push, a fresh preview, the Human at the card, over and over. A lap counter spins without a number on [as many times as it takes]. A line "only owner or an added collaborator" is tagged near the reply box on [Every lap ends at the same gate].
7. “Merge, and the shelf redeploys to production. The book is live, sitting beside every book that came before it.”
   The merge button unlocks and is pressed by the Human on [Merge]. The production shelf lights, and the new book slides onto it next to a row of older books on [sitting beside every book that came before it].
8. “Now look at the whole ring one last time. An issue became a plan.”
   The pull request card shrinks and a big ring unrolls around it with five stops on [the whole ring]. The first two light as the voice says [An issue became a plan]: Issue then Plan, each with a short arrow.
9. “The plan became scenes whose captions were the script, and the script became a voice with an exact cue for every line.”
   On the ring the next stops light in order: Scenes on [The plan became scenes whose captions were the script], then Voice with a cue mark on [the script became a voice]. A small cue pin sits at each of the lines on [an exact cue for every line].
10. “Gates stopped any line that could not be spoken. A failed browser check left a warning on the pull request, and the pull request waited for a person to merge.”
   Two Gates sit on the ring: one red labelled "can't be spoken → stops the build" on [Gates stopped any line that could not be spoken], and one yellow labelled "fails to play → warning" on [a failed browser check left a warning]. Then the amber Human badge sits at the merge slot on [waited for a person to merge].
11. “And this book — the one you just watched — went through that exact loop, from an issue titled after itself. The snake eats its tail. That is the whole machine.”
   The ring closes: a snake drawn around the whole ring bites its own tail [The snake eats its tail]. In its middle the issue card reads "ORLY Loop — recreate #78" on [an issue titled after itself], with a tag "Opened #98" beside it. All five station dots are lit. The last frame: the ring, the snake, the issue title, and the two numbers.
