# The Relay

A nostr relay is a server that clients reach over a websocket. The book calls it a dumb pipe: events go in and come out, and the clever part happens in the client. So how does a client learn what a relay allows, prove who it is, ask for answers, ask it to forget, and pick the right relay at all?

The answers are small extensions, each its own proposal (a NIP). Each is optional, and a relay says which ones it supports.

### A relay describes itself

Before sending anything, a careful client asks the relay what it is. It does that over plain HTTP, on the same address as the websocket.

{% viz scene="books/nips-the-relay/chapter-1" section="chapter-1" cue="0" from="0.000" to="100.946" title="The Front Door" %}
{% endviz %}

NIP-11 says a relay that gets an HTTP request with `Accept: application/nostr+json` on its websocket address should return a JSON document. It has `name`, `description`, an administrator `pubkey`, `supported_nips`, and a `limitation` object (`max_subscriptions`, `max_limit`, `max_message_length`, `auth_required`, `payment_required`). The `pubkey` is a recommended address for encrypted direct messages; operators need not reply. Any field may be omitted, and nothing makes the relay tell the truth.

### Proving who you are

Some relays keep direct messages or paid content private, so they need to know who is on the other end of the connection.

{% viz scene="books/nips-the-relay/chapter-2" section="chapter-2" cue="0" from="0.000" to="103.921" title="Prove It Is You" %}
{% endviz %}

In NIP-42, a request the relay will not serve to an anonymous client comes back with the prefix `auth-required:`. The relay sends an `AUTH` challenge, valid for the connection. The client replies with an ephemeral event of kind 22242 carrying a `relay` tag and a `challenge` tag, signed with its key. The relay checks the kind, that `created_at` is close to now (for example within about ten minutes), and that both tags match. Relays must not broadcast these events. A proven key that is still not allowed gets `restricted:`.

### Asking for answers, not events

Sometimes a client wants a number or a ranked list, not every event that could produce it.

{% viz scene="books/nips-the-relay/chapter-3" section="chapter-3" cue="0" from="0.000" to="106.057" title="Ask Without Downloading" %}
{% endviz %}

NIP-45 adds the `COUNT` verb. It takes the same filters as a subscription and returns `{"count": n}`. A relay may use probabilistic counts and may add `"approximate": true`; the spec's example is `{"count": 93412452, "approximate": true}`. Relays may also return a HyperLogLog value: 256 one-byte registers as a 512-character hex string. A client merges values from different relays by keeping the highest value in each register. In the spec's example only two of three relays support it. NIP-50 adds a `search` field to filters. Results come best match first, not newest, and `limit` applies after scoring. Extensions like `language:en` or `include:spam` go inside the string; relays should ignore ones they do not support.

### Asking a relay to forget

Relays remember, which is sometimes the problem. There are two ways to ask them to stop, and both are requests.

{% viz scene="books/nips-the-relay/chapter-4" section="chapter-4" cue="0" from="0.000" to="112.856" title="Asking to Forget" %}
{% endviz %}

NIP-40 adds an `expiration` tag holding a unix timestamp. Relays should delete expired events and should not send them to clients even if still stored; they may delay deletion and keep them indefinitely. NIP-09 defines a deletion request: kind 5, with `e` or `a` tags naming the events, a `k` tag for each kind, and optional reason text in `content`. Relays should delete events with the same pubkey as the request. Clients must check that the keys match, because relays cannot in general do so. Relays should keep sharing the request indefinitely, as clients may already hold the event. The spec says it is impossible to delete events from all relays and clients.

### No center

Every earlier chapter assumed you already knew which relay to talk to. NIP-65 supplies the rule.

{% viz scene="books/nips-the-relay/chapter-5" section="chapter-5" cue="0" from="0.000" to="114.720" title="No Center" %}
{% endviz %}

A user publishes a kind 10002 event with `r` tags, each a relay URL with an optional `read` or `write` marker; no marker means both. To read someone's notes, clients should use that person's write relays. To find events that mention them, use their read relays. When publishing, send the note to your write relays and to the read relays of everyone you tag, and send your kind 10002 event to every relay the note went to. Lists should stay small, two to four relays per category. Some relays serve as well-known public indexers for these lists.

### Where this comes from

This rests on the nostr NIPs repository: NIP-01, NIP-09, NIP-11, NIP-40, NIP-42, NIP-45, NIP-50 and NIP-65. The names, counts and limits in the pictures are made up; only the field names, kinds and the 93412452 count come from the specs. The book leaves out signature checking, how a HyperLogLog value becomes a count (NIP-45 leaves that to implementations), and what a client does when a user's relay list is missing.

**Main sources:** [nostr-protocol/nips](https://github.com/nostr-protocol/nips/tree/d3918715dcf5419cb8f17d93d580754112f6119c)
