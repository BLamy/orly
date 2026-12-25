# KTransformers: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Big, calm, few things at a time. One large object fills the stage in every chapter, with at most four words on screen next to any part of it. Text is large enough to read on a phone. Colors never change meaning: blue is the card, amber is the processor and system memory, white is the token. Nothing is smaller than a thumb-sized tile except the 256 thin expert slivers, which are shown as texture, not read. Every change happens on the spoken word, and nothing sits still for long: something is always filling, lighting, sliding or being measured.

- **The wall**: The model as one huge grid of thin tiles, one tile per expert: 58 rows (layers) of 256 tiles. Idle tiles are dark slate, awake tiles are bright. (#41607f)
- **The card**: A small, tall vault on the left with a bright blue rim, always labelled 24 GB. It is shown to scale beside the wall, so it looks tiny. (#4aa3ff)
- **System memory and processor**: A wide, low shelf on the right, warm amber, holding the cold experts, with thread-pool groups drawn as small amber rings on it. (#e0a040)
- **The token**: A single white dot with a soft glow that travels through the picture. When it crosses between card and processor it is a tiny packet next to big blocks of weights that stay put. (#ffffff)
- **Hot expert / cold expert**: Hot experts are bright blue tiles on the card. Cold experts are amber tiles on the shelf. Both are the same tile shape as the wall. (#4aa3ff / #e0a040)

## 1. The Model That Doesn't Fit

The wall: DeepSeek-V3 drawn as one enormous grid of thin tiles filling the stage (58 rows of 256 experts). It starts whole, is set beside a tiny 24 GB card to show it cannot fit, zooms into one row to show only 8 tiles wake for a token, dims the rest, then splits: attention, router and a few hot experts slide left onto the card, the long tail settles right into system memory. The last frame is the split wall: a small bright blue block on the left, a huge amber block on the right, and '418 tokens/s' as the result.

0. “This is what an open frontier model looks like as memory: a wall of weights. Deepseek V three is six hundred seventy one billion parameters of it.”
   The stage fills with the wall: rows of thin tiles building top to bottom, [a wall of weights]. A counter above climbs and stops on the number as it is said, [six hundred seventy one billion].
1. “And this is the machine you actually own: one consumer graphics card with twenty four gigabytes of memory on it.”
   The camera pulls back. At the left edge a small vault appears, [one consumer graphics card], drawn to scale next to the wall: a sliver. Its memory bar reads the number as it is said, [twenty four gigabytes].
2. “Try to load the model and the arithmetic ends the conversation. The weights need hundreds of gigabytes; the card holds twenty four. It does not fit. It is not close.”
   Tiles pour from the wall toward the card. The card is full almost at once and the rest of the wall stays stacked outside it. Two bars appear side by side: the wall's size and the card's size. On [hundreds of gigabytes] the wall bar runs far past the card bar; on [it does not fit] the overflow flashes red.
3. “But watch what the model does with all that memory. It is a mixture of experts: for any one token, a word-sized piece of text, the router wakes only a handful of experts per layer.”
   The camera dives into one row of the wall and the row spreads across the stage: 256 thin tiles. A white token dot arrives, the [router] flicks, and exactly [a handful] of tiles light up bright, 8 of them, while the rest stay dark. Beside the row, a small tile is marked as the shared expert.
4. “Everything else just sits there. Most of the wall is cold storage that happens to be priced like compute.”
   The 8 lit tiles dim back. A counter over the row shows the tiles that did nothing. The whole row greys, [everything else just sits there], and a label on the grey area says it is storage. The camera pulls back to the whole wall, nearly all of it grey.
5. “K Transformers makes the heterogeneous bet: keep the always-hot path on the graphics card, and let the cold experts live where memory is cheap — beside the processor.”
   Next to the vault a wide, low amber shelf slides in from the right and is labelled as system memory with a processor chip on it. The two halves get names: on [keep the always-hot path] the blue half pulses and is tagged hot; on [cold experts live where memory is cheap] the amber shelf pulses and is tagged cold.
6. “So the wall splits. Attention, routers, and a few experts you pick move onto the card. The long tail of experts — most of the model — settles into system memory.”
   The wall [splits]. A thin strip of tiles (attention, router, a few experts) slides left into the vault and fills it to the brim. The vast remainder, [the long tail of experts], slides right and settles into the amber shelf, which is much bigger than the vault. A small label on the vault: how many experts it keeps is a setting.
7. “The processor side is not an afterthought. A dedicated kernel library runs those experts with vector and matrix instructions, aware of the memory domains the box has.”
   A chip outline grows over the amber shelf, [a dedicated kernel library]. Two instruction badges stamp onto it as said: [vector and matrix instructions], one for matrix work and one for vector work. Amber rings, thread pools, group themselves on the shelf, one ring per memory domain, as [memory] is said.
8. “The project reports Deepseek V three reaching four hundred eighteen tokens per second of end to end throughput, on one server processor and one consumer card.”
   The two halves sit still and a big result card drops between them, the number counting up to what is said, [four hundred eighteen tokens per second], with the setup named beneath it: one server processor and one consumer card. A small tag says the project reports it.
9. “Two memories, one model, a kernel that makes the cheap half fast. This book boots that server and sends it a first request; the rest of the series opens the machinery.”
   The final frame is the split wall: [two memories], blue vault on the left and amber shelf on the right, held in one frame, with the token dot crossing between them. A last line of text sits under it as the voice says [boots that server].

## 2. kt run

One big terminal window holding the launch command. It starts as two words, 'kt run deepseek-v3'. A model registry opens beside it as a table, an alias gets looked up, and a builder unrolls the short command into the long column of real flags. The tool's filled-in values glow, the flags the tool adds on its own are tagged, and the server comes up on port 30000. The last frame is the full flag column with three flags marked for later chapters.

0. “Booting a heterogeneous inference server sounds like a weekend project. The command line makes it two words and a nickname.”
   A big dark terminal fills the stage. One line types itself: [two words and a nickname], kt run, then deepseek-v3. A cursor blinks and the server box behind it is still empty.
1. “That nickname is not a guess. The tool keeps a model registry — a table of known models, each with its aliases, sources, and launch defaults.”
   The terminal slides left and a table opens on the right: [a model registry]. Column heads appear as said, [aliases], [sources] and [launch defaults]. Two example rows are drawn in: DeepSeek-V3 and MiniMax-M2.
2. “The alias drops in, the registry answers: em two means Minimax M two — here is its download source, and here is how it likes to be launched.”
   In the terminal the nickname m2 is typed in place of the model name. The registry row for MiniMax-M2 lights up. As [em two means Minimax M two] is said, its alias list glows; on [download source] a repo path slides out of the row; on [how it likes to be launched] a small bundle of default values slides out beside it.
3. “Then a builder assembles the real launch: the same server anyone could start by hand, flag by flag, against the S G Lang runtime.”
   The registry row folds back and the short command in the terminal [builder] unrolls downwards into a long column: first python -m sglang.launch_server, then host, port and model, one flag per line, each landing on [flag by flag]. The words SGLang runtime appear at the top of the column.
4. “Notice what it filled in: CPU threads at eighty percent of your logical threads, thread pools matched to your memory domains, and a default number of experts for the card.”
   Three flags in the column light up one after another. On [eighty percent] the --kt-cpuinfer value glows with a small sum beside it: logical threads x 0.8. On [memory domains] the --kt-threadpool-count value glows and is tagged with the NUMA node count. On [experts for the card] the --kt-num-gpu-experts value glows with the word default.
5. “There is nothing magic here. Type the flags yourself and you get nearly the same server. The tool just adds a few flags of its own.”
   The long column is copied into a second column beside it, as if typed by hand: [type the flags yourself]. The two columns slide together and [nearly the same server] they match, line by line, except for five flags that stay lit in the tool's column only: [a few flags of its own].
6. “Either way, the command lands and the server comes up: weights split across card and memory, listening on port thirty thousand.”
   At the foot of the column a bar chart of the model splits as the server comes up: [weights split across card and memory], a small blue block and a big amber block. A port badge lights at the right edge, [port thirty thousand].
7. “The same tool talks to it and checks up on it: an interactive chat for a first conversation, and a doctor command that audits your drivers, kernels, and hardware.”
   Two more commands slide into the terminal under the column. First [an interactive chat] types a greeting prompt. Then [a doctor command] runs a checklist down the screen with ticks: drivers, CUDA availability, kernels, CPU instruction sets.
8. “Two roads, one server. Remember the flag column, though — expert counts, deferred experts, thread pools. Each of those flags is a chapter later in this series.”
   The terminal zooms out to the whole [flag column] and everything else dims. Three flags brighten as they are named: [expert counts], [deferred experts] and [thread pools]. Each gets a small tag: a chapter for later in the series.

## 3. One Token's Journey

One cross-section of the machine fills the stage: the card's zone on the left (blue), the processor's zone on the right (amber), a bus between them. One token travels through one layer: attention on the card, the router picks 8 experts, a small packet crosses the bus, the cold experts work in thread pools, a single weighted sum comes back. A timeline strip shows the two sides overlapping. At the end the layer stacks into 61 layers and the token falls out the bottom. The last frame is the cross-section with the packet on the bus and the two overlapping bars.

0. “Here is the machine the last chapter booted, in cross-section: one silicon neighborhood on the graphics card, one on the processor, a bus between them.”
   The terminal dissolves into a cross-section of the machine, [in cross-section]: a blue zone on the left for the card, an amber zone on the right for the processor, and [a bus between them] drawn as a wide channel connecting the two.
1. “A token arrives. Attention runs where it always runs — on the card, dense, fast, no surprises.”
   [A token arrives] as a white dot at the top of the blue zone. A large attention block in the blue zone lights as it passes through, [on the card], and the dot leaves it unchanged in position and a bit brighter.
2. “Then the router reads the token and picks its experts — say eight of them. Two happen to be hot experts, already resident on the card.”
   The dot reaches a small router block. [The router reads the token] and eight expert tiles light, [eight of them]. Two of the lit tiles are bright blue tiles inside the card zone, [two happen to be hot experts]; six are amber tiles in the processor zone.
3. “The other six live across the bridge. The token’s activations — about fourteen kilobytes, not the megabytes of expert weights — make the trip instead.”
   A tiny white packet leaves the router and crosses the bus to the amber zone, [the token's activations]. Beside the bus, big stacked blocks of weights stay where they are, one block per cold expert, [not the megabytes of expert weights]. Two labels set the sizes side by side.
4. “On the processor side a wrapper object owns the experts. It fans the work across thread pools — one per memory domain — so every socket chews on its own slice.”
   In the amber zone a block named [a wrapper object] appears over the six cold experts. It fans the work out, [thread pools], as four amber rings that each take a slice of the six experts; each ring is tagged as a memory domain, [one per memory domain].
5. “And here is the trick: both neighborhoods compute at once. The card hands the cold experts to the processor, keeps working, then waits for the result.”
   A timeline strip runs under the cross-section with two bars, blue for the card and amber for the processor. As [both neighborhoods compute at once] is said, the two bars grow side by side. On [hands the cold experts to the processor] a submit marker drops on the amber bar and the blue bar [keeps working]. Then the blue bar stops at a short gap marked [waits for the result] until the amber bar ends.
6. “The processor weights each cold expert's answer by the router's score and adds them up. The card gets back that one summed result.”
   Six amber answers rise out of the thread pools. Each is multiplied by a small router weight, [weights each cold expert's answer by the router's score], and the six slide together and add into one block, [adds them up]. That single block crosses the bus to the card, [one summed result].
7. “One flag, off by default, lets a couple of expert answers arrive a step late, so the pipeline stalls less. That gamble gets a chapter of its own in the next book.”
   A small switch on the bus is labelled with the flag and shows [off by default]. It flips on, and two of the six amber answers turn pale and [a step late] hop to the next layer's slot instead of this one. A warning chip beside it reads accuracy for latency.
8. “Now stack the layers: sixty one in all, and fifty eight of them run that circuit with routed experts. The token that falls out the bottom is your next word.”
   The cross-section stacks into a tall tower of layers, [stack the layers], sixty one slabs counting up as [sixty one] is said. The top three slabs are plain grey; the other [fifty eight] glow with the blue and amber split. The token dot falls through the whole tower and a word appears below it, [your next word].
9. “Weights stay home, activations travel, both processors stay busy. Next chapter we knock on this server’s front door the way any client would.”
   The tower collapses back to the single cross-section. [Weights stay home] holds the big blocks in place, [activations travel] sends the small packet along the bus, and the two timeline bars [both processors stay busy] side by side with their short gap at the end. This is the clean closing frame.

## 4. The Familiar Door

One big doorway: the server drawn as a closed box with a door cut into its front, labelled with its address http://localhost:30000/v1. Requests knock at the door and replies stream out of it. Three clients walk up to the same door. The door's address plate gets swapped for a hosted address and back again. The last frame is the door with three clients in front of it and the whole first act summed up beside it.

0. “The server is up: the model split across card and memory, the whole contraption humming behind one network port — thirty thousand.”
   The cross-section from last chapter shrinks into a closed box in the middle of the stage, the whole [contraption] humming. A door in its front lights with a number plate, [thirty thousand].
1. “And it greets the world through the most boring door in the industry, on purpose: the Open A I compatible chat completions interface.”
   The door's plate fills in as a path: http://localhost:30000/v1. As [chat completions] is said the path /chat/completions is written after it, and a tag [Open A I compatible] is stamped on the door.
2. “Which means every client you already have just works: a curl one-liner, the standard Python client pointed at localhost, or the built-in chat command.”
   Three clients walk up to the door, one after another: [a curl one-liner], [the standard Python client] and [the built-in chat command]. All three are drawn the same size. A rule is written over the door: if it speaks the OpenAI chat API, it works.
3. “Watch the curl request knock: a plain post with a messages list, and streaming turned on.”
   The curl client's request opens up in front of the door as a card: [a plain post] to the chat completions path, with the messages list, one user message. A switch on the card flips on, [streaming turned on], showing stream: true.
4. “The answer comes back the way you expect: a stream of little chunks, one burst per token, each one fresh off the circuit we walked last chapter.”
   Small pieces of text pop out of the door one after another and line up as a reply, [a stream of little chunks], each one landing as it is said. Under the reply a loop arrow reads for chunk in response, and the pieces are marked as an illustration, not a real reply.
5. “The Python client and the chat command take the exact same door. Three clients, one interface, zero special cases.”
   The other two clients come forward and stand beside curl. A single address plate reads the same on all three, [the exact same door]; as [Three clients] is said three lines draw from three client boxes to the one door and stop at the same point.
6. “That boredom is the point. An app that talks to a hosted model this way can swap one base address and a model name, and talk to your basement server instead — no rewrite.”
   The door's plate is swapped. A hosted address slides off and [one base address] slides on, pointing at the basement box. A second plate beside it swaps a hosted model name for your model's name. The app in front of the door does not change, [no rewrite].
7. “So that is the whole first act: a model too big for the card, split across two memories, booted with two words, answering on a door every client already knows.”
   The stage becomes a recap of the first act as four cards on a path leading to the door: [a model too big for the card], [split across two memories], [booted with two words], [answering on a door]. Each card shows the picture from its chapter in miniature.
8. “The next books open the machinery: which experts earn a seat on the card, what precision buys you, and how the same rig fine-tunes the model it serves.”
   Three new doors appear down a corridor beyond the first one, each with a plate as it is named: [which experts earn a seat on the card], [what precision buys you] and [fine-tunes] the model it serves. The corridor stays open: this is the closing frame.
