# rr-dash: Time Travel on a Stream

A program recorded with rr can be run again instruction for instruction. That is a strong thing to have, but on disk a recording is only a folder. This book follows rr-dash, a small dashboard that turns that folder into something you can click on.

The question to carry is simple: how does a recording of a run become a page where you click one line of source and land back inside that run? The answer takes four moves. Split the recording into streams. Give the streams a plain shape. Let that shape arrive while the recording is still being made. Then put a face on it.

### A trace is not yet a tool

rr records a program and replays it deterministically. Replaying a recording runs exactly the same sequence of instructions each time. The folder is not useless: rr can replay it directly. It just is not something a dashboard can read.

{% viz scene="books/rr-dash/chapter-1" section="chapter-1" cue="0" from="0.000" to="115.422" title="A Trace Is Not Yet a Tool" %}
{% endviz %}

Two conditions apply. The executable must not change before you replay the recording, and rr's own author notes that the user is responsible for making sure the destination machine supports all instructions and other CPU features the program used. The dashboard works around the folder rather than inside it. The recorder writes six files: sources, per-line hit counts, first-hit points, system call events, the line trace and sampled stacks. An upload script appends each, message by message, to Durable Streams, an HTTP protocol for ordered, replayable streams, served here by a sidecar on port 6104. The line trace can hold up to 50,000 entries and travels in chunks of up to 1,000. The packed trace goes into a blob directory keyed by the recording id. A single entry lands on the recordings index, and a web app on port 6100 reads the streams on every request. There is no relational database and no migrations.

### The shape of a recording

A recording becomes seven streams: the index plus six per recording. The index is append only. Nobody edits an old entry.

{% viz scene="books/rr-dash/chapter-2" section="chapter-2" cue="0" from="0.000" to="109.489" title="The Shape of a Recording" %}
{% endviz %}

Readers fold the index: for each recording id, the latest entry wins. A re-upload simply shadows the old one. Deleting a recording appends a tombstone, an entry whose deleted flag is true, and the fold hides it. A tombstone in a distributed data store is a deleted-record marker; stores usually remove them after a set time, which is why this book does not claim that nothing is ever destroyed. The per-recording streams are blunter: on re-upload each is deleted and recreated, then the new index entry lands. The hits stream says how often each source line ran. In the sample recording of a cache simulator, the main loop ran 128 times, one branch 41 times and the other 87. The points stream pins a line's first execution to an event number and a tick count. For line 41 of lru.rs that event is 5120.

### Watching extraction live

Extraction can take minutes, because a debugger steps through every line of the run. A recording used to show up only at the end. Now the extractor writes its progress as it goes.

{% viz scene="books/rr-dash/chapter-3" section="chapter-3" cue="0" from="0.000" to="107.803" title="Watching Extraction Live" %}
{% endviz %}

The extractor appends newline-delimited records to a live file: sources first, then batches of line firings, stacks and full hit snapshots. NDJSON means one JSON value per line, each ended by a newline. A tailer on the host keeps a byte offset and turns each complete line into one message on the recording's live stream. The page keeps its own offset cursor and reads every 1.5 seconds. A server can cut a catch-up read short at a chunk limit, so the page keeps reading until the stream reports it is up to date; in Durable Streams that is the Stream-Up-To-Date header, and Stream-Next-Offset tells the client where to resume. Records fold into the page: line firings and stack samples append, and each hit snapshot replaces the last. While the phase flag says live the page keeps polling. When the canonical ingest lands the phase clears and the page swaps to the real streams. If the run dies, the phase becomes failed and what streamed stays visible, frozen.

### The DevTools face

The payoff is a source file that remembers its own execution. Each line wears its hit count, and one click gives you the line's first execution.

{% viz scene="books/rr-dash/chapter-4" section="chapter-4" cue="0" from="0.000" to="123.692" title="The DevTools Face" %}
{% endviz %}

Chips are scaled logarithmically, so a line that ran once and a line that ran 128 times are both readable. The popover gives the event number and tick count and a copyable command, rr replay -g 5120. The -g option executes forward until the event is reached. Events in rr are system call enters and exits, signals and CPU interrupts. A tick is finer: it is a retired conditional branch, and the rr paper pairs that count with the full general-purpose register state to pin an execution point. So the command parks you at the event, not at the exact tick where the line first ran. Below the source runs a timeline of line firings with markers for system calls, standard output and the exit. Sparse anchors of real event and tick readings let the scrubber interpolate. A flame chart shows sampled stacks bottom up with the standard library collapsed. In a flame graph the y-axis is stack depth and cell width shows how often a function was in the stack traces. An AI analyst reads the same trace and must cite a point for every claim.

### Where this comes from

This rests on the rr wiki's Usage page, Robert O'Callahan's note on rr trace portability, and the paper Engineering Record And Replay For Deployability (arXiv 1705.05937). The storage part rests on the Durable Streams protocol, the NDJSON specification, and Wikipedia's article on tombstones in data stores. The flame chart facts come from Brendan Gregg's flame graph page and Wikipedia. The upload script, the fold, the live tailer and the dashboard itself are described from the project's own design; no outside source covers them. The book leaves out the dashboard's code, the sampled locals in detail, how the analyst's tool server works, and how rr itself records a run. The sample numbers all come from one small cache simulator recording; the made-up ids and the analyst's answer are marked as examples in the animations.

**Main sources:** [Usage](https://github.com/rr-debugger/rr/wiki/Usage) · [rr Trace Portability](https://robert.ocallahan.org/2017/09/rr-trace-portability.html) · [Removal of tombstones](https://en.wikipedia.org/wiki/Tombstone_(data_store)) · [durable-streams/durable-streams](https://github.com/durable-streams/durable-streams/tree/461b40267aabd644558f9b19dbb9507dd5f691cf) · [Counting retired conditional branches](https://arxiv.org/abs/1705.05937)
