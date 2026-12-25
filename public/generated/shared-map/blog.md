# The Shared Map

**Paper:** [WeMM-Embedding: WeChat Multi-Modal Embedding Technical Report](https://arxiv.org/abs/2608.24053) by Junjie Zhou, Ke Mei, Lei Li and 3 others · [Hugging Face](https://huggingface.co/papers/2608.24053), paper of the day for August 26, 2026 · [code](https://github.com/Tencent/WeMM-Embedding)

Search a phone for a rabbit in the grass and you want the photo, the video and the article that match, not just the pages that contain those words. To compare a sentence with a video, a computer has to turn each into a list of numbers and put matching things close together. Tencent's WeChat team wrote a technical report on WeMM-Embedding, a family of models that does this for text, images, video, visual documents and mixes of them, in three sizes. This book follows one thread through the report: how a small model learns the map, and why, in the authors' small test of three training choices, the way each batch is built, which decides the wrong answers an example trains against, mattered most.

### Two specialists, and an article that needs both

Older embedding models used one encoder for text and another for images, then trained the two to agree. Separate encoders don't naturally handle a single item that mixes kinds, like an article with its pictures or a video with its transcript.

{% viz scene="books/shared-map/chapter-1" section="chapter-1" cue="0" from="0.000" to="93.299" title="A Rabbit in the Grass" %}
{% endviz %}

The report's route around this is to start from a language model that already reads text, images and video in one stream, and ask it for a single list of numbers.

### One blank slot at the end

The model reads the input in order and then a special slot appended at the end. The slot sees everything before it, and its last-layer contents, scaled to length one, are the embedding. In training, a batch of sentence-and-photo pairs is scored every sentence against every photo, and the model is rewarded the more each sentence's own photo outscores the rest, so each sentence is pulled toward its photo and pushed away from the others, near-copies excepted.

{% viz scene="books/shared-map/chapter-2" section="chapter-2" cue="0" from="0.000" to="100.334" title="One Blank Slot" %}
{% endviz %}

The first stage runs this on several hundred million pairs and gives what the authors call a strong initial representation space. A batch can be built in different ways, and that decides which photos count as wrong answers for each sentence.

### Choosing what to push away

In a small ablation on a 2B model, keeping each batch to one task mattered most of the three pieces tested: mixing tasks cost 3.4 points on the MMEB-v2 average over 78 datasets. Dropping task instructions cost 0.8 and dropping the duplicate filter cost 0.5. In the second stage the 2B and 4B models are also trained to match the similarity scores that a frozen 9B model gives every sentence and photo in a batch, in both directions, which is distillation.

{% viz scene="books/shared-map/chapter-3" section="chapter-3" cue="0" from="0.000" to="100.622" title="Choosing What to Push Away" %}
{% endviz %}

The authors suggest same-task batches give more informative wrong answers. The paper does not test that explanation directly, and it does not test the second stage's added hard negatives on their own; it reports the effect of removing each design.

### What the small model buys

On MMEB-v2 the smallest model scores 77.9 against 77.8 for a Qwen embedding model four times its size, and the biggest scores 80.6, first on the public leaderboard when the paper was written. Adding the second-stage steps one at a time lifts the small model from 75.7 to 77.9, with curated data and distillation worth 0.9 points each, the re-ranker's training signal (used only on some tasks) about a tenth of a point and a larger visual input budget 0.3.

{% viz scene="books/shared-map/chapter-4" section="chapter-4" cue="0" from="0.000" to="104.135" title="What It Buys" %}
{% endviz %}

On the authors' own 26 WeChat tasks the smallest model scores 72.0 against 60.9 for the same-size Qwen model, about 11 points higher, and it is ahead in all five task groups, article and video relevance included. The authors also report consistent gains in 14 live A/B tests.

### Where this comes from

The paper is WeMM-Embedding: WeChat Multi-Modal Embedding Technical Report, by Junjie Zhou, Ke Mei, Lei Li, Tianyi Wang, Fengyun Rao and Jing Lyu at WeChat Vision, Tencent. The code and weights are at github.com/Tencent/WeMM-Embedding. Still open: the current models take no audio,the in-house benchmark and A/B tests can't be rerun by outsiders, the leaderboard comparison depends on closed submissions, and the 9B model had no larger teacher, so it was merged instead. The authors list omni-modal inputs and larger sizes as next steps.
