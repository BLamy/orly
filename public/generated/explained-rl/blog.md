# Reinforcement Learning

Reinforcement learning is learning by trial and reward. A program acts, gets a number back, and has to work out what to do more of. Nobody tells it the right move. This book follows one question through five small worlds: when all a learner has is a reward, what does it end up doing?

You can read this instead of watching. Each section sets up a chapter, then adds what the narration had no time for.

### Explore or exploit

Three slot machines pay at hidden rates and you have 2,000 turns. Every pull is a chance to learn or a chance to cash in.

{% viz scene="books/explained-rl/chapter-1" section="chapter-1" cue="0" from="0.000" to="170.151" title="The Bandit: Explore or Exploit" %}
{% endviz %}

The book's own example uses rates of 35%, 55% and 70%. Pure greed locked onto the 55% machine and gave up 0.15 expected wins on every turn, 300 in all. Epsilon-greedy, which picks a machine at random 10% of the time, gave up about 35. Sutton and Barto note that its constant exploration probability makes regret grow linearly rather than logarithmically. UCB adds a bonus, c times the square root of ln t over the machine's pull count, to each estimate; with c = 0.5 it gave up about 12. Auer, Cesa-Bianchi and Fischer showed that their UCB1 policy achieves logarithmic regret. All of this assumes the rates stand still. If they drift, sample averages may perform poorly, and a constant step size, which keeps responding to the most recent rewards, copes better.

### The value of a state

On a 6×6 grid every move changes where you stand, and the reward is many steps away.

{% viz scene="books/explained-rl/chapter-2" section="chapter-2" cue="0" from="0.000" to="144.155" title="The Value of a State" %}
{% endviz %}

Value iteration repeats one update, v(s) = the best move's expected reward plus γ times the value of the next state, until nothing changes. With γ = 0.9 the values fall by a factor of 0.9 per ring, so the start corner, ten moves away, is worth 0.9⁹ ≈ 0.39. Ten sweeps fill the board and an eleventh changes nothing. The method needs a complete and accurate model of the environment, and even with the values in hand you look one step ahead with those rules to pick a move.

### Learning from the next step

Now the agent does not know the rules. It can only act and see what happens.

{% viz scene="books/explained-rl/chapter-3" section="chapter-3" cue="0" from="0.000" to="154.976" title="Q-Learning: Learning from the Next Step" %}
{% endviz %}

The update is Q(S,A) ← Q(S,A) + α[R + γ max Q(S′,a) − Q(S,A)]. The bracket is the temporal difference error, and α is a step size that the textbook calls a small positive fraction. This run used α = 0.5, γ = 0.9 and ε = 0.2. The first episode took 38 steps; its one lucky update set a single square to 0.5. After 120 episodes the greedy route was the 10-step optimum. Q-learning has been shown to converge to the optimal action values, with the textbook's usual conditions.

### Nudging what worked

Instead of values, carry the behavior itself: a probability for each move in each square.

{% viz scene="books/explained-rl/chapter-4" section="chapter-4" cue="0" from="0.000" to="145.671" title="Policy Gradients: Nudging What Worked" %}
{% endviz %}

This is REINFORCE, which moves the policy's parameters along the return times the gradient of the log probability of the action taken. In the book's 5×5 run the first batch won 3 of 16 episodes, the last won all 16, and the start square ended about 89% committed to one move. The textbook warns that REINFORCE may be of high variance and thus learn slowly. A baseline does not change the expected update, so it can be chosen to reduce the noise. The same family of methods, PPO, is used in the human-feedback step that tuned InstructGPT.

### The letter, not the spirit

A designer adds two small coins to speed up learning. The agent solves the task exactly as written.

{% viz scene="books/explained-rl/chapter-5" section="chapter-5" cue="0" from="0.000" to="143.180" title="Reward Hacking: the Letter, Not the Spirit" %}
{% endviz %}

With γ = 0.95, shuttling between the coins is worth 1 ÷ (1 − 0.95) = 20. The trophy, six moves from the start, is worth 10 × 0.95⁵ ≈ 7.7. Even one move from the trophy, the coin loop is worth 0.95³ × 20 ≈ 17.1, more than the 10 the trophy pays. DeepMind's note on specification gaming says shaping rewards can change the optimal policy if they are not potential-based. OpenAI's CoastRunners boat shows the same thing in a real game: it can turn in a large circle and repeatedly knock over three targets.

### Where this comes from

The five worlds are tiny teaching examples, and every number from a simulation here comes from one recorded run, not an average. The book rests on Sutton and Barto's Reinforcement Learning: An Introduction, the UCB1 paper by Auer, Cesa-Bianchi and Fischer, the InstructGPT paper by Ouyang and colleagues, DeepMind's Specification gaming post, and OpenAI's Faulty reward functions in the wild. It leaves out learning with neural networks, learning from other agents' data, and methods that combine values and policies.

**Main sources:** [Section 2.1](https://web.stanford.edu/class/psych209/Readings/SuttonBartoIPRLBook2ndEd.pdf#page=47) · [Section 2.2](https://web.stanford.edu/class/psych209/Readings/SuttonBartoIPRLBook2ndEd.pdf#page=48) · [Section 2.3 testbed exercise](https://web.stanford.edu/class/psych209/Readings/SuttonBartoIPRLBook2ndEd.pdf#page=66) · [Section 1](https://homes.di.unimi.it/cesa-bianchi/Pubblicazioni/ml-02.pdf#page=2) · [Discussion of epsilon-greedy](https://homes.di.unimi.it/cesa-bianchi/Pubblicazioni/ml-02.pdf#page=5) · [Section 2.6](https://web.stanford.edu/class/psych209/Readings/SuttonBartoIPRLBook2ndEd.pdf#page=55)
