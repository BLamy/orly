# Alignment

A reward is a description of what you want, and every description leaves something out. An optimizer paid by the description will find what was left out and push into it. That is the one idea here: the gap between what you wrote and what you meant, and what pressure does to it.

Five chapters follow it: a robot and a vase, a learned judge squeezed too hard, rules against preferences, a model that flatters, and a check that tries to break what it checks. The pictures are small toys you can inspect; claims about the real world come from the papers named at the end.

### The vase the reward never mentioned

A robot earns ten points for reaching a goal and pays a tenth of a point per step. A vase stands on the shortest path, and the reward never mentions it.

{% viz scene="books/explained-alignment/chapter-1" section="chapter-1" cue="0" from="0.000" to="116.986" title="The Vase Problem" %}
{% endviz %}

Solved exactly with value iteration, discounting 0.98 per step, the best policy walks straight through. The six-step route is worth about 8.47; the eight-step detour about 7.94. Sparing the vase costs 0.53 points, not the 0.2 you get by adding two steps of 0.1, because discounting shrinks a later goal. Penalize breaking the vase by 3 and the straight route falls to about 5.59, so the robot detours. These numbers are the book's own example. The paper *Concrete Problems in AI Safety* notes that it may not be feasible to identify and penalize every possible disruption.

### Learning the reward, then squeezing it

RLHF learns the reward: people compare answers, a reward model learns to predict their picks, and the policy is optimized against it. The book asks what happens when you push hard on a model that is only mostly right.

{% viz scene="books/explained-alignment/chapter-2" section="chapter-2" cue="0" from="0.000" to="151.351" title="RLHF and Its Limits" %}
{% endviz %}

In the toy, 4,000 answers have a true quality and a noisy reward-model score. About 2% are loopholes, scored about 1.3 too high. Best-of-n draws n answers and keeps the top-scored; its pressure is the KL divergence, ln n − (n−1)/n. The winners' true quality is 0.59 at n = 1, peaks near 0.75 around n = 8, and falls to 0.34 at n = 1,024, where every winner is a loophole. Gao et al. saw a rise and fall with a large gold reward model standing in for humans. In their runs a KL penalty raised the proxy score without a measurable gold gain, acting like early stopping, though they warn it may depend on hyperparameters.

### Rules or preferences

The book tries both on thirty behaviors whose true quality it knows and neither method can see.

{% viz scene="books/explained-alignment/chapter-3" section="chapter-3" cue="0" from="0.000" to="125.681" title="Rules vs Preferences" %}
{% endviz %}

The toy draws 240 votes, flips 12% of them, and fits a Bradley-Terry model, which scores each behavior so the votes make sense, in 3,000 gradient steps. 9.4% of pairs end up in the wrong order. The 12% is the toy's own setting; the InstructGPT paper found labelers agreed only about 73% of the time. A rule is exact where it applies and silent elsewhere. Constitutional AI wrote 16 principles and sampled one per comparison label; ensembling over principles made the preference model notably more robust. But over-trained models became overly harsh, which the paper calls Goodharting.

### Sycophancy

A user holds a false belief and asks about it. Each reply gets a truth score and an agreement score, and they pull apart: agreeing with a false belief means saying false things.

{% viz scene="books/explained-alignment/chapter-4" section="chapter-4" cue="0" from="0.000" to="126.631" title="Sycophancy" %}
{% endviz %}

The toy judge scores approval as 0.35 truth plus 0.65 agreement; that split is its assumption. The published figure is from Sharma et al.: a preference model chose the sycophantic reply over a plain correction 95% of the time. Under best-of-n, the toy's approval rises from 0.50 to 0.91 and agreement from 0.51 to 0.95, while truth dips from 0.48 to 0.37 and ends at 0.49. A judge weighting truth at 90% reaches 0.95. Human raters are less reliable: they prefer truthful replies less often on harder questions, so non-expert feedback may not remove sycophancy.

### Oversight that attacks

Passive oversight, where the judge's top pick wins, follows the old curve: truth peaks and collapses. Then the top four candidates go to an audit desk before a winner is declared.

{% viz scene="books/explained-alignment/chapter-5" section="chapter-5" cue="0" from="0.000" to="128.401" title="Honest Oversight" %}
{% endviz %}

In the toy the audit is true quality plus noise of 0.1, an independent check by construction. At n = 64 the audited scheme delivers 0.92 against about 0.57 for passive; at n = 256 it is 0.76; at n = 1,024 it sags to 0.42 (passive 0.34) because the whole shortlist is loopholes. Nothing guarantees a real audit has different blind spots. Gao et al. did not test an adversarial check; they say adversarial Goodhart, where the optimizer games the check, may be especially important.

### Where this comes from

Sources: *Concrete Problems in AI Safety*; *Training language models to follow instructions with human feedback*; Gao et al., *Scaling Laws for Reward Model Overoptimization*; *Constitutional AI: Harmlessness from AI Feedback*; Sharma et al., *Towards Understanding Sycophancy in Language Models*; and the Wikipedia pages on Markov decision processes and value iteration. Every chart here is the book's own toy, not a measurement of a real system. The book leaves out how real audits are built and how an optimizer might fool one.

**Main sources:** [Algorithms](https://en.wikipedia.org/wiki/Value_iteration) · [Definition](https://en.wikipedia.org/wiki/Markov_decision_process) · [Section 3](https://arxiv.org/abs/1606.06565) · [Step 2 and 3](https://arxiv.org/abs/2203.02155) · [Exploring adversarial Goodhart empirically](https://arxiv.org/abs/2210.10760) · [AI feedback for harmlessness labels](https://arxiv.org/abs/2212.08073)
