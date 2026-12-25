# Proof of Work

A nostr relay will take a note from anyone. That is the point, and it is also the problem: if posting is free, spam is free too. NIP-13 answers with a number you can check in an instant but can only reach by doing work.

The idea is old. Adam Back proposed Hashcash in 1997 to limit email spam, and nostr borrows the move. Make the sender find an id that starts with a long run of zero bits. Nobody can shortcut that. Anyone can check it.

### The weight of an id

Every nostr note has an id: the SHA-256 hash of the serialized event, written as 64 hex characters, which is 256 bits. A good hash behaves like a fair coin flipped 256 times, so you cannot pick the bits you get.

{% viz scene="books/nips-proof-of-work/chapter-1" section="chapter-1" cue="0" from="0.000" to="97.909" title="The Weight of an Id" %}
{% endviz %}

NIP-13 defines difficulty as the number of leading zero bits in that id. Count bits, not hex characters: `002f` is `0000 0000 0010 1111` in binary, so it has 10 leading zero bits, not two. The spec's own example, `000000000e9d97a1ab09fc381030b346cdd7a142ad57e6df0b46dc9bef6c7e2d`, has 36. Each extra zero bit doubles the expected work, so 36 bits is about 2^36, or roughly 69 billion tries. The spec calls the result a bearer proof that any relay or client can validate with a small amount of code.

### Mining a note

You cannot change a note's content to change its id, so mining adds a tag whose value you are free to change. The tag is `["nonce", "<counter>", "<target>"]`. You bump the counter, rehash, and look at the zeros until the id is long enough.

{% viz scene="books/nips-proof-of-work/chapter-2" section="chapter-2" cue="0" from="0.000" to="97.171" title="The Mining Montage" %}
{% endviz %}

The example run in the video used a target of 14 and found it at nonce 52,665, after records at 2 zeros (nonce 2), 5 (nonce 26), 11 (nonce 2,020), 12 (nonce 11,929) and 13 (nonce 19,450). The spec recommends updating `created_at` as you go. Checking costs one hash. The Hashcash page puts one such check at about two microseconds on a 1 GHz machine, so 52,665 hashes would take about a tenth of a second there, while a 36-bit id would take about 38 hours.

### The committed target

A spammer who only aims for a small number of bits will still sometimes get lucky. Out of 120 notes mined to a target of 6, three reached 13 bits, which is 128 times the work they paid for.

{% viz scene="books/nips-proof-of-work/chapter-3" section="chapter-3" cue="0" from="0.000" to="97.921" title="The Committed Target" %}
{% endviz %}

That is why the third slot of the nonce tag should carry the target. The spec's example: if you require 40 bits to reply to your thread and see a committed target of 30, you can safely reject the note even though its id has 40. The spec says clients may reject a note that is missing a commitment. The 120 notes were generated for this book with made-up content; they are an example, not a survey.

### Hiring the work out

A phone on a battery should not grind through a million hashes. The id covers the author, time, kind, tags and content, but not the signature.

{% viz scene="books/nips-proof-of-work/chapter-4" section="chapter-4" cue="0" from="0.000" to="107.066" title="Work for Hire" %}
{% endviz %}

Because the id does not commit to a signature, NIP-13 notes that proof of work can be outsourced to providers, perhaps for a fee. The provider mines the nonce on an unsigned draft, and the phone signs the finished id. The provider never needs the key, so it cannot post as you. The spec does not say how providers should be paid or found.

### Pricing speech

The cost of a note is 2 to the power of its difficulty: 1,024 hashes at 10 bits, 65,536 at 16, and 1,048,576 at 20. One person posting one note pays that once. A farm posting 10,000 notes pays it 10,000 times, which at about a second each is roughly three hours.

{% viz scene="books/nips-proof-of-work/chapter-5" section="chapter-5" cue="0" from="0.000" to="108.339" title="Pricing Speech" %}
{% endviz %}

A relay can publish its price. NIP-11's limitation object includes `min_pow_difficulty`, and its sample document shows 30, meaning new events must carry at least that much proof of work. There is no account or moderator involved, only a count of zeros. The limit is that the cost falls on everyone. Fast hardware makes the same price cheaper for a determined farm, and a slow phone pays more, which is why a relay's chosen number is a trade-off, not a fix.

### Where this comes from

This article rests on NIP-13 (Proof of Work), NIP-01 (event ids and signatures) and NIP-11 (relay information, `min_pow_difficulty`) from the nostr-protocol/nips repository, plus the Wikipedia pages on Hashcash, the random oracle model and the geometric distribution. The timing figure comes from the Hashcash page. The mining run and the 120-note experiment were computed for the book. The book leaves out how relays decide what number to set, how other defences work alongside proof of work, and whether real spammers can be priced out at any particular difficulty.

**Main sources:** [nostr-protocol/nips](https://github.com/nostr-protocol/nips/tree/d3918715dcf5419cb8f17d93d580754112f6119c) · [Random oracle](https://en.wikipedia.org/wiki/Random_oracle) · [Implementation](https://en.wikipedia.org/wiki/Hashcash) · [Memorylessness](https://en.wikipedia.org/wiki/Geometric_distribution)
