# Practice That Pushes Back

**Paper:** [Co-Evolution in Agentic Systems: Toward Self-Directed Evolution Beyond Human Design](https://arxiv.org/abs/2608.10299) by Qing Zong, Jiayu Liu, Junhao Shen and 9 others · [Hugging Face](https://huggingface.co/papers/2608.10299), paper of the day for August 12, 2026 · [code](https://github.com/zongqing0068/awesome-co-evolution)

Most training of AI agents works like a practice list: fixed tasks, a fixed judge, and sometimes a fixed opponent. That works until the agent has learned everything the list can teach. This post follows one thread through a 2026 survey of co-evolution in agentic systems: what happens when the thing an agent practices against is allowed to learn too, how far that idea can be pushed, and where the survey itself says it stops.

### A list that runs dry

Picture a chatbot being trained to refuse harmful requests with a fixed list of tricky prompts. It improves until it refuses every prompt on the list, and then more practice teaches it nothing, because the list never changes.

{% viz scene="books/practice-that-pushes-back/chapter-1" section="chapter-1" cue="0" from="0.000" to="77.826" title="A List That Runs Dry" %}
{% endviz %}

The survey's authors connect this limit to the Red Queen effect: lasting progress needs both sides to adapt, not just one. They sort the whole field by how much of the practice a system is allowed to change.

### An opponent that learns

The first stage gives the learner a rival that also improves: an attacker writes jailbreaks while a defender learns to refuse them, and every gain by one side makes the other side's job harder.

{% viz scene="books/practice-that-pushes-back/chapter-2" section="chapter-2" cue="0" from="0.000" to="87.965" title="An Opponent That Learns" %}
{% endviz %}

The survey draws a careful line. Two agents merely talking, or competing without being updated, don't count. Co-evolution needs persistent changes in at least two units that reshape what each other learns next.

### The environment moves

The second stage lets the environment adapt: the tasks the agent gets, the feedback it is judged by, and even the world it practices in can all change as the agent does.

{% viz scene="books/practice-that-pushes-back/chapter-3" section="chapter-3" cue="0" from="0.000" to="107.052" title="The Environment Moves" %}
{% endviz %}

It also names the ways this goes wrong: an agent can game its judge, overfit to one partner, or watch its opponent fall into a few habits. And even here, a person still wrote the rule for how the changes happen.

### Changing the rule

The survey's cross-paper evidence shows evolving counterparts improve results in most settings, with smaller gains near a plateau. Its third stage lets the system revise the rule for how it changes, but only if that revision comes from how a co-evolving group is doing.

{% viz scene="books/practice-that-pushes-back/chapter-4" section="chapter-4" cue="0" from="0.000" to="105.486" title="Changing the Rule" %}
{% endviz %}

By that strict test only a little work qualifies, and the survey says so. It also leaves safety at the level of a wish list. The idea is clear; the proof that it works at the third stage is mostly still to come.

### Where this comes from

This book follows "Co-Evolution in Agentic Systems: Toward Self-Directed Evolution Beyond Human Design" by Qing Zong, Jiayu Liu, Junhao Shen, Zecong Tang, Linsi Wu, Yuxuan Liu, Rui Wang, Zhaowei Wang, Weiqi Wang, Cheng Qian, Xiusi Chen and Yangqiu Song (arXiv 2608.10299). The reading list behind the survey is at github.com/zongqing0068/awesome-co-evolution. It is a survey, so its evidence is borrowed from earlier papers rather than new experiments. Still open: how to evaluate systems where every part is changing, how to scale beyond small loops, and how to keep self-directed evolution safe and interruptible.
