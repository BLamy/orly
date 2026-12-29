# Agent Browser & the Replay Tape: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark navy stage (#0f1b24), one big object per chapter filling at least two thirds of the frame. Text is big, white, and short; commands and variable names are in a monospace face. Teal means Replay, amber means the local video, red means something failed, green only for a check that passed. The camera pushes into the big object and never leaves it. Every change is animated, so nothing is ever still for more than a moment: the REC dot pulses, a token moves, a counter ticks. Anything that is an invented example is tagged with a small 'example' label.

- **The run**: A big rounded browser window with a thin address bar and a teal dot in its corner. It is always the same shape; only its contents change. (#e8eef2)
- **The tape**: A wide film-like strip with evenly spaced notches, with a round REC dot at its left end. Marks sit on it as small tall ticks. It is Replay's recording of everything the browser did. (#198a8a)
- **The video**: A strip of identical small screen-shaped frames in a row, like a filmstrip, with a play triangle at its right end. It is the plain local video file. (#e0a030)
- **The failure**: A red box with a thick red edge and a red cross; used for every error and every failed request. (#d6453d)

## 1. Recorded, Not by Choice

One huge launch gate fills the stage: a wide arch with three tall doors standing in a row, each door as big as a third of the screen. A glowing token (the run) travels through them. First it is stopped at a closed door and a red error box slams down; then on a second pass every door slides open, and the token arrives at a browser window with a pulsing REC dot. By the last frame the three open doors frame a browser window with the REC dot lit.

0. “Once an agent closes its browser, that session is gone — unless something caught it on the way out. Agent browser makes sure something always does.”
   A big browser window fills the middle of the stage. It [closes]: the window shrinks to a line and the stage goes dark, with 'session gone' in big letters. Then a teal tape strip slides in under it and the window's contents are drawn into it ('caught on the way out'). The REC dot at the tape's end lights up and stays on ([always]).
1. “Every launch runs a gauntlet first. Before any page loads, three checks decide whether this run is even allowed to start.”
   The stage becomes the launch gate: an arch with three tall closed doors in a row. A small token (the run) stands at the left. The word [gauntlet] draws the three doors one after the other, numbered 1, 2, 3 in huge digits. Above them the words 'before any page loads' appear and the browser window is a faded outline behind the doors, still empty.
2. “First: is this a chromium launch at all? Any other browser type fails here immediately — Replay only rides along with chromium.”
   The camera pushes in on door 1. The token reaches it and the door's plate reads [chromium] in big letters. A second token labelled 'firefox' arrives and bounces off with a red flash ([fails here immediately]); the chromium token slides through. Under the door a short line: 'Replay Browser is a Chromium fork'.
3. “Second: can agent browser even resolve a Replay Chrome runtime on this machine? If it can not, the run stops right there.”
   The camera slides to door 2. The plate reads 'Replay Chrome' with a small magnifying glass sweeping the machine's folder shelf drawn behind the door ([resolve]). The glass finds a box labelled 'Replay Chrome' and door 2 glows. A dashed copy of the door shows the other case: glass finds nothing, and a red stop bar falls across the whole corridor ([stops right there]).
4. “Third: is it actually installed for this platform — mac, or linux? Picture it missing. The token gets bounced, and a boxed error stops the whole run.”
   Door 3 fills the screen. Its plate shows two platform badges, big and lit: 'macOS' and 'Linux'. A third badge, 'Windows', is dim with a line through it. A token with a gap in its chest is the machine where Replay Chrome is [missing]: it is [bounced] back out of the door with a red flash, and a boxed red error [stops the whole run]: a big red box covers the gate.
5. “That box is not an ordinary command error. Its message is tagged, and it tells you exactly what to run: agent browser install.”
   The red box grows to the centre of the stage and is opened up. Its first line is a tag chip [tagged] in big mono type: 'REPLAY_REQUIRED:'. Below it, in white, the line [exactly what to run] with the command 'agent-browser install' highlighted in a teal pill, large. Beside the box a small grey box labelled 'ordinary command error' is crossed out, to show this one is different.
6. “Now picture the machine that actually has it installed. Same three gates — and this time, every one of them opens.”
   The red box is wiped away. The same arch, the same three doors, a new token labelled 'machine with Replay Chrome installed'. [Every one of them opens]: door 1, 2, 3 each flip from closed to open in turn with a green tick, and the token runs straight through the corridor, getting brighter.
7. “The moment it clears the last gate, the launch stamps a recording flag onto the browser environment. The tape is rolling before a single page loads.”
   As the token passes the last door [clears the last gate] a flag stamp 'recording flag: ON' hits the browser window waiting beyond it and the window's border turns teal. The REC dot lights and a short tape strip starts running out of the window's right side ([the tape is rolling]), while the page area inside the window is still blank ([before a single page loads]).
8. “There is no flag to turn this off. For agent browser, being recorded is not a setting you choose — it is the price of admission.”
   The final picture. The arch is drawn with three open doors framing the browser window; the REC dot beside the window is on. Where a switch would be, a toggle drawn on the window's frame is crossed out ([no flag to turn this off]): there is no off position. Then the words 'the price of admission' stamp across the gate like a ticket.

## 2. What the Tape Is Made Of

The tape itself is the big object: one very long film-like strip fills the lower two thirds of the stage and slides left as the run goes on. Above it a single line shows the command being run at the moment. Each command drops marks onto the tape's right edge; the marks pile up in four colours until the whole run is on the strip.

0. “This is what an agent actually sends: one command line at a time — open, snapshot, click, fill.”
   A big command line sits at the top, in mono: [one command line at a time]. Four commands appear one after the other, each replacing the last: [open], [snapshot], [click], [fill]. Under it the empty tape waits across the bottom of the frame, with its REC dot lit.
1. “Look at the bottom of the frame. Every one of those commands is about to throw an event onto a tape as it runs.”
   The camera pulls back so the whole tape is [at the bottom of the frame]. A command line floats in the upper half; as the voice says [throw an event onto a tape] the line shoots a small glowing dot down onto the strip, where it sticks as a tick. A key at the right lists four colours: teal navigation, blue render, amber interaction, red failure.
2. “Opening the page and snapshotting the accessibility tree both land on the tape — a navigation, then a full render.”
   The command line shows [open]: a teal tick lands on the tape tagged 'navigation', and the browser window above it fills with a page. Then the line changes to [snapshot]: a blue tick lands right after it tagged 'render', and a tiny tree of nested boxes pops out of the window and is labelled 'accessibility tree' ([accessibility tree]).
3. “A click, a fill, a key press — each one is its own point, timestamped, sitting right next to the render it caused.”
   The command line runs [a click], then [a fill], then [a key press]; each one drops an amber tick on the tape and a little timestamp under it (for example 0:04, 0:07, 0:09, tagged as an example). Right beside each amber tick a blue render tick lands on the tape: the render it caused, joined to the amber one by a short bracket ([sitting right next to the render it caused]).
4. “The agent moves to a results page, reads some text, clicks again — and this time a request fails outright.”
   The command line goes to a second page: [results page] — a teal navigation tick. Then [reads some text] — a blue tick. Then [clicks again] — an amber tick. Then the next tick [fails outright]: a red box with a cross lands on the tape, bigger than the others, labelled 'request failed', and the red pulses once.
5. “Nobody chose which of those to keep. Interactions, navigations, renders, and the one failure all land the same way, automatically.”
   The camera pulls back to show the whole tape, full of ticks in all four colours. A hand icon labelled 'pick what to keep' is shown reaching for the tape and then crossed out ([nobody chose]); then all four colours of tick, including the one red failure, glow together ([all land the same way, automatically]).
6. “This tape is one run, start to finish. What happens to it depends on how the run ends — and that is next.”
   The finished tape is rolled into a neat single reel with the label 'one run, start to finish'. A big question mark pulses over its end ([depends on how the run ends]) and an arrow points to the right, labelled 'next: close'.

## 3. The Retry Loop at Close

A big ring of six numbered slots fills the stage, like a clock with six marks, each slot one try. In the middle is the recording itself, a tape reel with a status label that changes: 'still writing', then 'ready', then 'uploading', then 'uploaded'. A pointer hand sweeps clockwise one slot at a time, one second apart. By the end the reel has left the ring and sits in a cloud.

0. “Closing the browser does not just end the run. Agent browser close kicks off a loop, checking whether the recording is ready to hand off.”
   The big command [agent-browser close] is typed along the top in mono, and a button labelled 'close' is pressed. The browser window shrinks into the middle of the stage and in its place the ring of six empty slots draws itself around the reel ([a loop]). A question hangs over the reel: 'ready to hand off?'.
1. “It asks Replay what it has, up to six times, a second apart. The first answer: the recording is still being written.”
   The pointer lands on slot 1 and a speech bubble from the reel to a small box labelled 'Replay' says [asks Replay what it has]; next to the ring a counter reads '1 of 6' and '1 s apart' ([up to six times, a second apart]). The reel's label turns amber: 'still writing' ([still being written]), and slot 1 fills amber.
2. “It does not give up. One second later it asks again — same question, same patience.”
   A one-second clock hand sweeps a full turn at the ring's centre ([one second later]). The pointer moves to slot 2, the counter reads '2 of 6', and the same question goes to Replay again; the reel's label stays amber, 'still writing'. A green clock-face bar at the bottom of the screen shows the patience: two ticks, 'not giving up'.
3. “On the third try, the recording finishes writing. The loop reclassifies it as ready, and stops polling right there.”
   The pointer lands on slot 3 and the amber label flips to green [the recording finishes writing]: 'ready'. Slot 3 fills green and the three remaining slots (4, 5, 6) go grey and dim, with the pointer frozen on 3 ([stops polling right there]).
4. “Ready means one thing happens next: agent browser runs replayio upload with that recording’s id, sending the tape to Replay.”
   A big mono command appears beneath the ring: [replayio upload] followed by the placeholder recording id, with the id as a small teal chip. The reel in the middle lifts off the ring ([sending the tape to Replay]) and flies up as an arrow towards a cloud labelled 'Replay'. The reel's label reads 'uploading…'.
5. “For that to happen without anyone watching — in continuous integration — the environment just needs a Replay access key set.”
   A box slides in beside the cloud, a small server-room strip labelled 'CI: nobody watching' with a dark empty chair drawn in it ([without anyone watching]). A key icon labelled 'REPLAY_API_KEY' clicks into the box ([a Replay access key]) and the upload arrow goes from dashed to solid.
6. “And if none of the six tries ever comes back ready, agent browser does not shrug — it reports exactly why: still writing, already uploaded, or nothing found.”
   The camera rewinds to a second, alternative ring: all six slots amber and used up, the pointer on slot 6 ([none of the six tries ever comes back ready]). A speech bubble labelled 'report' ([reports exactly why]) splits into three big labelled boxes: 'still writing', 'already uploaded', 'nothing found'. A shrugging figure beside them is crossed out ([does not shrug]).
7. “One recording, safely off the machine. But that is only one of the two witnesses agent browser can leave behind.”
   The ring fades away. A single clean teal reel sits inside the Replay cloud with a green check ([safely off the machine]). Next to it a second, empty slot is drawn dashed in amber with the words 'the other witness' and a small play triangle ([only one of the two witnesses]).

## 4. A Witness You Can Just Watch

A filmstrip of identical small screen frames, the video, is the big object. It runs across the stage and grows to the right as the run plays out, with a big counter '30 frames per second' ticking above it. It starts empty, fills with frames, closes into a file, and ends beside the finished script that makes it reliable.

0. “There is a second, entirely separate way agent browser can leave a witness — one built to be watched, not interrogated.”
   The stage splits down the middle for a moment: on the left the teal tape from before, labelled 'for a debugger to interrogate'; on the right a blank amber filmstrip with a play triangle, labelled [built to be watched] ('for a person'). The left half shrinks away and the amber strip takes the whole stage ([a second, entirely separate way]).
1. “Record start takes a file name, no Replay account involved, and begins capturing the screen straight to disk.”
   [Record start] takes a file name: the mono command 'agent-browser record start ./demo.webm' types across the top. Beneath it a small 'ffmpeg' box appears between the browser window and the strip, with an arrow window → ffmpeg → file ([straight to disk]). Next to it a crossed-out key icon labelled 'Replay account' ([no Replay account involved]). The strip's first frame appears.
2. “Recording samples the screen 30 times a second by default, so each step shows up in the video as the screen changes while the run plays out.”
   A huge counter reads [30 times a second] and a thin timeline below ticks evenly, one frame every tick, dropping identical small frames onto the filmstrip. The run plays on a mini browser window above: opening the page changes the picture, so several frames in a row look different; during a deliberate pause the picture holds still and the frames dropped are identical copies. A bracket under a click labels 'the screen changes → the frames change'.
3. “Record stop closes it out, and what is left is an ordinary video file — the same web format any browser plays.”
   A mono command [record stop] is typed. The strip slides together into a single neat file icon named 'demo.webm' ([an ordinary video file]). Then the file is dropped into a plain browser tab and plays: the tab has a play triangle and a tick under 'every modern browser' ([the same web format any browser plays]).
4. “The file is a plain video. Long recordings can use significant disk space, so check the size before you share one.”
   The 'demo.webm' file icon sits on a scale at its normal size, and a long take [significant disk space] is the same file stretched to a huge slab, filling most of the stage. A small side card says 'sampling at 60 fps roughly doubles the bitrate of 30 fps'. A small ruler badge reads 'check the size first' ([check the size]).
5. “A run leaves a local video only if someone starts one with record start. That video is built for a person to watch, or for debugging and CI evidence.”
   Two runs are shown side by side as two small browser windows on the stage. The left run has the command [record start] stamped on it and an amber video file comes out of it. The right run has no such command, and an empty dashed slot where the file would be, with 'no record start → no video' ([only if someone starts one]). The left file gets a play triangle and an eye icon, 'for a person'.
6. “To be sure the whole file is written, run record stop before you close the browser. A shell trap on exit makes sure that stop still runs when the run fails.”
   The stage fills with the docs' script as big mono code: a cleanup function with 'agent-browser record stop' and 'agent-browser close', and the line 'trap cleanup EXIT' highlighted in amber ([a shell trap on exit]). A red failure box hits the script halfway down ([when the run fails]) and the trap line fires an arrow to 'record stop' anyway; the strip closes into a saved file 'login-flow.webm' on the right. Final frame: the script, the red failure box that did not stop it, and the saved file.
