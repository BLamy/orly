# Looping the Slack Clone with Replay

A passing test is a claim. A recording of the test is evidence. This book follows one complete loop around a small chat app for two people, Ada and Linus, and asks what has to be true before that recording is worth trusting.

The loop is a single command. It builds a local world, runs two browsers through one conversation, checks that the recordings are new, uploads them, and films the whole thing. What you get back is two recordings, a film and a receipt. The app and the script are the book's own private example, so the numbers on screen (ports, ids, message counts) are example values, not measurements.

### One command builds a world

The command first starts two emulators from a seed file. One stands in for a durable streams service that carries the chat. The other stands in for an auth provider that signs users in. Then it starts the chat app, hands it the addresses of both through environment variables, and polls a health page until the app answers.

{% viz scene="books/slack-clone-replay-loop/chapter-1" section="chapter-1" cue="0" from="0.000" to="100.603" title="One Command, One World" %}
{% endviz %}

Local does not mean sealed. The emulators are started without a host, and Node accepts connections on every network interface when no host is given, so another machine on the same network can reach them and change what a run sees. The run is also not repeatable byte for byte by default. The auth emulator generates an RS256 key pair on first use, and its tokens repeat exactly only when the clock, the seed and the key are all fixed. What you get is a world seeded the same way on every start. Base ports count up by one per service.

### Two witnesses, one room

Two parallel workers each open a recording browser. Ada and Linus sign in against the auth emulator, join one room, and exchange four messages through a durable stream. Each browser is recorded, and each test checks that all four messages are visible on its own screen.

{% viz scene="books/slack-clone-replay-loop/chapter-2" section="chapter-2" cue="0" from="0.000" to="104.469" title="Two Witnesses, One Room" %}
{% endviz %}

A durable stream is an append-only sequence of bytes. Every byte has an offset, and bytes are strictly ordered by it, so two writers racing still end up in one order and readers pick up from where they left off. The protocol also has producer ids and sequence numbers, used for retry safety, so a retried append is not written twice. A Stream-Seq that is not greater than the last one is refused with a 409 Conflict.

### The evidence must be new

Before the run the script lists the recordings already on the machine and remembers their ids. After the run it lists again, and only rows with an id it has not seen count as created. If fewer than two are new, the script throws. Then it uploads each new recording itself and writes a summary file with the links.

{% viz scene="books/slack-clone-replay-loop/chapter-3" section="chapter-3" cue="0" from="0.000" to="100.624" title="The Evidence Must Be New" %}
{% endviz %}

The gate catches a stale or empty run, but it cannot say that the two new recordings show the right thing. It only counts them. Uploads go to a team and need a login (the CLI requires you to log in when uploading), so a link is a receipt for people on that team, not for anyone on the internet.

### Proof you can watch

A recording is for interrogation, so the loop also films itself. Playwright records a video for each worker. The script then scales both films to the same height and stacks them side by side, so one playhead sweeps both witnesses.

{% viz scene="books/slack-clone-replay-loop/chapter-4" section="chapter-4" cue="0" from="0.000" to="88.505" title="Proof You Can Watch" %}
{% endviz %}

ffmpeg's hstack filter stacks its inputs horizontally and needs them to be the same height. In the example, two 1280-pixel-wide frames make a film 2560 pixels wide. Playwright's default video size is the viewport scaled down to fit 800x800, so 1280x720 has to be set on purpose. The film shows the viewport only. It shows the stagger, the crossing and the arrival, but not the test's assertions.

### The loop, closed

Six stops make one lap: build the world, wait for the health check, record two witnesses, count only new recordings, upload them, and weld the film. A finally block then stops the app and the emulators, whether the run passed or threw.

{% viz scene="books/slack-clone-replay-loop/chapter-5" section="chapter-5" cue="0" from="0.000" to="84.664" title="The Loop, Closed" %}
{% endviz %}

A finally block runs before control leaves the try, but SIGKILL cannot have a listener installed, so a runner killed that way never reaches it. A runner that catches SIGTERM or SIGINT can still run its teardown. The recordings are not part of the teardown, but they are not untouchable: the Replay CLI's remove command deletes recordings, uploaded ones included.

### Where this comes from

This rests on the public docs and code for the emulate project, the Durable Streams protocol and the Electric streams overview, the Replay CLI and Playwright docs, Node's net and process documentation, MDN on try...catch...finally, and the ffmpeg filter docs. The app itself and its loop script are private, so the single command, the gate and the example values are the book's own description and cannot be checked from public sources. The book leaves out what the gate misses, how a team shares recordings, and how to make the auth emulator fully repeatable.

**Main sources:** [BLamy/emulate](https://github.com/BLamy/emulate/tree/2d3e21005f10071869ee6f73e9ccc821edaab971) · [Node net](https://nodejs.org/api/net.html) · [durable-streams/durable-streams](https://github.com/durable-streams/durable-streams/tree/461b40267aabd644558f9b19dbb9507dd5f691cf) · [electric.ax](https://electric.ax/streams.md) · [Replay CLI](https://docs.replay.io/reference/replay-cli/commands) · [Replay docs](https://docs.replay.io/reference/test-runners/playwright/other-ci-providers)
