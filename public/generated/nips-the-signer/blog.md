# The Signer

On Nostr your identity is a secret key. Every note you post is a small record that carries a signature made with that key. Whoever has the key can sign as you, and nobody can reset it. So the question this book asks is: how can an app get your signature without ever holding your secret key?

Three Nostr specifications answer it in different ways. Two of them, NIP-07 and NIP-46, keep the key away from the app. The third, NIP-49, locks the key with a password so it can be stored. The difference between the first two and the third is the main thing to remember.

### The key is the identity

A Nostr note has an id, a public key, a kind, some content and a signature. The id is the sha256 hash of the serialized note. The signature is made over that hash with your secret key, called the nsec. Leave the signature slot empty and the note is worth nothing.

{% viz scene="books/nips-the-signer/chapter-1" section="chapter-1" cue="0" from="0.000" to="69.191" title="The Secret That Cannot Move" %}
{% endviz %}

The signature is 64 bytes, written in lowercase hex. The public key is 32 bytes. Because the secret key is the identity, handing it to an app means the app can sign anything, at any time, and one leak copies you. The signer specifications NIP-07 and NIP-46 exist so the app can ask for signatures and never touch the key.

### An extension and a wall

The simplest signer is a browser extension. It puts an object called window.nostr on the page. The app asks it for your public key, builds a draft note, and asks it to sign.

{% viz scene="books/nips-the-signer/chapter-2" section="chapter-2" cue="0" from="0.000" to="85.317" title="The App Only Asks" %}
{% endviz %}

The app can compute the id itself, because the id is a plain hash. Only the signature needs the secret key. In the nos2x extension, the call is signEvent, and inside the extension finalizeEvent adds the id, pubkey and sig using the stored key. NIP-07 also lists optional calls for NIP-44 encryption and decryption. A page can call window.nostr whenever it likes, so nos2x keeps a saved yes or no for each site, optionally limited by kind, and asks you otherwise. In nos2x the operation is done before the question is asked, so a refusal hides the signature but the key has already signed.

### The same wall over the internet

NIP-46 moves the key to another device. You scan a bunker address that names the signer's public key and a relay. The app and the signer never talk directly. A relay passes notes between them.

{% viz scene="books/nips-the-signer/chapter-3" section="chapter-3" cue="0" from="0.000" to="102.572" title="Signing Across the Internet" %}
{% endviz %}

Each request is an event of kind 24133. Its content is a JSON-RPC-like message with a random id, encrypted with NIP-44. The signer's public key sits in a p tag in the clear, so the relay sees who talks to whom but not what is said. Up to three keypairs are involved: a throwaway client key, the signer's key, and the user key. The signer key may be the user key. If the signer needs a human, it answers with auth_url and the final answer arrives under the same request id. The signer controls which relays the connection uses and can switch them.

### Sealed for the road

Sometimes the key must be written down. NIP-49 encrypts it under a password. The password is normalized and run through scrypt, which is slow on purpose, to give a 32-byte key. That key seals your secret with XChaCha20-Poly1305.

{% viz scene="books/nips-the-signer/chapter-4" section="chapter-4" cue="0" from="0.000" to="96.711" title="Sealed for the Road" %}
{% endviz %}

The scrypt call is scrypt(password, salt, log_n, r=8, p=1). The spec's table says log_n 16 needs 64 MiB of memory and takes about 100 ms on a fast computer. The payload is 1 + 1 + 16 + 24 + 1 + 48 = 91 bytes: version 0x02, log_n, salt, nonce, security byte, and the ciphertext with its 16-byte tag. Bech32 turns it into a string that starts with ncryptsec. The spec's test vector uses the password nostr, which is public, so it protects nothing. A slow hash only makes each guess cost more, and a weak password still falls. The spec recommends against publishing encrypted keys, since cracking may get easier when an attacker has many of them.

### Two walls and a locked string

Put the designs side by side. An extension and a bunker are walls around the key. The question they answer is not can you sign, but will you sign this.

{% viz scene="books/nips-the-signer/chapter-5" section="chapter-5" cue="0" from="0.000" to="65.178" title="Three Doors, One Room" %}
{% endviz %}

In NIP-46 an app asks for permissions such as nip44_encrypt and sign_event with kind 4, and the signer can grant only part of that. NIP-07 defines just the two basic calls and the optional encryption ones, so judging each request is the signer's own choice there. NIP-49 is different: decrypting an ncryptsec returns the raw private key, so a password only locks the key at rest. Whoever knows the password can sign anything.

### Where this comes from

This rests on the Nostr specifications NIP-01 (events and signatures), NIP-07 (window.nostr), NIP-46 (remote signing) and NIP-49 (password-encrypted keys), on the source of the nos2x extension, and on RFC 7914 (scrypt) and RFC 8439 (ChaCha20-Poly1305). The book does not cover how Nostr keys are generated, how NIP-44 encryption works inside, other signer apps, or what happens if a signer device is lost. The notes, hex strings and scopes drawn in the animation are examples, except the ncryptsec string, which is the spec's own test vector.

**Main sources:** [nostr-protocol/nips](https://github.com/nostr-protocol/nips/tree/8b67ed190132be48668d8d0e04384e25f842435c) · [fiatjaf/nos2x](https://github.com/fiatjaf/nos2x/tree/014493f9602d0a3826ef3eab2bdd4901ee315cce) · [2.8 AEAD Construction](https://www.rfc-editor.org/rfc/rfc8439.txt) · [Abstract](https://www.rfc-editor.org/rfc/rfc7914.txt)
