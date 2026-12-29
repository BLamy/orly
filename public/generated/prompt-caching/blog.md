# Prompt Caching

Talking to a language model feels like a conversation, but on the standard Messages API the server keeps nothing between turns. Every request carries the system prompt and every message so far, and the model reads all of it again before it answers. Prompt caching lets the provider reuse the work of reading the start of a prompt.

This article follows the five chapters of the book and uses Anthropic's documentation. The one idea to take away: a cache saves the read of an identical prefix, up to a marker you place, and one reuse is enough to pay for it.

### The re-read tax

The Messages API is stateless: each call sends the whole transcript and the model processes all of it before it says anything new. The book uses an example where the prompt starts at 4,000 tokens and grows by 3,000 a turn. Over ten turns the model reads 4,000 × 10 + 3,000 × 45 = 175,000 tokens, although the last prompt is only 31,000 tokens long. The bill is the area under a staircase, so it grows with the square of the conversation's length.

{% viz scene="books/prompt-caching/chapter-1" section="chapter-1" cue="0" from="0.000" to="106.293" title="The Re-Read Tax" %}
{% endviz %}

The sizes are the book's own example, not a measurement. There is one exception to "the server keeps nothing": the TypeScript SDK has beta message threads, a conversation the server holds between turns, so each request sends only the new messages.

### Byte-identical or bust

A cache hit needs an identical start. The docs say hits require 100 percent identical prompt segments, up to and including the block marked with cache control. The prefix is laid out in a fixed order: tools, then system, then messages. Changing a tool definition invalidates the entire cache.

{% viz scene="books/prompt-caching/chapter-2" section="chapter-2" cue="0" from="0.000" to="113.215" title="Byte-Identical or Bust" %}
{% endviz %}

Under the hood the server writes one entry per marker, a hash of the prefix that ends there. On a new request it computes the hash at your marker and, if nothing matches, walks back one block at a time, checking at most 20 positions. Changes to `tool_choice` or to images affect only message blocks, and changing thinking parameters always invalidates message blocks. With diagnostics on, a miss comes back with a reason such as `tools_changed`, `system_changed`, `messages_changed` or `model_changed`, plus `cache_missed_input_tokens`, an estimate and not a billing number. To change instructions mid-conversation, leave the tools and top-level system prompt alone and append a mid-conversation system message; it is not available on Claude Sonnet 5. Caches are never shared between organizations, and on the Claude API each workspace builds its own.

### A marker and a five-minute fuse

Caching is opt in. You put `"cache_control": {"type": "ephemeral"}` on the last block of the prefix you want kept. The first request pays to write the entry. By default it lives five minutes, and every hit refreshes it at no extra charge, so a busy conversation stays warm.

{% viz scene="books/prompt-caching/chapter-3" section="chapter-3" cue="0" from="0.000" to="111.281" title="A Breakpoint and a Five-Minute Fuse" %}
{% endviz %}

Instead of marking a block you can add one `cache_control` field at the top level of the request; the system places the breakpoint on the last cacheable block. A one-hour lifetime is also available. You can set up to four breakpoints. If a growing conversation pushes the marker 20 or more blocks past the last write, the lookback misses it; in the docs' example, turn 3 has 35 blocks and the entry sits at block 15, one position outside the window, so a second breakpoint at block 15 is needed. An entry is available only after the first response starts, so parallel requests should wait. Prompts below a model's minimum length are processed without caching and with no error: 512 tokens on Fable 5.2 and Opus 5.6, 4,096 on Haiku 4.5.

### The crossover math

The usage block splits input into fresh tokens, cache writes and cache reads, and the total is the sum of the three. A five-minute write costs 1.25 times the base input price, a one-hour write costs 2 times, and a read costs 0.1 times on most models. Counting in units of one full read of the prefix, caching costs 1.25 + 0.1 × (n − 1) after n requests, against n without it.

{% viz scene="books/prompt-caching/chapter-4" section="chapter-4" cue="0" from="0.000" to="93.707" title="The Crossover Math" %}
{% endviz %}

The two lines cross at about 1.3 requests. After 100 requests it is 11.15 against 100, about nine times cheaper. Reads cost less on some models: 0.05 times base on Opus 5.6, Opus 5.5, Sonnet 5.6 and Sonnet 5.5, and 0.025 times on Fable 5.2, Mythos 5.2, Fable 5.1 and Mythos 5.1. For Opus 5.6 that is $4 per million tokens at base and $0.20 for a hit. The premium is lost when nothing reads the prefix before it changes or expires: each request pays a fresh write and never gets a read, 1.25 × 100 = 125 against 100.

### The agent's bill

Take an example agent with ten turns, a 4,000-token base and about 3,000 new tokens a turn. Uncached, it is billed 175,000 token units of input. Cached, turn one writes the 4,000 at 1.25 times, which is 5,000; each later turn reads the earlier transcript at 0.1 and writes only the new 3,000 at 1.25. That adds up to 53,150, about 70 percent less.

{% viz scene="books/prompt-caching/chapter-5" section="chapter-5" cue="0" from="0.000" to="132.155" title="The Agent's Bill, Before and After" %}
{% endviz %}

For turn two that is 400 + 3,750 = 4,150 against 7,000. The `input_tokens` field counts only tokens after the last breakpoint, so a request's total input is `input_tokens` plus `cache_creation_input_tokens` plus `cache_read_input_tokens`. The 70 percent applies to this made-up agent at the standard rates; real savings depend on the model's read price and on requests arriving inside the cache lifetime. The docs say a hit reduces processing time and cost, but give no latency figure.

### Where this comes from

This rests on Anthropic's prompt caching and cache diagnostics documentation, the Messages API reference, and the source of the TypeScript SDK for message threads. The book leaves out other providers' caches, cloud-platform differences and the full table of minimum lengths. The agent numbers are arithmetic on invented sizes, not benchmarks.

**Main sources:** [Messages API overview](https://platform.claude.com/docs/en/api/messages) · [anthropics/anthropic-sdk-typescript](https://github.com/anthropics/anthropic-sdk-typescript/tree/36669d1d1fb1e2fc17c687b97b3cf6291d5ee919) · [Prompt caching pricing note](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) · [Introduction](https://platform.claude.com/docs/en/build-with-claude/cache-diagnostics)
