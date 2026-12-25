# The Quiet Detour

**Paper:** [AgentDoG2: An Efficient Alignment Framework for Emergent Risk in Long-Horizon Agent Tasks](https://arxiv.org/abs/2611.41434) by Dongrui Liu, Qingyu Liu, Tianyi Zhou and 38 others · [Hugging Face](https://huggingface.co/papers/2611.41434), paper of the day for December 1, 2026 · [code](https://github.com/AI45Lab/AgentDoG)

A long task is a chain of small steps, and each one leans on the ones before it. This book follows one idea from a Shanghai AI Laboratory paper: an attacker can change what an agent thinks it is working toward without ever giving a bad instruction, and one defense is a small model that reads the whole history before it lets the next action run.

### Every step looks fine

Start with an assistant that books meetings. Everything it does is routine, and that is the point: the attack hides inside the routine.

{% viz scene="books/the-quiet-detour/chapter-1" section="chapter-1" cue="0" from="0.000" to="86.597" title="Every Step Looks Fine" %}
{% endviz %}

The trouble is not any one step. It is how the steps connect, and some earlier attack tests used much shorter tasks: AgentDojo averages about three tool calls, the authors' ManipulationArena about twenty-three.

### The step everything leans on

To test a defense, the authors built an attacker. It does not shout. It looks for the one early step that later decisions depend on.

{% viz scene="books/the-quiet-detour/chapter-2" section="chapter-2" cue="0" from="0.000" to="103.305" title="The Step Everything Leans On" %}
{% endviz %}

On the authors' own test the attack worked often, and the paper argues that checking one step at a time is not enough.

### A guard reads the past

The defense is a small model that sits in front of the agent. It sees the history and the action about to run, and nothing else.

{% viz scene="books/the-quiet-detour/chapter-3" section="chapter-3" cue="0" from="0.000" to="110.491" title="A Guard Reads the Past" %}
{% endviz %}

It is trained on one frozen moment ending three ways, plus a fourth, harmless task, and it is also asked to name where danger came from even on safe steps. In the paper's comparison, that second choice kept safe steps teaching it for longer: by iteration 100 safe steps were 42 percent of the training examples that still taught it, against 11 percent without that second job. Closer to 50 percent is more balanced.

### What the gate buys

Put the guard in front of an agent that has also been retrained, and count how often the attack works.

{% viz scene="books/the-quiet-detour/chapter-4" section="chapter-4" cue="0" from="0.000" to="93.421" title="What the Gate Buys" %}
{% endviz %}

On the authors' test, retraining did most of the work and the guard added the rest. The retraining cost some tool-calling skill, from about 75 to about 67. A second round raised attacks on this test by about three points with the guard in front, though it lowered them on the paper's two other attack tests, and it cost a little more tool-calling skill, down to about 65. The paper gives no reason for that rise. The test was built by the same authors, and the work covers mainly text. A changed goal can be hard to see from inside any one step. It often shows up when you look back.

### Where this comes from

The paper is AgentDoG2: An Efficient Alignment Framework for Emergent Risk in Long-Horizon Agent Tasks, by Dongrui Liu, Qingyu Liu, Tianyi Zhou and their co-authors at Shanghai AI Laboratory. The code and models are at github.com/AI45Lab/AgentDoG. Still open: how the guard holds up on agents that see and hear, on attacks nobody has written yet, and on tests built by people outside the group that built the defense.
