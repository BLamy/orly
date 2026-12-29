# Durable Evals

A benchmark is a fixed test with a score. We use it to say one model is better than another, but a test only works while it can tell models apart. Many famous benchmarks stop doing that. In one study of sixty benchmarks, nearly half had saturated, and the rate rose with age.

This article follows one idea: a benchmark is an instrument, and instruments wear out. It covers the three ways they wear out, one benchmark that was repaired in public, and what a longer-lived benchmark needs.

### 1. The lifespan of a benchmark

GLUE launched in 2018, with a launch-era baseline near 70. Within about two years the frontier sat near 91, above the estimated non-expert human level. SuperGLUE was built to be harder, but its leaderboard passed the human baseline by January 2021. MMLU launched in 2020 with GPT-3 at 43.9% over 57 subjects. GPT-4 reached 86.4% in 2023. The curves in the animation are approximate replots of reported best scores.

{% viz scene="books/explained-durable-evals/chapter-1" section="chapter-1" cue="0" from="0.000" to="116.378" title="The Lifespan of a Benchmark" %}
{% endviz %}

The study of sixty benchmarks defines saturation as the loss of reliable discriminative power among top-performing models. Top models cannot be statistically told apart, and scores approach the benchmark's observed ceiling. On MMLU, 2024 scores were already 87.3 for Llama 3 405B, 89.1 for GPT-4o and 89.9 for Claude 3.5 Sonnet, all 5-shot, so the top of the scale was crowded. The same study found no reliable protection from keeping test sets private. Resilience to saturation tracked expert curation, not whether the test data was public.

### 2. The three ways evals die

Saturation, leakage and Goodhart's law are the three failures. In our made-up 300-question benchmark, two models half a point of ability apart score about 13 points apart mid-curve, but about 0.7 points apart near the ceiling, which is less than run-to-run noise. A benchmark that has not become wrong has become deaf.

{% viz scene="books/explained-durable-evals/chapter-2" section="chapter-2" cue="0" from="0.000" to="140.205" title="The Three Ways Evals Die" %}
{% endviz %}

Leakage happens by default: a public test set is a file on the internet, and the internet is next year's training data. GPT-4's report says portions of BIG-bench were inadvertently mixed into its training set and were excluded from its reported results. Defences include a canary string, a unique marker in every file so trainers can filter it, and overlap audits, which flag a test example if it shares a 13-gram, thirteen words in a row, with the pretraining set. Goodhart's law says a statistical regularity tends to collapse once pressure is placed on it for control purposes. SWE-bench+ found 32.67% of successful patches had the solution directly in the issue report or its comments.

### 3. SWE-bench: a case study in repair

SWE-bench has 2,294 tasks built from real GitHub issues; a patch counts only if the repository's own tests pass. At launch the best model, Claude 2, resolved 1.96%. In 2024 OpenAI and the original authors had three annotators label 1,699 samples. 38.3% were flagged as underspecified and 61.1% for tests that may reject valid fixes, and 500 clean tasks became SWE-bench Verified.

{% viz scene="books/explained-durable-evals/chapter-3" section="chapter-3" cue="0" from="0.000" to="142.032" title="SWE-bench: A Case Study in Repair" %}
{% endviz %}

Verified rose from 33.4% to 49.0% with Claude 3.5 Sonnet, and OpenAI cited 80.9% in early 2026, up from 74.9% six months before. OpenAI then audited 138 Verified problems that its o3 model did not consistently solve and found at least 59.4% had flawed tests. It stopped reporting the scores. In our toy simulation, 160 fixed questions with 12% more leaking per generation read 95.0% at generation seven, while a fresh rolling pool read 58.1% against a true 60%. About 35 of the 37-point gap is contamination and the rest is sampling noise. SWE-bench-Live collects 1,319 tasks from January 2024 to April 2025 and updates monthly.

### 4. Humanity's Last Exam: adversarial sourcing

Humanity's Last Exam has 2,500 questions from the Center for AI Safety and Scale AI, with a $500,000 prize pool. A submitted question advances only if frontier models fail it. At launch GPT-4o scored 2.7%, o1 8.0% and DeepSeek-R1 8.5%.

{% viz scene="books/explained-durable-evals/chapter-4" section="chapter-4" cue="0" from="0.000" to="145.154" title="Humanity's Last Exam: Adversarial Sourcing" %}
{% endviz %}

In our toy sieve, 228 of 400 made-up questions survive, and the first model scores 7.5% on them against 26.9% on a random sample. Late in the curve the adversarial set separates generations by about seven points and the random set by about four. The sieve ran once, though. A later Scale leaderboard lists a best of 54.80 ± 1.94. FutureHouse found about 29% of text-only chemistry and biology answers likely wrong, and HLE's own review found about 18% expert disagreement. HLE-Rolling is the refreshed fork, with some easy questions replaced by harder ones from a held-out set.

### 5. Designing for durability

In the simulation, the gap between two models half a point of ability apart falls from 13.3 points to 0.7 as a frozen benchmark saturates. If the questions are re-centered on the frontier each generation, the gap stays at 13.2. That is by construction, and a real refresh takes continuing expert work.

{% viz scene="books/explained-durable-evals/chapter-5" section="chapter-5" cue="0" from="0.000" to="127.421" title="Designing for Durability" %}
{% endviz %}

The practical rules are: keep a private split, refresh past every training cutoff, score by tests and audit the tests, source questions adversarially, plant a canary, and report variance. For a score s on n questions, the standard error is the square root of s(1 − s)/n. At 50% on 300 questions that is about 2.9 points, so a one-point gain means little. The Leaderboard Illusion audit found Meta tested 27 private variants before the Llama-4 release and that only the top variant was published. Its authors ask for transparent limits on private testing and for every score to be disclosed.

### Where this comes from

This rests mainly on the study of benchmark saturation across sixty benchmarks (arXiv 2602.16763), the GLUE, SuperGLUE and MMLU papers, the GPT-4 technical report, SWE-bench and SWE-Bench+, OpenAI's pages on SWE-bench Verified, the Humanity's Last Exam paper and Scale's leaderboard, FutureHouse's audit, the Leaderboard Illusion paper, and the Adding Error Bars to Evals paper. The book leaves out much: the animations are made-up examples, not measurements, GSM8K's early score had no source and is drawn without a number, and no rule here is proven to keep a benchmark alive forever.

**Main sources:** [Abstract](https://arxiv.org/abs/2602.16763) · [Table 4](https://arxiv.org/abs/1804.07461) · [DeBERTa](https://arxiv.org/abs/2006.03654) · [SuperGLUE](https://arxiv.org/abs/1905.00537) · [Introduction](https://arxiv.org/abs/2009.03300) · [Table 2](https://arxiv.org/abs/2407.21783)
