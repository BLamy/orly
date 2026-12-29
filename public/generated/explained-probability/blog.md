# Probability

Evidence rarely arrives clean. A test comes back positive, a GPS reports the robot is here, a pile of rolls says something about a die. This book follows one question through four ideas: how much should you believe what you just saw?

Each chapter answers with a picture you can count. Bayes' theorem is a headcount. The central limit theorem is a pile of dice. Entropy is the price of surprise. The Kalman filter is a weighted trust between a guess and a measurement. The numbers in the examples are the book's own, made up to show the idea; the claims about each method come from the sources named at the end.

### Bayes: count who's left

Take 2,000 people and a made-up disease that 1% of them have: 20 people. A test catches 90% of the sick, so 18 of the 20 light up. It also fires on 9% of the 1,980 healthy people, about 178 false alarms. Everyone who tested positive lives in the same small crowd of 196, and only 18 of them are sick.

{% viz scene="books/explained-probability/chapter-1" section="chapter-1" cue="0" from="0.000" to="77.002" title="Bayes: counting your way to the truth" %}
{% endviz %}

That is about 9%, not 90%. The proper name for it is the positive predictive value: of those who test positive, the share who are truly positive. The same arithmetic is Bayes' theorem, "posterior = likelihood × prior ÷ evidence": 90% of the 20 sick is the likelihood part, 1% is the prior, and 196 of 2,000 lighting up is the evidence. The key caution is that a positive predictive value "is not intrinsic to the test—it depends also on the prevalence." Change the made-up crowd so that 10% are sick, with the same test, and 180 of 342 positives are sick, about 53%. Wikipedia's own worked example of a screening test, with 20 true and 180 false positives, gives 20 / (20 + 180) = 10%: the same effect with different numbers.

### The central limit theorem: the inevitable bell

One die is flat: each face has a 1 in 6 chance. Add two dice and the middle sums win, because six of the 36 combinations make 7 and only one makes 2. Add five dice, then thirty, and the pile of sums rounds into a bell.

{% viz scene="books/explained-probability/chapter-2" section="chapter-2" cue="0" from="0.000" to="64.054" title="The Central Limit Theorem: the inevitable bell" %}
{% endviz %}

The textbook version is the Lindeberg–Lévy theorem: for independent, identically distributed pieces with finite variance, the normalised sample mean converges to a normal distribution. More general versions relax "identically distributed" but keep independence and a condition that no piece dominates, such as Lyapunov's. The finite variance is not a footnote. Heavy-tailed pieces such as the Cauchy distribution have no defined mean or variance, so no bell is guaranteed. And the old rule that 30 pieces is enough "has no valid justification": how fast the bell arrives depends on the pieces. Heights and measurement errors are therefore only roughly bell-shaped.

### Entropy: the price of surprise

Shannon's move was to ignore meaning and measure surprise. A likely event teaches you little; an unlikely one teaches a lot. For a forecast with sun at ½, clouds at ¼, and rain and snow at ⅛ each, the surprises are 1, 2, 3 and 3 bits. Weighted by how often they occur, they average 1.75 bits.

{% viz scene="books/explained-probability/chapter-3" section="chapter-3" cue="0" from="0.000" to="75.543" title="Entropy: the price of surprise" %}
{% endviz %}

One bit is the surprise of a fair coin landing heads. Entropy is the average surprise; it is largest, log of n, when all n outcomes are equally likely (2 bits for four), and zero only when the outcome is certain. A prefix code gives common outcomes short words: 0, 10, 110, 111 average exactly 1.75 bits here, which is the entropy. The fit is exact only because every chance is a power of ½. Where it is not, a Huffman code, which is optimal for coding one symbol at a time, "is still far from the theoretical limit." And Huffman's optimality is limited: it does not hold when the odds are unknown or when symbols are coded in groups.

### The Kalman filter: a robot finds itself

A robot's belief is one bell: a guess and a doubt. Moving slides the bell and widens it. A ping arrives with its own bell, and multiplying the two gives a taller, thinner bell. The gain K says how far to move toward the ping: in the example, 0.67 ÷ (0.67 + 0.30) ≈ 0.69.

{% viz scene="books/explained-probability/chapter-4" section="chapter-4" cue="0" from="0.000" to="86.894" title="The Kalman Filter: a robot finds itself" %}
{% endviz %}

Welch and Bishop's tutorial splits the filter into predict and correct steps. Each prediction adds the process noise Q to the variance, so doubt grows steadily when pings are missed; the correction uses the gain K, which "minimizes the a posteriori error covariance." The gain and the covariance settle quickly into constant values. The filter assumes independent, white, normal noise, and it assumes the model is right. If it is not, the noise settings no longer match reality, and tuning them can help. For curved motion, the extended Kalman filter linearizes about the current estimate; it is "an ad hoc state estimator" that approximates, rather than preserving, the optimality.

### Where this comes from

This book rests on Wikipedia's articles on Bayes' theorem, positive and negative predictive values, the central limit theorem, information content, Huffman coding and the Kalman filter, on Shannon's 1948 paper, on Welch and Bishop's "An Introduction to the Kalman Filter", and on a Stanford ENGR 76 lecture note on entropy. It leaves out the proofs, the multi-dimensional Kalman filter (the book's robot lives on one line), and how to choose the noise settings in practice. Every number in the examples is the book's own, made up to teach, not a measurement.

**Main sources:** [Wikipedia](https://en.wikipedia.org/wiki/Bayes%27_theorem) · [Wikipedia](https://en.wikipedia.org/wiki/Sensitivity_and_specificity) · [Wikipedia](https://en.wikipedia.org/wiki/Positive_and_negative_predictive_values) · [Wikipedia](https://en.wikipedia.org/wiki/Dice) · [Wikipedia](https://en.wikipedia.org/wiki/Craps) · [Wikipedia](https://en.wikipedia.org/wiki/Normal_distribution)
