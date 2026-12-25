# Two Models, One Log

**Paper:** [WorkX: A Privacy-first and Cost-efficient AI Assistant](https://arxiv.org/abs/2612.36899) by DreamX Team : Yong Wang, Xiangxiang Chu, Ziyu Ma and 10 others · [Hugging Face](https://huggingface.co/papers/2612.36899), paper of the day for December 23, 2026 · [code](https://github.com/AMAP-ML/WorkX)

Ask a desktop assistant to build a report from your files and, by default, a big model in a data center does the work. Your documents travel there and every word is billed. Your laptop can run a small model of its own, but it is weaker. WorkX, from the DreamX team at Alibaba's AMAP group, tries to use both inside one conversation by picking a model for each turn. The interesting engineering isn't the picking. It's what the second model gets to know about the turns the first one did.

### One long task, many kinds of turn

A long task on your computer is a chain of turns, and the turns are not equal. In the paper a turn is your request, the tool calls made for it and the final answer. Building a sales report from several files is heavy work. Explaining why one order was left out of it is light work. Sending both to the same cloud model means paying, in money and in privacy, for the light turns as well.

{% viz scene="books/two-models-one-log/chapter-1" section="chapter-1" cue="0" from="0.000" to="107.876" title="Everything Goes to the Cloud" %}
{% endviz %}

The paper names three things that make a practical hybrid agent hard: routing that adapts as models change, keeping a task going when the model underneath it switches, and running a model on a laptop without cooking it. This book follows the first two. The third gets a short note at the end.

### A router that scores each request

A small classifier on the laptop reads the request and up to two earlier exchanges and predicts a reasoning level from one to four and a tool-use level from zero to three, the four levels standing for zero, one to three, four to ten, and eleven or more expected tool calls. The reference implementation adds one to the tool-use level so the two scales match, keeps the higher, and compares it with a cutoff. When both models are available, everything above the cutoff goes to the cloud; if only one can take the input, the router uses that one.

{% viz scene="books/two-models-one-log/chapter-2" section="chapter-2" cue="0" from="0.000" to="107.072" title="A Router for Every Turn" %}
{% endviz %}

The classifier also predicts the task's domain, and the paper sketches how the same idea would extend to more than two models: index models by domain and difficulty, pool the ones at or above the estimated level, and choose the cheapest. That extension is described, not tested. The experiments use one laptop model and one cloud model.

### Two models, one log

Both models write to one session log, but each reads through its own window onto it. A model keeps its own tool calls and results, and, by default, sees only the request and final answer from turns the other model took. Each also trims its own window to fit its own limit.

{% viz scene="books/two-models-one-log/chapter-3" section="chapter-3" cue="0" from="0.000" to="103.310" title="What the Laptop Gets to Read" %}
{% endviz %}

When work moves back to the laptop, restarting from scratch would be slow, so WorkX also saves the model's internal state between turns and reuses it. In the authors' 14-turn replay, prefix hit rates above 88 percent cut the mean time to the first token by 81.1 percent for the small model and 80.6 percent for the larger one. Because the full log is kept, the desktop app can still show you every tool call, whichever model made it.

### What it saves, what it loses

The authors compared hybrid and cloud-only runs over the first nine of ten simulated conversations, 79 turns in each setup. Both setups used GPT-6 Sol in the cloud, hybrid used MiniCPM-V-4.7-35B-A3B on the device, and a different model, GPT-6 Astra, graded every turn without knowing which setup it came from. The cloud-only runs were archived, not rerun. The score out of 100 combines task completion (40 percent), correctness and grounding (40 percent) and continuity and revision (20 percent).

{% viz scene="books/two-models-one-log/chapter-4" section="chapter-4" cue="0" from="0.000" to="111.880" title="What It Saves, What It Loses" %}
{% endviz %}

The score fell most on the 40 turns the laptop handled alone (96.12 for cloud-only, 77.60 for hybrid, at matching turn positions), and those comparisons depend on the router's choices. The paper's evidence on keeping the thread is a few described cases, such as the cloud model separating candidate count from the loss decay factor and the laptop model setting both to one; it reports no count of such failures. The bill fell by less than the token count (38.05 percent against 42.61 percent) because each remaining cloud token cost about 8 percent more, partly since fewer of them were discounted repeat reads. Only one of the nine conversations used more cloud tokens in hybrid mode than in cloud-only mode. Separately, the authors report that cloud-only WorkX scored 71.61 against 68.71 for Codex on Harness-Bench, using their own runs, and that on an Apple M5 Pro their on-device optimizations sped decoding up 2.83 times and 3.40 times on their two small models, compared with each model's unoptimized baseline. Those on-device tests were run apart from the hybrid experiment.

### Where this comes from

The paper is "WorkX: A Privacy-first and Cost-efficient AI Assistant" by the DreamX Team (Yong Wang, Xiangxiang Chu and colleagues at AMAP, Alibaba Group). The project's repository, github.com/AMAP-ML/WorkX, holds the app's README and docs and links to a macOS installer. What is still open, by the authors' own account: routing that looks at a whole trajectory instead of one turn's difficulty, and handing context across models so the second one follows the first one's decisions. The evidence here comes from nine simulated conversations graded by another model, so real users' work remains untested.
