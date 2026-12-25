# The Turn That Mattered

**Paper:** [AgentOPSD: Recursive Self-Distillation for Agentic Reinforcement Learning](https://arxiv.org/abs/2608.05987) by Zi-Han Wang, Zhengxi Lu, Zhiyuan Yao and 10 others · [Hugging Face](https://huggingface.co/papers/2608.05987), paper of the day for August 7, 2026 · [code](https://github.com/ZethWang/AgentOPSD)

Reinforcement learning has a bookkeeping problem. An agent in a text house might take dozens of turns to cool a tomato and put it on the counter, and it only learns whether it worked at the very end. The usual training method then hands every turn the same share of the result. This paper, AgentOPSD, asks which turns actually mattered, and answers by reading each turn twice, once with a training-only hint, and watching how the agent's running belief in success moves.

### One score for every turn

Start with the setup. An agent plays a household task in text, one action and one reply at a time, and the only feedback is a one or a zero at the end.

{% viz scene="books/the-turn-that-mattered/chapter-1" section="chapter-1" cue="0" from="0.000" to="113.936" title="One Score for Every Turn" %}
{% endviz %}

The standard method, GRPO, compares several attempts at the same task and gives every turn of an attempt the same push. That cannot tell the turn that cooled the tomato from a pointless stroll, and it gets worse the longer the task runs.

### A belief that moves

The authors' fix needs no new network. The same model scores each turn twice, once as normal and once with a hint that only exists in training.

{% viz scene="books/the-turn-that-mattered/chapter-2" section="chapter-2" cue="0" from="0.000" to="110.543" title="A Belief That Moves" %}
{% endviz %}

The gap between the two, summed over a turn, is evidence. Evidence moves a running belief that the attempt will succeed, starting from the group's win rate, and how far a turn moves it is that turn's credit.

### Why a gap isn't credit

The obvious shortcut is to use the raw gap as credit. The paper shows why that is worse: the same evidence matters less once the belief has nearly maxed out.

{% viz scene="books/the-turn-that-mattered/chapter-3" section="chapter-3" cue="0" from="0.000" to="109.142" title="Why a Gap Isn't Credit" %}
{% endviz %}

The credit is used gently. Each turn's push is tilted by at most ten percent against the attempt's own push, and never flipped in sign. In the ablations, dropping the outcome sign or the starting belief hurt more than scoring each turn by its gap alone, with no memory of earlier turns. In the authors' sweep of three settings, only the weight on the tilt had a systematic effect.

### What it buys

On ALFWorld with a 7B model, the paper reports 89.1 percent success against 81.2 for plain GRPO, and a flatter drop in success as tasks need more turns, across ALFWorld's six task types.

{% viz scene="books/the-turn-that-mattered/chapter-4" section="chapter-4" cue="0" from="0.000" to="114.294" title="What It Buys" %}
{% endviz %}

The paper is open about its limits: the belief is relative support, the teacher gap is a proxy that is exact only when success is rare, the hints come from a skill bank, and on four-turn Search-QA with the 7B model the lead over its two closest rivals is a fraction of a point.

### Where this comes from

AgentOPSD: Recursive Self-Distillation for Agentic Reinforcement Learning is by Zi-Han Wang, Zhengxi Lu, Zhiyuan Yao and colleagues at Tsinghua University, Zhejiang University and Meituan (arXiv 2608.05987), with code at github.com/ZethWang/AgentOPSD. What is still open: it is tested on two Qwen2.5 sizes and three environments, the slope on long tasks rests on six task types, its tables give one score per setting with no error bars, the teacher gap matches true evidence only when success is rare, the evidence is better scores rather than a check that the credited turns caused the wins, and the paper doesn't test how well the belief matches real chances of success, since it calls it relative support.
