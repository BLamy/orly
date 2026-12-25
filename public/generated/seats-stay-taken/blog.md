# The Seats Stay Taken

**Paper:** [WebsiteBench: Can AI Agents Rebuild Websites Through Browser Exploration?](https://arxiv.org/abs/2612.39766) by Yuxuan Zhang, Yiwen Xie, Haoxiang Cao and 52 others · [Hugging Face](https://huggingface.co/papers/2612.39766), paper of the day for December 24, 2026 · [code](https://github.com/TIGER-AI-Lab/WebsiteBench)

Picture a cinema booking site. You pick three seats in row E, confirm, and they're yours. They stay yours if the site restarts, and nobody else can book them until you cancel or move them. Now ask an AI agent to build an offline copy of that site, with only a browser to look at the original. WebsiteBench turns that job into a benchmark: 70 sites, 16 hours each, and 46,916 hidden tests. The best of eight models passes about a quarter of them. This book follows one question: why can an agent explore a site's pages and still miss what the site does?

### The copy that forgets

The paper's own example is Fandango, one of the 70 sites. A user picks seats E2 to E4, reviews a total, and confirms; the booked seats then have to stay booked across accounts and restarts. A hidden test books them, restarts the site, and looks again.

{% viz scene="books/seats-stay-taken/chapter-1" section="chapter-1" cue="0" from="0.000" to="110.923" title="The Copy That Forgets" %}
{% endviz %}

The best model (Claude Opus 5.5) passes 71.2% of the tests that fetch a single page and 21.8% of the workflow tests that run in a real browser. Each of the eight models was run once per site. Page responses are mostly in reach. Behavior mostly isn't.

### A site you learn by pressing

The agent works through a restricted browser. It can navigate, click and type, and take screenshots of the viewport. Scripts, styles, raw page source, server replies and the code itself are blocked, so what a site does has to be found by using it.

{% viz scene="books/seats-stay-taken/chapter-2" section="chapter-2" cue="0" from="0.000" to="110.301" title="A Site You Learn by Pressing" %}
{% endviz %}

Hidden tests then run in three tiers: single page requests, browser workflows, and system checks such as restarts. Browser tests make up 84.8% of the suite, and 24.6% of them also have visual checkpoints: a test scores zero if a marked screenshot region falls below a strict similarity bar (0.99 on the paper's similarity score).

### Seen, not built

A manual audit of 20 Grok 4.6 runs, 17 of which reached a first code edit, found agents had visited 124 of 127 core page families and attempted 121 of 122 core workflows before that edit. Only 4 of the 122 workflows, 3.3%, had reached a terminal outcome by then. Back on the Fandango example, one agent's own local check of its confirm step saved the E2 to E4 booking, yet the hidden evaluation got 404 responses for seat selection and ticket submission.

{% viz scene="books/seats-stay-taken/chapter-3" section="chapter-3" cue="0" from="0.000" to="103.903" title="Seen, Not Built" %}
{% endviz %}

Across all eight models, 89.7% of the state-changing workflows agents interacted with on the real site still failed in the submitted copy. Giving Grok 4.6 an expert's trace raised the site-median share of stateful workflows whose final page was visited before the first code edit from 40.0% to 77.8%. That is a count of page visits, not of finished workflows.

### Look, then prove it

On 18 paired sites the trace raised Grok 4.6's mean score from 2.8% to 9.8%, mostly by getting sites to launch. That is an unweighted average of per-site scores for one model, not the pooled test pass rate used for the 26% in chapter 1. A separate single-task case study on Lowe's used Claude Code's /goal workflow plus an exit hook that sent the agent back to check restart persistence before quitting. Runtime went from 1.0 to 10.9 hours and the score from 0% to 31.2%; the /goal prompt drove the first 10.25 hours and the hook added 0.65. The paper has no run that separates the hook's share of the gain from the rest.

{% viz scene="books/seats-stay-taken/chapter-4" section="chapter-4" cue="0" from="0.000" to="105.421" title="Look, Then Prove It" %}
{% endviz %}

The authors list their own limits: the sites are local and stubbed, tests cover only predefined workflows, the visual checks are strict, and the trajectory analysis is correlational. The answer this book gives is our own reading of the paper's results: in these tests, a page shows itself but its hidden rules don't, and even with an expert's trace agents mostly got sites to launch rather than to behave.

### Where this comes from

The paper is "WebsiteBench: Can AI Agents Rebuild Websites Through Browser Exploration?" by Yuxuan Zhang and 55 co-authors, with senior authors including Kelsey R. Allen and Wenhu Chen (arXiv 2612.39766). The benchmark code, task definitions, reference sites and test suites are public at github.com/TIGER-AI-Lab/WebsiteBench and on the project page. What is still open: results come from one trial per model per site, the trajectory evidence can't say what causes what, and the paper itself calls for broader cross-model and multi-trial evaluation.
