# Distributed Training

Training a large model takes far more memory than the model itself. A 6.6-billion-parameter transformer needs 12 GiB for its weights, yet about 98 GiB for everything training keeps around. One flagship chip has 80 GB, which is 74.5 GiB. The arithmetic is the wall, so the model has to be cut up and spread over many chips.

Every way of cutting sends data between chips. This book follows four of them and asks the same question of each: what has to travel, and what does it cost? The numbers here come from one example model, so they show the shape of each cost, not a measurement of any real run.

### Why one chip can't

Start with a modest transformer: 32 layers, hidden size 4,096, a 32,000-word vocabulary. That is 6.6 billion parameters. Storing them as 16-bit numbers takes 12 GiB, but training multiplies that by eight.

{% viz scene="books/explained-distributed-training/chapter-1" section="chapter-1" cue="0" from="0.000" to="130.129" title="Why One Chip Can't" %}
{% endviz %}

Per parameter, mixed-precision training with Adam keeps 2 bytes of weights, 2 bytes of gradients and 12 bytes of optimizer state: the 32-bit master copy plus two moments of 4 bytes each. The ZeRO paper calls that optimizer figure K = 12, for 16 bytes in all. Times 6.57 billion parameters, that is 98 GiB, or 105 GB. Activations are not in it: they grow with the number of layers, the batch size and the sequence length, and they come on top.

### Data parallelism and the ring

The gentlest cut copies the whole model onto each device and gives each a different slice of the batch. The devices then have to agree on one summed gradient before anyone updates. The ring does this with six small steps.

{% viz scene="books/explained-distributed-training/chapter-2" section="chapter-2" cue="0" from="0.000" to="113.794" title="Data Parallelism and the Ring" %}
{% endviz %}

The ring splits each gradient into N chunks. In the first N−1 steps, received values are added to the ones in the node (a reduce-scatter). In the next N−1 steps, received values replace them (an all-gather). Together these make an all-reduce. Each device sends 2(N−1)/N times the gradient: 1.5 times at four devices, 18.4 GiB for our 12.24 GiB, and never more than two times however many devices join. Naive all-to-all would send 36.7 GiB. NVIDIA quotes 900 GB/s as the total NVLink bandwidth, and for PCIe it splits the total evenly by direction. Treating NVLink the same way gives 450 GB/s each way, so the send takes about 44 ms. PyTorch's DDP can start an all-reduce while the backward pass is still running, so some of that time can hide. Data parallelism still stores the whole 98 GiB on every device.

### Cutting the model

To split the model itself, cut inside a matrix, or cut between layers. The first needs devices to add partial results every layer. The second leaves devices idle at the ends of the schedule.

{% viz scene="books/explained-distributed-training/chapter-3" section="chapter-3" cue="0" from="0.000" to="128.484" title="Cutting the Model" %}
{% endviz %}

In Megatron-LM, the first matrix of a layer is split by columns, so each device can apply the GeLU on its own. The second is split by rows, and the partial sums are added with an all-reduce. That makes two all-reduces per layer in the forward pass, so tensor parallelism is used up to the number of GPUs in one server, because slower links between servers make it impractical. Pipeline parallelism then scales across servers. With p stages and m microbatches, the share of the schedule that sits idle is (p−1) ÷ (m+p−1), worked out here from the grid: 75% for one microbatch, 27.3% for eight and 8.6% for 32 at four stages. GPipe found the bubble negligible once the microbatch count is at least four times the number of stages. It shrinks but is above zero at any finite count.

### ZeRO: shard the redundancy

With eight data-parallel copies, seven are pure redundancy. The zero redundancy optimizer shares the extra copies out instead of repeating them, one stage at a time.

{% viz scene="books/explained-distributed-training/chapter-4" section="chapter-4" cue="0" from="0.000" to="125.796" title="ZeRO — Shard the Redundancy" %}
{% endviz %}

The ZeRO paper's three stages shard the optimizer state, then the gradients, then the parameters. Per device, the model state falls from 16Ψ bytes to 4Ψ + 12Ψ/N_d, then to 2Ψ + 14Ψ/N_d, then to 16Ψ/N_d, where Ψ is the parameter count and N_d the number of devices. For our model on eight devices that is 98, 34, 23 and 12 GiB. The price of sharding parameters is about 1.5 times the communication of plain data parallelism. These figures count model state only. Activations, temporary buffers and memory fragments are outside them, and ZeRO's second part, ZeRO-R, targets that residual memory. A 50-billion-parameter model has 800 GB of state, so it needs at least ten 80 GB chips.

### Expert parallelism

The last cut replaces one feed-forward block with eight experts, and a router sends each token to two of them. Each expert lives on its own device, so the tokens themselves have to travel.

{% viz scene="books/explained-distributed-training/chapter-5" section="chapter-5" cue="0" from="0.000" to="116.379" title="Expert Parallelism" %}
{% endviz %}

Dispatch and combine are all-to-all exchanges, and the backward pass has a similar one. In our toy, 4,096 tokens times two experts times 4,096 numbers of two bytes is 67 MB each way per layer, and over 8 GB per training step. With top-2 routing, two expert networks run per token, so compute rises with the active parameters: 10.9 billion against 6.6 billion, about 1.65 times. Switch Transformers routes each token to a single expert to keep compute flat. Routers need pushing toward balance, and Switch adds an auxiliary loss for that. When too many tokens go to one expert, the extra ones are dropped: the expert is skipped and the token passes on through the residual connection. A capacity factor above 1.0 adds buffer. In our toy, expert two's load is a hand-set bias, 2.7 times the mean; turning the bias down brings it to 1.2 times.

### Where this comes from

This rests on the ZeRO paper (memory and sharding), Megatron-LM and its follow-up on GPU clusters (tensor and pipeline cuts), GPipe (microbatches), Horovod (ring all-reduce), the PyTorch Distributed paper (overlap with the backward pass), GShard and Switch Transformers (experts), and NVIDIA's Hopper architecture write-up and H100 page (link speed and chip memory). The book leaves out how activation memory is reduced by recomputation, how real clusters choose the mix of cuts, and any measured run. The matrices, the ring numbers and the router bias are small examples made for the picture.

**Main sources:** [Section 2.2.1](https://arxiv.org/abs/2104.04473) · [Section 7.2.2](https://arxiv.org/abs/1910.02054) · [Gibibyte](https://csrc.nist.gov/glossary/term/gibibyte) · [H100 spec table](https://www.nvidia.com/en-us/data-center/h100/) · [Equation for activation memory per layer](https://arxiv.org/abs/2205.05198) · [Runtime breakdown](https://arxiv.org/abs/2006.16668)
