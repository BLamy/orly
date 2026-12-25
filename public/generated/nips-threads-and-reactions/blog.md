# Threads and Reactions

Nostr has no reply button, no thread table and no conversation object. The base protocol knows one kind of thing, the signed event, and a conversation is built from events that carry tags pointing at other events. This book follows that idea from a single reply to likes, mentions, comments and lists.

The one question to carry through it: if nobody stores a thread, how does a pile of separate notes become one? The short answer is that each note says where it belongs, and a client reads those claims and draws the shape.

### A reply is a note with an e tag

Alice posts a note with nothing in its tags. Bob's answer starts as an ordinary note too, and only becomes a reply when the right tags go into it.

{% viz scene="books/nips-threads-and-reactions/chapter-1" section="chapter-1" cue="0" from="0.000" to="117.993" title="The Reply" %}
{% endviz %}

Under NIP-10, a reply carries an `e` tag, whose entries are an event id, an optional relay hint, an optional marker, and an optional author key. The marker is `root` or `reply`. A direct reply to the root has a single `e` tag marked `root`. Only a reply further down, like Carol's answer to Bob, adds a second `e` tag marked `reply`. The author of the note you reply to is added as a `p` tag, which notifies them, and a reply also copies the `p` tags of the note it answers. The older scheme gave tag position the meaning (first is the root, last is the reply) and NIP-10 now calls it deprecated because it is ambiguous.

### Putting the thread back together

Ten notes arrive from three relays in the wrong order. A client has to place them using only what each note says about itself.

{% viz scene="books/nips-threads-and-reactions/chapter-2" section="chapter-2" cue="0" from="0.000" to="93.608" title="Assembling the Thread" %}
{% endviz %}

Nothing sorts the notes for you. A client places a note once the event it names has arrived, so a reply can wait for its parent, as the 9:26 note does until the 9:20 note lands. A relay hint is only a hint: NIP-10 says an event may not resolve at the hinted relay, and the client may have to look for it elsewhere. NIP-10 is also marked as a draft and optional, so this tree is what you get from a client that reads the markers. A client that ignores them can fall back on position or timestamps and loses who answered whom.

### Likes, boosts and quotes

A like is not a counter on a note. It is its own small signed event pointing at the note.

{% viz scene="books/nips-threads-and-reactions/chapter-3" section="chapter-3" cue="0" from="0.000" to="116.544" title="Small Signals" %}
{% endviz %}

NIP-25 reactions are kind 7. The `content` holds the value: `+` for a like, `-` for a dislike, or an emoji. An `e` tag naming the reacted note must always be present, and a `k` tag with the kind of that note may be included. No reaction event carries a count. A client can tally what it sees, or ask a relay that supports the `COUNT` request from NIP-45, and some relays cache or precompute those counts. NIP-18 reposts are kind 6 with the original event stringified into the `content`. Kind 16 does the same for other kinds and adds a `k` tag. A quote is a note that cites its target with a `q` tag, which keeps it out of the target's replies.

### Mentions and comments

A mention lives in the text of the note. A comment on something that is not a note has its own kind and its own two sets of pointers.

{% viz scene="books/nips-threads-and-reactions/chapter-4" section="chapter-4" cue="0" from="0.000" to="114.794" title="Mentions and Comments" %}
{% endviz %}

NIP-27 puts a mention in the `content` as a `nostr:` address, which a reader client decodes, looks up and shows as a name. Whether the person is notified depends on whether the note also has a `p` tag. NIP-22 comments are kind 1111. Uppercase tags (`A`, `E` or `I`, plus `K` and `P`) point at the root scope, and lowercase tags (`a`, `e` or `i`, plus `k` and `p`) point at the parent. A reply to a comment keeps the uppercase tags and changes the lowercase ones. A comment names only these two levels, so the comments in between are in other events. NIP-10 says kind 1 replies must not be used to reply to other kinds. NIP-22 does not forbid commenting on a kind 1 note.

### Lists

Follows, mutes, pins and bookmarks are lists, and a list is an event as well.

{% viz scene="books/nips-threads-and-reactions/chapter-5" section="chapter-5" cue="0" from="0.000" to="114.287" title="The Lists You Keep" %}
{% endviz %}

NIP-51 standard lists have reserved kinds: 3 for follows, 10000 for mutes, 10001 for pins, 10002 for relays and 10003 for bookmarks. They are replaceable. Under NIP-01 a relay must keep the latest one and may discard older versions. Public items go in the `tags`. Private items are a JSON array shaped like tags, encrypted with NIP-44 using a key computed from the author's own public and private key, and put in `content`. A relay can index the tags but cannot read the encrypted part. New items should be appended to the end of the list, but you always publish the whole list again, so a stale copy overwrites newer entries. Sets, in the 30000 range, are addressed by kind, key and a `d` tag, and a person can have many.

### Where this comes from

This rests on the Nostr protocol's NIPs: NIP-01 (events, tags, replaceable events), NIP-10 (text note threads), NIP-18 (reposts and quotes), NIP-22 (comments), NIP-25 (reactions), NIP-27 (text note references), NIP-45 (event counts) and NIP-51 (lists). Several of these are drafts and optional, so clients differ in what they support. The book leaves out much: how relays and clients decide which events to fetch, how reports and moderation work, zaps, and how a client handles cycles or conflicting markers.

**Main sources:** [nostr-protocol/nips](https://github.com/nostr-protocol/nips/tree/d3918715dcf5419cb8f17d93d580754112f6119c)
