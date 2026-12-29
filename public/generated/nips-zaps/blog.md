# Zaps

A zap looks like a tap on a lightning bolt. Underneath, it is a small conversation between two networks: nostr, where notes and receipts live, and lightning, where the money moves. NIP-57 is the recipe that stitches them together, and the question worth carrying through it is this: when you zap someone, what proves the money moved, and who do you have to trust for that?

The answer is less comfortable than the bolt suggests, so it is worth walking the whole path once: from an address on a profile, to a signed request, to an invoice that remembers it, to a public receipt, and finally to the wallet that paid.

### 1. The address on your profile

Everything starts with a profile event and one field in it, lud16. It looks like an email address, but it is a recipe for a web address.

{% viz scene="books/nips-zaps/chapter-1" section="chapter-1" cue="0" from="0.000" to="103.975" title="The Address on Your Profile" %}
{% endviz %}

A client splits name@domain and asks `https://<domain>/.well-known/lnurlp/<name>` with a plain HTTP GET (the LUD-16 rule; the example in the spec is satoshi@bitcoin.org). The server's answer is the LUD-06 pay request: a callback address, and the minimum and maximum it will accept, in millisatoshis. For zaps the server adds two things, allowsNostr set to true and nostrPubkey, the BIP 340 key it will use to sign receipts. If they are missing the payment still works, but no receipt is ever created.

### 2. A payment request, signed

To get an invoice, the sender builds a kind 9734 event, the zap request. It is signed like any nostr note, but it is never sent to a relay.

{% viz scene="books/nips-zaps/chapter-2" section="chapter-2" cue="0" from="0.000" to="90.689" title="A Payment Request, Signed" %}
{% endviz %}

The tags that matter are relays (where the wallet should publish the receipt), amount (in millisats, as a string; recommended but optional), p (the recipient) and, when zapping a note, e. Instead of being published, the event is JSON encoded, then URI encoded, and sent as the nostr query parameter of a GET to the callback. The server must check the signature, that there is exactly one p tag, and that the amount tag equals the amount in the query. Encrypting zap requests to the recipient is listed as future work and was left out of this draft.

### 3. The invoice that remembers

The wallet server hashes the zap request with SHA-256 and builds a lightning invoice around the result.

{% viz scene="books/nips-zaps/chapter-3" section="chapter-3" cue="0" from="0.000" to="81.981" title="The Invoice That Remembers" %}
{% endviz %}

The digest goes into the BOLT 11 description hash field, so the invoice commits to that exact request text. Change one character and the hash no longer matches. That binds the recipient and the note to the payment. It does not bind the amount, which is its own field of the invoice; clients must check it against the amount tag. The server's invoice description is the zap request and nothing else.

### 4. The receipt

Once the invoice is paid, the wallet server, not the sender, publishes a kind 9735 zap receipt to the relays named in the request.

{% viz scene="books/nips-zaps/chapter-4" section="chapter-4" cue="0" from="0.000" to="104.997" title="The Receipt" %}
{% endviz %}

The receipt is signed with the nostrPubkey from step one and carries p for the recipient, an optional P for the sender, an optional e for the note, the bolt11 invoice, and a description tag holding the whole zap request. Clients check three things: the signer is the advertised key, the invoice amount equals the amount tag, and the embedded request hashes to the invoice's description hash. Even then, the NIP is blunt: the receipt is not a proof of payment, and all it proves is that some nostr user fetched an invoice. You are trusting the author of the receipt. Because the request is embedded, the receipt also makes the sender, recipient and note public.

### 5. Your wallet on a leash

The last piece is the wallet that pays. With Nostr Wallet Connect, NIP-47, it talks to the client over nostr itself.

{% viz scene="books/nips-zaps/chapter-5" section="chapter-5" cue="0" from="0.000" to="111.974" title="Your Wallet on a Leash" %}
{% endviz %}

A pairing string carries the wallet service's public key, a relay and a secret. The wallet announces its capabilities in a kind 13194 info event. The client sends a kind 23194 request, encrypted with NIP-44, and the wallet answers with a kind 23195 response. In a pay_invoice response, fees_paid is in millisats, so a value of 4 is four millisats. The NIP says keys can be revoked and can have budgets, and it expects custodians to offer it, so a service may still hold your balance.

### Where this comes from

This rests on NIP-57 (zaps) and NIP-47 (Nostr Wallet Connect), the LNURL specifications LUD-06 and LUD-16, BOLT 11 for the invoice format and NIP-01 for event ids and signatures, with FIPS 180-4 for SHA-256. The book leaves out zap splits, the zap tag on other events, anonymous zaps, relay failures and what a client should do with a receipt that fails a check. The example addresses, keys and amounts in the pictures are made up.

**Main sources:** [nostr-protocol/nips](https://github.com/nostr-protocol/nips/tree/8b67ed190132be48668d8d0e04384e25f842435c) · [lnurl/luds](https://github.com/lnurl/luds/tree/913c49e5b65081473eed7889eee5f806dd30f049) · [FIPS 180-4](https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.180-4.pdf#page=26) · [lightning/bolts](https://github.com/lightning/bolts/tree/191462825ae341f0a27098765c075f01ca9bc6c2) · [FIPS 180-4](https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.180-4.pdf#page=4)
