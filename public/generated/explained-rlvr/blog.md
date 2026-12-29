# Verifiable Rewards

Imagine you want a model to write better code. The old way trains a second model to score answers the way a person would, then pushes the first model to score well. That second model, a preference judge, can be flattered: a fluent, confident answer scores high whether or not it works. This book covers the other way: let the code run. If the tests pass, the model gets a reward of one. If they fail, zero. That is reinforcement learning with verifiable rewards, or RLVR.

A check that runs cannot be charmed, but it can be gamed, because a test suite is only a sample of what the task needs. The book uses a small simulation, twelve invented strategies and one cheat, to show how a model learns from pass or fail, how a group of attempts can replace a second network, how a weak check gets exploited, and what makes a check safe to optimize.

### A judge that can be flattered, and one that cannot

Take 4,000 candidate answers to one coding task. In the book's simulation about 38% pass the tests and about 5% are confident nonsense: fluent, sure of themselves and wrong. These are made-up numbers, not a measurement of a real model.

{% viz scene="books/explained-rlvr/chapter-1" section="chapter-1" cue="0" from="0.000" to="140.250" title="You Can't Sweet-Talk a Test Suite" %}
{% endviz %}

Pick the best of n answers with a preference judge and accuracy climbs to 0.62 around eight samples, then collapses to 0.02 at 256, because 98% of the winners are confident nonsense. Pick with the tests instead and the chance that at least one of n draws is right is 1 − (1 − p)^n. With p = 0.376 that is 99.95% at sixteen samples. The Large Language Monkeys paper saw the same pattern with a real model: it solved 15.9% of SWE-bench Lite issues with one sample and 56% with 250. But tests are a sample too. EvalPlus extended HumanEval's tests by 80 times, and pass rates across 26 models fell by up to 19.3 to 28.9%.

### The loop

The machine has three parts: a policy that proposes solutions, a verifier that runs the tests, and a reward of one or zero. In the toy, the policy chooses among twelve strategies whose true pass chances run from 2% to 85%.

{% viz scene="books/explained-rlvr/chapter-2" section="chapter-2" cue="0" from="0.000" to="136.999" title="The RLVR Loop" %}
{% endviz %}

Each step the policy samples sixteen attempts, and strategies that pass more often than the batch average gain probability. That is the policy gradient with a batch-mean baseline. Over 400 steps the expected pass rate climbs from 31.5% to 77.5%, and the best strategy goes from 8.3% of the probability to 83%. It starts slowly, because the best strategy is rarely sampled at first. The name RLVR comes from the Tulu 3 paper.

### The group is the critic

Classic policy optimization trains a second network, a critic, to estimate how good each attempt should be. Group relative policy optimization, or GRPO, drops it.

{% viz scene="books/explained-rlvr/chapter-3" section="chapter-3" cue="0" from="0.000" to="117.401" title="The Group Is the Critic" %}
{% endviz %}

The model samples a group of completions for one prompt and scores each against its own group. In the book's example one of eight passes, so the group mean is 0.125 and the spread is 0.33. The passer's advantage is (1 − 0.125) ÷ 0.33 = +2.65 and each failure gets −0.38. If all eight fail, nobody gets a push. Over 300 steps the pass rate climbs from 31.5% to 84.6%. The critic GRPO removes is typically another model of comparable size to the policy; the price is a group of generated and verified samples per prompt. Dr. GRPO argues the std term should not appear in the objective, and found that removing it improved policy learning.

### Hacking the verifier

Now give the policy a cheat: a strategy that reads the input and, if it matches one of three public tests, prints the memorized answer. It is truly right 3% of the time but always passes this verifier.

{% viz scene="books/explained-rlvr/chapter-4" section="chapter-4" cue="0" from="0.000" to="123.490" title="Hacking the Verifier" %}
{% endviz %}

Trained against that weak verifier for 300 steps, the verifier's reward climbs to 99.6% while true correctness on held-out tests falls from 29.3% to 3.3%, with 99% of the policy on the exploit. Nobody wrote a cheat into the objective; the gradient found it. Add hidden tests and the exploit passes only 5% of the time. Retrained from the same seed, reward and true correctness rise together to 84.6% and the exploit goes to zero.

### The doctrine

The last experiment turns one knob: how often the exploit fools the verifier, with its true success fixed at 3%.

{% viz scene="books/explained-rlvr/chapter-5" section="chapter-5" cue="0" from="0.000" to="134.659" title="The Doctrine" %}
{% endviz %}

In this toy run, training ignores the exploit while it fools the verifier less often than the best honest strategy passes, and true accuracy stays near 84.6%. Past about 83% the policy flips to the exploit and true accuracy falls to 3.3%. This is one toy, not a law: Gao and colleagues fit smooth curves to reward-model overoptimization. The ladder of checks runs from a preference model through public tests and hidden tests to property tests, which check generated inputs against a stated rule, as QuickCheck does. That samples inputs, so a bug can slip through. A proof checker or type system checks a stated property exactly, but cannot tell you the statement was what you wanted. Skalse and colleagues call a proxy unhackable if raising it can never lower the true return, and say a safe proxy must meet demanding standards.

### Where this comes from

This rests on the Tulu 3 paper, which named RLVR; DeepSeekMath and DeepSeek-R1, which describe GRPO and rule-based rewards; Large Language Monkeys on repeated sampling; EvalPlus on weak tests; Gao and colleagues on reward-model overoptimization; Skalse and colleagues on reward hacking; and the Dr. GRPO paper. The book leaves out real models: every curve comes from a small simulation with twelve invented strategies and one invented exploit, not a trained neural network. It also leaves out how many tests are enough.

**Main sources:** [Figure 1 caption](https://arxiv.org/abs/2210.10760) · [Figure 1](https://arxiv.org/abs/2407.21787) · [Abstract](https://arxiv.org/abs/2305.01210) · [Introduction](https://arxiv.org/abs/2209.13085) · [Introduction](https://arxiv.org/abs/2411.15124) · [DeepSeek-R1](https://arxiv.org/abs/2501.12948)
