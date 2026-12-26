# Long Form

A long article is not a file you upload to a server. On nostr, the whole thing is one signed event: a small piece of JSON that any relay can store and any client can read. This book follows that one idea through an article, its edits, the files and photos it uses, and the sentences readers pull out of it.

The question to carry is this: if everything is just a signed event, what happens to the links and the copies when something changes? The answer turns out to depend on which kind of name you use.

### The article is an event

A finished article has a headline, a summary, a few topics and a body. NIP-23 gives long-form articles their own event kind, 30023, and says where each piece goes.

{% viz scene="books/nips-long-form/chapter-1" section="chapter-1" cue="0" from="0.000" to="108.370" title="The Article Is an Event" %}
{% endviz %}

The headline goes in a `title` tag, the summary in `summary`, each topic in a `t` tag, and the markdown body in the `content` string. Two more optional tags are standard: `image`, a link to a picture shown with the title, and `published_at`, the Unix time of the first publication. The `created_at` field is different: it holds the date of the last update, so it moves with every edit. NIP-23 sets two firm rules for clients that create articles: do not hard-break paragraphs at some column such as 80, and do not support HTML inside the markdown. The event is not a copy of the article. A client can rebuild the page from the tags and the content string.

### Edits that replace

Kind 30023 sits in the addressable range, from 30000 up to but not including 40000. That changes what the article is called: not its hash, but its coordinate.

{% viz scene="books/nips-long-form/chapter-2" section="chapter-2" cue="0" from="0.000" to="85.839" title="Edits That Replace" %}
{% endviz %}

The coordinate is the kind, the author's public key and a `d` tag label, joined with colons. NIP-19 packs it into an `naddr` code, which can also carry relay hints. For an addressable event a relay must store the latest version, and older versions may be discarded. NIP-01 also admits that relay implementations may differ. So an address link followed to a relay with the latest version lands on the corrected text, but a relay may hold an older copy or nothing. A link made from an event id, the form `nevent` carries, names one exact version for good, but a relay may have dropped that version. One is a living pointer, the other a snapshot.

### A file's name is its hash

A file cannot sit inside a text event, so NIP-94 describes it with a kind 1063 event. The most important field is the `x` tag: the SHA-256 hash of the file.

{% viz scene="books/nips-long-form/chapter-3" section="chapter-3" cue="0" from="0.000" to="85.440" title="A File's Name Is Its Hash" %}
{% endviz %}

SHA-256 produces a 256-bit result, so the `x` tag names exactly one file whatever server holds it. The event also lists the media type in `m`, the size in bytes in `size` and the pixel size in `dim`, but the hash is the identity. The `fallback` tag lists other places to get the same file. A client downloads from any of them, hashes the bytes and compares. If a host swaps the file, the hash changes in about half of its bits. In our example, 134 of 256 bits differ, close to the 128 you would expect from a coin flip, and the compare fails. This is the avalanche effect: a good hash flips each output bit with 50% probability.

### Inline and on-screen

A short note can carry an image by putting its link in the text. NIP-92 adds a tag called `imeta`, short for inline metadata, that matches the link and describes it.

{% viz scene="books/nips-long-form/chapter-4" section="chapter-4" cue="0" from="0.000" to="83.643" title="Inline and On-Screen" %}
{% endviz %}

Each `imeta` tag must have a `url` and at least one other field, and may use any field from NIP-94: `m`, `dim`, `x`, `alt` for accessibility, and `blurhash`, a tiny placeholder shown while the file loads. There should be only one `imeta` tag per URL. Clients may swap the link for a rich preview. NIP-71 uses several `imeta` tags to describe video variants, such as 1920x1080 at a bitrate of 3,000,000 bits per second and 1280x720 at 2,000,000. It also lets a separate audio track carry the sound, so that clients can switch resolution without interrupting audio.

### Highlights

A reader selects one sentence in the article. NIP-84 turns that into an event of kind 9802 whose content is the highlighted text, exactly as written.

{% viz scene="books/nips-long-form/chapter-5" section="chapter-5" cue="0" from="0.000" to="79.204" title="Highlights" %}
{% endviz %}

The event should tag the source of the highlight. For an article, that is an `a` tag holding the article's address, so the highlight follows the article through edits. Clients may also add a `context` tag with the surrounding text, and `p` tags that credit the authors. None of these three is guaranteed, so a highlight can lack them. Because a highlight is an ordinary event, others can reply to it and react to it. Only the article is addressable. The file events and highlights are regular events, and inline media is a tag within an event.

### Where this comes from

This rests on the nostr protocol documents: NIP-01 for events, tags and kinds, NIP-19 for `naddr` and `nevent` codes, NIP-23 for long-form articles, NIP-94 for file metadata, NIP-92 for inline media tags, NIP-71 for video, and NIP-84 for highlights. The hash facts come from NIST's FIPS 180-4, the Secure Hash Standard, and the avalanche example from Wikipedia's article on the avalanche effect. The names, keys, hashes and the 134-of-256 figure in the pictures are made-up examples. The book leaves out how relays decide when two events have the same timestamp, what happens to a highlight if its source is deleted, and how a client picks among video variants beyond connection speed.

**Main sources:** [nostr-protocol/nips](https://github.com/nostr-protocol/nips/tree/d3918715dcf5419cb8f17d93d580754112f6119c) · [FIPS 180-4](https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.180-4.pdf) · [Avalanche effect](https://en.wikipedia.org/wiki/Avalanche_effect)
