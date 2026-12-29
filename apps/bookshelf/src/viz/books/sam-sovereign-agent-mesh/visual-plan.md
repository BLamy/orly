# Sovereign Agent Mesh: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark calm background. One big object per chapter fills most of the screen; labels are large (at least 28 px) and there are few of them. Green means passed, red means refused, gold is the Biscuit. Every change happens on the spoken word, then the picture stays still so the viewer can read it. Made-up example values are always tagged 'an example'.

- **Node**: a rounded green square with a small key icon inside; always on the left of the stage (#3a8b3a)
- **Biscuit**: a tall ticket with a notched edge and a wax-seal circle at the bottom; its four fields (peer, role, facts, labels) are rows on the ticket; the ticket gets a gold seal once signed (#e0a830)
- **Control plane**: a wide dark-blue tower at the top right that stamps tickets (#3b6fb6)
- **Router**: a round grey-blue hub with a door in its front; it is the gate and the relay (#5b7a99)
- **Provider**: an orange rounded square on the far right holding a small tool drawer (#d9772b)

## 1. The identity earns a route

One large Biscuit ticket in the middle of the stage. It starts as an empty outline next to the node's key. It fills in field by field (peer, role, facts, labels), gets sealed by the control plane, is checked by the node, and ends as a sealed gold ticket stamped '24 hours' leaving the control plane toward the router.

0. “A node starts with one local secret, and nothing in the mesh can trust it yet.”
   The green Node square appears large on the left with a single glowing key inside it. [one local secret] The key pulses and is labelled 'secret key'. [nothing in the mesh can trust it] A ring of small grey dots (the mesh) fades in on the right, each dot turning its back, with a grey padlock between them and the key.
1. “The first run creates a durable key pair; later runs recover the same one from the store.”
   The key is split open into two halves. [first run creates] a new key pair is drawn: a private half stays inside the node, a public half floats outward. [later runs recover the same one] the node is shown turned off and on, and the same key slides back out of a drawer called 'store', identical to the first.
2. “The node packs its identity, requested role, and operator labels into one enrollment request.”
   A large card, 'Enrollment request', slides out of the node and fills the center. [identity] a row with the peer name appears, [requested role] a row with the role, [operator labels] a row of label chips. The three rows pop in one by one on the three spoken parts.
3. “The request crosses the control plane as a compact protobuf message, carrying fields the server can check.”
   The card squeezes into a thin strip of numbered bytes and [crosses] the stage toward the control plane tower at the top right. Beside the strip: 'protobuf = a compact message with numbered fields'. [fields the server can check] the labels row on the strip lights up with a small magnifying glass at the tower.
4. “The control plane checks the signed login before it considers the peer.”
   The control plane tower fills the right half. The login ticket from the card is lifted out and held under a lens. [checks the signed login] a green tick lands on it, with the words 'login = signed by the identity provider'. [before it considers the peer] the peer-name row on the card stays dim and waiting until the tick is done, then lights up.
5. “It validates the labels and resolves the roles that this identity is allowed to carry.”
   The card's label chips each get a green tick as [validates the labels] is said. [resolves the roles] a short list of roles appears beside the card: 'reviewer' stays, 'admin' is crossed out in red with 'not authorized for this identity'. The surviving role is copied into the empty ticket outline.
6. “A Biscuit token, a signed pass any node can check, now binds the peer, its role, its policy facts, and its labels.”
   The big Biscuit ticket takes the center. [Biscuit token] the name appears on its top edge with the words 'a signed pass any node can check'. [binds the peer, its role, its policy facts, and its labels] four rows fill in on the ticket one by one: peer, role, facts, labels. Then the control plane presses a gold wax seal at the bottom and a '24 hours' stamp appears in the corner.
7. “The node verifies the required role before saving the token and the mesh configuration.”
   The ticket travels back left to the node and is held under the node's lens. [verifies the required role] the 'role' row is highlighted and a green tick lands on 'reviewer'; if it were missing the ticket would be stamped 'refused' (shown as a brief ghost). [saving the token and the mesh configuration] the ticket slides into the 'store' drawer next to a second slip labelled 'mesh config'.
8. “Router addresses come back with the proof, so the next move is a connection with a reason.”
   From the mesh-config slip a short list of router addresses unfolds on the right and points at the router hub at the far right. [Router addresses come back with the proof] the list sits right beside the ticket in the drawer. [a connection with a reason] a dotted line from the node to the router hub starts to draw, still unfinished.
9. “The reply leaves the control plane carrying evidence, not just a name.”
   Last frame: the big gold sealed Biscuit alone in the middle, its four rows filled, '24 hours' in the corner, with an arrow from the control plane back to the node. At [carrying evidence, not just a name] the node's plain name tag shrinks to the side and the ticket grows beside it. Small note under the ticket: 'refresh due after 19.2 hours; a ban shuts the node down at that refresh'.

## 2. The gate before the road

One large door in the router hub, centered on the stage. The sealed Biscuit from chapter 1 arrives, is checked at the door, the door opens for authenticated peers only, and a relay path runs through it to the remote peer. The last frame shows three doors in a row: connect, relay, tool call.

0. “The token from the first chapter is not a free pass; it has to open a door.”
   The sealed gold Biscuit from chapter 1 (peer, role, facts, labels, 24 hours) is held in front of a huge closed door in the router hub. [not a free pass] a ghost 'free pass' ticket is struck through in red. [open a door] the door glows and a keyhole shaped like the Biscuit's seal appears.
1. “A node opens the authentication protocol and presents its Biscuit.”
   A thin stream line opens from the node to the door. [opens the authentication protocol] a small label 'auth stream' lights on the line. [presents its Biscuit] the ticket slides along it into a frame called 'auth frame' and stops at the door.
2. “The router checks that token against the control plane's trusted public keys.”
   The door shows a small lock with the control plane's public key on it, a blue stamp. [checks that token] the ticket's gold seal is pressed against the blue key stamp and they match. [trusted public keys] the lock shows 'keys the router trusts' with the control plane's blue stamp in the list.
3. “When the check passes, the router remembers this peer in its authenticated set.”
   [the check passes] a green tick covers the door. [remembers this peer] a ledger panel slides in from the right titled 'authenticated peers'; the node's name is written in as the first entry.
4. “The answer carries the router's own proof, so both sides can inspect the other.”
   [The answer] a second ticket, silver, slides back out of the door toward the node: the router's own Biscuit. [both sides can inspect the other] the node's lens passes over it with a green tick; two tickets now face each other across the door with ticks on both sides.
5. “A relay is a peer that passes traffic along. It saves a spot only for authenticated peers; an unknown caller stops at the gate.”
   The door becomes a relay desk: [a relay] a bridge shape labelled 'relay = a peer that passes traffic along'. [only for authenticated peers] the authenticated-peers ledger is checked and the node's reserved spot lights green. [an unknown caller stops at the gate] a second, unnamed figure with no ticket bumps against the door and a red cross appears.
6. “Address preparation drops a failed private path and builds a circuit through the router.”
   A direct dotted line from node to remote provider is drawn first, then [drops a failed private path] it turns red and is crossed out. [builds a circuit through the router] a new green line bends from the node up through the router door and down to the provider.
7. “The same request now crosses the relay, reaches the remote peer, and returns.”
   A gold packet travels along the green path. [crosses the relay] it passes through the router door, [reaches the remote peer] it arrives at the orange provider on the right, [and returns] a green reply packet runs back along the same path to the node.
8. “A stranger can still open a connection. Only banned peers are refused. But a relay spot and every tool call need a Biscuit.”
   Three doors in a row fill the stage, left to right: [A stranger can still open a connection] door 1 'connect' stands open, with only a short red 'banned peers refused' sign beside it. [relay spot] door 2 'relay spot' is shut with a Biscuit keyhole. [every tool call] door 3 'tool call' is shut with a Biscuit keyhole. Under door 1, a small note 'ban = added to a revoked list, checked at the gate and on every token'.

## 3. Interest finds the tool

One large provider table in the middle, a board with one row per announced tool. It starts empty, gets one provider row, lights one key, shows a 30-second freshness stamp, then the slow path fans out across many peers and finally only one row stays, with the fast path and the slow path costs side by side.

0. “The mesh does not dump every tool into every node; it waits for a reason to look.”
   A big empty board titled 'provider table' fills the stage. Around it a ring of many small grey provider dots. [does not dump every tool into every node] a crossed-out arrow shows tool lists pouring from the dots toward the board, struck through. [waits for a reason to look] the board stays empty, with a small sign 'empty until someone asks'.
1. “A provider announces its service, its tool keys, its labels, and a hint about current load.”
   One orange provider dot pulses and a card 'announcement' flies to the board. [announces its service, its tool keys, its labels, and a hint about current load] four columns fill in on one row, one per spoken part: service, tool keys, labels, load. Under the row: 'repeats every 10 seconds'.
2. “A local search for one review tool creates a single highlighted interest key.”
   A search box appears at the left: 'find review_pr'. [one review tool] the typed word flies into the table and [a single highlighted interest key] exactly one column header, 'review_pr', glows warm yellow while every other part of the board dims.
3. “The discovery layer subscribes only to that key, so the cost follows interest instead of mesh size.”
   A single thread runs from the node to the highlighted key; all the other grey dots stay silent. [subscribes only to that key] a small counter beside the thread reads '1 key'. [cost follows interest instead of mesh size] a seesaw-like label: 'cost = keys I ask for', with 'not number of nodes' crossed out. A note: 'stays subscribed 5 minutes after the last ask'.
4. “A fresh announcement becomes a routing hint, never the authorization decision.”
   The provider row gets a clock stamp: [A fresh announcement] a green 'fresh: under 30 seconds' stamp. An old row to its side fades with a red 'stale: dropped'. [becomes a routing hint] a small signpost icon with an arrow to the provider. [never the authorization decision] a padlock beside it stays shut, labelled 'permission is checked later'.
5. “When the fast path is empty, service discovery fans out and asks the candidate peers for their catalogs.”
   The provider row vanishes from the board: [the fast path is empty] the label 'fast path: nothing' appears with the board bare. [service discovery fans out] several lines shoot from the node to the peer cards around the board, each peer is a small card. [asks the candidate peers for their catalogs] a clipboard icon appears on every card.
6. “Each catalog call lists local services, then lists tools on every Model Context Protocol service it finds, the standard way servers offer tools to models.”
   One peer card grows to fill the stage. [lists local services] its service list opens with three services (an example: two tool services and one other). [lists tools on every] a lens opens each tool service in turn, not just the one we want, and every one shows its tool list. [it finds] only after all lists are open does a filter sweep across and fade out the non-matching rows.
7. “That fallback costs more. It asks every candidate provider, eight at a time, giving each five seconds.”
   The stage splits into two labelled halves. Left, 'fast path': one thread, one key. Right, 'slow path': a bank of eight small slots in the middle, [asks every candidate provider] a long queue of peers feeding into them, [eight at a time] exactly eight slots lit, [five seconds] a ring timer on each slot reading '5 s'. Underneath, the chosen row 'mcp://code-reviewer/review_pr' stays in the table as the last frame.

## 4. One call, many proofs

One large call card in the middle of the stage: the request itself. It gains its four slots, is cut into service and tool, wraps in an auth frame, goes through a stream gate, and ends the chapter carrying the proof of every earlier chapter as stacked stamps.

0. “The sidecar is a small local server beside the agent. It gives the agent one narrow door into the node.”
   A big agent figure on the left, a small box 'sidecar' beside it and the node behind. [sidecar] the box is labelled 'a small local server beside the agent'. [one narrow door into the node] a single narrow doorway on the node's edge glows, with 'local API' written on it and a token key hanging at the frame.
1. “The call carries a peer, a namespaced tool, structured arguments, and an optional label requirement.”
   The call card appears large through the narrow door: four slots fill in one by one on the spoken parts. [a peer] a peer name, [a namespaced tool] 'mcp://code-reviewer/review_pr', [structured arguments] a small brace block, [an optional label requirement] a dashed slot 'must be team = docs'. All values are tagged as an example.
2. “The node splits the service name from the tool name before it opens the stream.”
   The tool-name slot on the card enlarges and [splits] with a cut mark into two pieces: 'code-reviewer' tagged 'service' and 'review_pr' tagged 'tool'. [before it opens the stream] a stream line starts to draw toward the target but waits, not yet open.
3. “It sends an authentication frame first and waits for the other side to answer.”
   The stream line opens. [an authentication frame first] the node's Biscuit is wrapped around the front of the call card as a frame labelled 'auth frame' and travels first, alone, while the card waits behind it. [waits for the other side to answer] a small hourglass shows by the card.
4. “The target verifies the proof, checks the requested service, and returns its own identity.”
   The target service fills the right half. [verifies the proof] the Biscuit gets a green tick under the lens. [checks the requested service] a list of the target's services shows 'code-reviewer' highlighted. [returns its own identity] a silver ticket, the target's own Biscuit, flows back to the node with a second tick.
5. “Now the Model Context Protocol session can hand structured arguments to the selected tool.”
   The hourglass disappears and the call card moves through the open stream. [Model Context Protocol session] the label 'MCP session' lights around the card. [hand structured arguments to the selected tool] the arguments block slides into the tool drawer 'review_pr' on the provider; the request line reads 'tools/call'.
6. “The stream gate either passes through a registered service or serves the local catalog.”
   At the provider end a stream gate in the shape of a fork fills the stage. [passes through a registered service] one branch leads to a service box labelled 'registered local service' and the stream goes straight through with 'pipe'. [or serves the local catalog] the other branch leads to a book labelled 'local catalog', used when the target service is empty or 'catalog'.
7. “For an outbound web request, the sidecar rewrites the destination as a peer service path and carries the mesh proof.”
   A second, plain web request appears from the agent, a small arrow with a URL. [rewrites the destination as a peer service path] the URL text morphs into 'libp2p://peer/service/path'. [carries the mesh proof] the Biscuit is attached as a header chip 'X-Sam-Biscuit' and the local gate header is stripped off and dropped.
8. “One request has crossed identity, route, discovery, and a tool call; each step left evidence for the next.”
   Last frame: the call card alone, large, with the result flowing out of it. Four stamps are stacked on it, bottom to top: 'identity: Biscuit from enrollment', 'route: router accepted it', 'discovery: tool address found', 'call: target checked the proof'. [one request has crossed identity, route, discovery, and a tool call] the stamps light one by one on those words. [each step left evidence for the next] a thin gold line runs through all four stamps.
