# almostnode: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark slate background, one green accent. Big and calm: one large object per chapter, text at least 28 px, at most four words in a label unless it is a code line. Code lines are monospace and large enough to read on a phone. Things move along lines, they do not just appear. Real names and numbers in white, made-up example values tagged 'an example'. The server side is on the right, the preview iframe on the left, in every chapter.

- **The request**: a small rounded envelope token with a path written on it, always the same size, carried from place to place along thick lines (#3a8b3a)
- **The tab**: one big rounded browser window with a thin address bar, filling most of the stage (#2b2f36)
- **The doorman**: the service worker, drawn as a gate in the middle of the tab, with a small port socket on its right side (#e0a526)
- **The bridge map**: a two-column table, port number on the left and server on the right, on the main-thread side (#3a8b3a)
- **The memory tree**: round hubs for directories and square tiles for files, joined by thin lines (#4a90d9)

## 1. One Tab, Whole Stack

One big browser tab fills the stage. Inside it, left to right: the preview iframe, the doorman (service worker) gate, and the main-thread side with the bridge map and a dev server box. A single green request token travels left to right through it and comes back. In the last frames the tab becomes four stacked bands named filesystem, runtime, dev server and doorman, with a small scorecard of what the trick costs beside it.

0. “One browser tab. No operating system underneath, no disk, no network sockets — and it is about to run a full development server.”
   An empty browser tab [One browser tab] fills the stage. Three labels appear inside it and are struck out one by one: [no operating system underneath], [no disk], [no network sockets]. Then a small green badge lights in the tab: [run a full development server], with 'its own Vite-style server' under it.
1. “Type the dev command, and the server comes up like it always does. But look at the address it prints. That is not a port. That is a path.”
   The address bar at the top of the tab types out a dev address. [look at the address it prints]: the end of it glows: /__virtual__/3000. The word 'port' is crossed out, [That is a path] is underlined in green.
2. “Inside this one tab live three actors: the main thread, where the bridge runs, a service worker, and a preview iframe that thinks it's visiting a website.”
   The tab splits into three labelled zones, one after another as they are named: [the main thread] on the right, [a service worker] in the middle as a gate, [a preview iframe] on the left as a little window with a thought bubble 'a website?'. The right zone shows a small bridge map badge: 'the server bridge runs here'.
3. “The iframe asks for its scripts and data with a plain fetch.”
   A green request token leaves the iframe heading right, with the path /__virtual__/3000/ written on it. As [a plain fetch] is said, the token gets a tag 'script' and 'data' beside it, and a small note 'the page itself is a navigation, handled on its own path (chapter 5)'.
4. “The service worker intercepts it before any network is involved. One regular expression reads the port number right out of the path.”
   The token reaches the gate. [One regular expression] appears as a bracket over the path, and the digits [port number] 3000 are lifted out of the path into a glowing chip; the gate's side says 'no network used'.
5. “There is no network to forward it on. So the worker relays the request over a message channel — a private pipe back to the main thread.”
   A dashed line from the gate to the outside world is cut and marked 'no network'. [relays the request over a message channel]: a thick pipe grows from the gate's port socket to the main-thread zone, and the token slides down it. A label on the pipe explains it.
6. “On the main thread, the server bridge looks up port three thousand in a plain map, and hands the request to whoever registered it.”
   The token drops into the bridge map table on the main-thread side. [looks up port three thousand]: the row '3000' highlights and a line runs from it to a box 'whoever registered it'.
7. “That someone is the dev server. It builds the response straight out of a filesystem that lives entirely in memory. Nothing spins. Nothing listens.”
   The dev server box lights, and a stack of file tiles inside a rounded box labelled 'memory' slides under it. A response document grows out of a file tile [builds the response straight out of a filesystem]. Two small stamps appear: [Nothing spins] a crossed-out disk and [Nothing listens] a crossed-out socket.
8. “The answer retraces every hop, encoded as plain text, and the worker dresses it up as a genuine network response.”
   The response token runs back along the same line it came on, through the bridge, down the pipe, through the gate. Mid-way its body is shown turning into a string of plain letters [encoded as plain text]. At the gate it puts on a badge [dresses it up as a genuine network response].
9. “The iframe paints. The price: almostnode is made for playgrounds and demos, with virtual ports, not real TCP. The gain: it is tiny and instant.”
   The iframe window fills with a rendered page [The iframe paints]. Then a scorecard slides in on the right with two columns, 'almostnode' and 'WebContainers', and four rows that appear as the words 'playgrounds', 'demos', 'virtual ports' and 'tiny and instant' are spoken: use case, networking, size, start.
10. “That illusion has four layers: a filesystem, a runtime, a dev server, and a doorman. This book takes them one at a time.”
   The scorecard slides away. The tab turns sideways into four stacked bands that light up in turn as each is named: [a filesystem], [a runtime], [a dev server], [a doorman]. The green token sits in the middle of the stack. Last frame: the four bands with their names, numbered 1 to 4.

## 2. A Filesystem in RAM

The big object is the filesystem tree itself: round hubs for directories, square tiles for files, in the middle of the stage. It starts as a single root hub, grows a src hub and four file tiles, is walked by a read, is flattened to a tape, and regrows as a second tree inside a worker box on the right. A bell sits beside the tree. The last frame: both trees, the bell, and a dashed ghost folder only on the original side.

0. “Every line of Node code assumes a disk is down there somewhere. In a browser tab there is no down there — so the filesystem has to be built out of thin air.”
   The four-band stack from the last chapter closes up into band 1, 'filesystem', then a hollow disk icon appears under it with a question mark [a disk is down there somewhere]. The disk dissolves [no down there], and the label 'built out of thin air' appears.
1. “Here is the whole trick, in one recursive value. A node is either a file holding raw bytes, or a directory holding a map from names to more nodes.”
   A single big node card fills the centre, split in two halves, [a file] on the left, [a directory] on the right. Left half: 'content: Uint8Array' with a strip of byte cells. Right half: 'children: Map' as a small table of name → node, whose arrows point at smaller copies of the same card [more nodes].
2. “Make a directory, and a new hub appears in its parent map.”
   The directory half becomes the root hub '/'. [Make a directory]: a call chip mkdirSync('/src') slides in and a new round hub 'src/' sprouts from the root along a line, with a row appearing in the root's map.
3. “Write a file, and its bytes hang off the tree as a typed array — every byte accounted for, all of it in memory.”
   Call chips writeFileSync slide in. [Write a file]: square tiles grow on the tree, index.html under the root, main.jsx, App.jsx and style.css under src/. As each lands, a text string above it turns into a strip of byte cells [typed array], and a size label appears. A tag says the project is an example.
4. “Reading is a walk. Start at the root, look up each path segment in the children map, and land on the node.”
   A call chip readFileSync('/src/App.jsx') appears. [Reading is a walk]: a green dot starts at the root, hops to src/, then to App.jsx; at each hop the path piece being looked up is lit: '/', 'src', 'App.jsx'.
5. “The bytes come straight back. No disk ever spins, because there is no disk — just pointers chasing pointers.”
   From the App.jsx tile a strip of byte cells flies back to the call chip [The bytes come straight back], with 'the same bytes' on it. A dotted line shows the walk as pointer arrows: [pointers chasing pointers].
6. “And because the disk is a value, you can do something a real disk can't: flatten the entire filesystem into a snapshot, in one call.”
   The whole tree squashes down into a long tape of five cells along the bottom [flatten the entire filesystem into a snapshot], each cell holding one path in order: /src, /index.html, /src/main.jsx, /src/App.jsx, /src/style.css. A chip says toSnapshot().
7. “Ship that snapshot into a web worker, and the exact same tree regrows on the other side — ready to run code without ever blocking the page.”
   A box on the right is labelled 'web worker (opt-in)'. The tape slides into it [Ship that snapshot into a web worker] and the same tree regrows inside it, hub by hub [the exact same tree regrows]. A small chip says 'useWorker = false by default'.
8. “From then on each file written or deleted is sent across, one file at a time. Renames and new folders are not, so the copy can drift.”
   A write on the original App.jsx sends a small tile along a line to the twin: [each file written or deleted is sent across, one file at a time] and the twin's tile flashes. Then a rename and a new folder happen on the original, shown as a dashed ghost folder: [Renames and new folders are not] sent, the twin stays unchanged, and a red mismatch mark sits between the trees: [the copy can drift].
9. “One more thing rides along: watchers. Anyone can subscribe to a directory and everything under it, and every write there rings their bell. Remember that bell — hot reload is going to live on it.”
   A large bell appears beside src/. A call chip vfs.watch('/src', recursive: true) hangs a cord from the bell to src/. [Anyone can subscribe to a directory]; then App.jsx is written and a pulse runs from the tile up to the bell and it rings [every write there rings their bell]. A tag on the bell: 'hot reload uses this one'.
10. “A filesystem, it turns out, is just a data structure with good manners.”
   Everything settles into the last frame: the original tree with its bell, the regrown twin in the worker box, and the ghost folder only on the original. The phrase [a data structure with good manners] appears under them.

## 3. Doing a Node Impression

The big object is one piece of user code (an example) inside a wrapper function. It begins as bare code missing its words, gets closed inside a function shell with nine sockets, and then its calls reach out: require goes to a table of shims, listen goes to the bridge map, and at the end three cages stand under the capsule. The last frame: the capsule, the shim table, the 3000 row in the bridge map, and the three cages.

0. “You have Node code, and no Node. You can't just evaluate it — it expects require, module, filename, process: a whole world the browser never provides.”
   A block of example code (tagged 'an example') floats alone in the middle: const fs = require('fs'); server.listen(3000). The words require, module, __filename and process are lit red one by one [expects require, module, filename, process] with 'not here' beside each, and the empty space around the code is labelled 'a world the browser never provides'.
1. “So the runtime builds the world around the code. Every module gets wrapped in a function that hands it that entire world as arguments.”
   A function shell closes around the code [wrapped in a function]. Nine labelled sockets line its edge, and each is plugged with a value as [that entire world as arguments] is said: $exports, $require, $module, $filename, $dirname, $process, $console, $importMeta, $dynamicImport.
2. “Now watch what happens when the code calls require.”
   The word require inside the code glows, and a green token leaves it, heading towards the table on the right [the code calls require].
3. “There is no folder of packages on disk, and no standard library underneath. The name is looked up in a table of shims — hand-written stand-ins, more than forty of them.”
   A tall table of names fills the right side: fs, path, http, events, and more rows scrolling below [more than forty of them]. Behind it an empty 'disk' and an empty 'standard library' are crossed out [no folder of packages on disk]. A counter shows 40+. A label explains the word shim.
4. “Ask for the filesystem module, and the shim you get is wired straight into the in-memory tree from last chapter.”
   The fs row in the table lights up and a thick line runs from it to a small copy of the memory tree from chapter 2 [wired straight into the in-memory tree]. A call chip on the line reads readFile → vfs.readFileSync.
5. “Modern code arrives as modules, not requires. A syntax-tree pass rewrites the imports — even dynamic ones — into calls the wrapper knows how to serve.”
   Above the capsule, two lines of modern code, import x from 'y' and import('z'), pass through a bracket marked 'syntax tree' and come out as require('y') and __dynamicImport('z') [rewrites the imports — even dynamic ones]. A label explains syntax tree.
6. “Then the impression gets put to its real test. The code asks to listen on port three thousand.”
   Back in the code, the line server.listen(3000) is highlighted and the number 3000 pulses [listen on port three thousand]. A question mark hovers over it: the real test.
7. “A real runtime would open a socket here. This one cannot — so listen quietly becomes a registration. The port and the server go into the bridge as a map entry.”
   A socket icon beside the listen call is crossed out [A real runtime would open a socket]. [listen quietly becomes a registration]: a token with the server drops into the bridge map as a new row, 3000 → server.
8. “And a note goes out to the service worker that port three thousand exists now. The worker sends every virtual request on, and the bridge answers 503 for a port with no server.”
   A small note flies from the bridge to the gate: 'port 3000 exists' [a note goes out to the service worker], and the gate writes 3000 on a little pad. Then two example requests arrive at the gate: one for port 3000 and one for port 4000 (tagged 'an example'). The gate passes both on [sends every virtual request on]; the bridge map answers 3000 with a page and answers 4000 with a red 503 [answers 503 for a port with no server].
9. “One question left: where does code run? Only a cross-origin sandbox is for code you don't trust. A worker or the main thread shares the page's origin. Refuse to choose, and it throws.”
   The capsule rises and three cages appear underneath, one after another [a cross-origin sandbox], [A worker], [the main thread]. The sandbox cage is green with the stamp 'for untrusted code' and a small note 'network requests still get out'. The other two cages are amber and red with the stamp 'trusted code only', and a label says they share the page's origin. A gate in front of all three says 'choose' and a red 'throws' when none is picked.
10. “It's an impression, not an emulation. But it's good enough that real tools fall for it — and next chapter, a real dev server does.”
   The cages drop away. Three small tool badges, vitest, eslint and tsc, slide onto the capsule and each lights green [real tools fall for it]. At the right edge a box labelled 'the project's own dev server (esbuild-wasm, not Vite itself)' waits [next chapter].

## 4. A Dev Server With No Port

The big object is one file, /src/App.tsx (an example), drawn as a tall code card in the middle. It arrives raw, is pushed through two stations that change its lines, ships back, and then after a one-colour edit only its own lines are swapped inside a live preview that keeps its counter. The last frame: the green preview button with its counter unchanged beside the transformed card.

0. “The preview iframe just asked for a component file. Raw source — types, markup in the middle of the code, bare imports. No browser can run it as it stands.”
   A request token 'GET /src/App.tsx' arrives from the iframe on the left and opens into a code card with four raw lines. Three bits glow and are tagged as the voice names them: [types] on useState<number>, [markup in the middle of the code] on the button tag, [bare imports] on 'react'. A red 'no browser can run this' sits on top.
1. “So before the file leaves the server, the dev server runs it through two stations: esbuild, then a wrapper for hot reload.”
   The card slides along a short track with two station gates on it, numbered 1 and 2, 'esbuild' and 'hot-reload wrapper' [two stations], all still on the main-thread side [before the file leaves the server].
2. “Station one: esbuild, compiled to run inside the tab itself, strips the types and turns the markup into plain function calls.”
   The card enters station 1. The type tag <number> fades out of the useState line [strips the types] and the button markup melts into a plain function call [turns the markup into plain function calls]. A caption at the gate: 'esbuild compiled to run in the tab'.
3. “Station two wires the file for hot reload: a hook at the top, and a registration for every component it finds inside.”
   At station 2 two lines are added to the card in green: at the top, import.meta.hot = window.__vite_hot_context__('/src/App.tsx') [a hook at the top], and at the bottom $RefreshReg$(App, '/src/App.tsx App') [a registration for every component]. A caption: 'finds top-level functions with uppercase names'.
4. “Bare imports are left alone. If the page has no import map, the server adds one that sends React to esm.sh, a public CDN.”
   The import 'react' on the card stays exactly as it is [Bare imports are left alone]. Above the card an import map note appears in the page, and a line runs from 'react' through it up to a cloud labelled esm.sh [sends React to esm.sh, a public CDN], with a crossed-out arrow to a path on the dev server.
5. “Stylesheets get their own trick. Imported from code, a stylesheet is served as a little script that injects itself into the page and exports its own text.”
   A second, smaller card for style.css (an example) slides next to the first and folds into a short script [served as a little script] with two lines lit: style.textContent = css; and export default css; [injects itself into the page and exports its own text].
6. “The transformed file ships back through the worker, and the page runs. That was a request. Now for the loop.”
   The finished card rides the green token back through the gate and into the iframe [ships back through the worker]. The iframe shows a button with count 3 (an example value) in blue. A tick appears: 'that was one request'. Then a loop arrow starts to glow [Now for the loop].
7. “Edit the file. One color, blue to green, saved in the editor.”
   An editor strip appears under the iframe with the line style={{ color: 'blue' }}. [One color, blue to green]: the word blue is replaced by green and a save mark flashes.
8. “The save is just a write into the virtual filesystem — and the watcher bell from chapter two rings.”
   A call chip writeFileSync('/src/App.tsx') drops into a memory tree like chapter 2's [a write into the virtual filesystem]; the App tile flashes and the bell beside src/ rings [the watcher bell from chapter two rings].
9. “The server posts an update message across to the iframe: this one path changed — swap it hot.”
   A small envelope flies from the server to the iframe, with the message written on it [posts an update message across to the iframe]: { type: 'update', path: '/src/App.tsx' }. The words [this one path changed] light on the path.
10. “Inside the iframe, the hot module hook re-imports just that file, and the refresh runtime repaints the component. The counter keeps its state. Nothing reloads.”
   Inside the iframe only the App.tsx card is pulled in again [re-imports just that file] and the button turns green [repaints the component], but its counter still reads 3 [keeps its state], with 'no reload' stamped over the loop arrow. A small table sits beside it: .jsx .tsx keep state; .js .ts reload that module; .css injects style; .json reloads the page.
11. “A dev server with no port, no process, and no disk — and the feedback loop is still instant.”
   Last frame: the green button with its counter kept, next to the finished card, under three crossed-out words: no port, no process, no disk, and the words [the feedback loop is still instant].

## 5. The Doorman

The big object is the doorman: the service worker drawn as a large gate in the middle of the tab, with the iframe on the left, the bridge on the right and a thick message pipe between gate and bridge. Request tokens go through it, are checked, stamped and relayed; then the gate is switched off, the pipe snaps, an alarm re-forms it, and a timeline along the bottom shows the heartbeat and the waits. The last frame: the four layers stacked with one token through the gate.

0. “Everything so far hangs on one question: how does an ordinary fetch, from an ordinary iframe, end up inside your own code? Meet the doorman.”
   The big gate fills the middle of the tab, with the iframe on its left and your code (the bridge) on its right. The question is written across the top [how does an ordinary fetch, from an ordinary iframe, end up inside your own code] and the gate is named [the doorman].
1. “A service worker sits between the tab and the world. Every request the page makes — every page, script, image, and call — falls through this one fetch listener.”
   A stream of tokens from the iframe falls onto one door slot on the gate, one after another: a page, a script, an image, a call [every page, script, image, and call]. The slot is labelled with the single listener.
2. “First check: does the path carry a virtual port? One regular expression decides, and the request is relayed inward, over the channel, to the bridge.”
   A token with /__virtual__/3000/… reaches the first check [does the path carry a virtual port?]; the regex bracket lights over it and a green check appears. The token is pushed into the pipe and slides to the bridge on the right [relayed inward].
3. “Package requests are trickier. By the time a module asks for its own dependency, the virtual prefix is gone — so the doorman reads the referrer to recover which server it belongs to.”
   A second token arrives with a bare path and no prefix [the virtual prefix is gone]. A tag attached to it, 'referrer', is read by the gate [reads the referrer]: it shows the page address with /__virtual__/3000/. The gate restores the prefix on the token and sends it on.
4. “A plain link click would walk straight out of the illusion. Navigations get bounced back with a redirect — same path, virtual prefix restored.”
   A link-click token tries to leave the tab; the gate turns it back with a loop arrow [bounced back with a redirect] and the path comes back with /__virtual__/3000 added [virtual prefix restored].
5. “Ordinary addresses go to the real network as they are — unless a preview page asked for them. Virtual addresses are answered by the worker.”
   Two more tokens with ordinary web addresses (an example) reach the gate and run straight through to a cloud on the far left labelled 'the real network' [go to the real network as they are]. Only the virtual token is pulled into the pipe [Virtual addresses are answered by the worker].
6. “On the way back in, every virtual response is stamped with the cross-origin isolation headers a static host can't set — and the header that blocks iframes is struck out entirely.”
   A response token coming back from the bridge gets two stamps at the gate [stamped with the cross-origin isolation headers]: Cross-Origin-Embedder-Policy: credentialless, and X-Frame-Options with a line struck through it [the header that blocks iframes is struck out entirely]. The ordinary-address token from the last line passes without any stamp.
7. “The stamps let the preview load inside a page that sets its own embedding rule, called COEP. They touch only virtual responses; the page's own headers come from its host.”
   The iframe window gets a frame around it: an outer page with a badge 'parent page sets COEP: credentialless'. The stamped response fits into it like a matching key [load inside a page that sets its own embedding rule]. Beside it a dashed outline 'cross-origin isolated?' has a cross: the stamps do not make the page isolated. A label: 'its host has to set that'. A small caption explains COEP.
8. “Then, the catch. A browser may stop an idle worker at any time. Its message port dies with it, and the next request stalls at a dead gate.”
   The gate turns grey and dark [A browser may stop an idle worker at any time] and the pipe from the gate to the bridge snaps in the middle [Its message port dies with it]. A new token from the iframe runs up to the dead gate and stops, trembling, with a label 'stalled'.
9. “The stalled fetch is the alarm clock. The worker wakes, broadcasts that it needs a new channel, and the bridge hands over a fresh port.”
   The stalled token rings an alarm clock on the gate [The stalled fetch is the alarm clock]. The gate lights again and shouts 'sw-needs-init' to the iframe's page [broadcasts that it needs a new channel]; the bridge sends back a fresh pipe end and the pipe is whole again [hands over a fresh port].
10. “To make that rare, the bridge pings the worker every twenty seconds — a heartbeat for a doorman who's paid to forget.”
   A timeline runs along the bottom. The bridge sends a small heartbeat tick down the pipe every 20 seconds: ticks at 0, 20, 40 [pings the worker every twenty seconds], each lighting the gate. The words [a heartbeat for a doorman who's paid to forget] appear over the line.
11. “The worker waits up to five seconds for a new channel, then gives up. A request sent with no reply times out after thirty seconds.”
   On the same timeline a stalled token appears at 0 s with a short bar growing out of it, stopping at 5 s labelled 'waits for a new channel' [waits up to five seconds], then a red stop marked 'no channel' [gives up]. A second token, sent on a live channel, grows a long bar to 30 s that turns red and reads 'timeout' [times out after thirty seconds].
12. “One request, four layers, zero servers. One tab. Almost Node.”
   The tab zooms out and turns into the four stacked bands from chapter 1, each with its one-word piece: maps, shims, no port, stamps. One green token runs through all four from the iframe and back. The words [One request, four layers, zero servers] sit beside it and [Almost Node] lands last.
