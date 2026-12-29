# Agent Browser & the Replay Tape

An agent that drives a browser leaves very little behind. When it closes the window, the session is gone, and all that remains is whatever the agent says about it. This book follows two ways agent-browser can leave a witness: a Replay recording, built for a debugger to interrogate later, and a plain local video, built for a person to watch.

The first three chapters follow the Replay recording from launch to upload. The fourth covers the video. One caution first: the launch and close code that connects agent-browser to Replay is not in the public repositories, so the launch checks, the six-try loop and the 'no off switch' follow the book's own reading of that code. The public docs behind them, and the whole video half, can be checked.

### Launch: recording before the page loads

As the book tells it, a launch runs three checks before any page loads. Is this a Chromium launch? Can a Replay Chrome runtime be found on this machine? Is it installed for this platform? Fail one and the run stops with an error that tells you to run agent-browser install. Pass all three and a recording flag is set on the browser's environment, so the recording is on before the first page loads.

{% viz scene="books/agent-browser-replay-tape/chapter-1" section="chapter-1" cue="0" from="0.000" to="91.874" title="Recorded, Not by Choice" %}
{% endviz %}

Here is what the public docs add. Replay Browser is a fork of Chromium that records everything a browser session does. It runs on Linux x86-64, macOS x86-64 and macOS ARM; there is no native Windows build, though the Linux build runs under WSL. Recording is switched on with an environment variable: RECORD_ALL_CONTENT=1 turns recording on for every tab, and without it the browser runs without recording. So 'no off switch' describes how agent-browser launches the browser, not Replay Browser in general: replayio open starts it with recording disabled. Also note that, publicly, agent-browser install downloads Chrome for Testing, and nothing public ties it to the error the book describes.

### What goes on the tape

The agent talks to the browser one command at a time: open, snapshot, click, fill. The tape keeps what happened: navigations, renders, interactions and, in the example, one failed request. Nobody picks which events to keep.

{% viz scene="books/agent-browser-replay-tape/chapter-2" section="chapter-2" cue="0" from="0.000" to="67.971" title="What the Tape Is Made Of" %}
{% endviz %}

The snapshot command returns the page's full accessibility tree, and each interactive element gets a ref such as @e1 that the agent can click or fill. The recorder works lower down than any of this. Replay Browser hooks in at the library-call level: memory allocation, sockets, files, timers and the other sources of nondeterminism. It does not instrument JavaScript. That is what lets a session be replayed deterministically later. So the marks on the tape in the animation, one per command, are an illustration, not a list of what the recorder writes. Known limits: WebGL and Web Audio are not yet supported, and V8's baseline JIT is disabled, so CPU-heavy pages run somewhat slower.

### Close: waiting for the recording

Closing the browser starts a loop. Up to six times, a second apart, agent-browser asks Replay what it has. If the newest recording is still being written, it waits and asks again. When it is ready, it uploads it. If nothing is ready after six tries, it says why: still writing, already uploaded, or nothing found.

{% viz scene="books/agent-browser-replay-tape/chapter-3" section="chapter-3" cue="0" from="0.000" to="76.143" title="The Retry Loop at Close" %}
{% endviz %}

The commands involved are public. replayio list --json prints the full list of recordings with details, and replayio upload takes recording ids. Locally, uploading needs a login; replayio login opens a login page in a browser. In CI that is not possible, so you create an API key in Replay DevTools and set it as REPLAY_API_KEY in the environment. replayio whoami shows which team a key belongs to. What is not public is agent-browser's own loop, so the six tries and the three outcomes come from the book's reading of the code.

### The other witness: a video

The record command is a separate path, with no Replay account. agent-browser record start ./demo.webm captures the active page into a video, and record stop saves the file. The video samples the screen 30 times a second, so each step shows up as the screen changes. It exists only if someone starts it, and it only gets saved if someone stops it.

{% viz scene="books/agent-browser-replay-tape/chapter-4" section="chapter-4" cue="0" from="0.000" to="69.414" title="A Witness You Can Just Watch" %}
{% endviz %}

Recording pipes frames into ffmpeg, which must be on your PATH. The container is WebM (VP8) or MP4 (H.264), chosen by the file extension. The default is 30 frames per second, and --fps accepts 1 to 60. 60 fps roughly doubles the bitrate of 30 fps. A page that repaints less often records fewer distinct frames, and the latest frame is held between repaints, so the file's length matches the clock. Long recordings can use significant disk space, and recording adds overhead to the automation. Use record stop before closing a session if you need the file flushed. The docs' CI example wraps the run in a shell trap, trap cleanup EXIT, whose cleanup runs record stop and then close, even when the run fails. Two options are worth knowing: --cursor draws a visible pointer, and --contact-sheet adds a timestamped PNG with highlighted changes, at most 100 frames.

### Where this comes from

This rests on the Replay Browser documentation, the Replay CLI command reference, the agent-browser video recording page, and the READMEs and skill references of the vercel-labs and replayio agent-browser repositories. The book leaves out what is not public: the launch checks, the error text and the retry loop. It also leaves out what a debugger shows once a recording is open, what happens when an upload fails, and how the Replay recording and the local video compare when you need to choose one.

**Main sources:** [vercel-labs/agent-browser](https://github.com/vercel-labs/agent-browser/tree/335ab46ba904ae5f899f7024edbcd93d2464e705) · [replayio/agent-browser](https://github.com/replayio/agent-browser/tree/79ef5764fa4f2d3e21f9da412ecb80bfab1fb001) · [What can be recorded / intro](https://docs.replay.io/reference/replay-runtimes/replay-chrome) · [replayio/plugins](https://github.com/replayio/plugins/tree/e28b93519e2ce3a729f85a2affab40de8d481e1a) · [Authentication](https://docs.replay.io/reference/replay-cli/commands) · [replayio/replay-cli](https://github.com/replayio/replay-cli/tree/83295b3ed27d7e08a6a947f8e1a854fffc4f0407)
