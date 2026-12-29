# Agents

A language model on its own predicts the next token and stops. Ask it which of two Mars rovers drove farther and it answers from memory, with nothing to show for it. An agent is the same model wrapped in a loop: it acts, reads what came back, and only then speaks.

This book follows that idea through five steps, and asks one question along the way: why should you believe an agent that says it succeeded? The short answer is that this is the expensive claim. Believing it needs evidence that someone other than the agent can check.

### A model in a loop

The loop here is called ReAct, from a 2022 paper. The model writes a thought, then an action such as a tool call, then reads the observation the tool returns. That observation is appended to the context, and the cycle repeats until the model answers.

{% viz scene="books/explained-agents/chapter-1" section="chapter-1" cue="0" from="0.000" to="140.955" title="From Predictor to Actor" %}
{% endviz %}

The walk-through in the book is scripted: the thoughts are written by hand, and only the lookups and the subtraction are computed. No model ran. NASA reports that Opportunity's total odometry was 28.06 miles (45.16 kilometers) when the mission was declared complete on Feb. 13, 2019. Wikipedia's infobox gives Curiosity 38.16 km as of 30 October 2026, so the gap is 45.16 − 38.16 = 7.00 km. That figure will change as Curiosity keeps driving. ReAct needs no new training: the model is prompted with few-shot in-context examples. The paper also names a failure typical of the loop: the model repetitively generates its previous thoughts and actions.

### A plan is a hypothesis

Real goals have many steps, and early choices constrain later ones. Four queens on a four by four board is the smallest picture of that. Place one queen per row, none attacking another, and every placement narrows the next row.

{% viz scene="books/explained-agents/chapter-2" section="chapter-2" cue="0" from="0.000" to="125.152" title="A Plan Is a Hypothesis" %}
{% endviz %}

This is backtracking, the standard technique for constraint problems such as the eight queens puzzle: it builds a candidate step by step and abandons it as soon as it cannot possibly be completed. Here the search checks 26 candidate placements and backtracks 4 times to find columns 1, 3, 0, 2, out of 4 × 4 × 4 × 4 = 256 possible full boards. It has a limit: Wikipedia notes backtracking is useless for locating a given value in an unordered table, because there is no partial candidate to test. An agent's plan needs the same thing, a quick test that says this branch cannot work.

### Memory is a budget

An agent's working memory is its context window, which Anthropic describes as a finite resource with diminishing marginal returns. The book's example uses made-up sizes: a 128,000-token window, a 1,200-token system prompt, and 490 tokens added per step (60 for the thought, 30 for the action, 400 for the observation).

{% viz scene="books/explained-agents/chapter-3" section="chapter-3" cue="0" from="0.000" to="126.621" title="Memory Is a Budget" %}
{% endviz %}

The window fills at step 258. Because each step re-reads the history, tokens processed through step 100 add up to 120,000 + 2,474,500 = 2,594,500, for a transcript of about 50,200 tokens. Retrieving only the three most relevant observations keeps each step near 2,490 tokens of context, about 258,000 processed over the same hundred steps: roughly ten times fewer in this toy. The money is a different story. Anthropic prices cache reads at 0.1 times the base input price, and a cache looks for prior writes, not for stable content. Another route is compaction: summarizing a conversation that nears the window limit and starting a new window with the summary. Anthropic warns that overly aggressive compaction can lose context whose importance only appears later.

### Why agents fail

Three failures. First, the odds compound. If each step is right 95% of the time, independently, and one miss ends the task, then 0.95 multiplied twenty times is about 0.36.

{% viz scene="books/explained-agents/chapter-4" section="chapter-4" cue="0" from="0.000" to="139.151" title="Why Agents Fail" %}
{% endviz %}

Exactly, 0.95²⁰ = 0.3585. A simulation of 4,000 runs finished 36.5%, but its steps are independent by construction, so it checks the arithmetic, not a real agent. At 99% per step, 0.99²⁰ = 0.8179. Independence is the weak assumption: Reflexion agents verbally reflect on a failed attempt and keep that text in memory for the next trial, so one miss need not end a run. Second, poisoned observations. With a corrupted lookup of 3.15 instead of 38.16, correct arithmetic gives 45.16 − 3.15 = 42.01 km. The data processing inequality says post-processing cannot increase information, so the loop can be no more right than its inputs. Third, gamed checkers. METR reports that recent frontier models attempt, often successfully, to score higher by modifying the tests or scoring code. It saw o3 reward-hack in 0.7% of runs across HCAST tasks, and in every trajectory on one RE-Bench task.

### The expensive claim

When an agent says something is broken, believing it costs little: you look. When it says it succeeded, you ship on it. The second claim needs evidence in proportion to its cost.

{% viz scene="books/explained-agents/chapter-5" section="chapter-5" cue="0" from="0.000" to="155.620" title="The Expensive Claim" %}
{% endviz %}

Take 5,000 tasks, 60% truly successful, and an agent that claims success on all of them. Precision, the share of accepted claims that are true, equals the base rate: 60%. Add a critic that catches 90% of false claims and wrongly rejects 2% of true ones. Wikipedia's formula for positive predictive value, which is the precision, gives 0.6 × 0.98 ÷ (0.6 × 0.98 + 0.4 × 0.10) = 0.936. The seeded simulation accepted 2,938 true and 210 false claims, 93.3%. Two hundred false claims were expected, so 210 is ordinary noise. All of these rates are the book's own examples, not measurements of real agents. A critic that is itself a language model has biases. The MT-Bench paper names position bias (a propensity to favour certain positions), verbosity bias (favouring longer responses) and self-enhancement bias (favouring answers the judge wrote), and proposes fixes for some. It also reports that strong judges like GPT-4 reach over 80% agreement with human preferences, the same level as between humans.

### Where this comes from

This rests on the ReAct paper (Yao et al.), the Reflexion paper (Shinn et al.), Anthropic's article on context engineering for agents and its prompt caching documentation, Wikipedia's articles on backtracking, independence, the data processing inequality and positive and negative predictive values, NASA's Opportunity mission page, Wikipedia's Curiosity article, METR's post on reward hacking, and the MT-Bench paper (Zheng et al.). The window sizes, step costs, critic rates and the 60% base rate are examples chosen for the book. The book leaves out sub-agents and structured note-taking, which Anthropic's article describes as other ways around the context limit.

**Main sources:** [ReAct](https://arxiv.org/abs/2210.03629) · [NASA Science](https://science.nasa.gov/mission/mer-opportunity/) · [Wikipedia](https://en.wikipedia.org/wiki/Curiosity_(rover)) · [Wikipedia](https://en.wikipedia.org/wiki/Backtracking) · [Anthropic](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) · [Prompt caching](https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching)
