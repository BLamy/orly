# The Dropped Bottle

**Paper:** [Zetta $ζ$: An Efficient Closed-Loop Embodied Harness for Self-Evolving Physical Intelligence](https://arxiv.org/abs/2608.16590) by Xin Ding, Liang Mi, Mingzhe Huang and 12 others · [Hugging Face](https://huggingface.co/papers/2608.16590), paper of the day for August 20, 2026 · [code](https://github.com/air-embodied-brain/Zetta-Embodiment)

A robot that carries a bottle to a bowl, loses its grip on the way and keeps going to drop nothing into the bowl is an easy case to imagine, and the paper names object slippage as one kind of error that trained robot brains can't correct while they run. The paper behind this book, Zetta, asks what you can do about that without retraining the brain. Its answer is to leave the brain alone and add code around it: critics that watch the hand at every step, and short scripted repairs that run when a critic complains. Between runs, an AI agent writes and improves them from the robot's own failed attempts; the task's milestones are predefined, and in one simulated run a repair called a tool, GraspGen, to make a new grasp.

### The robot that can't tell it dropped something

Modern robot policies are trained on demonstrations and then run forward: look, choose a motion, repeat. The paper calls them open-loop: they lack the sensing to correct errors such as object slippage while they run. A large AI model can't fill in, because the paper puts physical decisions on a millisecond-level budget that large agentic models can't meet.

{% viz scene="books/dropped-bottle/chapter-1" section="chapter-1" cue="0" from="0.000" to="91.384" title="The Bottle Slips" %}
{% endviz %}

That leaves a gap: existing agent systems for robots only reflect after the attempt is over, when the bottle is already on the floor. The open question is whether the robot can improve from its failures while the brain stays exactly as it is.

### Watchers and repairs

Zetta adds three things around the frozen brain. A critic, a piece of code that runs faster than the brain, checks the hand's contact and drift every step. An orchestrator, a fixed AI model, decides whether the critic's note justifies interrupting. A recovery runs a short scripted repair, then hands control back only when the failure is cleared and the forces on the grip have settled.

{% viz scene="books/dropped-bottle/chapter-2" section="chapter-2" cue="0" from="0.000" to="110.365" title="A Watcher in Code" %}
{% endviz %}

None of these changes the brain's weights. The critics and recoveries are code, written by an agent between runs, so they can be read and checked.

### Why the first fix usually fails

The agent that writes the critics works from the robot's failed attempts. It sorts them, picks a typical one, and looks for the cause from the top down, touching fine-tuned numbers only if nothing higher up explains the failure. On the bottle task (LIBERO-Pro, redirected instruction, twenty held-out tries), a first patch meant to improve the approach moved success from 10% to 15%. A critic that checks the bottle stays in the hand took it to 95%.

{% viz scene="books/dropped-bottle/chapter-3" section="chapter-3" cue="0" from="0.000" to="108.111" title="Fix the Right Layer" %}
{% endviz %}

A repair is only kept if it passes a fresh run, fixes every failure in its group, and then holds up on runs the agent never saw. The kept repair is saved as plain files.

### Scores, and where they stop

On 18 simulated RoboCasa kitchen tasks, each scored on 50 setups the agent never saw, the frozen GR00T policy averaged 73.56% and the version with critics and repairs 93.56%. Skills learned on one stove task lifted three other pick-and-place tasks from 64% to 84% with no further learning. On LIBERO-Pro, whose settings change the instruction or move objects, the overall average rose from 32.00% to 71.13%. The abstract's 90.8% for LIBERO-Pro matches the average of the two Goal settings (92.5% and 89.0%), not the overall figure. Each LIBERO-Pro setting is scored on twenty held-out tries, and eight of the forty task settings stayed unchanged: three were already at 100%, four stayed at 0% and one stayed at 95%. The bottle task itself, Goal-T2, ended at 95% from a start of 10%.

{% viz scene="books/dropped-bottle/chapter-4" section="chapter-4" cue="0" from="0.000" to="108.938" title="What It Buys" %}
{% endviz %}

Everything here is simulation, each benchmark uses one base policy, and the authors list real robots as future work. The scores show the idea works in those settings, not that it will survive a real kitchen.

### Where this comes from

The paper is "Zetta: An Efficient Closed-Loop Embodied Harness for Self-Evolving Physical Intelligence", by Xin Ding, Liang Mi, Mingzhe Huang, Zixuan Wang, Chao Zhang, Zixu Hao, Fu Chen, Xiangyu Li, Yikai Zheng, Yaoyu Guo, Weijun Wang, Kun Li, Hao Wu, Yunxin Liu and Ting Cao, from the Institute for AI Industry Research at Tsinghua University and Z-Trans AI (arXiv 2608.16590). The code is at github.com/air-embodied-brain/Zetta-Embodiment. The paper also describes Z-Infra, the rollout system that raised valid throughput from 1.7 to 35.1 episodes a minute, which this book leaves aside. Still open: whether the same watchers survive sensor noise and hardware wear on a real robot, and how far one robot's learned skills carry to tasks that look nothing alike.
