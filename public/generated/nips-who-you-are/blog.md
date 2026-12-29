# Who You Are

On nostr, a social network that no company owns, you are not an account in someone's database. You are a 32-byte public key. A name, a picture, a bio, a list of friends: each of these is a separate claim that the key has signed, and each one can be replaced.

This article follows one example key, 3bf0c63f…459d, through five of those layers: its profile, the way it is written for humans, a name at a domain, a follow list, and proofs posted on other sites. The names bob, david and erin are made up. The key and its npub are the example in the NIP-19 spec.

### The profile is just a signed message

The first layer is a profile. It is an ordinary event of kind 0, signed by the key, and its content field holds one string.

{% viz scene="books/nips-who-you-are/chapter-1" section="chapter-1" cue="0" from="0.000" to="93.522" title="The Profile Event" %}
{% endviz %}

NIP-01 says that string is a stringified JSON object with a name, an about line and a picture. NIP-24, which is still a draft, writes down extras that clients already used: display_name, website, banner (a wide picture of about 1024x768), bot and birthday. It marks displayName and username as deprecated. Kind 0 is replaceable: for each public key and kind, relays must store the latest event, and older ones may be discarded. If two have the same timestamp, the one with the lowest id is kept.

### The same key, written for people

Sixty-four hex characters are fine for machines and bad for a phone call. NIP-19 writes the same 256 bits in a friendlier alphabet.

{% viz scene="books/nips-who-you-are/chapter-2" section="chapter-2" cue="0" from="0.000" to="108.478" title="Dressed for Humans" %}
{% endviz %}

It uses bech32, defined in BIP-173: the bits are regrouped into 5-bit numbers, padded with zeros at the end, and each number is looked up in the 32-letter set qpzry9x8gf2tvdw0s3jn54khce6mua7l. The last six characters are a checksum that guarantees detection of any error affecting at most 4 characters. BIP-173 also warns that it is not always robust to the insertion or deletion of fewer than 5 consecutive characters, so it is a good typo check, not a perfect one. The example key becomes npub180cvv07tjdrrgpa0j7j7tmnyl2yr6yr7l8j4s3evf6u64th6gkwsyjh6w6. An nprofile adds typed boxes (TLV, with type and length each one byte), such as the key and a relay hint. npub strings must not appear in events or in NIP-05 responses, only hex.

### A name at a domain

NIP-05 gives a key a name like bob@bob.example without email servers.

{% viz scene="books/nips-who-you-are/chapter-3" section="chapter-3" cue="0" from="0.000" to="90.214" title="A Name You Can Say" %}
{% endviz %}

The client asks `https://<domain>/.well-known/nostr.json?name=<local-part>` and reads the names map, whose values are hex keys in lowercase. The local part may only use a-z0-9-_. characters. The endpoint must not return redirects, and fetchers must ignore any they get. A browser app also needs the file served with Access-Control-Allow-Origin: *. If the key matches the one that signed the profile, the name points at that key. NIP-05 calls this identification, not verification: it is not meant to show who a person is, except for people tied to a well-known domain. Clients must follow the key, not the address, because a domain can return another key later.

### Who you follow is public

Your follow list is one event of kind 3. It is public, and its nicknames are public too.

{% viz scene="books/nips-who-you-are/chapter-4" section="chapter-4" cue="0" from="0.000" to="88.919" title="Who You Listen To" %}
{% endviz %}

Each p tag is ["p", <32-bytes hex key>, <main relay URL>, <petname>]. The content is not used, so nothing in it is hidden. Every new list overwrites the old one, so it must contain every follow, and relays and clients should delete past lists. NIP-02 describes petnames as local names, and a path like ~/david/erin is resolved one component at a time through follow lists. Petnames may use only ASCII letters, numbers and underscores. A follow list can back up your graph to a new device if you believe a relay will store it long enough, and relays only have to keep the newest copy.

### Proofs on other platforms

Finally, NIP-39 lets a key point at accounts elsewhere and lets those accounts point back.

{% viz scene="books/nips-who-you-are/chapter-5" section="chapter-5" cue="0" from="0.000" to="89.561" title="Proofs, Not Passwords" %}
{% endviz %}

NIP-39 is a draft. Its i tags live in an event of kind 10011, as platform:identity plus a proof. For GitHub the proof is a Gist id, found at https://gist.github.com/<identity>/<proof>. The proof should say: Verifying that I control the following Nostr public key, followed by the npub. Because older proofs used other wording, clients should accept any proof by the identity that contains the npub. Discord messages can only be read by members of the server, so clients that cannot access it cannot verify that claim. If the private key leaks, whoever holds it can sign as you. NIP-EE requires a signing key that differs from the identity key and says that signing key should be rotated.

### Where this comes from

This rests on the nostr-protocol/nips specs NIP-01, NIP-02, NIP-05, NIP-19, NIP-24, NIP-39, NIP-51 and NIP-EE, and on BIP-173 for the bech32 encoding. Several of those NIPs are drafts. The book leaves out how signatures are computed, how relays are chosen, and any way of recovering a lost key.

**Main sources:** [nostr-protocol/nips](https://github.com/nostr-protocol/nips/tree/8b67ed190132be48668d8d0e04384e25f842435c) · [bitcoin/bips](https://github.com/bitcoin/bips/tree/79c931ea252c154f3afee2e2ca2c174f329e97cc)
