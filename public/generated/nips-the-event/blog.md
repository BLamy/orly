# The Event

Everything on nostr, a note, a profile, a reaction, is one small piece of text called an event. It has seven fields, and its identity is a fingerprint of its own contents. This is NIP-01, the base proposal of the nostr protocol, and the book is a walk through it.

The book follows one question: how can a piece of text prove what was said and who said it, with no account and no server in charge? It takes five steps: the event, the keys that sign it, the messages that carry it, the filter that finds it, and the rule that decides how long it lives.

### One JSON object

An event is plain JSON with seven fields: id, pubkey, created_at, kind, tags, content and sig. Tags are how events point at each other: an e tag refers to another event, a p tag refers to a user. The id is the one field that is never typed in; it is computed.

{% viz scene="books/nips-the-event/chapter-1" section="chapter-1" cue="0" from="0.000" to="111.261" title="One JSON Object" %}
{% endviz %}

The id is the SHA-256 hash of the event written out in a fixed form: a JSON array with a literal 0, then the pubkey, created_at, kind, tags and content, in that order, as UTF-8 with no extra whitespace. The id is 32 bytes, written as lowercase hex. Because a good hash flips each output bit with probability one half, changing a single character of the content changes about half of the 256 bits. The signature is a Schnorr signature over the secp256k1 curve, written as 64 bytes of hex, made over that id, and the pubkey is 32 bytes. The kind is an integer between 0 and 65535. The example values in the animation are made up.

### Keys and signatures

A nostr identity is a keypair, not an account. The secret key is a number picked at random; the public key is a point on the curve y² = x³ + 7, found by adding a fixed point G to itself d times. Going from d to P is quick. Going back is the hard direction.

{% viz scene="books/nips-the-event/chapter-2" section="chapter-2" cue="0" from="0.000" to="109.069" title="Keys and Signatures" %}
{% endviz %}

The curve is secp256k1, and the real arithmetic is done on integers modulo a prime just below 2^256, which is why the smooth curve in the animation is only a picture. In BIP-340 the secret key is 32 random bytes, the public key is the 32-byte x coordinate of the point, and a signature is 64 bytes: a pair r and s. Checking it means testing s·G = R + e·P, where e is a tagged hash of r, the pubkey and the message. One libsecp256k1 benchmark puts k·G at about 15 microseconds. No efficient way is known on ordinary computers to go from P back to d, but Shor's algorithm could do it on a large enough quantum computer. The bech32 forms nsec and npub are for people; events use hex.

### The wire protocol

A client and a relay talk over one websocket, and every message is a short JSON list. The client can publish an event, ask for events with a request, and close a request. The relay answers with events, an OK, a marker for the end of stored events, a close, or a notice.

{% viz scene="books/nips-the-event/chapter-3" section="chapter-3" cue="0" from="0.000" to="112.184" title="The Wire Protocol" %}
{% endviz %}

NIP-01 defines three client messages (EVENT, REQ, CLOSE) and five relay messages (EVENT, OK, EOSE, CLOSED, NOTICE). Other NIPs add more: NIP-42 defines AUTH and NIP-45 defines COUNT. The OK and CLOSED messages carry a reason that starts with a machine-readable prefix: duplicate, pow, blocked, rate-limited, invalid, restricted, mute, or error. A subscription id is any non-empty string up to 64 characters. After EOSE the relay keeps sending new matching events down the same websocket until the connection is closed.

### The filter

Each request carries a filter. Each condition in it is a gate, and an event has to pass all of them. Inside one condition, a list means any of these. A request can also carry several filters, and matching any one is enough.

{% viz scene="books/nips-the-event/chapter-4" section="chapter-4" cue="0" from="0.000" to="93.762" title="The Filter" %}
{% endviz %}

NIP-01's filter attributes are ids, authors, kinds, tags named by a single letter, since, until and limit. Newest events come first. The limit applies only to the initial batch of stored events; the relay keeps the subscription active for new ones. The filter is not the only query tool: NIP-50 adds an optional search field that describes a query in human-readable form.

### Kind ranges

The kind number also hints at how long relays keep an event. Regular events are kept. Replaceable events keep only the newest per author and kind. Ephemeral events are not expected to be stored. Addressable events keep the newest per author, kind and d tag.

{% viz scene="books/nips-the-event/chapter-5" section="chapter-5" cue="0" from="0.000" to="100.619" title="Kind Ranges" %}
{% endviz %}

The ranges are: regular 1000 to 9999 plus 4 to 44, 1 and 2; replaceable 10000 to 19999 plus 0 and 3; ephemeral 20000 to 29999; addressable 30000 to 39999. For replaceable and addressable events the latest must be stored and older versions may be discarded. If two replaceable events share a timestamp, the one with the lowest id in lexical order is kept. Kind 30023 is an addressable event for long-form articles in NIP-23. NIP-01 says these ranges are only conventions and relay implementations may differ.

### Where this comes from

This rests mainly on NIP-01, with NIP-19, NIP-23, NIP-42, NIP-45 and NIP-50 for the details around it, BIP-340 for the signatures, RFC 6234 for SHA-256, the Bitcoin Wiki page on secp256k1, Wikipedia on the avalanche effect and elliptic-curve cryptography, and a Delving Bitcoin benchmark post. The book leaves out most other NIPs, how clients pick relays, and the finer points of BIP-340 such as how the y coordinate is chosen. Relays still decide what they accept and keep; the signature only shows who signed.

**Main sources:** [nostr-protocol/nips](https://github.com/nostr-protocol/nips/tree/d3918715dcf5419cb8f17d93d580754112f6119c) · [RFC 6234](https://www.rfc-editor.org/rfc/rfc6234) · [Avalanche effect](https://en.wikipedia.org/wiki/Avalanche_effect) · [bitcoin/bips](https://github.com/bitcoin/bips/tree/79c931ea252c154f3afee2e2ca2c174f329e97cc) · [Secp256k1](https://en.bitcoin.it/wiki/Secp256k1) · [Elliptic-curve cryptography](https://en.wikipedia.org/wiki/Elliptic-curve_cryptography)
