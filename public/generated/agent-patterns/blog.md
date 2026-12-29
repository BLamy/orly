# Agent Patterns

Some jobs are too big for one model call, so you hand parts of them to helper agents. The hard part is not starting the helpers. It is what happens while they work, when the agent that started them has nothing running and may even be restarted.

This piece looks at four ways to organise helpers on Electric Agents, an open-source agent platform: manager-worker, map-reduce, pipeline and dispatcher. One idea runs through all four. The plan is written into a stream, so it survives when every process dies.

### Manager-worker: a fixed set of roles

In manager-worker, a parent agent spawns several specialist children, waits for all of them to finish, and combines the results. The reference example uses three: an optimist, a pessimist and a pragmatist. Each gets a different system prompt and the same question.

{% viz scene="books/agent-patterns/chapter-1" section="chapter-1" cue="0" from="0.000" to="100.311" title="Manager-Worker: the fan and the tape" %}
{% endviz %}

The parent does not wait inside one run. It spawns each child with `wake: { on: 'runFinished', includeResponse: true }`, records each child's URL in its own state, and returns. Between wakes the entity is idle: no process, no memory, no running handler. Each completion arrives as a new wake, and the answer is stored on that child's row. When all three have reported, the manager runs a synthesis step. Ask again, and the tool finds the existing children with `ctx.observe()` and sends the new question with `child.send()` instead of spawning new ones.

The cost is real. Each worker is another model run. Anthropic's guide to building agents says agentic systems often trade latency and cost for better task performance, so use a fan like this only when that trade pays off.

### Map-reduce: one worker per chunk

Map-reduce splits the input into chunks, runs one worker on each in parallel, and merges the results. Unlike manager-worker, the number of workers comes from the input, not from the code. The name comes from Google's 2004 MapReduce paper, which splits input files into pieces of typically 16 to 64 megabytes.

{% viz scene="books/agent-patterns/chapter-2" section="chapter-2" cue="0" from="0.000" to="86.281" title="Map-Reduce: one worker per chunk" %}
{% endviz %}

In the reference tool each child gets an id like `chunk-${i}-${Date.now()}-${spawnNum}`. `Date.now()` alone can collide when the tool is called in quick succession, so a counter kept in state only ever goes up, even across runs. The parent records a row per chunk (key, URL, chunk index) and a status of mapping. It reduces only from later wakes, once every worker has reported, and collects the outputs with `Promise.all`. Results are placed by chunk index, so arrival order does not matter.

If a worker fails, the reduce code builds `text: row.output ?? ""`. That chunk becomes an empty string, and the merged result has a blank section where it should be.

### Pipeline: one stage per wake

A pipeline fits work that has to happen in order, where each stage's output is the next stage's input and the number of stages is known up front. The reference has three: a preprocessor, an analyzer and a synthesizer.

{% viz scene="books/agent-patterns/chapter-3" section="chapter-3" cue="0" from="0.000" to="84.996" title="Pipeline: one stage per wake" %}
{% endviz %}

A status moves through idle, stage_1, stage_2, stage_N and done, and a `transition` helper rejects out-of-order moves. The parent advances one stage per child-completion wake. It stores `finished_child.response` and passes it as the next stage's `initialMessage`. Stage ids are `${parentId}-stage-${stageNumber}`, stable across re-wakes, and a spawn-once guard stops a re-wake from spawning a finished stage again.

What if a stage fails? A wake also fires when a child fails, and the reference passes its response on as the next input without checking the run status. The wake payload does carry a `run_status` of completed or failed, so a pipeline could check it. The reference does not.

### Dispatcher: classify and route

A dispatcher suits an inbox of different kinds of request: a research question, a coding question, a data analysis. The model reads each message and chooses which specialist type to spawn.

{% viz scene="books/agent-patterns/chapter-4" section="chapter-4" cue="0" from="0.000" to="88.440" title="Dispatcher: classify and route" %}
{% endviz %}

The dispatch tool takes a `type`, a `systemPrompt` and the `task`. It spawns that type, records a row with the specialist's type, URL, status and response, sets the status to waiting, and returns at once. The tool's text says it will continue when the child finishes. A dispatch counter in state keeps ids like `dispatch-${counter}-${Date.now()}` unique, because `Date.now()` alone is not unique under rapid dispatch. When a specialist finishes, a wake sets the row's status from `run_status` and the answer is passed on.

A type nobody registered causes opaque errors, so the reference says to validate against a known list or catch spawn errors. One caution: the docs page for the dispatcher says it keeps no local state, while the reference skeleton keeps children, status and counter. This article follows the reference.

### Choosing a shape, and the crash test

Two questions pick the shape. Do the children run all at once or one after another? Is the set of children fixed, or decided by what arrives? The reference also lists phrases that point to a pattern: "multiple perspectives" for manager-worker, "process in parallel" for map-reduce, "step by step" for pipeline, and "classify and route" for the dispatcher.

{% viz scene="books/agent-patterns/chapter-5" section="chapter-5" cue="0" from="0.000" to="110.161" title="The map, and the crash test" %}
{% endviz %}

A wake is written to the entity's stream before the handler runs, so wakes survive restarts and crashes. When the handler is called again, it runs from the top, and the docs say it must be safe to re-run with the same input, because delivery is at-least-once. That is why manager-worker reads the children table before every spawn and the pipeline has a spawn-once guard on each stage. The stream gives you durability. Safety against a repeat is a guard you write.

### Where this comes from

This article rests on the Electric Agents documentation: the pattern pages for manager-worker, map-reduce, pipeline and dispatcher, the waking-entities guide and the WakeEvent reference. It also draws on Google's 2004 MapReduce paper and Anthropic's "Building effective agents". It leaves out the other patterns in the reference, any measurement of cost or speed, and how the runtime stores streams. The questions, names and answers in the animations are made-up examples, not output from a real run.

**Main sources:** [How it works](https://electric.ax/docs/agents/entities/patterns/manager-worker) · [electric-sql/electric](https://github.com/electric-sql/electric/tree/3f9809fb0bd894cb74470d434749673492ad7acf) · [Section 3](https://research.google.com/archive/mapreduce-osdi04.pdf#page=4) · [How it works](https://electric.ax/docs/agents/entities/patterns/map-reduce) · [No local state](https://electric.ax/docs/agents/entities/patterns/dispatcher)
