# The Anchor Test

RA-Bench asks a deliberately hard question: can a detector recognize AI-generated crisis footage when the generator changes, people already found the result convincing, and social-media processing has damaged the original signal? The paper, **“Can We Defend Against AI-Generated Video Attacks on Real-World Crisis Events? A Systematic Evaluation of Detectors, Generators and Social Dissemination,”** is [arXiv:2608.14391](https://arxiv.org/abs/2608.14391), selected as the most-upvoted Hugging Face Daily Paper for August 17, 2026. Its [Hugging Face page](https://huggingface.co/papers/2608.14391), [canonical paper](https://arxiv.org/abs/2608.14391), and [official RA-Bench repository](https://github.com/24029100313/RA-Bench) provide the evidence behind this explainer.

The benchmark’s organizing idea is simple but powerful: keep real crisis videos as anchors. The released main track contains 1,830 real anchors across 10 social-risk categories and 16,056 generated counterparts from nine sources—four open-source and five closed-source generators—for 17,886 videos in total. The chapters follow that same anchor through dataset construction, source-equal scoring, human deception, and last-mile processing.

### One Anchor, Nine Mirrors

A crisis-video benchmark needs a truth it can keep returning to. Start with one real clip.

{% viz scene="books/ra-bench-anchor-test/chapter-1" section="chapter-1" cue="0" from="0.000" to="60.333" title="One Anchor, Nine Mirrors" %}
{% endviz %}

### 1. One Anchor, Nine Mirrors

A benchmark comparison is only meaningful if the examples being compared retain a stable identity. RA-Bench’s metadata does that with `norm_clip_id`: one real crisis clip remains fixed while generated counterparts from Hailuo, HappyHorse, Kling, LTX, Omni, Runway, Seedance, Wan dynamic, and Wan light are matched back to it. The scene turns that relationship into a matrix, with the real anchor on the left and nine source columns on the right.

The matrix matters because RA-Bench is not merely a pile of unrelated real and generated clips. Each generator is tested against the real scenes it attempted to reproduce. Scaling the same pattern across 1,830 anchors and 10 categories produces the released 17,886-video main track without losing the identity needed for paired evaluation. Not every anchor has a clip from all nine sources: Seedance2.0 returned 1,524 clips, and 414 of the 16,470 possible anchor-source pairs are missing.

### 2. Count Each Source Once

The reference evaluator in `scripts/evaluate_predictions.py` begins with strict prediction records: an `item_id`, an optional continuous `fake_score`, and an optional discrete `prediction`. It rejects duplicates, missing required outputs, and non-finite scores before pairing a generated item with the real row that shares its normalized clip identity.

The nine generators do not contribute identical numbers of public pairs. A naïve pooled metric would therefore give larger sources more influence. RA-Bench instead computes each metric separately inside each generation source and takes the arithmetic mean of those nine source-level results. Every source gets one vote, regardless of its clip count. The public-media coverage evaluates 11,579 reproducible matched pairs; full coverage follows all 16,056 paper-manifest pairs when the URL-only real anchors are available under their original terms.

{% viz scene="books/ra-bench-anchor-test/chapter-2" section="chapter-2" cue="0" from="0.000" to="69.646" title="Count Each Source Once" %}
{% endviz %}

### 3. The Five-Person Sieve

RA-Bench-HumanProof isolates generated clips that people consistently mistake for real footage. Three reviewers judge a candidate in the first stage and two more repeat the test in the second. A single “generated” judgment removes the clip; only candidates called real by all five assigned reviewers enter the subset.

That rule yields 633 human-deceptive generated videos, each still linked to its matched real anchor. The mix is not even: retention runs from 39.1% for OmniWeaving to 68.1% for Kling, and Kling and Seedance2.0 together make up 50.4% of the subset, because the five-reviewer filter decides the mix, not a quota. The evaluator reports pooled HumanProof metrics as the primary result and preserves source-specific and equal-source views as diagnostics. This track tests detectors on the exact outputs that already survived a five-person authenticity screen, not on an abstract proxy for visual quality.

{% viz scene="books/ra-bench-anchor-test/chapter-3" section="chapter-3" cue="0" from="0.000" to="74.736" title="The Five-Person Sieve" %}
{% endviz %}

### 4. Six Trips Through the Last Mile

Real distribution platforms transform video. RA-Bench-LastMile follows the same paired evidence through six conditions: T0 keeps the standardized original; T1 encodes with VP9 and transcodes to H.264; T2 adds half-size spatial downsampling; T3 converts to eight frames per second; T4 adds a news badge, followed by the same T1 chain; and T5 combines the complete chain. The released track repeats those conditions across 150 anchors and all nine generation sources.

The identity thread never changes even as pixels, frame cadence, codec artifacts, and overlays do. That controlled structure supports the paper’s finding that social dissemination makes detection harder: the benchmark can attribute the difficulty to a known transformation of the same underlying comparison rather than to a different collection of scenes.

{% viz scene="books/ra-bench-anchor-test/chapter-4" section="chapter-4" cue="0" from="0.000" to="81.617" title="Six Trips Through the Last Mile" %}
{% endviz %}

The simulation is controlled: fixed operations in a fixed order. Real misuse may add editing, audio, captions and repeated platform processing, which this release does not test. RA-Bench’s contribution is not a claim that one current detector solves crisis-video authenticity. The paper reports the opposite: detector families fail to generalize consistently, videos that mislead people are difficult for current detectors, and dissemination further degrades reliability. The anchor design makes those failures comparable—and gives future detectors a precise target to improve against.
