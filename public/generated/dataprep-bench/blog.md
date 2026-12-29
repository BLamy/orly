# Proving Training Data

**Paper:** *DataPrep-Bench: Benchmarking LLMs as Training Data Preparators*

**Stable identifier:** arXiv:2607.20465

**Authors:** Hao Liang, Qifeng Cai, Yibo Lin, Jianzhuo Du, Qifeng Xia, Sizhe Qiu, Linzhuang Sun, Meiyi Qiang, Zhaoyang Han, Xiaochen Ma, Bohan Zeng, Ruichuan An, Conghui He, and Wentao Zhang

**Sources:** [Hugging Face paper](https://huggingface.co/papers/2607.20465) · [canonical paper](https://arxiv.org/abs/2607.20465) · [PDF](https://arxiv.org/pdf/2607.20465) · [official code](https://github.com/OpenDCAI/Data-Preparation-Bench)

DataPrep-Bench asks a practical question that surface-level data inspection cannot settle: if an LLM prepares a training dataset, does a model trained on that dataset become better at the target domain? The released repository makes that question executable. It contains a full-coverage construction skill, a shared fine-tuning and downstream-evaluation protocol, an embedding-based distribution metric, and code for correlating metric scores with measured model accuracy.

### 1. Every Chunk Gets a Verdict

The repository's `data_construction_skill` turns long Markdown sources into supervision data without quietly sampling away inconvenient sections. Its contract starts with full coverage: split the document, build a manifest, process the next unfinished chunks, validate the records, and audit the final ledger. That accounting discipline is the first part of the benchmark because a preparation method cannot be compared fairly if it silently ignores source material.

{% viz scene="books/dataprep-bench/chapter-1" section="chapter-1" cue="0" from="0.000" to="82.774" title="Every Chunk Gets a Verdict" %}
{% endviz %}

`split_markdown_book.py` respects Markdown headings first. Short neighbouring sections are merged, then whole paragraphs are grouped up to a character ceiling, so a chunk stays attached to its section context. A single paragraph longer than the ceiling is kept whole, not cut.

The skill does not reduce every passage to interchangeable question answering. It defines three supervision jobs: `concept_qa` for ideas, `process_qa` for ordered reasoning or procedures, and `case_application` for applying source-grounded rules to a concrete case.

The accompanying reference rubric rejects document trivia, unsupported inference, and prompts that make sense only while the source is open beside them. Kept samples must stand alone while remaining traceable to their source chunk.

Every chunk must end in one of two explicit states. A kept chunk produces synchronized supervision records; a skipped chunk carries a concrete reason. Missing output is not treated as a decision.

`next_unprocessed_chunks.py` uses that status ledger to make the workflow resumable. The ledger grows by appending records. After an interrupted run, the next batch is derived from which chunks already have a status rather than from guesswork.

`validate_qa_jsonl.py` checks the record shape, accepted sample types, source anchoring, and suspicious placeholder language before the output can count as finished.

The final coverage audit crosses the chunk files, generated samples, and statuses. The skill's completion rule requires `unprocessed_chunks = 0`, no generated sample without a status, and no status that disagrees with its samples.

That is the chapter's core idea: before judging whether prepared data is useful, the benchmark first makes the preparation process accountable for every source chunk.

### 2. Make the Data Prove It

Polished examples are not the endpoint. DataPrep-Bench evaluates a constructed dataset by training a model on it under a shared recipe and then measuring the trained model on downstream tasks. Holding the protocol steady makes the candidate data—not a changing training setup—the variable under test.

{% viz scene="books/dataprep-bench/chapter-2" section="chapter-2" cue="0" from="0.000" to="90.975" title="Make the Data Prove It" %}
{% endviz %}

Each construction method begins from the same source pool. The visual keeps those raw sources visible while the candidate methods branch, emphasizing that methods do not get to choose different starting material.

The released experiment combines each method's candidate output with the same Dolly-15k anchor set. A common anchor makes comparisons less sensitive to an otherwise different base mixture.

`Experiment.md` specifies a shared three-epoch fine-tuning recipe with cosine scheduling and DeepSpeed ZeRO-3. The point is not that these are universally optimal settings; it is that the settings remain fixed across candidates.

The evaluation spans six domains: math, general knowledge, science, finance, medicine, and law. The repository's judged pipeline calls the finance domain `business`. Each domain routes to its associated benchmark tooling.

`Data-Agent-Evaluation/scripts/run_all_bench.sh` coordinates the domain runs. The simple-evaluation path serves the model, generates answers, applies a judge, and extracts aggregate scores, but it accepts only the business (finance), medicine and law domains. Math, general knowledge, and science are evaluated through their own open-source frameworks.

Once the runs complete, each method card receives a downstream score. This is where an appealing dataset becomes a measurable intervention, and the result is often unflattering: on Llama-3.1-8B, most generators scored below the Dolly-only baseline in math and science, and the skill itself trails it on science. Each method also chooses how much data to emit, so a score mixes the quality of the data with how much of it there is.

The paper reports a concrete result for the construction skill: on Llama-3.1-8B in Finance, it improves the Dolly-only baseline by nearly twenty absolute points. This is a reported benchmark result, not a rerun performed for this explainer.

The benchmark's standard is therefore operational: prepared data earns credit when a model trained on it can do more, under the same training and evaluation conditions.

### 3. Measure the Gap Between Clouds

Full fine-tuning is informative but expensive. The repository also implements Distributional Alignment Score (DAS), an embedding-based metric intended to estimate whether candidate data resembles a trusted domain proxy before running another training job.

{% viz scene="books/dataprep-bench/chapter-3" section="chapter-3" cue="0" from="0.000" to="78.265" title="Measure the Gap Between Clouds" %}
{% endviz %}

The released `examples/compute_mmd.py` experiment samples 5,000 examples from each dataset and shuffles with seed 42. Fixing the sample count and seed makes repeated comparisons reproducible.

Qwen3-Embedding maps each sample into a 4,096-dimensional representation. The animation shows only a two-dimensional projection; the metric itself operates on the full embedding vectors.

An RBF kernel converts pairwise distance into soft similarity. Nearby embeddings contribute a stronger connection than distant ones, without requiring a hard cluster boundary.

The biased maximum mean discrepancy estimator first averages kernel similarities within the candidate cloud.

It then computes the same within-distribution average for the proxy cloud, using the same kernel and scale.

Cross-cloud similarity is subtracted twice. The resulting MMD value is small when the two embedded distributions align and grows as their distributions separate.

Moving the candidate cloud toward the proxy strengthens cross-cloud similarity and contracts the discrepancy. This motion is explanatory geometry, not a claim that real data can be corrected by shifting two screen coordinates.

DAS does not require a fresh model fine-tune to produce its value, but the benchmark still holds the metric accountable to downstream training: its usefulness depends on predicting which candidate datasets actually yield better models.

### 4. A Score Must Track Reality

A data-quality metric starts as a hypothesis about usefulness. `src/distflow/benchmark.py` turns that hypothesis into a test by pairing metric outputs with stored downstream benchmark results and then computing how consistently the two move together.

{% viz scene="books/dataprep-bench/chapter-4" section="chapter-4" cue="0" from="0.000" to="82.665" title="A Score Must Track Reality" %}
{% endviz %}

Each registered metric scores the same named candidate datasets. Running candidates one pool at a time keeps the identity of each metric result explicit.

The evaluator then joins each metric value with the downstream accuracy stored under the same dataset name. A matched pair—not either number by itself—is the unit of evidence.

Pearson correlation measures the strength of a linear relationship between those paired values.

Spearman correlation instead compares rank order. A metric can preserve the ordering of candidates even when the spacing between its raw values differs from the spacing between accuracies.

A linear fit adds a slope and intercept, providing a compact view of how score changes calibrate against accuracy changes in the observed candidates.

Across the six domains, the paper reports DAS as the strongest cross-model correlation in four. This is the authors' reported comparison across their evaluated metrics and models. It is weak in finance and law, where no metric correlates strongly; each of those pools has one in-domain dataset against seven out-of-domain ones.

The paper also reports DAS as the only evaluated metric to exceed correlation 0.70 simultaneously for Math, Science, and Medical data.

The full benchmark loop now closes: construct a candidate dataset, train under the shared protocol, evaluate downstream behavior, estimate distributional alignment, and compare the estimate with the observed result.

DataPrep-Bench's durable contribution is this common court of appeal. A preparation method may use skills, agents, selectors, or another recipe; the benchmark asks each one to produce complete data and then demonstrate what the resulting model can actually do.
