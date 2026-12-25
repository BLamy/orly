# Checked Before Written

**Paper:** [LongHorizon-Harness: Advancing Long-Horizon Agents for Real-World Tasks](https://arxiv.org/abs/2608.01964) by Ziyu Ma, Hailang Huang, Shun Zou and 5 others · [Hugging Face](https://huggingface.co/papers/2608.01964), paper of the day for August 4, 2026 · [code](https://github.com/AMAP-ML/LongHorizon-Harness)

When an AI agent works on a computer for hours, two things tend to go wrong. It loses track of what it has already done, because its notes and its working history are the same long document. And it decides for itself when each step is finished, so a wrong call about its own work gets written down and everything after builds on it. This book follows LongHorizon-Harness, a design from Alibaba's AMAP group that takes both jobs away from the agent: the notes live in a separate record, and a separate checker decides what goes in it.

### The same click, again

The trouble is easiest to see in one run from the paper. An agent is working through what the paper calls a WebRTC simulcast-layer audit: a video stream sent in several layers, where it must find where one layer degraded, using browser charts and Wireshark, a network tool. A window in Wireshark stops responding. The agent notices, but the note sits inside its growing history, and it goes back to the same window for more than 400 steps without collecting the rest of the evidence. That run scores 0.59 out of 1.

{% viz scene="books/checked-before-written/chapter-1" section="chapter-1" cue="0" from="0.000" to="90.606" title="The Same Click, Again" %}
{% endviz %}

The authors name three problems of long jobs: mistakes that compound, context that rots as it grows, and loss of the task state. This case shows the second and third. A second problem is about grading. The agent that does a step also judges it, and a wrong judgment becomes a premise for later steps.

### Take the notes out

LongHorizon-Harness runs a Manage-Execute-Audit loop. A manager reads the task state, a structured record of requirements, artifacts and facts, and writes one small job with acceptance criteria. An executor, which the book calls the worker, does that job in a fresh context and its history is thrown away. A read-only auditor, the checker, inspects the real environment, and the manager updates the record only from what the auditor confirmed.

{% viz scene="books/checked-before-written/chapter-2" section="chapter-2" cue="0" from="0.000" to="110.460" title="Take the Notes Out" %}
{% endviz %}

Executors can be backed by existing tools such as Claude Code or Codex through a thin adapter, so the tools keep their own loops. The paper's limits for a run are 25 rounds, 1,800 seconds for the executor and 300 for the manager and the auditor in each round.

### Looks right, isn't

In one document task the baseline edited the file's XML directly, stopped when the headings looked right, and scored 0.00, because the job required the styles to be applied through LibreOffice (the paper states that requirement without saying why). Inside the loop, the auditor parsed the XML and confirmed the style on all 15 headings, for a score of 0.89. The auditor's prompt goes a step further and tells it to challenge the manager's acceptance criteria against the original request.

{% viz scene="books/checked-before-written/chapter-3" section="chapter-3" cue="0" from="0.000" to="105.920" title="Looks Right, Isn't" %}
{% endviz %}

Two honest costs come with this. Across WeaveBench, OSWorld 2.0 and Terminal-Bench 2.1 the auditor takes 19.4, 24.8 and 38.1 percent of the tokens (the paper does not say which share goes with which benchmark, and it counts output tokens only on OSWorld). And when the criteria are read wrongly, the paper says the harness can end with a confidently verified wrong answer.

### What it buys

On WeaveBench, with the same model and Claude Code underneath, the PassRate (the share of tasks scoring at least 0.8 out of 1) went from 51.8 to 80.7 percent. On the 17 Games tasks, the weaker model (Qwen 3.7-Plus) with the loop averaged 0.733, above the stronger model's (Claude Opus 4.7) 0.680 on its own. On Terminal-Bench 2.1 the same model went from 69.7 to 77.2 percent, and on the full 108 tasks of OSWorld 2.0 from 2.8 to 8.3 percent, which is 3 tasks fully completed against 9.

{% viz scene="books/checked-before-written/chapter-4" section="chapter-4" cue="0" from="0.000" to="117.621" title="What It Buys" %}
{% endviz %}

Not every category improved. Data-science, mathematics and video-processing tasks in Terminal-Bench went down, and some single tasks in the OSWorld 2.0 subset dropped from 1.0 to 0.0. For its negative Terminal-Bench results (it names mteb, data-science and video-processing at tag level) the paper's reading is that the official pass rule can depend on hidden thresholds or conventions the checker cannot recover from what it can see; it does not test that cause directly. All of these results are for the whole loop: the paper does not run the roles one at a time. Token cost depends on the model: about three times as many for Qwen on the Games tasks, a third fewer for Opus. The paper suggests, without testing it, that the stronger model needs fewer audit-and-replan rounds while the weaker one spends more on repeated execution and recovery.

### Where this comes from

The paper is LongHorizon-Harness: Advancing Long-Horizon Agents for Real-World Tasks, by Ziyu Ma, Hailang Huang, Shun Zou, Yong Wang, Shidong Yang, Yiming Hu, Fei Wei and Xiangxiang Chu (AMAP, Alibaba Group), arXiv 2608.01964. The code is at github.com/AMAP-ML/LongHorizon-Harness. What is still open: the WeaveBench and Terminal-Bench comparisons are the authors' own runs (the budget limited Terminal-Bench to three configurations of their own), but the OSWorld 2.0 baselines are the benchmark's published results, which use a GUI-only tool set against the loop's hybrid one, so that comparison is not matched; the official WeaveBench numbers use a different privilege setup and are only reference points; the OSWorld comparison with Claude Opus 4.7 covers a 34-task subset; and the paper does not test the manager, worker and checker one at a time, so we can't tell how much of the gain comes from each.
