# Where Examples End

**Paper:** [BDH-CQ: In-Context Learning with Recurrent Latent Reasoning](https://arxiv.org/abs/2608.09888) by Björn Engdahl, Adrian Kosowski, Jan Chorowski and 6 others · [Hugging Face](https://huggingface.co/papers/2608.09888), paper of the day for August 11, 2026 · [code](https://github.com/pathwaycom/arc-task-gen)

Most reasoning models think by writing: every step of the thinking comes out as words, and every word adds waiting and computing. BDH-CQ, from a team at Pathway, takes a different route. It reads a puzzle's examples into a running memory, thinks about the new puzzle as a list of numbers with no words at all, and writes down only the answer. This post follows one question through the paper: if a model learns a rule only from examples, how far past those examples can it carry the rule?

### A rule nobody wrote down

The paper tests the model on ARC, a set of small colored-grid puzzles where each puzzle hides a new rule that only its few examples reveal. In the first puzzle in the paper, the answer marks the cells that are colored in both halves of the grid. Nothing tells you that, and nothing names it.

{% viz scene="books/where-examples-end/chapter-1" section="chapter-1" cue="0" from="0.000" to="86.693" title="A Rule Nobody Wrote Down" %}
{% endviz %}

The usual chatbot approach is to write out its thinking, word by word. That works, but as the chains of words grow so do the waiting and the computing. The paper's bet is that a puzzle like this does not need words in the middle.

### Reading, then thinking in silence

The model reads each example in turn and updates a running memory: each new version is worked out from the old memory and the next example by the same fixed step, whose exact rule the paper keeps private. When the new grid arrives, it turns it into a long list of numbers and runs that list through the same step several times, guided by the memory. Only the last list is turned back into a grid.

{% viz scene="books/where-examples-end/chapter-2" section="chapter-2" cue="0" from="0.000" to="101.435" title="Reading, Then Thinking in Silence" %}
{% endviz %}

No settings change when a new puzzle arrives. For the puzzles it is graded on, the names and the worked examples were kept out of training, and the paper treats the examples it reads as what specify each task. On a second puzzle set the authors also checked that scrambling the task names and mixing the batches left the score essentially unchanged. The authors do not publish the exact update rules or training recipe; the paper says these remain proprietary.

### Where the examples stop

To see how far a rule carries, the authors built fresh puzzles and made the test harder than the examples in one way at a time: longer sorts, deeper nesting. Nesting holds up one frame past the examples and slips at five frames deep, to 29 right out of 36. Sorting holds through five bars, then falls away: with two tries, 29 of 36 right at six bars, 8 of 24 at seven and 1 of 24 at eight.

{% viz scene="books/where-examples-end/chapter-3" section="chapter-3" cue="0" from="0.000" to="107.162" title="Where the Examples Stop" %}
{% endviz %}

Then they added a single example at the hard size and left every test input identical. Counting two tries, deep nesting went from 19 of 24 to 24 of 24, though on the first try it barely moved (15 to 16 of 24). Sorting eight bars went from none to 13 of 24. The paper reads the nesting cliff as largely a failure to go beyond the demonstrated depth, while long sorting also has an execution problem that examples alone do not fix.

### The price and the limits

On the 400 public ARC-AGI-1 puzzles the 150-million-parameter model solves 29.5 percent with two tries each, at a computed cost of $0.00070 a puzzle. OpenAI's GPT 5.6 Luna, on its Low setting, scores 34.2 percent at $0.040, so the claim is about cost for the score, not the best score. In the paper's chart of ARC Prize leaderboard systems, none scores as high at this cost or less. The costs are not measured the same way: BDH-CQ's is computed from hardware time, while Luna's may be an API price.

{% viz scene="books/where-examples-end/chapter-4" section="chapter-4" cue="0" from="0.000" to="113.069" title="The Price and the Limits" %}
{% endviz %}

The paper is open about where it falls short. On a second puzzle set, ConceptARC, 52 of 160 puzzles had some test inputs right but not all, which the paper takes as evidence that the rule was not applied the same way to every input. In one family of hand-made puzzles, picking between two rules from a corner marker worked on 68 of 120 tasks (56.7 percent); in another, a needed value that no example showed was solved 0 of 120 times. Some rules, like pushing a seed to a wall, went past the examples: all 48 tests were right out to eight cells, though the examples stopped at three. In nesting and sorting, the rule stopped where the examples did, and with two tries one more example at the hard depth fixed nesting while sorting improved but stayed hard.

### Where this comes from

The paper is BDH-CQ: In-Context Learning with Recurrent Latent Reasoning, by Björn Engdahl, Adrian Kosowski, Jan Chorowski, Zuzanna Stamirowska, Przemysław Uznański, Junlin Jiang, Rohan Phadke, Remigiusz Kinas and Richard Zhong (arXiv 2608.09888). The code at github.com/pathwaycom/arc-task-gen generates the fresh puzzles used to test the model; it is not the model, whose weights and exact update rules are not released. Still open: whether these limits move with a bigger model, whether the results hold on the harder ARC-AGI-2, and how much of the gap on conditional rules is about the examples and how much is about the model.
