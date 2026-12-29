# Testing Without an Oracle

An example test pairs an input with an answer somebody already knew. For a median function that is easy. For a summary, a code diff or a chat reply, a person has to judge each output. Barr and colleagues call whatever decides pass or fail a test oracle, and note that its final source remains the human.

This book shows what you can check without one: a rule every answer must obey, a system compared with itself, a search for inputs that break a check, and audits of structure, consistency and confidence.

### Eight green tests, one broken function

A median function passes eight hand-labeled tests and ships. It sorts the list, then takes the middle.

{% viz scene="books/explained-property-testing/chapter-1" section="chapter-1" cue="0" from="0.000" to="139.315" title="The Oracle Problem" %}
{% endviz %}

JavaScript's `sort()` without a comparison function compares values as strings (ECMAScript, CompareArrayElements), so 10 sorts before 9. The list 9, 10, 11 becomes 10, 11, 9 and the function returns 11; the true median is 10. Single-digit lists never trigger it. Over 2,000 seeded random lists (3 to 9 numbers, each 0 to 99), the buggy median is wrong on 473, about 24%. Here the median is the element at position floor(n/2) of the sorted list; textbooks average the two middle values for an even count.

### State a rule, let a machine hunt

Instead of an expected value, state a rule: the median is in the list, with at most half the values below it and at most half above. A machine tries random lists against it.

{% viz scene="books/explained-property-testing/chapter-2" section="chapter-2" cue="0" from="0.000" to="152.529" title="Properties Over Examples" %}
{% endviz %}

This is QuickCheck, by Claessen and Hughes: properties are functions tested on random input, and a failing law is reported with its counterexample. In the book's run, trial 9, the list 18, 529, 82, 190, 414, 118, failed: the reported median 414 had 4 of 6 values below it, where 3 are allowed. Shrinking, which tries deleting elements and lowering values while the failure remains, took 28 steps to reach 2, 0, 100. As text, `100` sorts before `2`. Hypothesis likewise reports only the minimal failing test case. The limit: you need a crisp rule, and a summary has none.

### Compare the system with itself

Change the input in a way that should not matter and see whether the answer moves. The promise between the two outputs is a metamorphic relation.

{% viz scene="books/explained-property-testing/chapter-3" section="chapter-3" cue="0" from="0.000" to="132.085" title="Metamorphic Relations" %}
{% endviz %}

Segura and colleagues describe metamorphic testing as a technique conceived to alleviate the oracle problem. The toy sentiment model adds word weights, counts the first word twice and divides by the square root of the length. Over 1,000 seeded sentences, shuffling flipped 110 labels (11%), a synonym swap flipped 31 of the 842 sentences it applied to (3.7%), and appending three filler words flipped 23 (2.3%). Each rate points at a cause in the toy. The limit: a relation must keep the meaning. Negation reverses the word it governs, so shuffling real text can change its sentiment (Wiegand et al.). Each check also runs the model once more. Sclar et al. saw up to 76 accuracy points of difference from prompt formatting alone on one model.

### Find the inputs that matter

Rules need inputs. A toy program hides a crash behind six guards, each testing one letter of a hidden word.

{% viz scene="books/explained-property-testing/chapter-4" section="chapter-4" cue="0" from="0.000" to="155.195" title="Fuzzing the Harness" %}
{% endviz %}

That is 26 × 26 × 26 × 26 × 26 × 26 = 308,915,776 strings, and one crashes. Of 200,000 random strings, about 7,000 passed the first guard, 316 two, 11 three, none more. A guided search keeps any input that gets deeper and mutates it. libFuzzer works this way: SanitizerCoverage tracks which code is reached, and mutations of a corpus maximize coverage. All fifty seeded campaigns reached the crash, median 3,156 executions, worst 6,067. Limits: Aschermann et al. name magic numbers and checksum tests as common problems, and REDQUEEN solves them automatically. A model has no code to cover; Pei et al. proposed neuron coverage, and Harel-Canada et al. voice skepticism that it is meaningful.

### What you can assert about a model

Three checks need no right answer: structure, consistency and calibration.

{% viz scene="books/explained-property-testing/chapter-5" section="chapter-5" cue="0" from="0.000" to="170.500" title="Properties for AI Systems" %}
{% endviz %}

Structure: in JSON Schema, `required` makes an object valid only if every listed name is a property of it. Of 500 simulated tool calls, 34 were malformed and the validator caught all 34. Consistency: 16 of 300 paraphrase pairs got different decisions. In MT-bench, GPT-4's verdict flipped when two answers swapped places; the authors propose mitigations. Calibration: a perfectly calibrated model plots the identity function, and expected calibration error averages the gaps over equally spaced bins (Guo et al.). The top bucket claimed 95.3% and delivered 86.5%; the error was 6.0%. By the toy's own rule, accuracy = 0.5 + 0.8 × (confidence − 0.5), it is about 5%; a run's figure moves with the seed.

### Where this comes from

This rests on Barr et al., the oracle survey; Claessen and Hughes, QuickCheck; the Hypothesis documentation; Segura et al.; Ribeiro et al., CheckList; Wiegand et al.; Sclar et al.; Zheng et al., MT-Bench; the libFuzzer documentation; Aschermann et al., REDQUEEN; Pei et al., DeepXplore; Harel-Canada et al.; the JSON Schema specification; and Guo et al. The numbers about the median, the sentiment model, the fuzzer, the validator and calibration come from the book's own seeded toy simulations, not from real models. Left out: how to write good properties for your own code.

**Main sources:** [Barr et al.](https://web.eecs.umich.edu/~weimerw/2018-481/readings/testoracles.pdf#page=4) · [Barr et al.](https://web.eecs.umich.edu/~weimerw/2018-481/readings/testoracles.pdf#page=1) · [ECMAScript 23.1.3.30.2 CompareArrayElements](https://tc39.es/ecma262/multipage/indexed-collections.html) · [Median](https://en.wikipedia.org/wiki/Median) · [Claessen and Hughes](https://www.cs.tufts.edu/comp/150FP/archive/john-hughes/quick.pdf#page=1) · [Claessen and Hughes](https://www.cs.tufts.edu/comp/150FP/archive/john-hughes/quick.pdf#page=2)
