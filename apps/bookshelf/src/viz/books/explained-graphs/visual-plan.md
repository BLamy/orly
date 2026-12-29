# Graph Learning: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark navy background, big discs, very little text: one name or one number at a time, large enough to read on a phone. The same ten nodes in the same places in every chapter, community A on the left and B on the right, the bridge in the middle. Only the thing being talked about changes colour or size; everything else stays quiet and dim.

- **community A nodes (0 to 4)**: round discs with the node number inside, in the left half of the graph (coral red #e5534b)
- **community B nodes (5 to 9)**: round discs with the node number inside, in the right half of the graph (blue #4f8ff7)
- **the bridge**: the one edge between node 4 and node 5, thicker than every other edge, with a ring around both of its end nodes (amber #f5a623)
- **the edges**: thin straight lines between disc centres (soft grey #8a93a6)
- **the matrix**: a 10 by 10 grid of small square cells with row and column numbers; a cell holding 1 is bright, a cell holding 0 is dark and nearly invisible (white cells on dark navy)
- **a feature**: a disc filled with a red share and a blue share; the more of the other community it has heard from, the more purple it looks (coral-to-blue blend)

## 1. One Matrix

The ten-node graph, large and centred. It starts as a loose cloud of things that touch, becomes the graph, then slides left while its own 10 by 10 grid of cells grows on the right. The same graph stays on the stage to the end, with the grid beside it. The last frame shows both: the graph with its bridge amber, the grid with two dense blocks outlined on the diagonal and the two mirrored bridge cells glowing amber.

0. “Some data refuses to sit in a grid. Molecules, friendships, road maps, the web — what matters is not where things are, but what they touch.”
   Four small pictures drift in on a blank stage: [molecules] a few dots joined by short bars, [friendships] dots joined by curved lines, [road maps] dots at junctions joined by roads, [the web] dots joined by arrows. None sits on a grid; each is a loose cluster. When the voice says [what they touch] only the lines between the dots light up and the dots dim.
1. “A graph is the honest format for that: a set of nodes, a set of edges, and nothing else. This one has ten nodes and fifteen edges.”
   The four clusters melt into one: the ten-node graph, large in the middle. The ten [nodes] pop in one by one, then the fifteen [edges] draw in. Two counters beside it tick up as they appear.
2. “The same object can be written as a table. Row four, column five holds a one exactly when node four touches node five. This is the adjacency matrix.”
   The graph slides left and shrinks a little. On the right an empty 10 by 10 grid appears, rows and columns numbered 0 to 9. When the voice says [Row four, column five] row 4 and column 5 light up and the cell where they cross fills with a bright 1; node 4 and node 5 pulse in the graph at the same moment. Then [adjacency matrix] is written above the grid and the rest of the cells fill in with 1 or 0.
3. “Watch one edge live in both pictures. The bridge between the two halves is a single line on the left — and two mirrored cells on the right.”
   The bridge edge turns amber and thick in the graph [bridge]. A line of amber light runs from it across to the grid and lands on two cells, (4,5) and (5,4), which glow amber [two mirrored cells]. A thin dotted diagonal flips one onto the other to show the mirror.
4. “Sum a row and you get that node’s degree — how many neighbors it has. The busiest node here touches four others; the quietest touches two.”
   A bar sweeps along row 5 [Sum a row] and counts its ones; the number 4 lands beside node 5 in the graph. Every other node gets its number in turn: [degree] is spelled out beside the first one. Nodes 5 and 9 are enlarged: [busiest] node 5 shows 4, [quietest] node 9 shows 2; the rest show 3.
5. “Order the rows by community and the matrix confesses its structure: two dense blocks on the diagonal, and one lonely pair of mirrored cells joining them, the bridge again.”
   The graph dims. The grid's rows and columns are ordered by community, which they already are (0 to 4, then 5 to 9). Two square [dense blocks] are outlined on the diagonal, coral top-left and blue bottom-right, full of bright cells. Off-diagonal, two small cells glow amber, one in each empty block [one lonely pair of mirrored cells], with the word bridge beside them.
6. “And notice how empty it is. Ten nodes could support forty five edges; this graph uses fifteen. Real graphs are almost always this sparse.”
   All the zeros brighten for a moment so the viewer sees how many there are [how empty]. Then a counter shows the cells that could be filled against the cells that are: [forty five] counts up beside [fifteen]. The sum is written under it. Last, a short line says real graphs look like this too [Real graphs].
7. “Graph learning starts from this matrix and each node's features: messages, communities and missing links all use its structure.”
   Three short labels hang off the grid like branches, one at a time, each pointing back to it: [messages], [communities], [missing links]. The grid pulses once as each label arrives.
8. “Hold onto this picture: two tight neighborhoods, one thin bridge. Every chapter that follows will push something across it.”
   Last frame of the chapter: the graph back on the left, the grid on the right. The two communities are tinted coral and blue [two tight neighborhoods], the bridge is amber and thick in both pictures [one thin bridge]. A small arrow starts at the bridge and points across, waiting [push something across it].

## 2. Trading Messages

The same ten-node graph as the last chapter left it, large, with the same ten nodes in the same places. Each disc is filled with its feature, a red share and a blue share, shown as a two-colour fill and a pair of small bars under it. First all of community A is pure red and B pure blue. The averaging happens on the bridge node, then on every node at once, then once more; the colours blend at the bridge first and the blend moves one ring deeper each time. The last frame shows the graph after two layers, with the tint spread two hops each way.

0. “A neural network wants fixed-size inputs in a fixed order. A graph has neither — node four is not before or after node five, just connected to it.”
   The graph appears as the last chapter ended, but the grid is gone. The ten nodes are shuffled around on screen [fixed order]: their numbers jumble into a row, and a broken table with missing cells flashes next to them. Then node 4 and node 5 are linked by the bridge edge [just connected to it] and the numbers stop mattering.
1. “Graph networks solve it with one idea: every node carries a feature vector, and learns by trading messages with its neighbors — nobody else.”
   Each node gets its [feature vector]: a small two-bar stack beneath the disc, red share and blue share. All of community A shows a full red bar, all of B a full blue bar. Then thin pulses travel along the edges, only between touching nodes [trading messages with its neighbors], and none travel anywhere else [nobody else].
2. “Watch the bridge node. Its feature starts fully red — it only knows its own community. Its three neighbors are about to change that.”
   The camera moves in on node 4 [the bridge node]. A ring appears around it. Its bars are fully red. Its three neighbors, 0, 3 and 5, get ringed in thinner lines [three neighbors].
3. “Each neighbor sends its current feature along the edge. The node collects the three messages, adds its own, and takes the average. That is the averaging step; the learned weights come later.”
   Three small dots, one per neighbor, slide along the edges into node 4 and each carries its colour [Each neighbor sends its current feature]: two red, one blue. Node 4's own colour joins them in the middle [adds its own]. The four dots merge into one mix [takes the average] and node 4's fill changes to that mix. A small formula appears beside it.
4. “Do the arithmetic: three red votes and one blue vote, averaged, is three quarters red and one quarter blue. The bridge node just learned the other side exists.”
   A sum appears beside node 4 with the four votes laid out as colored dots: red column [three red votes] and blue column [one blue vote]. The numbers are written out. Node 4's bars settle at 0.75 red and 0.25 blue [three quarters red and one quarter blue]. Node 4's fill becomes a purple-leaning red [just learned the other side exists].
5. “And crucially, every node does this at the same time, with the same rule. One layer of message passing updates the entire graph in parallel.”
   The camera pulls back. Pulses run along all fifteen edges at the same moment [every node does this at the same time], every disc recomputes at once and the colours shift together. A label reads the rule is the same for all of them [same rule].
6. “After one layer, only the bridge and its neighbor across it feel the other community. Every node has learned exactly its one-hop neighborhood.”
   Only nodes 4 and 5 are tinted purple [only the bridge and its neighbor across it]. A ring one hop wide is drawn around node 4 and another around node 5, and the other eight discs stay pure red and pure blue. A short label sits on node 0 and node 3: still all red.
7. “Stack a second layer and messages travel two hops: the purple tint seeps one ring deeper into each side. Depth in a graph network is reach.”
   The averaging runs once more [Stack a second layer], and pulses reach one ring further. Nodes 0, 3 on the red side and nodes 6, 7, 9 on the blue side take on a faint [purple tint] while nodes 1, 2 and 8 stay pure. A second ring grows around the first and a short caption sits at the bottom.
8. “A real network wraps this averaging in learned weights — which features to send, how much to trust each message. But the skeleton is what you saw.”
   Small tags appear around the picture, each on a ghost of the same edge: [learned weights] next to each message (a tiny dial on each edge), [which features to send] on the disc, [how much to trust each message] as edges of different thickness. The drawing underneath stays exactly as it was [the skeleton is what you saw].
9. “Message passing is the core trick: local exchanges, repeated, until each node's vector sums up its neighborhood. But message passing has a limit: some different places still look exactly the same.”
   The two-layer picture stays. Pulses keep circling (local exchanges, repeated), and each node's disc ends as a small blend [sums up its neighborhood]. Then two different little places, each a node with two identical neighbors, are shown side by side with exactly the same colour [still look exactly the same], with a tag.

## 3. Depth That Erases

One large scatter plane: each of the ten nodes is a dot at its feature, red dots for community A and blue dots for B, with a faint halo around each community. Beside it, a smaller chart plots the separation between the two community averages against the number of layers. Each layer, the dots tighten and slide toward each other; by sixteen layers they are one gray blob. The last frame shows both clusters merged into one gray dot and the separation curve at 0.25 of where it started.

0. “Last chapter, one layer meant one hop of context. So surely more layers mean more understanding — pile them up and let messages travel far.”
   The scatter plane appears with two axes, empty. In the corner a small copy of the graph from chapter 2 shows the two-layer spread [one layer meant one hop]. A stack of layers is drawn growing taller [pile them up] with arrows reaching further across the graph [travel far].
1. “Each dot is one node’s feature vector, plotted as a point. Ten nodes, two clean clusters — the two communities, plus each node’s own personality.”
   Ten dots pop onto the plane, one per node [Each dot]: five red in the upper left, five blue in the lower right, each at its own place with a tiny scatter [each node's own personality]. Two halos fade in around [two clean clusters].
2. “Apply one message-passing layer, the same average as last chapter: every feature becomes the mean of itself and its neighbors. Watch: both clusters tighten and drift toward each other.”
   A small label says this chapter averages neighbors only. All ten dots move at once [every feature becomes the mean of itself and its neighbors] to their new places: each halo shrinks [tighten] and the two cluster centres slide toward each other [drift toward each other], with a dotted line between the centres getting shorter.
3. “Keep stacking. By four layers the personalities are fading — set the bridge nodes aside, and the spread inside the communities is down to about a third.”
   A layer counter in the corner steps up [Keep stacking] 1, 2, 3, 4. At each step the dots slide closer. At 4 [four layers] the five red dots sit almost on top of each other and the five blue dots do too [the spread inside the communities]; the small differences between dots are gone, and each cluster shows as one fat dot.
4. “By eight layers, the distance between the two communities is down to six tenths. By sixteen, it is about a third — the graph is dissolving into one gray dot.”
   The counter runs on, faster, to 8 [By eight layers]: the dotted gap between the clusters is about half as long as at the start, and the number 0.49× is written on it. It keeps going to 16 [By sixteen]: the gap is [a third] of the start, 0.25× is written on it, and the dots merge into one gray blob [one gray dot] in the middle of the plane, with 0.25× on it.
5. “This is over-smoothing, and it is measurable: plot the separation between the communities against depth, and it decays layer after layer.”
   A second, smaller chart slides in beside the plane: layers across the bottom, separation up the side. A curve is drawn from 1.00 at layer 0, sagging smoothly to 0.49 at layer 8 and 0.25 at layer 16 [decays layer after layer], with a moving marker on it that follows the counter. The word [over-smoothing] is written over the curve.
6. “The culprit is the math itself. Averaging is a contraction — apply it forever and every starting point lands on the same fixed blend of the graph.”
   The curve stays. A little formula sits next to it: the averaging applied again and again [Averaging is a contraction]. A shrinking arrow squeezes a large blob of dots into a smaller one, next to the label [apply it forever], and every start ends at one point [every starting point lands on the same fixed blend].
7. “So more layers don't buy more useful reach. Averaging pulls each connected group to one value, and past a few layers, depth erases differences.”
   The tall layer stack from the opening comes back and is struck out [more layers don't buy more useful reach]. The plane shows all ten dots in one gray spot labelled one value [one value]. Next to the layer count a short bar shows the gap between nodes shrinking toward nothing [depth erases differences].
8. “So in the graph convolution paper’s tests, two or three layers did best. A later paper found that plain residual connections only slow the blur; keeping the input features at every layer does more.”
   A big 2 and 3 appear on the layer counter [two or three layers] with the chart's curve highlighted over that early stretch. Then two extra dashed curves appear on the chart, labelled: the plain curve; a slower one for [plain residual connections only slow the blur]; and a higher one that stays well above the plain curve for [keeping the input features at every layer]. A made-up sketch tag stays on them.
9. “Depth is reach, but reach comes at the price of identity. A good graph network listens to its neighborhood without forgetting who it is.”
   Last frame of the chapter: the plane holds two clusters again, but each dot is a little off its own cluster's centre, a gentle spread, and a short arrow loops from each dot back to its own starting place [forgetting who it is]. Next to it, the over-smoothing curve sits low, and the words [identity] and [reach] face each other on the two ends of a see-saw.

## 4. Label and Link

The same ten-node graph, large, drawn with nodes coloured by how red they are. First two nodes carry a label (node 0 red, node 9 blue) and the other eight are gray. Colours spread from the two seeds until they settle, with the bridge node a split in the middle. Then the colours are cleared and dashed candidate edges appear, with a count of shared friends on each. The last frame shows the settled colours with the strongest dashed pairs on top.

0. “Once features can flow over a graph, two workhorse questions become answerable: what is each node, and which edges are missing?”
   The graph appears as before, discs neutral. Two question marks pop up over it: over a disc [what is each node] and over an empty gap between two discs where a dashed line flickers [which edges are missing].
1. “Start with classification. We know exactly two labels: this node is red, that node is blue. The other eight are gray — unlabeled, like most real data.”
   Node 0 lights up red and node 9 lights up blue [exactly two labels]; a tag reads known on each. The other eight discs go gray [The other eight are gray].
2. “Now let the labels flow like everything else on this graph: round after round, each gray node takes the average opinion of its neighbors.”
   Pulses run along the edges and every gray disc takes the average of its neighbors' colours [round after round, each gray node takes the average opinion of its neighbors]. A round counter ticks up beside the graph. The two seeds are pinned and never change. A short rule is written beside it.
3. “The colors race outward from the seeds, meet at the bridge, and settle. Every node lands on the correct side of the split.”
   The colours spread outward from the two seeds [race outward], one hop per round, and meet near the bridge [meet at the bridge]. By about round 24 they stop moving [settle]. The left five end up red-leaning and the right five blue-leaning, with a tick over each [correct side of the split].
4. “Look closely at the bridge node: it settles at about seventy one percent red. It has evidence on both sides, so its answer is split, and the model admits it.”
   The camera moves in on node 4 [the bridge node]. Its red share is written beside it as 71% [seventy one percent], with its two pulls drawn as two arrows: one red arrow from the left side, one blue arrow from the right [evidence on both sides]. Node 3, two hops from the seed, gets its own number 86% for comparison, larger than node 4's.
5. “Second task: which absent edge is most likely real? The classic signal is shared company — count how many neighbors two strangers have in common.”
   The colours are cleared back to neutral and the camera pulls out. Thirty dashed grey candidate edges pop in between the pairs that are not yet joined [which absent edge]. Then, for one pair, two strangers get ringed and the friends they have in common light up between them [count how many neighbors two strangers have in common], with a counter beside it.
6. “Two candidates tie for first, one in each community, sharing three friends apiece. If you had to bet on a hidden connection, bet there.”
   Six dashed candidates stay lit, each with a number: two glow brightest, one in each community [one in each community], both marked 3. The others are marked 2 and dim down. A star lands on the two winners [bet there].
7. “And notice what does not score: no pair straddling the bridge shares more than a single neighbor. The graph’s structure protects its own division.”
   A few dashed pairs that cross the bridge are drawn from one side to the other [straddling the bridge], and each shows a small 1 [a single neighbor]. They are dim next to the winners. The bridge itself stays amber and thick between them [protects its own division].
8. “Friend suggestions, protein interactions, fraud rings: both tasks spread evidence along edges, and some real systems learn how much each neighbor counts.”
   Last frame of the chapter: the graph with the settled colours from line 3 and the two brightest dashed edges drawn over them. Three small tags float beside it [friend suggestions], [protein interactions], [fraud rings], and a small dial sits on each edge for the learned weights [some real systems learn how much each neighbor counts].

## 5. The Graph as a Drum

The ten-node graph, large, drawn as a drum: each node can lift up or drop down off the flat plane. First it lies flat. Its Laplacian grid sits beside it. Then the graph's second vibration mode lifts community B up and presses community A down, and the heights are read as signs. A line of the ten nodes sorted by height ends the chapter. The last frame shows the nodes sorted along one line, coral on the left, blue on the right, the two bridge nodes closest to the middle.

0. “So far we have walked this graph, hop by hop. There is a second way to know it: strike it like a drum, and listen to how it vibrates.”
   The graph appears as a flat drum skin in perspective [strike it like a drum] and a mallet taps it. Small ripples run across it [how it vibrates].
1. “The instrument is the graph Laplacian: each node’s degree on the diagonal, minus one for every edge. It measures how much a node disagrees with its neighbors.”
   A 10 by 10 grid appears beside the graph [The instrument is the graph Laplacian]. The degrees fill its diagonal [degree on the diagonal]: 3, 3, 3, 3, 3, 4, 3, 3, 3, 2. A −1 fills every cell where there is an edge [minus one for every edge]. The formula L = D − A is written over it. A tiny pair of nodes shows two different colours and the gap between them lights up [disagrees with its neighbors].
2. “A vibration mode, or eigenvector, assigns a height to every node; the matrix only stretches it. The laziest mode lifts the whole graph evenly — zero disagreement, zero energy. It tells us nothing.”
   Each node gets a height. The whole drum rises evenly together [The laziest mode lifts the whole graph evenly] and a flat line shows no tension on any edge [zero disagreement, zero energy]. A tag reads this one tells nothing [tells us nothing].
3. “The second mode is the interesting one. We found it by power iteration on the flipped matrix, flat mode removed: one community swings up, the other swings down — the graph’s cheapest disagreement.”
   The graph drops flat. A second pattern is found by repeating one multiplication again and again [power iteration]: a small round counter flickers while the heights settle into place. Then community B swings up and community A swings down [one community swings up, the other swings down]; the heights are drawn as vertical bars from the plane. The formula L v = λ₂ v appears with a note that the pattern keeps its shape and is only scaled.
4. “Read the signs and you have found the communities — all five of one side negative, all five of the other positive. Nobody told it where the split was.”
   A flat plane at zero cuts through the bars. Every coral bar falls below it and each gets a minus sign [all five of one side negative]. Every blue bar rises above it and gets a plus sign [all five of the other positive]. The discs recolour themselves from the signs, with a hand off the screen: no labels were given [Nobody told it where the split was].
5. “And the two nodes touching the bridge sit nearest to zero — the fence-sitters. The eigenvector even knows who is least committed.”
   Two of the bars, those of nodes 4 and 5 [the two nodes touching the bridge], are the shortest, nearest to the zero plane. They are ringed amber and tagged [fence-sitters].
6. “The mode’s pitch matters too. The stretch, or eigenvalue, is zero point two four — the algebraic connectivity. Cut the bridge and it would fall to exactly zero.”
   A tuning-fork icon shows the pitch [pitch] and the number 0.24 [zero point two four] appears with its name [algebraic connectivity]. Then the amber bridge edge is cut with a scissor mark [Cut the bridge]; the graph splits into two separate pieces and the number falls to [exactly zero].
7. “Line the nodes up by their eigenvector value and the graph has drawn its own map: communities separate, bridge in the middle. That is spectral clustering.”
   The ten nodes drop down onto one horizontal line, sorted by their value [Line the nodes up by their eigenvector value]: five coral on the left, five blue on the right, with a gap of empty line in the middle, node 4 and node 5 on either side of it [bridge in the middle]. The name [spectral clustering] appears under it.
8. “You have met this kind of settling before: averaging, round after round. The drum modes are the same idea, tuned to structure.”
   On the line, the pattern is multiplied by L and comes back with the same shape, just scaled. Then a small dot moves around the graph's edges and settles [averaging, round after round]. The drum modes are shown beside them as the same kind of thing [the same idea, tuned to structure].
9. “One matrix, messages on it, the depth that blurs them, the tasks they answer, and now the spectrum underneath. That is graph learning from the ground up.”
   Last frame of the chapter: the five parts of the book appear as small icons along the bottom, one per phrase: [One matrix], [messages], [the depth that blurs them], [the tasks they answer], [the spectrum underneath]: the grid, the pulses, the blur curve, the colours and the sorted line. Above them the graph sits large with its bridge amber, and the sorted line from line 7 shows beneath it.
