# The Long Game

*An O'RLY? visual explainer of **“MerchantBench: Benchmarking LLM Agents for Long-Term Coherence in E-Commerce Operations”** by Qiming Shi, Yulong Tao, Linbo Jin, Zhaolu Kang, Yibo Dou, Jiawen Zhu, Tianjun Pan, Shaokang Fu, Chengyu Wang, Siyue Li, Yaping Cheng, Di Weng, and Chengfu Huo. Stable paper ID: [arXiv:2607.28956](https://arxiv.org/abs/2607.28956) · DOI `10.48550/arXiv.2607.28956` · [Hugging Face Daily Paper](https://huggingface.co/papers/2607.28956) · [paper PDF](https://arxiv.org/pdf/2607.28956) · [official MerchantBench repository](https://github.com/KhanCold/merchantbench) at commit [`6a3dd978`](https://github.com/KhanCold/merchantbench/commit/6a3dd978985763fdca0c64c1dabdb63698b9c965) · [official project page](https://air.1688.com/kapp/next1688/merchantbench/). It was the #1 Hugging Face Paper of the Day for August 5, 2026, with 90 visible upvotes when selected, ahead of the runner-up at 81.*

Most agent benchmarks compress success into one short episode: answer a question, finish a checkout, or recover from one mistake. MerchantBench asks a different question. Can an agent run the same e-commerce store for 365 simulated days while old pricing, sourcing, inventory, and cash decisions keep changing what becomes possible next? The official repository supplies the simulator, merchant-tool interface, human playground, SDK, and evaluation runner used to make that question executable.

### Chapter 1 · A Year Is the Task

MerchantBench begins with one persistent store rather than a sequence of reset tasks. Its state includes cash, deposit, listings, orders, supplier relationships, and store reputation. A decision is therefore not successful merely because it looks locally sensible; it enters a ledger that the next decision inherits.

{% viz scene="books/merchantbench/chapter-1" section="chapter-1" cue="0" from="0.000" to="66.480" title="A Year Is the Task" %}
{% endviz %}

The default scenario in `env/scenarios/default.yaml` sets `horizon_steps` to 8,760. In `env/core/simulator.py`, each step advances the world by one simulated hour, updating the processes that do not wait for the agent: demand, orders, suppliers, logistics, settlement, and hazards.

The agent is activated every 12 hours, not every hour. Between decision windows the environment continues to move. The paper calls this a partially observable, long-horizon process: future demand, latent product and supplier risks, and recovery schedules are not handed to the policy as simulator state.

An early listing or price change alters later traffic and orders; those orders change available cash, delayed receivables, penalties, and rating. The wake shown here is not an invented module—it is the accumulated consequence of simulator transitions and the order lifecycle implemented in the repository.

The control horizon and the accounting horizon are deliberately different. After day 365 the simulator stops generating new demand, but pending orders continue until their terminal outcomes settle. The reported objective is final net assets after that ledger closes, rather than cash at an arbitrary cutoff.

### Chapter 2 · Cash Leaves Before the Truth Arrives

The most concrete source of delayed evidence is an order. In `env/core/order_manager.py`, an order begins by committing procurement cost from the store's cash. The simulator knows the product and supplier attributes that will shape the outcome, but the merchant sees only the evidence exposed through its tools.

{% viz scene="books/merchantbench/chapter-2" section="chapter-2" cue="0" from="0.000" to="65.465" title="Cash Leaves Before the Truth Arrives" %}
{% endviz %}

The default configuration gives the supplier a 48-hour promised dispatch window. Missing it marks the order late and applies the configured timeout penalty, but does not terminate the lifecycle. Dispatch and logistics can still move that same order through shipped and delivered states.

Delivery is not immediate revenue. The normal settlement delay in the scenario is at most 168 hours—seven days—and each order's delay is drawn somewhere between zero and that limit, so cash can remain in transit even after logistics reports success. That gap is why a balance snapshot, open-order view, and cash-pipeline query answer different questions.

Customer outcomes can later branch into a bad review, a refund with return, or a returnless refund. The order manager applies each branch's revenue, cost, penalty, and rating effects when the outcome realizes—not when the original listing decision was made.

Long-term coherence is therefore more than remembering that something went wrong. The agent must connect a realized outcome to its earlier sourcing, listing, or pricing choice, decide whether the evidence is representative, and update policy without discarding a viable store on one noisy event.

### Chapter 3 · Twenty-Six Levers, One Store

MerchantBench is designed so the agent reaches the simulator only through merchant tools, not the simulator object itself. That is a design intent: the Hermes agent can also run code, and the harness does no sandboxing. `env/tools/registry.py` registers the merchant interface, `env/tools/dispatch.py` executes permitted calls, and `env/tools/observation.py` constructs the observation delivered at a decision window. The control surface is intentionally narrower than the world it controls.

{% viz scene="books/merchantbench/chapter-3" section="chapter-3" cue="0" from="0.000" to="68.285" title="Twenty-Six Levers, One Store" %}
{% endviz %}

The repository registers 28 tools in total, including two trend helpers. The default benchmark denylist removes `market_brief` and `hot_search_terms`, leaving the 26 tools used in the paper's standard setting.

Sourcing calls reveal the current catalog, product details, and supplier profiles. They support comparison, but they do not reveal the environment's latent hazard parameters or future recovery schedule. Evidence must be accumulated from observations over time.

Listing and pricing tools mutate the active shelf. The default scenario caps active listings at 50, making attention and capital finite: adding one product can crowd out another, and a broad shelf can strand cash across too many weak bets.

Cash and order queries expose distinct slices of the ledger: available balance, store snapshot, open and updated orders, order details, and the cash pipeline. The visual keeps available cash, funds in transit, and receivables separate because the implementation and the decision problem do too.

The interface also includes performance and anomaly queries plus a memory document. `read_memory_doc` and `write_memory_doc` can preserve a strategy across a year, but persistence is not truth: a mistaken interpretation can be written and reused just as faithfully as a correct one.

`end_of_step` closes the agent's decision hook. The simulator then resumes hourly transitions until the next activation. Coherence lives in this repeated boundary: observe, act, close, and return later to evidence created by earlier mutations.

### Chapter 4 · Activity Is Not Coherence

Table 1 reports the strongest model configuration—Qwen3.7-Max with the Hermes framework—at a mean of 59.46 thousand RMB in final net assets over three runs; its runs vary widely, with a coefficient of variation of 55.1%. The rule-based baseline reaches 24.48 thousand, while the human mean reaches 217.61 thousand, from three participants without prior e-commerce experience.

{% viz scene="books/merchantbench/chapter-4" section="chapter-4" cue="0" from="0.000" to="85.042" title="Activity Is Not Coherence" %}
{% endviz %}

The paper also measures whether agents keep participating in sustained decision windows. Human operators act in 100% of those windows. Across tested model configurations, the sustained-window ranges span 10.6% to 99.4% under ReAct and 17.8% to 66.1% under Hermes. A high endpoint in one configuration does not erase the broad instability across models and frameworks.

For Qwen under Hermes, the effective-window rate falls from 62% in the first quarter to 37% in the fourth; under ReAct, the paper reports a fall from 68% to 23%. The decline matters because later windows contain the delayed evidence needed to revise earlier decisions.

The paper separates operational coherence from strategic coherence. An agent can keep issuing calls yet remain trapped in a false explanation. In one qualitative trajectory, Claude attributes weak sales to traffic concentration and contracts its shelf from 47 listings on day 54 to three by day 322.

Another trajectory shows Kimi declaring the store unrecoverable on day 104, then taking no environment action in 355 of the remaining 523 decision windows. That failure is visible only because the episode is long enough for a declaration to become a durable operating policy.

MerchantBench's result is not that more tool calls automatically produce profit. It is that long-term agent evaluation needs coupled measures: continued intervention, consistent objectives, revision under delayed evidence, and a terminal ledger that makes accumulated consequences unavoidable.

### Sources

- Shi et al., [“MerchantBench: Benchmarking LLM Agents for Long-Term Coherence in E-Commerce Operations”](https://arxiv.org/abs/2607.28956), arXiv:2607.28956, DOI `10.48550/arXiv.2607.28956`.
- [Hugging Face paper page](https://huggingface.co/papers/2607.28956), selected as the #1 paper for August 5, 2026 with 90 visible upvotes, ahead of the runner-up at 81.
- [Official MerchantBench source repository](https://github.com/KhanCold/merchantbench), grounded at commit [`6a3dd978985763fdca0c64c1dabdb63698b9c965`](https://github.com/KhanCold/merchantbench/commit/6a3dd978985763fdca0c64c1dabdb63698b9c965).
- [Official MerchantBench project page](https://air.1688.com/kapp/next1688/merchantbench/).
