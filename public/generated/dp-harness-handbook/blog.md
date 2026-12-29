# The Harness Handbook

An agent is more than its model. Around the model sits a harness: the code that builds prompts, keeps state, calls tools and runs the loop. Harnesses keep changing, so someone is always asking for a change like "adjust how the agent remembers past tool results". The request says what should happen. It does not say where. Codex's harness spans 2,267 files, more than 34,000 functions and nearly 160,000 code connections, and one behavior can sit in several non-adjacent places in it.

The Harness Handbook paper calls the job of finding all those places behavior localization, and names it the central bottleneck in evolving a harness. Its answer is a map organised by what the harness does, with every entry tied to the code. This article follows the book: what the map looks like, how it is built, and what the authors measured.

### Why the planner gets lost

A coding agent cannot hold a large repository in its context at once. It explores step by step, reading files and searching, and it can still miss code that is scattered or rarely run. The edit is rarely the hard part. Finding every site is.

{% viz scene="books/dp-harness-handbook/chapter-1" section="chapter-1" cue="0" from="0.000" to="74.466" title="Where Does the Behavior Live?" %}
{% endviz %}

The paper measures this. Against reference plans written by Opus 4.8, a baseline planner found 55.4% of the right files on Codex and 74.7% on Terminus-2 (file-level recall). On Codex, 37.0% of its plans had zero overlap with the reference at file level. These are plans compared with a stronger model's plans, not proof that the final code would be wrong.

### Three levels of zoom

The Handbook has three levels. L1 is the system overview: architecture, execution model, major stages and global data flow. L2 describes one stage: its responsibilities, inputs and outputs, dependencies and local state. L3 opens one unit: its logic, state changes, exception paths and the exact file and line range of the code. A reader moves down only when the task needs it.

{% viz scene="books/dp-harness-handbook/chapter-2" section="chapter-2" cue="0" from="0.000" to="85.145" title="Three Clean Levels" %}
{% endviz %}

The authors call the navigation workflow Behavior-Guided Progressive Disclosure (BGPD). It does not skip the code. It follows L1, L2 and L3 to candidate locations, then checks them against the current repository. Every active L3 locator must still resolve to the real code. If one does not, the entry is frozen and left out of localization until it is refreshed. The project page's example is a unit called "Confirm before file deletion", with evidence in five files, and edge cases such as headless mode and auto-approval that need separate review.

### How the map is built, and what it gains

Nobody writes the Handbook by hand. Phase one parses the code into a program graph of functions and calls, with no model involved. Phase two sorts the functions into stages: a proposal, a review, and repeated rounds. Phase three turns the result into the three levels, with each L3 entry linked to a real code location.

{% viz scene="books/dp-harness-handbook/chapter-3" section="chapter-3" cue="0" from="0.000" to="89.557" title="Built, and It Pays Off" %}
{% endviz %}

The loop is bounded. Rounds stop when assignments match the previous round and nothing is waiting, or when the organization budget runs out, which leaves gaps visible. In the file-based mode used for Codex, the default variant, `oneshot`, makes one stage draft and one file-assignment pass. The test used two harnesses with 30 requests each, the same planner model (DeepSeek-V4-Pro) in both arms, and three judges: GPT-5.5, Opus 4.8 and DeepSeek-V4-Pro. Win rates rose from 28.3% to 38.3% on Codex and from 26.7% to 45.6% on Terminus-2. A win needs a score gap of at least 3 points, so ties exist. The gain on Codex was 10.0 points for every judge; on Terminus-2 it ranged from 13.3 to 26.7. Planner tokens per request fell from 0.102M to 0.089M on Codex and from 0.058M to 0.053M on Terminus-2. The gains were smaller on Codex for some measures: against GPT-5.5's reference plans, file recall moved only from 49.4% to 49.8%.

### Where this comes from

This rests on the paper "Harness Handbook: Making Evolving Agent Harnesses Readable, Navigable, and Editable" (arXiv 2607.13285), the authors' project page, and their code repository. What it leaves out: the evaluation scores edit plans written by one planner model, judged by language models. It does not test whether the edits work. The authors name using the Handbook so that a harness improves itself as their next step, not a result. Only two harnesses were tested.

**Main sources:** [arXiv abstract URL of the paper titled 'Harness Handbook](https://arxiv.org/abs/2607.13285) · [Part 04](https://ruhan-wang.github.io/Harness-Handbook/) · [Ruhan-Wang/Harness_Handbook](https://github.com/Ruhan-Wang/Harness_Handbook/tree/d913d8cd6a5305f1070d15db656a530fea28cdf1)
