# Coherence Theater

Some failures look like chaos. The one in “Now Playing in Coherence Theaters Near You”, a paper by Jeremy B. Dixon (SSRN 7212700), looks like competence. Reports arrive on time, summaries are clean and decisions are easy to follow. Underneath, the ways of correcting the system have quietly become too expensive to use.

The paper calls the condition underneath the regime, adversarial epistemic incoherence: correction degrades before capability does. The polished surface it keeps producing is coherence theater. The book asks one question of any system: is its coherence still attached to correction, and can someone inside it make a correction travel?

### The orderly failure

Picture a system with a tidy stream of reports on top and three ways of correcting it underneath: challenge a frame, escalate a contradiction, check a claim against its source.

{% viz scene="books/coherence-theater/chapter-1" section="chapter-1" cue="0" from="0.000" to="127.106" title="The Orderly Failure" %}
{% endviz %}

Each channel gets a local price. Challenging costs status, escalating slows the team, verifying looks inefficient next to a colleague who accepts the summary. Nobody bans anything; the channels just stop being used, and the stream above them gets smoother, not rougher. The paper says two kinds of order exist, one that keeps the ability to challenge frames and one that keeps only fluency and reporting stability, and from the audience seats they look the same. This chapter relies on the paper’s abstract, which describes AEI, short for adversarial epistemic incoherence, as a regime in which the conditions for epistemic correction degrade before capability does.

### Five forces, one balance

The paper models the tension between acting and correcting as five pairs of opposing forces.

{% viz scene="books/coherence-theater/chapter-2" section="chapter-2" cue="0" from="0.000" to="190.775" title="Five Forces, One Balance" %}
{% endviz %}

The pairs are authority load against resistance capacity, incentive alignment against truth pressure, individual risk against collective correction, signal integrity against epistemic noise, and evaluation stability against post hoc drift. Each has a characteristic failure, such as delegation without authority, performative alignment, noise routed as signal, and evaluation backpropagation. No single gauge explains the regime. The pairs are coupled: incentive distortion raises the cost of dissent, less dissent leaves authority unchecked, substituted authority degrades signals, degraded signals distort evaluation, and evaluation feeds back into incentives. The paper’s Figure 1 draws this as a flow from three loads (authority load, incentive distortion, dissent cost) through coherence maintenance over correction to coherence theater, where correction is priced out.

### When the summary becomes the chart

The paper’s worked scenario is a hospital that adds a language model to summarize patient records, honestly framed as advisory.

{% viz scene="books/coherence-theater/chapter-3" section="chapter-3" cue="0" from="0.000" to="191.009" title="When the Summary Becomes the Chart" %}
{% endviz %}

Its Table 1 names eight propagation vectors, and the scenario collects them one by one: incentive contagion, refusal suppression, authority amplification, transitional artifact capture, metric lock-in and recursive oversight capture. By the end the audit uses the same summaries and dashboards it is meant to audit. Two older papers explain why this works. Bainbridge (1983) wrote that an operator will not monitor automation effectively once it has operated acceptably for a long period. Manheim and Garrabrant’s work on Goodhart’s law says that if a regulator pushes a metric, the proxy can stop tracking the goal. The paper’s Figure 2 is labelled an illustrative reaction pathway, and it needs no villain to run.

### The threshold has memory

The paper puts the point of no return in economic terms: the return to checking the source against the return to preserving the story, both plotted against local pressure.

{% viz scene="books/coherence-theater/chapter-4" section="chapter-4" cue="0" from="0.000" to="165.740" title="The Threshold Has Memory" %}
{% endviz %}

Where the lines cross, correction becomes locally irrational even when it is globally necessary. The paper’s claim is that the way back is different from the way in: when pressure falls, the system stays on the story branch well past the first crossing. The area between the two paths is what it calls epistemic debt. The book’s curves are its own sketch of that idea, not a fitted law, and the picture carries no numbers. For a comparison, Sculley and colleagues wrote that hidden technical debt in machine learning systems exists at the system level rather than the code level, and that typical code-level repairs are not sufficient. The comparison is an analogy, not something the paper proves.

### The intervention test

The paper ends with a field test. Its fifth question is an experiment: inject one principled correction and watch what happens.

{% viz scene="books/coherence-theater/chapter-5" section="chapter-5" cue="0" from="0.000" to="172.961" title="The Intervention Test" %}
{% endviz %}

Below the threshold the correction is challenged, the review engages the source, the record is revised and the fix spreads downstream. Under the regime it is received, documented, overridden and returned as policy. Table 2 lists the boundary cases. Challenged and corrected, or biased but with protected dissent: below threshold. Dashboard gaming with intact escalation: transitional risk. A fluent summary that becomes unchallenged memory, an audit that certifies the proxies the system optimizes, and a correction returned as policy are marked AEI-consistent, meaning the regime. The summary sentence is that the regime emerges when distorted outputs acquire authority and persist faster than the system can revise them.

### Where this comes from

This article and the book rest on one paper by an independent researcher, Jeremy B. Dixon (SSRN 7212700). We could not read its full text by machine, so the claims about its argument come from its title page, its two tables and two figures as printed, and the book’s narration; none of them has been independently confirmed. The supporting points come from Bainbridge’s 1983 “Ironies of Automation”, Sculley and colleagues’ 2015 “Hidden Technical Debt in Machine Learning Systems”, and Manheim and Garrabrant’s “Categorizing Variants of Goodhart’s Law”. The book leaves out any test of whether real organizations behave this way, and any measurement of how big the threshold or the debt is. The curves in chapter four are a sketch.

**Main sources:** [Manheim & Garrabrant](https://arxiv.org/abs/1803.04585) · [Bainbridge 1983](https://gwern.net/doc/sociology/technology/1983-bainbridge.pdf#page=2) · [Bainbridge 1983](https://gwern.net/doc/sociology/technology/1983-bainbridge.pdf#page=1) · [Sculley et al. 2015](https://papers.nips.cc/paper_files/paper/2015/file/86df7dcfd896fcaf2674f757a2463eba-Paper.pdf#page=1)
