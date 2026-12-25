# Ran Clean

**Paper:** [Coding2Anything: Code as an Interface for Generation](https://arxiv.org/abs/2612.11844) by Ke Wang, Jingtong Tan, Chengyu Shen and 21 others · [Hugging Face](https://huggingface.co/papers/2612.11844), paper of the day for December 10, 2026 · [code](https://github.com/OpenDCAI/Coding2Anything)

Ask an AI agent to fix a spreadsheet and it will write a short program, run it, and hand back a saved file. In one real benchmark case the file came back with every requested change right, and with 24 cells that should have stayed blank filled in with N/A. This book follows that gap, between a program that ran and a job that got done.

### The program ran

An agent is an AI that takes steps itself. Here it is given a spreadsheet and asked to change some cells.

{% viz scene="books/ran-clean/chapter-1" section="chapter-1" cue="0" from="0.000" to="82.437" title="The Program Ran" %}
{% endviz %}

On SpreadsheetBench 2 Verified, one reported run passed all 64 checks for the requested changes and 176 of 200 checks for cells that should have stayed as they were. A score that counts only the requested changes would have called it perfect.

### Why write a program

A spreadsheet app can already make every edit. What it lacks is someone to say which, and in what order.

{% viz scene="books/ran-clean/chapter-2" section="chapter-2" cue="0" from="0.000" to="90.738" title="Why Write a Program" %}
{% endviz %}

A program supplies that, and the tool answers back with errors the agent can read and fix. On a 200-task spreadsheet subset, GPT-4o's strict success rose from 10.63 percent with one attempt to 13.50 percent with up to five rounds of error messages. An error message, though, says nothing about cells the program changed by mistake.

### Who checks the checker

In the spreadsheet case the agent's own check used its own fill plan as the answer key.

{% viz scene="books/ran-clean/chapter-3" section="chapter-3" cue="0" from="0.000" to="80.714" title="Who Checks the Checker" %}
{% endviz %}

The survey's advice is to compare the changes against a list specified independently of the agent. A similar problem shows up in engineering: on CADAgentBench, 98 percent of the same 100 designs passed the visible loads, and 70 percent passed once the held-back loads were added.

### What the code buys

A stricter check can lower a score, as the held-back loads did. That leaves what code buys, and what to ask of an agent.

{% viz scene="books/ran-clean/chapter-4" section="chapter-4" cue="0" from="0.000" to="112.515" title="What the Code Buys" %}
{% endviz %}

In one AutoCAD test, screen control finished none of 100 sketches and Python finished 33, though under different step limits. A feedback loop that retrieves material, runs the code and revises it raised how many animated lessons rendered, from 31 to 82 percent, while a visual-quality score on the base model stayed near 3.0 out of 5; that score measures looks, not teaching. So when an agent says it is done, ask whether it ran, whether it made the changes you asked for, and whether it left everything else alone, against a list the agent didn't write.

### Where this comes from

This book draws on Coding2Anything: Code as an Interface for Generation, a survey by Ke Wang and colleagues at OpenDCAI (arXiv 2612.11844). Its code and reading lists are at github.com/OpenDCAI/Coding2Anything. It is a structured review of released work, some of its comparisons are between whole setups, and its spreadsheet case is one reported run. Still open, in the authors' words: which relationships code has to capture for a tool to reproduce a desired behavior, and which observations would show that an assumption needs to change.
