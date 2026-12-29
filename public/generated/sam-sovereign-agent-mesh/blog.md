# Sovereign Agent Mesh

In [google/sam](https://github.com/google/sam), a node can open a connection without proof, but it gets no relay route and no tool call that way. It first earns an identity, proves that identity at the router, discovers a service through an interest-scoped catalog, and only then makes the MCP call. This book follows that path at source revision `0fb93d87b89881977cc77589b35c98444b6b5270`.

### Chapter 1 · The Identity Earns a Route

The node begins locally. `GetOrGenerateKey` loads or creates its libp2p Ed25519 key, then `Enroll` packages the JWT, peer ID, public key, requested role, and labels into an `EnrollRequest`. The request is a protobuf message, not an informal hello.

{% viz scene="books/sam-sovereign-agent-mesh/chapter-1" section="chapter-1" cue="0" from="0.000" to="69.862" title="The identity earns a route" %}
{% endviz %}

On the other side, `HandleRegister` verifies the JWT, decodes the peer identity, validates labels, resolves roles, and mints a Biscuit token. The response returns the control plane's public key and router addresses alongside the signed identity. The node saves both the identity and the mesh configuration before it connects onward.

### Chapter 2 · The Gate Before the Road

The enrollment token is not a free pass. The node opens `AuthProtocolID`, sends an `AuthFrame` containing its Biscuit, and waits for the router's `AuthResponse`. `HandleAuthHandshake` checks the token against trusted control-plane keys before adding the peer to `authenticatedPeers`.

{% viz scene="books/sam-sovereign-agent-mesh/chapter-2" section="chapter-2" cue="0" from="0.000" to="61.091" title="The gate before the road" %}
{% endviz %}

The proof is mutual: the router sends its own Biscuit back, and the node verifies the other side too. Only after that handshake can the relay ACL allow a reservation. A bare connection needs no Biscuit, but relay use and every mesh call do. A direct private address may fail; address preparation then builds a `/p2p-circuit` path through the router without changing the request itself.

### Chapter 3 · Interest Finds the Tool

Discovery is deliberately narrower than the mesh. A `ServiceAnnounce` carries a service type, service name, keys, labels, load, and latency, but it is a signed routing hint rather than authorization. The node expresses interest in the `review_pr` tool, and the discovery layer keeps the provider table focused on that interest.

{% viz scene="books/sam-sovereign-agent-mesh/chapter-3" section="chapter-3" cue="0" from="0.000" to="60.451" title="Interest finds the tool" %}
{% endviz %}

The fast path uses gossip: `Discovery.Ensure` finds providers and `gossipToolRows` produces the `mcp://code-reviewer/review_pr` address. If the fast path has no answer, the node falls back to `DiscoverRemoteServices`, `fanOutFetch`, and `fetchRemoteToolCatalogue`. That fallback asks every candidate provider, eight at a time with five seconds each, and lists the tools of every MCP service it finds. Either way, discovery finds a candidate; the later Biscuit checks still decide whether the call is allowed.

### Chapter 4 · One Call, Many Proofs

The sidecar gives callers a narrow front door. `CallRemoteToolParams` names the peer, tool, arguments, and required labels. `SplitToolName` separates the service from the tool, and `ConnectMCPSession` opens the MCP protocol stream, sends an `AuthFrame`, reads the `AuthResponse`, and checks labels before exposing a session.

{% viz scene="books/sam-sovereign-agent-mesh/chapter-4" section="chapter-4" cue="0" from="0.000" to="66.672" title="One call, many proofs" %}
{% endviz %}

At the node gate, `WithBiscuitAuth` reconstructs request context and verifies the token before `HandleMCPStream` forwards the registered service traffic. The final `session.CallTool` produces the structured result. For an outbound web request, the sidecar rewrites the destination as a peer service path and carries the mesh proof as `X-Sam-Biscuit` while stripping the local gate header.

### Sources

- [google/sam](https://github.com/google/sam)
- `internal/node/enroll.go`
- `internal/controlplane/server.go`
- `internal/router/router.go`
- `internal/node/discovery/discovery.go`
- `internal/node/mcp.go`
- `internal/node/mcp_handlers.go`
- `internal/node/sidecar.go`
