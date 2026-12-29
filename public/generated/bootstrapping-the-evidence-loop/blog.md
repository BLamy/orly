# Bootstrapping the Evidence Loop

### 1. Initialize the Witness

The first test is not the beginning of a durable quality system. The beginning is a stable place for evidence to accumulate. Create one Replay QA project for one target, and keep its identifier in `.replay/config.json`. That file is deliberately small: it is a bookmark into Replay QA's catalog, not a local copy of the catalog and never a home for credentials.

{% viz scene="books/bootstrapping-the-evidence-loop/chapter-1" section="chapter-1" cue="0" from="0.000" to="100.928" title="Initialize the Witness" %}
{% endviz %}

Project creation needs a stable target address. Unless it is switched off, an initial exploration starts, guided by any instructions or design document, while duplicate-target rejection prevents the same application from accidentally splitting into parallel evidence histories. Existing journeys can then be queued against the active project.

The application's state has a separate authority. In the Slack clone, messages and task transitions live in Durable Streams. Replay QA records what happened in the browser; stream offsets and a reproducible digest explain how the backend reached its state. A ticket should cite both witnesses when its claim crosses both layers.

### 2. Two Roads Into One Project

A hosted recording browser cannot ordinarily reach a private laptop application. Reverse-proxy onboarding creates that entrance. The developer runs the project-specific `replayqa proxy` command beside the app; the command supervises an allowlisted local proxy on port 8888 and a managed `frpc` client.

The active deployment provisions this path in AWS and Kubernetes. The gateway creates a session-scoped `frps` pod, a private ClusterIP name for tunnel data and health, and a per-session network-load-balancer service for the public control connection. The test container uses the ClusterIP data host; the client uses the load-balancer hostname. These are deliberately different addresses, so browser traffic and control traffic can be reasoned about separately.

{% viz scene="books/bootstrapping-the-evidence-loop/chapter-2" section="chapter-2" cue="0" from="0.000" to="144.153" title="Two Roads Into One Project" %}
{% endviz %}

The load-balancer hostname is not instantly usable. Kubernetes can publish the hostname before public domain-name lookup returns an address. Replay QA stores the hostname, polls for DNS resolution, and withholds the client configuration until it resolves. That pause matters because handing an early negative answer to the Go resolver inside `frpc` can pin the failure across retries. A DNS wait is therefore retained as the same provisioning attempt rather than mistaken for a dead tunnel.

The client application is a second readiness gate. If the app has not started on the developer’s machine, the managed command can keep the tunnel provisioned and wait for the local target to become reachable. Ready is a conjunction: `frpc` is connected, and the proxy reports a healthy local data path. Only then does the orchestrator dispatch a recording browser.

If `frpc` disconnects in the middle of a run, the health gate reports the proxy offline and the run suspends at a safe boundary. The lifecycle history records the disconnect. Keep the proxy open until Replay QA finishes, because closing it disconnects the test browser from the app. After any sign-in, restart the copied proxy command. A host that truly never serves is different: after the serving or public-control timeout, the gateway reaps it and a later poll can reprovision cleanly.

The Model Context Protocol server is a second road. It lets an agent list projects, journeys, test runs, and explorations, but its requests never traverse the `frpc` tunnel. The two roads meet only at the Replay QA project identifier: one carries browser traffic; the other controls and inspects the evidence catalog. Reverse-proxy projects are initialized through onboarding or the service interface, not through the public project-creation tool.

### 3. The Catalog Remembers

Exploration is reconnaissance. It browses beyond the paths the team already knows, records what it encountered, and proposes useful regression journeys. That origin recording is valuable, but it is not certification. It explains why a test exists; it does not prove that a saved contract ran repeatably.

{% viz scene="books/bootstrapping-the-evidence-loop/chapter-3" section="chapter-3" cue="0" from="0.000" to="108.878" title="The Catalog Remembers" %}
{% endviz %}

Useful findings become persistent journeys. Each saved shape is retained as a journey version, and creating or updating a journey schedules a recorded test run for that exact version, if the project is active. The result is an honest pair of artifacts: an exploration recording for provenance and a journey-run recording for execution evidence.

Later explorations widen the map and refresh journeys as the product changes. However one starts, it adds coverage and never replaces the journeys that are already there.

### 4. The Critic Holds the Tape

At the end of each ticket, the builder makes one final run from the exact code it intends to submit. Browser behavior becomes a Replay recording from one Replay Chromium session. Backend behavior becomes an append-only stream range and a state digest. These artifacts travel with the claim.

This resembles the family of repeat-until-green workflows often called Ralph loops, with two additions: a witness and an independent judge. A separate progress critic, in a fresh session, reviews the reports after every third failed run of a task, so the critics get checked too. The critic receives the exact recording instead of redriving the app and hoping to recreate the same world. It predicts what should be visible at a moment, then interrogates the recording's console, network, interactions, and rendered state around that point.

{% viz scene="books/bootstrapping-the-evidence-loop/chapter-4" section="chapter-4" cue="0" from="0.000" to="112.368" title="The Critic Holds the Tape" %}
{% endviz %}

On the backend, the critic independently replays the cited Durable Streams range and recomputes the digest. Then it performs a sensitivity check by changing an input or sabotaging a disposable copy. If the detector cannot be made to fail, a green result is not strong evidence.

Refutations append to history. They do not erase the original run. The ticket reopens, the builder produces fresh evidence, and only a fresh critic can append `verified`. Determinism comes from the controlled setup—exact code head, seeded state, versioned journey, and reproducible stream replay—not from pretending every recording is inherently deterministic.

### 5. Every Epic Widens the Net

Ticket evidence should be narrow enough to explain one change. An epic gate has a different job: find failures created by the composition of many individually correct tickets. It begins with a fresh exploration against the exact epic head, promotes useful discoveries into journeys, and refreshes journeys whose behavior changed.

{% viz scene="books/bootstrapping-the-evidence-loop/chapter-5" section="chapter-5" cue="0" from="0.000" to="126.645" title="Every Epic Widens the Net" %}
{% endviz %}

Today, that full regression sweep must be explicit. The public Model Context Protocol surface has no run-all operation, and the ordinary queue is eligibility-based: it favors never-run journeys, repaired bugs, and infrastructure retries rather than forcing already-green journeys to execute again. The epic driver therefore lists every standing journey, retriggers each one at the epic head, and waits for every run to become terminal.

The gate closes only when every browser claim has a recording identifier, every state claim rebuilds from its cited stream offsets, and a fresh critic attacks the composed result. A refutation returns with a recording point, an event offset, and a failing journey. A verification leaves the next epic a larger catalog than the one this epic inherited.
