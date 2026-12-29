# A Million Tokens Deep

**Paper:** *Kimi K3: Open Frontier Intelligence*

**Stable identifier:** arXiv:2607.24653

**Authors:** Kimi Team et al.

**Sources:** [Hugging Face paper](https://huggingface.co/papers/2607.24653) · [canonical paper](https://arxiv.org/abs/2607.24653) · [PDF](https://arxiv.org/pdf/2607.24653) · [official repository](https://github.com/MoonshotAI/Kimi-K3)

Kimi K3 is organized around a demanding systems question: how can a model keep useful state across a million-token trajectory without letting memory, numerical range, or distributed coordination grow without control? The technical report answers at four different scales. Kimi Delta Attention manages state across tokens, Attention Residuals retrieve state across network depth, Stable LatentMoE routes state across experts, and the reinforcement-learning infrastructure preserves both model caches and agent environments across long, interruptible rollouts.

The official repository publishes the technical report and project documentation rather than an implementation source tree. This explainer therefore stays within the mechanisms, equations, architecture constants, and infrastructure measurements documented in those official sources.

### 1. Decay Without Overflow

Kimi K3 alternates three Kimi Delta Attention layers with one Gated Multi-head Latent Attention layer. Delta attention provides a recurrent path through long local spans, while periodic global attention lets information cross those spans. The report's architecture table specifies 93 layers and a maximum context length of 1,048,576 tokens.

{% viz scene="books/kimi-k3/chapter-1" section="chapter-1" cue="0" from="0.000" to="83.167" title="Decay Without Overflow" %}
{% endviz %}

The recurrent state is not a verbatim cache of every token. Each step updates a compact state, so the computation can continue without allocating a full attention matrix over the entire history.

That recurrence depends on a decay gate. If the accumulated log-decay can fall without bound, long sequences eventually push the state into a numerically hostile range.

Kimi K3 replaces the unbounded gate with a scaled sigmoid and fixes its minimum at \(g_{\min}=-5\). The lower bound is the key numerical constraint: decay remains expressive, but the representation cannot disappear into arbitrarily negative exponents.

The report then divides attention into 16-token tiles. Within a tile, the bounded range makes the position-pair scaling safe to represent in BF16.

Position-pair scaling follows the causal diagonal. Because the log-decay difference within a tile is bounded, its exponentiated scale does not span an uncontrolled numerical range.

The tile remains dense below the causal diagonal. That is important for hardware: the operation can use dense Tensor Core matrix multiplication rather than introducing a sparse kernel merely to express decay.

Periodic Gated MLA supplies the global path that a purely recurrent local mechanism would lack. The architecture repeats a three-to-one rhythm: three KDA layers, then one Gated MLA layer.

The result is a division of labor rather than one monolithic attention mechanism. KDA carries state economically through long spans; Gated MLA reconnects that state to global context.

### 2. Every Layer Can Look Back

A conventional residual stream compresses the history of network depth into one accumulated representation. Each layer inherits that single state and must preserve every detail that a later layer might need.

{% viz scene="books/kimi-k3/chapter-2" section="chapter-2" cue="0" from="0.000" to="81.143" title="Every Layer Can Look Back" %}
{% endviz %}

That creates a depth bottleneck. Old information survives only through every intervening merge, even when a much later layer would benefit from retrieving an earlier representation directly.

Attention Residuals make earlier layer outputs addressable. A later layer uses a learned pseudo-query to attend over representations from previous depths, treating depth more like a memory axis.

The learned query assigns soft weights, so the next layer can emphasize the depths that are useful for its current computation.

Full attention over depth is affordable in arithmetic but expensive in live state. Retaining every layer output costs memory and creates pipeline communication proportional to the number of layers, \(O(Ld)\).

Kimi K3's Block Attention Residuals compress that depth axis. Layers are grouped into blocks, with partial sums inside a block and attention over one summary per completed block.

The report splits the 93 layers into eight blocks: seven of 12 layers and a shorter last block of nine. The embedding is counted as an additional source, so a layer can read from nine sources in all.

With \(N\) block sources rather than \(L\) individual layers, the live memory and communication term becomes \(O(Nd)\). Every layer can still retrieve across network depth, but through block summaries, so it recovers most of the benefit of full attention over depth rather than all of it.

Attention Residuals therefore apply the same general idea twice: keep history available, then learn what to retrieve. Across tokens the model addresses temporal state; across layers it addresses representational state.

### 3. Sixteen Experts, No Stampede

Kimi K3's mixture-of-experts layer has 896 routed experts, activates 16 of them per token, and includes two shared experts. Routing this many destinations directly from the model-width representation would make both projection and dispatch unnecessarily large.

{% viz scene="books/kimi-k3/chapter-3" section="chapter-3" cue="0" from="0.000" to="77.820" title="Sixteen Experts, No Stampede" %}
{% endviz %}

Stable LatentMoE first projects the token from model width \(d=7168\) into a latent width \(\ell=3584\). Routing and expert computation operate in that compact latent space.

Only the top 16 routed experts activate for a token. The two shared experts remain available outside that sparse choice, providing capacity that does not depend on the router's selection.

Sparse routing is useful only if its numerical inputs remain controlled. The report applies RMSNorm before the latent projection \(W^\downarrow\), normalizing the coordinates that enter the MoE.

The expert nonlinearity is SiTU-GLU, a smoothed, bounded variant of the multiplicative GLU path. The report sets \(\beta_1=4\) and \(\beta_2=25\).

Bounding both branches matters because their product can amplify a large coordinate. SiTU-GLU retains a useful nonlinear transition while suppressing extreme products.

Capacity is the other failure mode. If many tokens select the same few experts, those destinations become stragglers even when the average assignment looks balanced.

Kimi K3 uses Quantile Balancing. Rather than responding only to mean load, the balancing signal tracks the high-load portion of the expert distribution.

The router can then steer future assignments away from saturated experts while preserving top-16 sparsity for each token.

Stable LatentMoE is therefore a coordinated design: compact latent computation, normalized inputs, bounded multiplicative activations, and tail-aware load balancing. Each mechanism controls a different way that a large expert field could become unstable or slow.

### 4. Keep the Agent's World Alive

Long-context reinforcement learning adds a second kind of persistence problem. A trajectory may approach 1,048,576 tokens, but it also carries tool results and an external environment whose state must survive pauses between rollout iterations.

{% viz scene="books/kimi-k3/chapter-4" section="chapter-4" cue="0" from="0.000" to="104.409" title="Keep the Agent's World Alive" %}
{% endviz %}

Kimi K3 uses partial rollouts: an unfinished trajectory can stop at an iteration boundary and continue later. Recomputing the discarded prefix would waste the most expensive part of an already long run.

Active decoding cache blocks stay on the GPU. Reusable, idle prefixes can be written back to an external KV-cache pool in CPU DRAM and prefetched when the rollout resumes.

Kimi K3's hybrid attention means a reusable prefix has two cache forms: recurrent KDA state and MLA key/value blocks. The cache lifecycle keeps both forms aligned.

An auto-throttling scheduler watches queued work and KV-cache pressure. It lowers concurrency before long contexts exhaust the available cache budget.

The model cache is only half of an agent rollout. AgentENV runs each task in an isolated microVM so the filesystem and memory state belonging to the tool environment can persist as well.

The report says checkpoints transfer only dirtied pages and gives minimum measured times of 133 milliseconds for checkpoint and 49 milliseconds for resume.

Pause releases resources while inference proceeds; fork creates a judging branch without mutating the original environment; snapshot provides a recovery point. These are lifecycle operations for the agent's stateful world.

Prefix reuse also needs finer boundaries than one large physical cache block. A hit needs both caches at one boundary, so when no checkpoint sits at the exact spot, the lookup falls back to the longest boundary that has both, and the later tokens are prefilled again. The report illustrates 12 hash blocks of 512 tokens inside a 6,144-token physical block, with sparse delta-state checkpoints marking resumable boundaries.

In the report's example, the system restores at \(B=2560\). The KDA recurrent state and MLA cache return together, so prefill continues without recomputing the prefix interval \([0,B)\).

This infrastructure completes the paper's state story. Across tokens, layers, experts, model caches, and agent environments, Kimi K3 keeps the smallest useful representation of the past and restores it at an explicit boundary instead of rebuilding everything.
