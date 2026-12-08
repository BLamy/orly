This page is the written companion to *The Golden Run*. It joins two things that were made separately. The first is a paper, [DeepSearch](https://arxiv.org/abs/2509.25454) by Wu, Xuan, Qi, Lu, Tu, Li and Choi, which moves Monte Carlo tree search into the training loop of a language model. The second is an internal Replay project that records a full-stack web app and can fork the recording at any step. The loop that joins them is a proposal. Nothing in the project implements it and nothing here has trained a model, so the book keeps three kinds of statement apart: what the paper says, what the project does today (tagged "in the repo" on screen), and what is proposed (drawn dashed and tagged "proposal"). The last chapter aims the loop at one job: reinforcement learning for agents that use a browser.

## Search Is Cheap in Text

### A few samples on a hard problem

Reinforcement learning with verifiable rewards trains a model on problems whose answers a checker can mark right or wrong. The DeepSearch paper argues that this stalls because exploration is sparse: each problem gets a handful of rollouts, and on the hard ones those rollouts miss the paths that matter.

{% viz scene="books/the-golden-run/chapter-1" section="chapter-1-a-few-samples-on-a-hard-problem" cue="0" from="0.000" to="22.918" title="A few samples on a hard problem" %}
{% endviz %}

In the paper's words, models "rely on limited rollouts that often miss critical reasoning paths". Its results, below, show that training for longer does not fix that.

### Tree search inside training

The paper's fix is to search during training, not only at inference. The root of the tree is the question, each child is one more step of reasoning, and an expanded node gets eight children. A finished branch is scored +1 or -1 by the checker. That score is added back along the path with a weight of max(i/l, 0.1) for step i of l, so the steps nearest the answer take the most credit.

{% viz scene="books/the-golden-run/chapter-1" section="chapter-1-tree-search-inside-training" cue="2" from="22.918" to="45.360" title="Tree search inside training" %}
{% endviz %}

### Search only where it is needed

Search costs far more than sampling. So the paper tests each problem four times and keeps the ones solved less than a quarter of the time, tests that hard set again after every training phase, and stores the correct trajectories it finds in a replay buffer. A problem with a cached solution trains on that solution plus a fraction of the usual rollouts, with no new tree.

{% viz scene="books/the-golden-run/chapter-1" section="chapter-1-search-only-where-it-is-needed" cue="4" from="45.360" to="88.444" title="Search only where it is needed" %}
{% endviz %}

The reported result is 62.95% average accuracy on six math benchmarks for 330 GPU hours. Extended training reached 62.02% after 1,883.2 GPU hours.

### A node is a prefix

All of that is affordable for a reason the paper never has to argue for. A node's state is the question joined to the steps so far. It is text, so going back to any node means sending the same text again.

{% viz scene="books/the-golden-run/chapter-1" section="chapter-1-a-node-is-a-prefix" cue="8" from="88.444" to="104.999" title="A node is a prefix" %}
{% endviz %}

## A Browser Is Not a Prefix

### The state is a running program

An agent that clicks through a web app has no prefix. Its place in the tree is the state of a running program. On the server that is module state, Durable Object fields, storage, alarms, timers and requests in flight. In the page it is the DOM, the JS heap, React state, the router, timers and pending fetches.

{% viz scene="books/the-golden-run/chapter-2" section="chapter-2-the-state-is-a-running-program" cue="0" from="0.000" to="28.247" title="The state is a running program" %}
{% endviz %}

### Every branch pays for the road behind it

To try a different action at step 25, an ordinary harness starts over and replays the first 24. And the second trip does not land where the first did. In the project's own demo, two live runs of one journey gave the same DOM only after IDs, ports and hashes were masked, and a brief in-between page was painted in some runs and not in others. Without a seed for `crypto.randomUUID`, the events kept their order and the response bytes still differed.

{% viz scene="books/the-golden-run/chapter-2" section="chapter-2-every-branch-pays-for-the-road-behind-it" cue="3" from="28.247" to="70.321" title="Every branch pays for the road behind it" %}
{% endviz %}

That is three problems at once. The reward arrives only at the end, returning to the middle costs the whole run, and the middle you return to is not the one you left.

### One good recording

Tree search needs a state it can return to exactly and cheaply. The book's answer starts from one recording of the app doing the task correctly, which it calls the golden run. If the recording can be forked at any step, every step is a place a search can start.

{% viz scene="books/the-golden-run/chapter-2" section="chapter-2-one-good-recording" cue="7" from="70.321" to="97.477" title="One good recording" %}
{% endviz %}

The remaining chapters build this loop one line at a time:

```text
for each golden run G:
  frontier = last step of G
  loop:
    restore G[frontier]
    expand a search tree from there
    score leaves: same world as G's end?
    score steps: first difference from G
    train on wins + (golden, failing) pairs
    if success rate > threshold: frontier -= 1
  keep G in the golden set
```

## Fork at Any Step

### From a paused process to a running fork

The recording is of a small shop built with TanStack Start on workerd, with its orders in a Durable Object, recorded on both the page and the server. Replay could always take you to a moment in a recording, but what you got there was a paused process that never ran again. The project's fix is what its plan calls "an OS for forks". A real `fork()` is handed the recorded file descriptors, file bytes and socket registrations as of that moment, copy on write. Every clock carries on from its last recorded value, and randomness comes from a seed.

{% viz scene="books/the-golden-run/chapter-3" section="chapter-3-from-a-paused-process-to-a-running-fork" cue="0" from="0.000" to="33.937" title="From a paused process to a running fork" %}
{% endviz %}

### Both sides, at any step

Pick a moment. The page and the worker are cut at the same instant and both run on, which took 101 to 122 ms across four measured moments. A separate test forked the worker at every fifth step of a recording. That made 348 forks, each sent a real HTTP request, and each answered from the state of its own moment.

{% viz scene="books/the-golden-run/chapter-3" section="chapter-3-both-sides-at-any-step" cue="3" from="33.937" to="53.313" title="Both sides, at any step" %}
{% endviz %}

### The same receipt, then a new one

This is the property training needs. Fork just before a recorded purchase, click Buy in the forked page, and the receipt is the one the real session got, down to the random order id. Fork after the third order and buy again, and the result is a fourth order that never happened in the recording.

{% viz scene="books/the-golden-run/chapter-3" section="chapter-3-the-same-receipt-then-a-new-one" cue="5" from="53.313" to="70.937" title="The same receipt, then a new one" %}
{% endviz %}

The first of those is a restored state. The second is a branch.

### Cheap, and still

A worker fork measured 17 MB beside a parent of 333 MB. A fork's clock moves only when it is told to: after 300 ms of real time it had moved 0 ms. Five repeats in new processes ended on the same HTML and the same bytes.

{% viz scene="books/the-golden-run/chapter-3" section="chapter-3-cheap-and-still" cue="7" from="70.937" to="101.935" title="Cheap, and still" %}
{% endviz %}

So the first line of the loop works today, as spike code on one small app.

## From Seeds to a Search Tree

### A small loop with named actions

After a fork, something has to choose what happens next. The project has a simulator for that, in the shape of celld's deterministic simulation testing. It lists the actions available now, chooses one, runs it, checks the invariants, and repeats. Actions have names such as `deliver r0` or `GET espresso r3`, and candidates are sorted by name, so a name is the identity of an action from one run to the next.

{% viz scene="books/the-golden-run/chapter-4" section="chapter-4-a-small-loop-with-named-actions" cue="0" from="0.000" to="25.229" title="A small loop with named actions" %}
{% endviz %}

### A hundred seeds from one moment

Today the choice comes from a seed, so one seed is one random walk, and a walk can start from a fork of a real session. From just after the third response of a recorded shop session, 100 seeds ran at about 50 ms each. Of those, 99 hit the same violation, a customer holding a receipt that is not in the orders. Each seed starts from the same fork, so nothing leaks from one walk into the next.

{% viz scene="books/the-golden-run/chapter-4" section="chapter-4-a-hundred-seeds-from-one-moment" cue="3" from="25.229" to="61.080" title="A hundred seeds from one moment" %}
{% endviz %}

Sixteen forks at once brought the cost to 9.2 ms a seed, from 69.7 ms one at a time.

### Swap the function that chooses

A hundred random walks from one moment is already a search, without memory. The proposal is to replace `choose`. Keep a visit count and an average score for each action name, and prefer actions that have scored well, with a bonus for ones rarely tried. That is UCT, the rule the DeepSearch paper uses to pick between siblings, with an exploration coefficient of 2.0. Because two forks of one moment are identical, luck in the environment cannot blur an action's score.

{% viz scene="books/the-golden-run/chapter-4" section="chapter-4-swap-the-function-that-chooses" cue="7" from="61.080" to="103.050" title="Swap the function that chooses" %}
{% endviz %}

The swap is not written. The parts it would sit on run today, on the server side only. The paper also picks which node to expand next with a separate global frontier rule, which this book leaves out.

## Score It Against the Recording

### Checks after every action

In the paper a checker marks the final answer. The simulator checks after every action. Some checks always run: every request gets an answer, no handler throws without a fault to explain it, and the store holds the last write it acknowledged. Others belong to the app. For the shop it is that stock plus sold equals the starting stock.

{% viz scene="books/the-golden-run/chapter-5" section="chapter-5-checks-after-every-action" cue="0" from="0.000" to="33.959" title="Checks after every action" %}
{% endviz %}

Checking at every step matters. In one run the missing receipt showed at step 22 of 24, and might not have been visible by the end.

### The first difference from the golden run

For training, the book proposes one more check. Compare the branch's world (stock, orders, receipts) with the golden run's world at the same boundary. While they match, the branch is still on a road that worked. The first boundary where they differ points at the step to blame, and it yields a training pair: from the identical state, the action the golden run took and the action that broke it.

{% viz scene="books/the-golden-run/chapter-5" section="chapter-5-the-first-difference-from-the-golden-run" cue="4" from="33.959" to="60.360" title="The first difference from the golden run" %}
{% endviz %}

This comparison is the missing piece. The project compares runs with each other and against invariants, not against a golden run.

### Keep the failure, then shrink it

The project already keeps a failure as its list of named actions, so the case goes on testing the same thing after the code changes. It also shrinks them: drop a request, run again, and keep the smaller case only if it fails the same way. The kept lost-receipt case went from six requests and 19 actions to three requests and 13.

{% viz scene="books/the-golden-run/chapter-5" section="chapter-5-keep-the-failure-then-shrink-it" cue="7" from="60.360" to="89.907" title="Keep the failure, then shrink it" %}
{% endviz %}

## Move the Frontier Back

### Start near the end

The last line of the loop decides where on the golden run the search begins. Begin one action from success, where almost any policy passes, and move the start earlier only when the success rate from the current point is high enough. That is the paper's hard-set filter applied to the steps of one task in place of the problems of a dataset. Finished golden runs go into a buffer like the paper's solved problems, and a kept case in the project stores a hash of the code and settings, so it can say when the app has changed underneath it.

{% viz scene="books/the-golden-run/chapter-6" section="chapter-6-start-near-the-end" cue="0" from="0.000" to="39.288" title="Start near the end" %}
{% endviz %}

Moving a start point backward along a demonstration is established practice in reinforcement learning. Salimans and Chen trained on Montezuma's Revenge by resetting to states from a single demonstration, and Florensa and colleagues named the general idea reverse curriculum generation. What a forkable recording would add is an exact reset for real software.

### Clicks or edits

Two kinds of policy could train this way. One acts like a user, and its actions are clicks. It is waiting on a pending ticket: seeds that run with a page in the loop. The other writes code, and its actions are edits. That path is further along, because a fork can take new code and keep its state. In the demo, a new `price` function loaded into a forked worker at the moment with two orders gave a next receipt of 175 cents, half price, computed from that moment's orders and stock.

{% viz scene="books/the-golden-run/chapter-6" section="chapter-6-clicks-or-edits" cue="4" from="39.288" to="67.954" title="Clicks or edits" %}
{% endviz %}

### What is not there yet

A forked page still answers some unknown calls with 0, and a policy would learn to exploit that. A real timer set before the fork point never fires in the fork. The plan says of its own simulator, "Nothing here has found a bug I didn't put there." And nothing here has trained a model.

{% viz scene="books/the-golden-run/chapter-6" section="chapter-6-what-is-not-there-yet" cue="7" from="67.954" to="81.410" title="What is not there yet" %}
{% endviz %}

### The whole loop

In text, search is cheap because a state is a prefix. In software, a recording that can be forked gives that prefix back. Restore a step, grow a tree, score it against the run that worked, and move the start earlier.

{% viz scene="books/the-golden-run/chapter-6" section="chapter-6-the-whole-loop" cue="8" from="81.410" to="100.450" title="The whole loop" %}
{% endviz %}

## A Gym for Browser Agents

### Backing up on a live site

The loop above is general. This chapter aims it at one job, teaching a model to use a browser by reinforcement learning. The agent reads a page, clicks, and is rewarded if the task ends well. Search already helps agents like this. Koh, McAleer, Fried and Salakhutdinov ran tree search for web agents on benchmark sites and reported higher success rates. But a live site has one timeline. In their words, "During backtracking, we reset the environment and apply the same sequence after resetting the environment." They also warn about destructive actions: "placing an order on an e-commerce site is typically difficult to undo".

{% viz scene="books/the-golden-run/chapter-7" section="chapter-7-backing-up-on-a-live-site" cue="0" from="0.000" to="34.668" title="Backing up on a live site" %}
{% endviz %}

A forked recording answers both, at least for the one shop in the demo. On a page that had been used for ten minutes, a fork, a click and a read took a median of 106 ms. And a fork has no route to the real internet: what it sends out goes to the simulator or fails by name. An order placed in a fork is one more branch.

### Reset, observe, step, and fork

A reinforcement learning environment is usually a few calls, and three of them map onto parts that exist. Reset restores a step of the golden run. Observe reads the forked page's elements. Step sends a click through the app's real code, from the forked page to the forked server and back. The names are this book's. The parts are in the repo.

{% viz scene="books/the-golden-run/chapter-7" section="chapter-7-reset-observe-step-and-fork" cue="3" from="34.668" to="73.666" title="Reset, observe, step, and fork" %}
{% endviz %}

The fourth call is the one a browser never had. Fork one instant eight times, try a different click in each copy, and the copies differ only by the click, because forks of one moment are identical. Policy gradient methods have asked for this before. Trust Region Policy Optimization describes a vine method that tries several actions from the same state to estimate each one's advantage, and notes that this "limits this algorithm to settings where the system can be reset to an arbitrary state". No loop in the project does this for a page yet. The returns on screen are made up, and the formula is this book's sketch.

### Reward, practice and tasks

Three more things come with the recording. The reward can be read from the app: when a branch ends, read the server's orders and stock inside the fork and compare them with the golden run's. The read is in the repo, and using the comparison as a reward is proposed. Other work, such as WebRL, trains a separate model to judge the outcome. The forks can be spent where the agent is weak, by measuring the success rate from each starting step and searching where it drops. And one moment can be replayed under other conditions. On the server side the simulator already reorders and fails requests from a seed, so with a page in the loop an agent could practise the reply that never comes.

{% viz scene="books/the-golden-run/chapter-7" section="chapter-7-reward-practice-and-tasks" cue="6" from="73.666" to="119.038" title="Reward, practice and tasks" %}
{% endviz %}

Every recorded session is then a task with a demonstration and its environment attached. WebRL lists "the scarcity of training tasks" first among its three challenges. Sessions recorded from real users would raise questions of consent and private data that this book does not settle. The demo records one small shop.

### What a browser agent would hit today

The gaps are specific. A click in a fork is a synthetic event, so its `isTrusted` flag is false and a page can tell. A full page load in a fork is refused. A picture of a forked page garbles text the recording never drew, which would mislead a model that reads pixels, and the project's default route reads the DOM. And no seed has run with a page in the loop, so the browser side of all this has been done by hand.

{% viz scene="books/the-golden-run/chapter-7" section="chapter-7-what-a-browser-agent-would-hit-today" cue="10" from="119.038" to="150.698" title="What a browser agent would hit today" %}
{% endviz %}

This is one small shop, not a benchmark, and no agent has trained here. But tree search and comparing actions from one state ask an environment for the same thing, a state it can return to exactly. A forked recording provides one.

## Sources

The paper is Wu, Xuan, Qi, Lu, Tu, Li and Choi, [DeepSearch: Overcome the Bottleneck of Reinforcement Learning with Verifiable Rewards via Monte Carlo Tree Search](https://arxiv.org/abs/2509.25454), read in its first version. Every statement about the project comes from an internal Replay repository pinned at one commit: its plan for deterministic simulation testing, its plan for closing the fork gaps, the tickets for seeds from a fork and seeds with a page, and the simulator's source (`loop.js`, `invariants.js`, `kept.js`, `shrink.js`, `hot.js`). The frontier rule borrows from Salimans and Chen, [Learning Montezuma's Revenge from a Single Demonstration](https://arxiv.org/abs/1812.03381), and Florensa et al., [Reverse Curriculum Generation for Reinforcement Learning](https://arxiv.org/abs/1707.05300). The chapter on browser agents draws on Koh, McAleer, Fried and Salakhutdinov, [Tree Search for Language Model Agents](https://arxiv.org/abs/2407.01476); Schulman, Levine, Moritz, Jordan and Abbeel, [Trust Region Policy Optimization](https://arxiv.org/abs/1502.05477); Qi et al., [WebRL](https://arxiv.org/abs/2411.02337); and Ecoffet et al., [Go-Explore](https://arxiv.org/abs/1901.10995). The simulator follows [celld's write-up of deterministic simulation testing](https://celld.dev/docs/engineering/deterministic-simulation-testing/). The claim-by-claim list, with quotations, is on the sources page under the player. The book was planned, written and drawn by Claude Fable 5.2, and narrated with ElevenLabs.
