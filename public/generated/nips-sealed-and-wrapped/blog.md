# Sealed and Wrapped

Nostr, a protocol where people publish signed notes through relay servers, once had a private message format that locked the words and left everything around them open. This article follows the replacement: NIP-44 for encryption, NIP-59 for wrapping, and NIP-17 for the message format on top.

The idea to keep is simple. Encrypting a letter is the easy part. What gives you away is the envelope: who wrote it, who it is for, when it was sent, and how long it is. The design hides as much of that as it can, one layer at a time, and the spec is honest about what is left.

### 1. The postcard problem

The old format, kind 4 from NIP-04, encrypts the message text with AES-256-CBC. Anyone who reads a relay still sees the rest of the event.

{% viz scene="books/nips-sealed-and-wrapped/chapter-1" section="chapter-1" cue="0" from="0.000" to="93.795" title="The Postcard Problem" %}
{% endviz %}

NIP-04 puts the encrypted text in the `content` field as `<encrypted_text>?iv=<initialization_vector>`, and uses only the x coordinate of the shared point as its secret, which it does not hash. The rest of the event is ordinary Nostr: the author's public key, a `created_at` timestamp, and a tag that names the receiver. NIP-04 warns that it leaks metadata in the events, and its header says it is deprecated in favor of NIP-17. Gathering enough of these envelopes is enough to draw who talks to whom, and when, without breaking any cipher.

### 2. One shared secret

Alice and Bob first need a secret key that only they know, without sending it anywhere. They get it from the same curve their identities already live on.

{% viz scene="books/nips-sealed-and-wrapped/chapter-2" section="chapter-2" cue="0" from="0.000" to="93.546" title="One Shared Secret" %}
{% endviz %}

Keys in Nostr live on the curve secp256k1, `y² = x³ + 7`, counted modulo the prime `p = 2²⁵⁶ − 2³² − 977`. Each side multiplies the other's public point by their own secret number, and both reach the same point. NIP-44 takes that point's 32-byte x coordinate, unhashed, and runs it through HKDF-extract with SHA-256, using the salt `nip44-v2`. The result is the conversation key, and it is the same whichever side computes it. The weak spot is time: NIP-44 version 2 has no post-quantum security, so recorded traffic could be decrypted by a powerful quantum computer later. For high-risk situations the spec advises specialized end-to-end encrypted messengers, with Nostr used only to exchange contacts.

### 3. Keys for one message

Each message gets its own random number, and from it its own set of keys, so no two messages are encrypted the same way.

{% viz scene="books/nips-sealed-and-wrapped/chapter-3" section="chapter-3" cue="0" from="0.000" to="107.024" title="Keys for One Message" %}
{% endviz %}

For every message the sender draws a fresh 32-byte nonce, then runs HKDF-expand with SHA-256 on the conversation key with the nonce as `info`, asking for 76 bytes. Those are cut into a 32-byte ChaCha20 key, a 12-byte ChaCha20 nonce and a 32-byte HMAC key. The padded message is encrypted with ChaCha20, and an HMAC-SHA256 tag is computed over the nonce and the ciphertext together. The payload is the version byte 2, the nonce, the ciphertext and the tag, base64 encoded: at least 99 bytes, or 132 characters. A fresh nonce does not limit a leak. The nonce travels in the payload, so whoever holds the conversation key can rebuild every message key. NIP-44 lists no forward secrecy and no post-compromise security, so a leaked conversation key opens old and future messages alike. Asking relays to delete old messages helps only partly.

### 4. The padding staircase

A cipher keeps the length of what it hides, so NIP-44 pads every message up to a fixed set of sizes.

{% viz scene="books/nips-sealed-and-wrapped/chapter-4" section="chapter-4" cue="0" from="0.000" to="103.767" title="The Padding Staircase" %}
{% endviz %}

The function is `calc_padded_len`. A message of up to 32 bytes pads to 32. Above that, the chunk is 32 bytes while the next power of two is 256 or less, so sizes run 32, 64, 96 and on to 256. Beyond 256 the chunk is the next power of two divided by eight: 64 bytes up to 512, then 128, and so on. A two-byte length prefix is added before padding. In the book's example of 24 message lengths between 3 and 500 bytes, 11 padded sizes appear, so each size hides several messages. The spec says padding only partially obscures length: a novel still looks bigger than a yes.

### 5. Seal it, wrap it

The last layers hide who sent the message and when. The message itself is an unsigned event, wrapped twice.

{% viz scene="books/nips-sealed-and-wrapped/chapter-5" section="chapter-5" cue="0" from="0.000" to="117.933" title="Seal It, Wrap It" %}
{% endviz %}

NIP-17 sends a `kind 14` chat message as an unsigned rumor, so if it leaks it cannot be tied to its author. The rumor is encrypted with the sender and receiver's conversation key into a `kind 13` seal, which is signed by the author and has no tags. The seal is then encrypted with a key made from a brand-new one-time keypair and placed in a `kind 1059` gift wrap, signed by that one-time key. Clients are asked to randomize `created_at` up to two days into the past on both the seal and the wrap; the true time stays in the rumor. The wrap has a `p` tag for the recipient because relays need it to route the event. Senders must publish to the relays in the recipient's `kind 10050` list, which the spec says should stay small, one to three relays. Relays are asked to serve wraps only to the tagged recipient, but they still see that tag and the IP address of whoever connects. Each participant gets a separate wrap, which is why NIP-17 says chats of more than 10 people need a different scheme. Forward secrecy is optional: users can opt in to disappearing messages.

### Where this comes from

This rests on the Nostr specifications NIP-01, NIP-04, NIP-17, NIP-44 and NIP-59, plus BIP-340 for the curve and its notation, RFC 5869 for HKDF and RFC 8439 for ChaCha20. NIP-44 version 2 was audited by Cure53 in December 2023. The book does not walk through the elliptic curve arithmetic itself, so the curve in the animation is a smooth sketch of something that really lives over a prime field. It also leaves out the inside of ChaCha20, NIP-59's spam protection, deletion and edits, and the published test vectors. The keys, bits, timestamps and message lengths in the pictures are examples made for the book, not measurements.

**Main sources:** [nostr-protocol/nips](https://github.com/nostr-protocol/nips/tree/8b67ed190132be48668d8d0e04384e25f842435c) · [bitcoin/bips](https://github.com/bitcoin/bips/tree/79c931ea252c154f3afee2e2ca2c174f329e97cc) · [RFC 5869](https://www.rfc-editor.org/rfc/rfc5869.txt) · [RFC 8439](https://www.rfc-editor.org/rfc/rfc8439.txt)
