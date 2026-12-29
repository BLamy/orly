# Proof or It Didn't Happen

A green check mark is a claim about trust, and not every check deserves the same trust. This article follows one idea from a passing test suite to a proof checked by a machine.

Short version: a test samples what a program can do, a proof covers all of it, and a small program called a kernel can check a proof without trusting its author. That suits a language model that proposes proofs. It does not make the kernel perfect.

### Tests sample, proofs cover

A tiny function on an eight-bit machine averages two numbers by adding them and shifting right, which halves the sum. It claims the result lands between the inputs. Values run from 0 to 255, so there are 256 × 256 = 65,536 pairs.

{% viz scene="books/explained-formal-verification/chapter-1" section="chapter-1" cue="0" from="0.000" to="145.316" title="Tests Sample, Proofs Cover" %}
{% endviz %}

A suite of 60 seeded tests, both inputs under 128, passes 60 of 60: the sum never passes 254, so it never wraps. But when a + b is over 255 the addition wraps around and the average falls below both inputs. That is 32,640 of the 65,536 pairs, 49.8%. The first failure is a = 1, b = 255: 256 wraps to 0. Dijkstra's lesson: testing can show that bugs are there, never that they are not. Checking every case either proves the claim or finds a counterexample.

### The kernel says yes

A proof is data that a small program can check, not an argument that persuades. Take the smallest theorem: if A and B hold, then B and A hold. Lean's library calls it And.comm.

{% viz scene="books/explained-formal-verification/chapter-2" section="chapter-2" cue="0" from="0.000" to="146.464" title="The Kernel Says Yes" %}
{% endviz %}

This book's toy logic has five moves: assume a formula, take either half of a conjunction, join two facts, and discharge an assumption to get an implication. A proof is a numbered list, each line naming its rule and premises (the Fitch style). The checker reruns each rule and compares the result with the stated line, symbol by symbol. Five matches, nothing left assumed: a theorem. A one-line proof that just states the theorem is rejected. The toy has only conjunction and implication, and Lean's kernel instead infers the type of each term. The toy checker is about fifty lines. This is the de Bruijn criterion: a checker small enough to trust, whoever wrote the proof.

### Propose, check, retry

A kernel checks proofs but cannot find them. A language model proposes the next step, the kernel accepts or rejects it, and accepted steps become the state for the next proposal.

{% viz scene="books/explained-formal-verification/chapter-3" section="chapter-3" cue="0" from="0.000" to="156.639" title="Propose, Check, Retry" %}
{% endviz %}

In this book's own runs, a blind proposer needs a median of 417 proposals to prove the toy theorem, is rejected 98.5% of the time, and fails to finish within 5,000 proposals in 21 of 200 runs. A simple policy that reads the state needs a median of 14, is rejected 54.7% of the time, and never fails. GPT-f (arXiv 2009.03393) is the published version of this shape. A no is cheap, but a kernel is trusted, not infallible: Lean 4.32.2 fixed a soundness bug that let a malicious meta program get a proof of False accepted.

### A judge you cannot charm

A model asked to judge a proof reads its text. A kernel reruns its rules. They look like the same job but accept for different reasons.

{% viz scene="books/explained-formal-verification/chapter-4" section="chapter-4" cue="0" from="0.000" to="136.165" title="A Judge You Cannot Charm" %}
{% endviz %}

The chart is a simulation. A stub judge accepts a flawed proof with chance 0.08 + 0.72 × persuasion, so it rises from 8% to 80% by construction. That shows an assumption, not how real judges behave, though research does report verbosity bias: LLM judges favour longer answers even when worse. The kernel's line sits at zero for a sound checker. Two things can still go wrong: a checker bug, as Lean had, and a statement that says the wrong thing. Gordon and Matskevich call specifications an unavoidable point of trust, and note that proving the wrong theorem is of limited use. Even a Metamath verifier takes several hundred lines.

### The unnegotiable verifier

Every verifier answers the same question, should I believe this claim, and they differ in how much the claimant can negotiate. Tests let the claimant pick samples. Judges read a surface that can be optimized. Critics argue about evidence. A kernel offers neither samples nor surface.

{% viz scene="books/explained-formal-verification/chapter-5" section="chapter-5" cue="0" from="0.000" to="144.081" title="The Unnegotiable Verifier" %}
{% endviz %}

The top rung is not free. It needs a claim written formally, and most of what agents claim is not yet. Formal proofs cost more: the de Bruijn factor, formalization size over its informal original, is about 1 to 3 in Coq, HOL Light or Lean and about 10 to 20 in Metamath. And a kernel bug is itself a move: the Lean release notes say the project will invest in more independent kernels and checkers, and the external checker nanoda did not share the bug. Each promotion, test to property, review to replay, spec to proof, makes fluency matter less and work matter more.

### Where this comes from

This rests on the Rust u8 documentation, Dijkstra's EWD 249, the Stanford Encyclopedia entry on natural deduction, Harrison's Formal Proof: Theory and Practice (Notices of the AMS), the GPT-f paper (arXiv 2009.03393), the Lean 4.32.2 release notes and kernel source, the MT-Bench paper (arXiv 2306.05685), arXiv 2210.10760 on reward overoptimization, and Gordon and Matskevich (arXiv 2205.07811).

What it leaves out: the simulations are this book's own toys on a five-rule logic, not tests of real provers or judges; the judge is a stub; and it says little about writing a specification that says the right thing.

**Main sources:** [u8](https://doc.rust-lang.org/std/primitive.u8.html) · [ProofSpectrum.tsx](https://raw.githubusercontent.com/blamy/orly/main/apps/bookshelf/src/viz/explainers/proof-spectrum/ProofSpectrum.tsx) · [EWD 249](https://www.cs.utexas.edu/~EWD/transcriptions/EWD02xx/EWD249/EWD249.html) · [Proof by exhaustion](https://en.wikipedia.org/wiki/Proof_by_exhaustion) · [de Bruijn criterion](https://en.wikipedia.org/wiki/De_Bruijn_criterion) · [Formal Proof](https://www.cl.cam.ac.uk/~jrh13/papers/notices.pdf#page=11)
