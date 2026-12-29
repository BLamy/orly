# Effect in Prod: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Large and calm: one big object per chapter fills most of the stage, with big type and few words. Light background, thick lines, soft teal as the main colour, red only for failure and danger, green only for success. Things move slowly and always something is moving during a line: a bar fills, a line draws, a dot travels. Nothing smaller than a short word or number in the main picture.

- **request**: a large teal rounded token labelled 'request' that we follow through every chapter (#198a8a)
- **fiber**: a rounded bar (a node when it is in a tree); it fills left to right as it runs (#198a8a)
- **detached fiber**: the same bar, outlined in red, with no line up to any parent (#d64545)
- **scope**: a big dashed rounded outline that other things sit inside; solid when it is closed (#7a8794)
- **failure / success**: a red dot for a failed attempt, a green dot for a success (#d64545 / #2f9e44)

## 1. The Fiber Tree

One big tree of fibers grows from the request at the top. It starts as a single node, sprouts children, gets a dashed scope outline that closes and sweeps its fibers away, then shows the one red detached node that no line reaches, and ends with the whole tree inside a scope and the detached fiber caught in a fiber set.

0. “Meet a request in production. It never runs alone — it spawns retries, timeouts, and background work. In Effect, every one of those runs on a fiber.”
   A large teal node labelled 'request' sits at the top centre. Three small nodes drop out of it on short lines: 'retry', 'timeout', 'background work'. As the voice says [every one of those runs on a fiber], each node turns into a rounded fiber bar and the word 'fiber' lights up on all four.
1. “Forking a child starts a new fiber. It's not an OS thread — it's a lightweight one the runtime schedules, so starting many is cheap.”
   From the request, a new bar [Forking] a child pops out with a pop: a child fiber appears. Then [many] tiny identical fiber dots fan out beneath it like a swarm and stay cheap-looking (no counter). A small crossed-out box labelled 'OS thread' sits to one side while a 'runtime schedules it' arrow points from the runtime to the swarm.
2. “Fork again and again. Each child remembers who forked it — the fibers form a tree, not a pile.”
   The swarm collapses back to a few nodes. [Fork again and again]: children sprout from children, and each time a thick line draws from the child up to the one that forked it. At [who forked it] each line gets a small 'forked by' tag. [A tree, not a pile]: a loose heap of unconnected dots at the side fades out as the tree stays.
3. “That shape is the whole trick. Structured concurrency means ownership: every fiber has a parent responsible for it, unless it is detached.”
   [Ownership]: every line in the tree thickens and a small badge 'owner' appears on each parent. [every fiber has a parent responsible for it]: a pulse travels up each line from child to parent in turn. The sentence 'structured concurrency' sits big above the tree.
4. “You can also tie a fiber to a scope. Fork it scoped, and its lifetime belongs to that scope — not to you.”
   A big dashed rounded outline labelled 'scope' draws around the lower two branches of the tree. [Fork it scoped]: one fiber slides inside the outline and its line up to the parent turns into a line to the scope's edge. [its lifetime belongs to that scope — not to you]: a small clock-badge 'lifetime' moves from the fiber onto the scope outline.
5. “When the scope closes, every fiber inside is interrupted. No orphan loops, no leaked pollers — cleanup is a property of the shape.”
   The scope outline [closes]: dashes turn solid and shrink a little. Every fiber inside flashes and dissolves one after another with a red 'interrupted' tag. [No orphan loops, no leaked pollers]: two small ghost icons labelled 'loop' and 'poller' try to remain, and fade with them. A single line [cleanup is a property of the shape] draws a bracket around the whole outline.
6. “There is an escape hatch: fork detached starts a fiber that no parent owns. It answers to nobody.”
   On the full tree again, one fiber at the right [fork detached]: its line up to the parent is cut with a snip and the node drifts out and turns red with a red outline, floating alone. [no parent owns]: an empty 'owner' badge with a question mark hovers over it. [answers to nobody]: a big red 'no owner' stamp lands on it.
7. “Watch the difference. The main fiber finishes, and its children are interrupted with it. The detached one keeps running — in production, this is how leaks are born.”
   Side by side, the same tree twice-sized: left half the tree, right half the red detached fiber. [The main fiber finishes]: the request node at the top turns grey with a check. [its children are interrupted with it]: its children dim one by one with red 'interrupted' tags. [The detached one keeps running]: the red fiber's bar keeps filling and looping, glowing. [this is how leaks are born]: a red drip falls from it onto a small 'leak' puddle.
8. “For dynamic work there is the fiber set: it manages many fibers together. Run a fiber into the set and it removes itself the moment it completes.”
   The tree clears. A large open tray labelled 'FiberSet' fills the stage. [Dynamic work]: fibers drop into the tray one after another. [Run a fiber into the set]: one more fiber slides in with an arrow. [it removes itself the moment it completes]: the oldest fiber's bar fills, gets a check, and it slides out of the tray on its own, leaving a gap.
9. “And the set itself is owned by a scope. Close it, and every fiber still running is interrupted — all of them, at once.”
   The dashed 'scope' outline draws around the whole FiberSet tray. [The set itself is owned by a scope]: a line from scope edge to the tray. [Close it]: the outline closes and turns solid, and [every fiber still running] flashes red 'interrupted' [all of them, at once] in a single sweep.
10. “So: fork children, let scopes own lifetimes, and treat detached fibers as a loaded gun. Next — what interruption actually feels like from inside a fiber.”
   The last frame: the whole tree sits inside one dashed scope outline, calm and teal. The red detached fiber floats outside; [loaded gun]: a small red gun-shaped warning label points at it. As the voice says [fork children] the tree pulses, [let scopes own lifetimes] the outline pulses, [treat detached fibers as a loaded gun] the red node pulses. Then a hint of what comes next: the tree's bars start to blink amber for [interruption].

## 2. Pulling the Plug Safely

One long segmented bar, a fiber running the request. It is raced against a second bar, then against a clock; an interrupt arrives but parks at an armoured segment, and the bar finishes its critical write, cleans up and stops. The last frame is the same bar with its armoured segment, a bracket 'cancel between steps' and a green cleanup lane.

0. “Here's our request again, and a production truth: the fastest way to be slow is to keep waiting on a loser. So Effect lets computations race.”
   The request token from last chapter slides onto the left of a wide stage, and becomes a long horizontal bar (a fiber) made of labelled steps: 'connect', 'query', 'decode', 'reply' (a sketch; step lengths are not measured). [keep waiting on a loser]: a slow second bar crawls below it with a small snail-like 'loser' tag. [lets computations race]: a finish line draws at the right.
1. “Race runs both fibers at once. The primary reads from the main database, the replica from a copy — the first to succeed wins.”
   Two bars start together. [Race runs both fibers at once]: both begin filling together. Top bar labelled 'primary: main database', bottom bar 'replica: a copy'. [the first to succeed wins]: a green flag marks the end of the bar that finishes successfully first.
2. “The replica wins. The loser isn't abandoned, it's interrupted: its remaining work dissolves, its resources are released, and only then does the race return.”
   The replica bar reaches the end first and gets a green check and a [wins] banner. The primary bar stops mid-segment, [interrupted], red, and its unfinished part dissolves into dots that drift away. A small connection icon flies back into a pool labelled 'connection released' as [its resources are released].
3. “Same machinery, different trigger: a timeout. Give the call two seconds — behind the scenes, that is a race against a sleeping clock.”
   The primary-and-replica pair slides away; one payment bar remains large. A clock dial on top right fills with a sweep. [Give the call two seconds]: label '2 seconds' on the clock. [a race against a sleeping clock]: the clock becomes a second bar labelled 'sleep 2 seconds' running beside the call, both racing to the end.
4. “Time's up. The clock wins, the interrupt fires, and the failure channel reports a timeout error — a typed value you can handle, not an exception from nowhere.”
   The sleep bar reaches the end first: [Time's up] the clock rings. [the interrupt fires]: a red signal flies from the clock to the call bar. [the failure channel reports a timeout error]: a box drops out below the bar labelled 'TimeoutError' in the failure lane. [a typed value you can handle]: a small type tag 'E | TimeoutError' next to it, [not an exception from nowhere]: a crossed-out lightning bolt.
5. “But look closer at what we almost interrupted — the fiber is mid payment write. Kill it halfway, and you corrupt real money.”
   Camera pushes in on the call bar: its steps are 'open connection', 'write payment', 'commit', 'reply' (a sketch). The head of the bar sits inside 'write payment' as [mid payment write]. The red interrupt signal is about to hit it. [corrupt real money]: the half-written payment cracks, with a red label.
6. “So this section is marked uninterruptible. The interrupt doesn't vanish — it parks at the boundary and waits for the critical section to finish.”
   The 'write payment' segment gets amber armour: a thick border and a shield. [uninterruptible]: label 'uninterruptible' on it. The red interrupt signal reaches the edge and [parks] there, pulsing, waiting at the boundary; a small label 'waiting' hangs on it. [doesn't vanish].
7. “The write commits. The armor ends, the parked interrupt proceeds, and the fiber begins its shutdown.”
   The write segment fills to the end and a green [commits] check lands. [The armor ends]: the shield dissolves. [the parked interrupt proceeds]: the red signal moves forward into the bar. [begins its shutdown]: the remaining bar steps turn grey one by one.
8. “On interrupt, cleanup runs: release the connection, roll back what should not survive. Interruption is a negotiated stop, not a bullet.”
   Below the bar a green dashed lane opens labelled 'onInterrupt' with two boxes that fill in turn: [release the connection], [roll back what should not survive]. The connection icon returns to the pool. [negotiated stop, not a bullet]: two words appear: 'negotiated stop' with a green check, and a red bullet icon crossed out.
9. “Need armor with a window? The uninterruptible mask restores interruptibility exactly where you choose — long waits stay cancellable inside a protected region.”
   The armoured segment is shown with a window cut into its middle: a gap in the shield labelled 'cancellable'. [The uninterruptible mask]: a small dial labelled 'mask' sits at the left of the armour. [restores interruptibility exactly where you choose]: a green bracket marks the window. [long waits stay cancellable]: a 'long wait' bar sits in the window and a faint interrupt tries it and passes in.
10. “That is the contract: cancellation happens between steps, critical sections finish, registered cleanup runs. So cancel aggressively — and retry only what is safe to repeat.”
   The last frame: the full bar with the armoured 'write payment' segment, a bracket under it 'cancel between steps', a green cleanup lane below, and the red interrupt signal gone. [cancel aggressively]: the bar glows teal. [retry only what is safe to repeat]: a small amber 'retry?' tag appears at the right end with a question mark, and a green check labelled 'safe to repeat' and a red cross labelled 'a charge' beside it.

## 3. Failure With a Plan

One large time axis. It begins as a single request's retries with growing gaps (the staircase), then 24 rows of clients appear on it with a load histogram under them (the waves), jitter shifts the dots and widens the waves, and it ends with the budget wall and our request's three attempts in the first rows.

0. “Our request just failed. In production, failure is weather, not news — the dependency is briefly sick, the network blinked. The question is when to try again.”
   A wide time axis draws left to right. At its left the request token is a red dot with a red 'failed' tag at time 0. [Failure is weather]: a small rain cloud icon drifts over it. [the dependency is briefly sick, the network blinked]: two small tags 'dependency sick', 'network blinked'. [when to try again]: a big question 'when?' appears further along the axis.
1. “Effect answers with a schedule: a policy that is stepped after each failure, and either stops — or says how long to wait before the next attempt.”
   At the failed dot a gear-like box labelled 'schedule' appears. [stepped after each failure]: each time a red failure dot lands on it, the box turns one notch. [either stops]: a red stop sign branch. [or says how long to wait]: a green branch showing a gap bar that grows on the axis to the next dot. Text: 'step(error) → wait | stop'.
2. “Retry with an exponential schedule, and the waits form a staircase: one hundred milliseconds, then two hundred, then four hundred — doubling every attempt.”
   Attempts appear on the axis as red dots and between them rise bars like a staircase. [one hundred milliseconds]: the first gap bar, labelled '100 ms', low. [then two hundred]: next bar twice as tall, '200 ms'. [then four hundred]: next twice again, '400 ms'. [doubling]: the next two bars '800 ms', '1600 ms' grow in. The formula 'delay = 100 ms × 2^(n−1)' sits at the top; 'exponential' as its name.
3. “The point of backing off is mercy: each failure buys the struggling service more room to recover.”
   A small box on the right labelled 'struggling service' sits on top of the stair. As each bar rises, a green strip inside the box labelled 'room to recover' fills a bit more. [buys the struggling service more room]: the gaps glow in turn; the lower bars are thin, the later bars large.
4. “But exponential backoff has a famous trap. You don't run one client — you run twenty-four, and they all failed at the same moment.”
   The staircase folds down to a thin strip at the bottom. [you run twenty-four]: 24 rows draw one after another down the stage, each with a red failure dot at time 0, all in a column. [they all failed at the same moment]: the column of 24 red dots lines up with a vertical line at time 0 labelled 'same moment'. A tag says 'an example: 24 clients'.
5. “Same schedule, same delays, same clocks. Every retry lands together, in waves — those load spikes are your retries. You have built a battering ram.”
   On all 24 rows, the same staircase dots appear at the same times: [same delays] 100 ms, 300 ms, 700 ms, 1500 ms. They stack in vertical columns. Under the rows a histogram called 'load on the service' grows tall at those columns: [lands together, in waves]; each of the first spikes reaches 24. [load spikes are your retries]: the tall bars flash red. [battering ram]: a big ram icon hits the service box on the right.
6. “One combinator helps. Jittered scales every delay by a random factor between point eight and one point two.”
   A chip labelled 'Schedule.jittered' lands on the schedule box. [scales every delay by a random factor]: on the 100 ms bar a band appears from 80 ms to 120 ms with the sums '100 × 0.8 = 80' and '100 × 1.2 = 120'. A dice icon rolls.
7. “The waves widen as the delays grow, so later retries spread out. The first retries still arrive close together.”
   The 24 rows' dots slide to their jittered times: in the first column the dots only wiggle within a narrow 40 ms band and the histogram bar stays tall ('first retries: 80–120 ms'). [The waves widen as the delays grow]: each later column spreads wider, with the 4th retry band marked '1,200–1,800 ms' ( 1,500 × 0.8 = 1,200 and 1,500 × 1.2 = 1,800 ), and the histogram bars there drop and flatten into low bars. [later retries spread out].
8. “Retries also need a budget. Cap the policy at five retries, six attempts in all, and when the budget is spent, the real error finally surfaces to be handled.”
   The 24 rows fall away and one row remains, large. Six dots sit on it at 0, 100, 300, 700, 1500 and 3100 ms, numbered 1 to 6 with a bracket: first dot 'first attempt', the other five 'retries 1–5'. [Cap the policy]: 'times: 5' chip. After the sixth dot a red wall draws: [the real error finally surfaces]: a red box 'real error' pops out of the wall into the failure lane.
9. “Here's our request under the full policy: fail, wait, fail, wait a little longer — and on the third attempt, it lands.”
   On the same row we follow our request token. [fail]: dot 1 at 0 ms turns red. [wait]: a 100 ms gap bar. [fail]: dot 2 at 100 ms red. [wait a little longer]: a 200 ms gap bar, longer. [the third attempt, it lands]: dot 3 at 300 ms turns green with a check and the later dots fade out.
10. “Retry only what is safe to repeat. A timeout doesn't mean the charge failed, so a retry needs an idempotent call: one that runs its side effect once, however often it is sent.”
   The row stays with its three dots (red, red, green). Below it two panels. Left, [timeout doesn't mean the charge failed]: a 'charge $' box goes to the service, reaches it (green check inside the service) and the reply comes back late with a red 'timed out' tag. Right, [a retry needs an idempotent call]: the same 'charge' sent twice by a retry; with a label 'idempotent: runs once' the second send lands on the same single charge, and without it a second charge appears in red. The top of the stage: 'idempotent = safe to send twice'.

## 4. The Request Leaves a Trace

A trace waterfall: one big chart of horizontal bars, one row per span, growing and nesting as the request runs. It starts empty, gets the handler, nested calls and retries, then a bar on a second process is parented under it by a header, then the finished bars drop into a batch that ships out.

0. “Last chapter, our request failed twice and recovered — silently. In production, invisible work is future downtime. You need to see inside the request.”
   From the retry row of last chapter, the three attempts (red, red, green) rise up and turn into the first rows of a big empty waterfall chart with a time axis. [failed twice and recovered — silently]: a mute speaker icon over the green dot. [invisible work is future downtime]: a dark 'invisible' veil over the chart. [see inside the request]: the veil lifts like a lens.
1. “Wrap an effect in a span, and it gets a name, a start, and an end. The moment the request enters, a bar opens on the trace.”
   The waterfall is empty with a wide time axis. [Wrap an effect in a span]: a bracket draws around the request token. [a name, a start, and an end]: a first bar 'handle request' opens at the left edge with a tag 'start' and grows to the right, closing with a tag 'end'. The name sits on the bar.
2. “Calls nest, and so do spans. The repository lookup opens a child under the handler — the waterfall writes itself while the request runs.”
   Under the 'handle request' bar, indented one step, a second bar opens: 'UserRepository.findById' begins and ends inside the parent's span; a thin line links it up to its parent. [the waterfall writes itself]: a third bar 'charge customer' opens below. The chart steps down like a waterfall.
3. “And there are last chapter's retries: sibling spans under the billing call. Two ended in failure — a span records exactly how it ended, not just how long it took.”
   Under 'charge customer' three sibling bars open one after another: 'billing attempt 1' (ends red), 'billing attempt 2' (ends red), 'billing attempt 3' (ends green). [sibling spans]: a bracket joins them to 'charge customer'. [two ended in failure]: each red bar gets a red 'failed' tag and the green one gets 'ok'. [not just how long it took]: a duration width and an outcome tag side by side.
4. “Attach evidence as you go: annotate the current span, and the user id rides along with the trace.”
   A pin-like tag flies onto the 'handle request' bar: [annotate the current span] a label 'userId = 123' slides in and sticks to the bar. [rides along with the trace]: a thin line from the tag trails with the whole chart.
5. “Then the request leaves the process — a real network call to the billing service. Most tracing stories end at this boundary. This one does not.”
   The camera pans right. A vertical line draws on the right of the chart labelled 'process boundary', splitting 'our service' (left) from 'billing service' (right, a second box). On the green 'billing attempt 3' bar, a request packet leaves [a real network call] and crosses the line. [Most tracing stories end at this boundary]: the chart's lines stop dead at the border with an 'end of the story' tag. [This one does not]: the bar line crosses on.
6. “The current span is encoded into a trace parent header that rides the request: sixteen bytes of trace id, eight bytes of span id, one sampling flag.”
   The packet grows a header strip: 'traceparent: 00-<trace id>-<span id>-01'. [sixteen bytes of trace id]: a 16-block row labelled '16 bytes · trace id'. [eight bytes of span id]: an 8-block row '8 bytes · span id'. [one sampling flag]: one block '1 flag (sampled)'. The hex values are shortened examples.
7. “The billing service decodes it and parents its own span under ours. Two processes, one waterfall — you can follow the request across the wire.”
   The packet arrives in the billing service. [decodes it]: the header strip opens into its three parts. [parents its own span under ours]: a new bar 'POST /charges' opens in the billing box, and a line draws from it to the 'billing attempt 3' bar. The two boxes merge into one chart: [two processes, one waterfall].
8. “Finished spans do not vanish. They queue in a batch inside the tracer, waiting with their timings and their verdicts.”
   All the finished bars shrink and drop into a large open box on the right labelled 'batch' inside the tracer. [They queue]: bars stack in it one by one, each with its outcome tag still on it. [with their timings and their verdicts]: a zoom on one bar shows 'start/end' and 'ok / failed'.
9. “Every five seconds, or every thousand spans, the batch ships to your collector over the open telemetry protocol.”
   Two timers above the batch: a clock dial 'every 5 seconds' and a counter 'or 1,000 spans'. [every five seconds, or every thousand spans]: whichever fills first lights up (the clock sweeps and fires). The batch lifts and flies along an arrow to a box on the right labelled 'collector' over a label 'OTLP: open telemetry protocol'.
10. “If the collector stays down, the exporter retries a few times. Then it drops the batch and stops sending for a minute.”
   The collector box turns grey with a red cross. The batch tries to enter: [retries a few times]: three small arrow attempts bounce off in turn, each with a wait gap of the same length (a retry mark '1', '2', '3'). [drops the batch]: the batch box tips over and its bars fall away out of the stage. [stops sending for a minute]: a clock '60 seconds' with the exporter greyed out; a label 'the spans are gone'.
11. “Fibers, safe cancellation, retries with jitter — and now a trace of everything. One piece left: wiring it all into a service you can actually run.”
   The last frame: the finished waterfall, with its three billing attempts and the 'POST /charges' bar in the billing service, in one chart. Four small tags fly in: 'fibers', 'safe cancellation', 'retries with jitter', 'trace'. [One piece left]: a dashed empty box at the right edge labelled 'a service you can run' pulses.

## 5. The Service, Assembled

One big assembly diagram: the user repository as a large box that is built up piece by piece, starting as a dashed plan with a hole, plugged with a database client, sealed, built once, then run and finally dismantled in reverse order.

0. “Everything so far was one request's story. A service is that story told again and again — and every telling needs the same wiring: a database, a repository, a tracer.”
   The waterfall from last chapter shrinks into a small card at the top left labelled 'one request'. [A service is that story told] a million times: the card copies itself again and again down the left edge in a stack. In the middle, three empty dashed boxes appear labelled 'database', 'repository', 'tracer' joined by a line: [the same wiring].
1. “In Effect, a dependency is a service: a typed key plus an interface. Here's a user repository — one method, find by id.”
   The repository box becomes large in the centre: a solid box 'UserRepository' with a small key icon on its edge. [a typed key plus an interface]: it splits into two halves: 'key' and 'interface'. [find by id]: one method row 'findById(id)' is written inside the interface half.
2. “A layer is the recipe for building it: what it produces, what it needs, and how construction can fail. Dashed means not built yet — a plan, not a thing.”
   A dashed recipe card overlays the box: 'Layer'. It has three slots written out: an output arrow 'makes: UserRepository', an input slot 'needs: …', a failure slot 'can fail: …'. [Dashed means not built yet]: the card's border dashes and the words 'a plan, not a thing' appear.
3. “This recipe has a hole in it: the repository needs a database client. The requirement is part of the type — you can't pretend it away.”
   In the 'needs' slot a hole appears: [the repository needs a database client]: the slot fills with a puzzle-shaped gap labelled 'SqlClient'. [part of the type]: the type 'Layer<UserRepository, E, SqlClient>' is written at the bottom with the SqlClient part highlighted. [can't pretend it away]: a try-to-remove gesture bounces back.
4. “The client has its own recipe, built from configuration — the connection string comes in as config, not as a hardcoded secret.”
   A second dashed recipe card slides in at the left labelled 'SqlClient layer'. [built from configuration]: a small card 'Config' feeds it with the key 'DATABASE_URL'. [hardcoded secret]: the value shows as '••••••' with a 'redacted' tag, and a crossed-out password string.
5. “Compose them: provide plugs the client's recipe into the repository's hole and seals it. From outside, only the repository is visible.”
   The client card slides into the hole of the repository card and clicks: [plugs the client's recipe into the repository's hole] and the hole closes. [seals it]: an outline closes round both. The client card fades into the inside and only 'UserRepository' stays visible on the outside, with type 'Layer<UserRepository, E>'.
6. “Now build it — once. A managed runtime takes the composed layer and constructs every service, dependencies first.”
   A big 'ManagedRuntime' tray opens under the sealed card. [Now build it]: the card is dropped in and its dashes turn solid, building from the inside out: first the client, [dependencies first], then the repository. A 'built' badge lands.
7. “And here's the quiet superpower: layers are memoized. If two parts of your app both need the client, they get the same single instance — not two connection pools.”
   Two other app parts appear on the right: 'orders' and 'billing', each with a line reaching for the client. [both need the client]: both lines go to the same single client box with one connection pool icon. [the same single instance]: a '1' badge on it. [not two connection pools]: a faded second pool on the right is crossed out. [layers are memoized]: a memo-note label.
8. “From then on, requests just run. The wiring is settled — every request from every chapter flows through the same built services.”
   Requests stream in from the left, the small request cards from the first line, all passing through the same built boxes. [every request from every chapter]: tiny tags 'fiber', 'timeout', 'retry', 'span' ride on the cards. [flows through the same built services]: the boxes stay still while the cards travel. A tag 'owned by the runtime' on the boxes.
9. “When the service shuts down, dispose releases everything in reverse order — the repository lets go before the client closes its connections.”
   A 'dispose' button is pressed. [releases everything in reverse order]: numbers appear in the order of building: '1 client', '2 repository'; then the release arrows run backwards: the repository box closes first, [lets go], and then the client closes its connections. Labels 'release 1: repository', 'release 2: client'.
10. “Step back and look at what you assembled across this whole book.”
   The stage zooms out: the five chapter pictures appear as five small tiles on one shelf: a tree, a segmented bar, a staircase of delays, a waterfall, and the built service box. [Step back and look]: a camera pull-back.
11. “Fork the work and own every fiber. Cancel between the steps. Retry with jitter and a budget. Trace every hop. Build the wiring once. That is Effect in production.”
   The five tiles light one at a time as the voice says [Fork the work and own every fiber] (the tree, all its forked fibers inside the scope outline), [Cancel between the steps] (the bar), [Retry with jitter and a budget] (the staircase), [Trace every hop] (the waterfall), [Build the wiring once] (the box). Then they merge into the one built service box in teal.
