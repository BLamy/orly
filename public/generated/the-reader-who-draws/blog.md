# The Reader Who Draws

**Paper:** [Beers: Unlocking Pixel-Space Generation in Pretrained Vision-Language Model](https://arxiv.org/abs/2612.03216) by Yiqian Zhang, Xiangzhao Hao, Yi Song and 7 others · [Hugging Face](https://huggingface.co/papers/2612.03216), paper of the day for December 3, 2026 · [code](https://github.com/ernie-research/Beers)

Chatbots that read images are good at it. Teaching one to draw as well is harder than it sounds, because the obvious route, training the same model to do both, makes it worse at reading. A team at Baidu's ERNIE group built Beers to keep the reading intact while adding drawing. This post follows one question through the paper: can a model that reads pictures learn to draw them without forgetting how to read?

### The reader who forgot

Start with a model that reads pictures. There are two usual ways to give it a drawing ability: attach a second, separate drawing model, or train the same model to draw. The paper measures what the second route costs after 10 thousand training steps.

{% viz scene="books/the-reader-who-draws/chapter-1" section="chapter-1" cue="0" from="0.000" to="92.630" title="The Reader Who Forgot" %}
{% endviz %}

On six reading tests, adding drawing lowered every score, and the average fell from 0.604 to 0.529. HallusionBench fell the most, from 0.390 to 0.213. These numbers come from a 10 thousand step ablation, not from the final model.

### Same reader, small head

Beers keeps the reader it starts from, Qwen3-VL-4B-Instruct: its own image encoder and language model, neither swapped out. (One extra visual feed from that model, called DeepStack, is switched off.) It adds one head of about half a billion settings on top. These parts are trained further, not frozen. To draw, the reader looks at a canvas of static, a step tag and a text request, the head guesses the clean picture, and the canvas moves a step toward that guess.

{% viz scene="books/the-reader-who-draws/chapter-2" section="chapter-2" cue="0" from="0.000" to="105.417" title="Same Reader, Small Head" %}
{% endviz %}

The head predicts the pixels of each square patch directly, with no VAE and no separate diffusion model. For reading questions the head is not used at all.

### The gate that cheated

Inside the head, a gate decides how much raw detail from the noisy image to mix with the reader's understanding. The gate is one number for each patch, worked out from the reader's features by two small layers, and it starts at zero when training begins. In pixel space, the authors report, the gate over-relied on that detail, a problem they call a "generation shortcut".

{% viz scene="books/the-reader-who-draws/chapter-3" section="chapter-3" cue="0" from="0.000" to="112.223" title="The Gate That Cheated" %}
{% endviz %}

Squeezing the detail path from 1,024 numbers per patch to 64 restored the expected behaviour: the detail's share starts low and rises as the picture clears. The paper shows this through the gate's behaviour in Figure 4, not through a separate image-quality score for the bottleneck. Three extra blocks that smooth the patches raised English text rendering from 0.095 to 0.275 in a drawing-only ablation at 30,000 steps. That is an ablation, not the finished model, and the sign pictures in the film are made-up examples, not model outputs.

### Keeping both

In training, the fix for forgetting is a game: hide part of a photo and ask the model to rebuild it from what remains and the caption. It is used in the first two training stages, then replaced by editing data. This ties drawing to reading, and in the early ablation it brought the six-test average back to 0.615, slightly above the reading-only model's 0.604, and HallusionBench, the biggest drop, back to 0.393 (reading only: 0.390). MMBench stayed a little lower.

{% viz scene="books/the-reader-who-draws/chapter-4" section="chapter-4" cue="0" from="0.000" to="116.398" title="Keeping Both" %}
{% endviz %}

The finished model does not match its starting reader everywhere: it wins three of seven reading tests and loses four, most on reading text in images. On English Qwen-Image-Bench it scores 48.58 against Qwen-Image's 48.48, but in Chinese the larger model leads. On ImgEdit-Bench, one editing test, it trails UniSpace: 3.66 against 4.28. UniSpace is over three times the size (8B + 8B against 4B + 0.5B), but the paper does not test whether size explains the gap, and baseline editing numbers come from other papers, with judges and settings that may differ.

### Where this comes from

The paper is Beers: Unlocking Pixel-Space Generation in Pretrained Vision-Language Model, by Yiqian Zhang, Xiangzhao Hao, Yi Song, Yichen Zhang, Zhenyu Zhang, Shijie Wang, Jiaxu Miao, Shuohuan Wang, Jun Yu and Junchi Yan, from Baidu's ERNIE team and collaborators (arXiv 2612.03216). The code is at github.com/ernie-research/Beers. Still open: the gap in editing, how much of the forgetting fix comes from masking itself rather than from the schedule around it, and whether the gains hold beyond the benchmarks the authors chose.
