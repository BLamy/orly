# Tuning at Home: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark slate background, very few objects, each one large. Every object keeps its colour in every chapter. Slabs and bars are drawn to scale, so a bigger number is visibly bigger. Text is a few big words or a number, never a paragraph. Motion is slow and continuous: things slide, split, fill and snap, with something moving on screen for the whole line. Each chapter ends on one clean frame with nothing faded behind it.

- **The weights**: a big blue block (#1f6fb2); when frozen it gets a pale ice-blue tint and a small padlock (#1f6fb2)
- **Gradients**: an amber slab stacked on the weights, the same width (#e0a030)
- **Optimizer state**: a tall red slab stacked on the gradients, the same width (#c8453b)
- **The adapter**: a thin bright-lime sliver, always small beside the blue block (#7bc043)
- **A card**: a green rounded rectangle with its memory in GB written big on it (#2e9e5b)
- **Processor memory**: one wide purple bar under the cards, labelled CPU RAM (#6a4fb3)
- **The model stack**: a tall column of layers; each layer has a blue attention bar, a small teal router chip and a field of small orange squares for experts (#e8873a)

## 1. The Fine-Tune You Couldn't Afford

One tall memory tower, drawn to scale, in the middle of the stage. It starts as a single blue slab of weights, gets an amber slab and a much taller red slab stacked on top (about 10.7 TB in all), then is cut: the weights freeze, the amber and red slabs collapse to a thin lime sliver, and the frozen blue part is split in two. Attention goes onto a row of green cards, the experts drop layer by layer into a wide purple bar of processor memory. It ends as one clean home rig: four cards over one purple bar, with the sliver on the cards.

0. “Serving the giant model was one bet. Training it is a bigger animal, because training remembers: every weight drags gradients and optimizer state behind it.”
   A single blue slab, the model's weights, stands on the empty stage. As the voice says [training remembers], an amber slab stacks on top, then a red slab four times the height of the weights; each one [drags gradients] and state up behind the weights, like cars hooking onto a train.
1. “Stack it up for the six hundred seventy one billion parameter Deepseek, and full fine tuning needs over ten terabytes. The documentation's fourteen hundred gigabytes is the weights alone.”
   The tower grows to full scale and a count runs up beside it: [six hundred seventy one billion] parameters. A tall bracket spans all three slabs and reads about 10.7 TB as the voice says [over ten terabytes]. Then a short bracket on the blue slab alone lights up with [fourteen hundred gigabytes], the documentation's number, so the viewer sees it is the [weights alone], a small piece at the bottom of the tower.
2. “First cut: stop training the whole thing. Low rank adaptation freezes the base weights and learns two skinny matrices per layer — rank eight here — a sliver of trainable state.”
   The red and amber slabs shrink away. The blue slab [freezes]: it turns pale and a padlock appears. Beside it, a close-up of one weight matrix as a big square; [two skinny matrices] slide in next to it, a tall thin rectangle and a wide thin one, labelled with [rank eight]. Back on the tower, all that is left of the old slabs is a thin lime [sliver].
3. “But frozen weights still need somewhere to sit during every forward and backward pass. The tower shrinks; it does not vanish. This is where the first three books walk back in.”
   The shrunken tower (pale blue block plus lime sliver) sits beside a single green card outline; the blue block is still taller than the card, so it spills over, showing it has no [somewhere to sit]. A pulse runs up through the block and back down for the [forward and backward] pass. The tower [shrinks] to its new height, but a dashed outline of the old tower stays and the block [does not vanish]. Then three small book-spine tags slide in at its foot as the voice says [first three books]: split memory, experts, precision.
4. “The K Transformers answer is the same split, aimed at training: attention lives on two to four consumer cards, and the mixture layers offload to processor memory, layer by layer.”
   The blue block is cut into its layers like a stack of plates. The thin [attention] part slides to a row of green cards, [two to four consumer cards]. The large [mixture layers] part drops plate by plate into a wide purple bar of [processor memory], [layer by layer], each plate landing with a small thud, until the purple bar holds nearly all of it.
5. “The measured peak across the cards: seventy gigabytes total. The stock training path could not run this model at all — its own table says too huge to run.”
   The cards fill like a meter to [seventy gigabytes] total and a marker locks in: measured peak. Beside the cards a ghost tower stands at the old 1,400 GB height, far taller. A stamp slams across the ghost as the voice says the stock path's own table says [too huge to run].
6. “On Deepseek V two Lite, a mixture of about sixteen billion parameters, the same backend fine tunes in about six gigabytes of card memory where the standard stack needs thirty two.”
   The big rig shrinks to the side and a small model block labelled DeepSeek-V2-Lite takes the middle: [sixteen billion] parameters. Two bars rise from the same baseline, to the same scale. The standard stack's bar climbs to [thirty two] and the KTransformers bar stops at [six gigabytes], clearly a fifth of the height.
7. “So a home rig can hold the tower after all: freeze the giant, train the sliver, split the memory. The next chapter wires this into a training framework you already know.”
   The two bars slide out and the whole home rig settles in the middle: four green cards over one wide purple bar. The lime sliver glows on the cards. Three labels light one after another: [freeze the giant] (padlock on the pale blue block in the purple bar), [train the sliver] (pulse on the lime sliver), [split the memory] (a line dividing cards and purple bar). The last frame holds just the rig and the three labels.

## 2. One Config, New Engine

The DeepSeek model drawn as one tall column of layers, large on the right, and an ordinary training-config page on the left. Each layer has a blue attention bar, a teal router chip and a field of small expert squares. The page lights two lines, a scanning rule sweeps down the column and flips every expert square from grey stock to the blue KTransformers engine, then attention and router flip too. It ends on the column with its swapped parts glowing, the two cards underneath, and the config page beside it with only two lit lines.

0. “Nobody wants a new training framework. So the fine tuning story hides inside the one people already use: Llama Factory keeps the data, the schedule, and the configs.”
   On the left, a familiar training-config page fills in, titled LLaMA-Factory. Three tags attach to it one after another as the voice says [data], [schedule] and [configs]: dataset, training schedule, config. On the right the model column stands ghosted and still, waiting.
1. “One package entry wires it up: installing the fine tuning extra pulls the kernel plus patched versions of the transformers and accelerate libraries into the environment.”
   A box labelled with the fine tuning extra is [installing] into an environment bin. Three items drop out of it into the bin: the [kernel], then [transformers] stamped 'patched', then [accelerate] stamped 'patched'. The bin fills and closes.
2. “Inside an ordinary training config, two lines do all the work. One switch turns the backend on; one path names the placement rules for this exact model.”
   The config page grows to fill the left half: about ten ordinary lines, dim. As the voice says [two lines], only two of them glow: the [one switch], use_kt: true, flips on with a click; then the [one path], kt_optimize_rule, slides a file path out to the side. The other lines stay dim.
3. “What those lines trigger is an engine swap. At load time, the injection rules match every expert module in the model by name — and replace it with the K Transformers expert engine.”
   The model column comes to the front, large. A scanning bar sweeps down it as the voice says [engine swap] and [injection rules]. Every orange expert square it meets, [every expert module], flips from grey 'stock' to blue 'KTransformersExperts' as the rules [replace it], layer after layer. Two words under one square explain it: one small sub-network.
4. “The rule is plain text you can read. It matches the expert modules, runs their generate mode forward pass on the processor, and sends outputs back to the card.”
   The camera pushes into a single expert module and the rule appears beside it as plain text, [plain text] you can read. It [matches] the module, then two lines are set side by side. The generate line lights: a pulse goes from the module to a purple processor chip, the [generate mode] path, and returns to a green card [back to the card]. The prefill line sits dim beside it, already on the card.
5. “The same file has other rules too: attention and the router get swapped for optimized versions, placed on the cards.”
   The camera pulls back to the whole column. The grey attention bars flip to blue, labelled KDeepseekV2Attention, as the voice says [attention]; the teal [router] chips flip to KMoEGate. Two green cards appear under the column, cuda:0 holding the upper layers and cuda:1 the lower ones, as the voice says [cards]; attention and router sit on them.
6. “Then training starts the way it always has: one accelerate launch with a distributed config file and the training recipe. Same command shape, new machinery underneath.”
   A command bar types itself along the bottom as the voice says [accelerate launch]. Two arguments snap on: the [distributed config file] and the [training recipe], each in its own colour. Above it the model column runs a slow wave of light through its blue parts: [new machinery] underneath, the same command on top.
7. “A familiar config, two honest lines, and a transplanted engine. What the transplanted engine computes in — and what your weights must look like first — is next.”
   Everything else fades. What stays is the clean last frame: the model column with its swapped parts glowing blue, the two cards under it, and the config page beside it dimmed except for [two honest lines] glowing. A short caption sits beneath, naming the [transplanted engine] as swapped in.

## 3. Weights Before Training

One crate of weights travels along a long belt across the stage. It starts as an FP8 crate with 8 cells per weight, is stopped at a gate that wants 16 bits, widens in the cast station to a crate twice as wide in BF16, then the belt forks into two lanes: a full-fidelity BF16 lane and an INT8 lane that squeezes the crate smaller while it loads. It ends parked at the end of the belt, staged, with the lime adapter sliver waiting beside it.

0. “Before any training step runs, the weights themselves need a journey. Deepseek ships its checkpoint in eight bit floating point — that is how it leaves the factory.”
   A crate of weights slides onto the left end of a belt as the voice starts the [journey]. Zoom into it: each weight is a strip of 8 cells, [eight bit floating point], labelled FP8, the colour of a freshly shipped package.
1. “The fine tuning path is strict at the door: it must be handed a sixteen bit model. Eight bit release weights get stopped right here.”
   The crate rolls up to a gate in front of the training path with a sign BF16 only, as the voice says the path is [strict at the door]. A [sixteen bit] icon lights up on the sign. The FP8 crate bumps the gate and is [stopped], with a red cross on it.
2. “An official conversion script widens every eight bit weight to sixteen bit brain float, scaling each block back up. Bigger on disk, and the same values up to rounding.”
   The crate moves back and onto the cast station: the [conversion script]. Each 8-cell strip [widens] to 16 cells, and a small multiplier tag per block shows the weights [scaling each block] back up. The whole crate ends twice as wide: [bigger on disk]. A faint note appears at the end: values match, [rounding] aside.
3. “Then the belt forks by backend. The sixteen bit branch feeds the tiles at full fidelity. The eight bit branch trades a little precision for nearly double the integer throughput.”
   The BF16 crate reaches a junction and the belt [forks]. The upper lane, the [sixteen bit branch], carries the crate untouched into a grid of tiles labelled AMXBF16. The lower lane, the [eight bit branch], carries it into a tile grid labelled AMXInt8 and a note says less precision, more speed. A pulse runs through the lower grid for [integer throughput].
4. “And here is the practical mercy: the eight bit branch quantizes online, while the model loads. You store one sixteen bit copy on disk; the integer weights exist only in memory.”
   A disk icon on the left holds exactly one BF16 crate. As the voice says the squeeze happens [online], the crate is read into a memory outline and each 16-cell strip shrinks to 8 cells, the INT8 version, which exists [only in memory] inside the outline. The disk still shows [one sixteen bit copy], nothing else.
5. “Which precision you get is set inside the rule file, by its backend line. The filename tells you the model, the purpose, the processor tile backend, and how many cards.”
   The rule filename stretches across the top in big type and splits into four chunks that light up one by one: the model, the purpose, the processor tile backend, [how many cards]. Then the [filename] fades to the side and the rule file opens below it: its [backend line] glows and a switch flips between AMXInt8 and AMXBF16, showing the precision is set [inside the rule file].
6. “That is the whole preparation ritual: cast the release weights up to sixteen bit once, pick a backend, and let the loader do the shrinking on the way in.”
   The whole belt is shown at once and a pulse retraces it in three numbered stops: the FP8 crate gets [cast] once to BF16, a backend is picked as the voice says [pick a backend] and the lane lights, and at the end the [loader] squeezes the crate as it goes in.
7. “The weights are staged, the engine is transplanted, the adapters are waiting. All that remains is to close the loop — train, load, and talk to your own model.”
   The belt clears. The crate sits parked at the end, [staged], with a green ready light. Beside it a thin lime adapter sliver waits, as the voice says the [adapters are waiting]. Nothing else is on screen.

## 4. The Loop Closes

One large ring with four stations at top, right, bottom and left: data, the training rig, the adapter, chat. A dot travels around it. The camera dives into each station as the voice reaches it, and measured numbers appear beside the ring as bars. At the end the dot goes round a second time, now carrying the stumbles back into the data, and the last frame is the clean ring alone with one phrase in its centre.

0. “Everything in this book bends into one circle: data goes in, an adapter comes out, and the adapter answers questions that produce better data.”
   A big ring draws itself, [one circle], with four stations on it. A dot starts at the top: [data goes in] at the data station, runs to the rig, an [adapter comes out] at the third station, then to chat, and a curved arrow carries it back to the top as [better data].
1. “Station one you have seen: the launch command from chapter two grinds through your dataset on the split rig. For the full six hundred seventy one billion, a step takes about two hundred three seconds.”
   The camera pushes into the rig station, [station one]. The [launch command] from chapter two types itself under it. A big clock ticks up to [two hundred three seconds] for one training step, with a second, short clock beside it for the smaller model.
2. “What falls out is small and portable: a safetensors adapter in your saves folder — the sliver you trained, separable from the frozen giant it steers.”
   At the adapter station the lime sliver pops out of the rig as a file, a [safetensors adapter], dropping into a folder, the [saves folder]. Next to it stands the giant pale blue block, the [frozen giant], and the sliver is clearly [small and portable] by comparison. A scale note shows the sizes from the LoRA paper.
3. “Station three closes the circuit: the chat command loads base plus adapter with the same backend, or serves it as an interface any client can call — the door from book one.”
   At the chat station the lime sliver snaps onto the pale blue block: [base plus adapter], run with the [same backend] and a label infer_backend: ktransformers. A chat bubble appears, and next to it a plug-shaped door labelled API opens for any client, the [interface] that any client can call.
4. “On Deepseek V two Lite, a mixture of about sixteen billion parameters, this backend fine tunes at five hundred thirty tokens per second, against three hundred for the stock stack.”
   The ring slides left and three bars rise on the right from one baseline. The grey bar for the [stock stack] stops at 303.58, the middle one at 455.37, and the green KTransformers bar climbs to [five hundred thirty], beating [three hundred] by a wide margin. Units sit under the bars.
5. “And it is not motion for its own sake. On a medical benchmark, the six hundred seventy one billion base scored fifty eight percent; after a few hours of adapter training, seventy nine.”
   The bars slide out and two tall bars take their place, side by side. The [medical benchmark] title sits above them. The left bar, the 671B base model, rises to [fifty eight percent]; after a short pause the right bar, the same model with the adapter, rises past it to [seventy nine].
6. “Then the wheel keeps turning: chat with the tuned model, collect where it still stumbles, fold that back into the dataset, and train again. Local inference funds local learning.”
   The bars fade and the ring returns, big. The dot arrives at the chat station to [chat] with the tuned model. Small cards labelled with its wrong answers collect: where it still [stumbles]. The dot picks them up and carries them along the arc, [fold that back] into the data station, which grows a little, and then it goes round again: [train again], with the ring lit a second time.
7. “And that is the whole series: a model split across two memories, experts shuffled to where they earn their keep, precision chosen like a budget, and now a fine tuning loop that runs where you live.”
   The dot slows. Four short tags appear around the ring one after another, as the voice lists them: [two memories] (split memory), [experts], [precision], and then the [fine tuning loop] lights the whole ring. Everything else fades out until the last frame is just the clean ring with one phrase in its centre.
