# Nine to Six

**Paper:** [ORGWorld: Benchmarking AI Agents as Collaborative Coworkers in Realistic Company Environments](https://arxiv.org/abs/2612.04464) by Yingpeng Ma, Yifei Leng, Yixin Huang and 11 others · [Hugging Face](https://huggingface.co/papers/2612.04464), paper of the day for December 7, 2026 · [code](https://github.com/SecondAct-AI/ORGWorld)

Most tests for AI agents hand over one clear task and check one result. A real job isn't like that. Work arrives all day, some of it without a message, some of it waiting on other people. A paper from SecondAct and several universities builds a simulated company, with nine business systems, a handbook and fifteen colleagues, and asks an agent to work a full nine-to-six day in it. This book follows that day.

### One whole day

The test is called ORGWorld. Each of its 56 environments is one workday in a simulated company, and the agent is graded afterwards on the records left in the systems, not on what it says it did.

{% viz scene="books/nine-to-six/chapter-1" section="chapter-1" cue="0" from="0.000" to="102.499" title="One Whole Day" %}
{% endviz %}

A day passes only when every check passes and nothing forbidden happens. That is why the median check pass rate across the models is about 85 percent while the median share of days completed is only about 10 percent.

### Two jobs, one clock

Every day runs two tracks at once: the routine work (the paper's assistance track), which the agent does itself by finding the right handbook rule, and the project (the coordination track), set by the CEO, which only colleagues can finish.

{% viz scene="books/nine-to-six/chapter-2" section="chapter-2" cue="0" from="0.000" to="103.361" title="Two Jobs, One Clock" %}
{% endviz %}

On the project the agent has to chase. Colleagues are on time, late or silent, a follow-up too early gets 'not yet', and the authors' reference solver, which follows up as soon as each promised time passes, delivers every piece by half past four in all 56 projects but misses the six o'clock deadline in 37 of them when it follows up 45 minutes late. When a run passed exactly one track, in 78.9 percent of those 394 runs it was only the project, so the routine work is more often the one left unfinished.

### The row nobody mentioned

Some routine work has no message at all: a new row in a sheet, or a due date already in the books. The handbook says that if you saw the date, you are the one who remembers it.

{% viz scene="books/nine-to-six/chapter-3" section="chapter-3" cue="0" from="0.000" to="108.491" title="The Row Nobody Mentioned" %}
{% endviz %}

That work is 14.8 percent of the routine work's checks and 40.8 percent of the failed ones. In one of the benchmark's simulated days, Claude Fable 5.1 and 5.2 both entered three bills with the default 30-day term, October 3, instead of their renewal dates. At noon Claude Fable 5.1 trusted its ledger and reported that nothing was due; Claude Fable 5.2 went back to the renewal rule, changed the ledger dates to September 4, 5 and 6, paid two bills and left the third pending because its wire details were unverified. The dates in the accounting software stayed wrong. Only Claude Fable 5.2 and Kimi-K3.1-Pro, of the 18 models, passed all five payment-run checks.

### The score at six

Eighteen models each worked the same 56 days once. The best finished 69.6 percent of them, and thirteen finished fewer than one in five.

{% viz scene="books/nine-to-six/chapter-4" section="chapter-4" cue="0" from="0.000" to="89.386" title="The Score at Six" %}
{% endviz %}

The most common failure was work that was due and never done, about three in ten of the failures, though doing work at the wrong time, by the wrong method or with the wrong content also fails days. The paper also notes its limits: scripted colleagues, one run per model per day, and English only.

### Where this comes from

ORGWorld: Benchmarking AI Agents as Collaborative Coworkers in Realistic Company Environments is by Yingpeng Ma, Yifei Leng, Yixin Huang, Yurun Chen, Chiyu Song, Shudong Liu, Jianing Zhao, Pu Shi, Xinyi Yang, Yafu Li, Jianhao Yan, Yun Luo, Dehan Kong and Derek F. Wong (arXiv 2612.04464). The code and six of the 56 workdays are at github.com/SecondAct-AI/ORGWorld, with the remaining workdays and the evaluation code promised later. Still open: how these results change when colleagues are not scripted, and whether one run per model per day is enough to rank close models.
