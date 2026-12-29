# Test-Time Compute

Ask a language model the same hard question twice and you can get a right answer once and a wrong one the next time. Each answer is one draw from a spread of possible answers, so each is a lottery ticket. This book asks what happens when you buy more tickets, and the question running through it is: what do extra tries cost, and what do you need to cash them in?

The short answer is a checker. Without one, extra samples help for a while and then level off. With one, the share of problems you can solve keeps growing as you sample. The pictures use a small made-up suite of 300 problems we control; the real numbers come from published papers, and the text says which is which.

### One sample is a lottery ticket

A model samples its answer, so the same question can give different results. For any one problem there is a chance p that a single sample is right, and across a suite those chances run from nearly hopeless to nearly certain.

{% viz scene="books/explained-test-time/chapter-1" section="chapter-1" cue="0" from="0.000" to="121.417" title="One Sample Is a Lottery Ticket" %}
{% endviz %}

The chance that at least one of n independent samples is right is 1 − (1 − p)^n. At p = 0.20 and n = 16 that is about 97%. Our suite averages 49.7% on a single try, which hides this spread. Repetition does not open everything. On MATH with Llama-3-8B-Instruct, Brown et al. measured coverage rising from 82.9% with 100 samples to 98.44% with 10,000, so a small share stays locked. Majority voting over the same range moved only from 40.50% to 41.41%.

### Best-of-N and voting

With a pile of sampled answers there are two ways to pick one. If a checker can test each answer, keep one that passes. If not, let the answers vote and take the most common.

{% viz scene="books/explained-test-time/chapter-2" section="chapter-2" cue="0" from="0.000" to="109.520" title="Best-of-N and Self-Consistency" %}
{% endviz %}

The checker's curve is called pass at N, or coverage: the share of problems where at least one sample is right. Brown et al. say coverage is an upper bound on what any verifier can reach, so your samples set the ceiling and the checker decides how much of it you keep. Voting rewards the most common answer, which can be a confident wrong one. In our suite it flattens after four samples; on the models Brown et al. tested it plateaus beyond about 100. Checkers fail too: they found flaky tests in 11.3% of SWE-bench Lite problems, and results were similar without them.

### Grading steps, not answers

A reasoning model writes a chain of steps, and a right final answer can hide a wrong step. An outcome reward model grades only the end. A process reward model grades every step.

{% viz scene="books/explained-test-time/chapter-3" section="chapter-3" cue="0" from="0.000" to="124.460" title="Process vs Outcome" %}
{% endviz %}

Lightman et al. score a chain by multiplying its step probabilities. Our example uses the lowest step grade instead, which they found scores about the same (77.6% against 78.2%). The step grades come from people: their PRM800K set holds about 800,000 step labels across 75,000 solutions to 12,000 problems, and active learning made that data go 2.6 times further. The published gap is much smaller than our example's thirty points: at 1,860 samples their process judge solved 78.2% of problems and their outcome judge 72.4%. On grade-school math, Uesato et al. found the two led to similar results.

### Search over steps

If a step scorer exists, you do not have to wait for finished chains. Treat each step as a fork and search the tree. Greedy search keeps one path; beam search keeps several.

{% viz scene="books/explained-test-time/chapter-4" section="chapter-4" cue="0" from="0.000" to="119.933" title="Search Over Reasoning" %}
{% endviz %}

In our tree every fork has three children and exactly one is right. Real steps often have more than one valid way on, and Lightman et al. label some steps neutral for that reason. Greedy search found the right end in 11.4% of 4,000 trees, and beam width 16 in 76.6%, at 18 and 183 expanded nodes. Real models are less kind. Snell et al. found beam search beats best-of-N at small budgets, but as the budget grows the gain greatly diminishes. Choosing the method by question difficulty and budget can nearly beat best-of-N with up to four times less compute.

### Compute per answer

The last question is economic: when is it cheaper to sample a small model many times than to pay for a bigger one?

{% viz scene="books/explained-test-time/chapter-5" section="chapter-5" cue="0" from="0.000" to="135.306" title="The New Scaling Law" %}
{% endviz %}

In our example the big model is right whenever any of three small samples would be, and costs ten units against one. At a budget of ten units the big model is right about 75% of the time, while the small model with a perfect checker reaches about 90% with eight samples. That holds only when answers can be checked. Snell et al. also found extra thinking helps most on medium-hard questions, while pretraining is likely more effective on the hardest. Since the true answer is not available at deployment, they estimate difficulty from a learned verifier's scores, and those estimates sorted queries about as well as the true ones. OpenAI reports o1 improving with more reinforcement learning and more time spent thinking.

### Where this comes from

This rests on Brown et al., "Large Language Monkeys" (repeated sampling and coverage); Wang et al., "Self-Consistency Improves Chain of Thought Reasoning"; Lightman et al., "Let's Verify Step by Step"; Snell et al., on scaling test-time compute optimally; and OpenAI's "Learning to reason with LLMs". The curves in the pictures come from our own small suite, not from those papers. The book leaves out how step graders are trained in practice, what a query costs in dollars, and how a model decides on its own how long to think.

**Main sources:** [Introduction](https://arxiv.org/abs/2407.21787) · [Discussion](https://arxiv.org/abs/2203.11171) · [Section 4](https://arxiv.org/abs/2408.03314) · [Section 2.4](https://arxiv.org/abs/2305.20050) · [o1 announcement page](https://openai.com/index/learning-to-reason-with-llms/)
