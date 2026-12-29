# An App on Every Kind

Nostr has one kind of object: a signed event with seven fields. What changes from one app to another is a single number inside it, the kind. A kind is a promise about how to read the tags and the content, and anyone can propose a new one.

The identity, the signature and the transport of an event are set by NIP-01 for every client. Only the kind is left open to new agreements. That makes a new kind of software cheap to start, though not free.

### The kind number is a schema

Every event has the same seven fields: id, pubkey, created_at, kind, tags, content and sig. The kind is an integer between 0 and 65535, and it tells a client how to read the rest.

{% viz scene="books/nips-an-app-on-every-kind/chapter-1" section="chapter-1" cue="0" from="0.000" to="96.250" title="The Kind Number Is a Schema" %}
{% endviz %}

Kind 1 is a short text note. Kind 0 is a profile, and its content has to be a JSON object with a name, about and picture. Kind 7 is a reaction, whose content is conventionally +, - or an emoji. Kind 30023 is long-form text in Markdown. So the kind alone is not enough: the content has to fit it. NIP-01 also groups kinds by range. Regular kinds (1000 to 9999, plus 1, 2 and 4 to 44) are expected to be stored by relays. Replaceable kinds (10000 to 19999, plus 0 and 3) keep only the latest event per pubkey and kind. Ephemeral kinds (20000 to 29999) are not expected to be stored. Addressable kinds (30000 to 39999) are identified by kind, pubkey and d tag. These are conventions, and relays may differ. The public registry of kinds lists 299 of them.

### Who opens this?

A friend sends a link to a kind 30023 article, and your app only knows how to show short notes. A closed app would fail here. In Nostr, the client can ask the network who handles that kind.

{% viz scene="books/nips-an-app-on-every-kind/chapter-2" section="chapter-2" cue="0" from="0.000" to="94.536" title="Who Opens This?" %}
{% endviz %}

NIP-89 defines two kinds for this. A recommendation, kind 31989, has a d tag holding the kind it is about, and one or more a tags that point to handlers, each with a relay hint and a platform such as web or ios. A handler information event, kind 31990, is published by the app itself. It has k tags for the kinds it supports, and web or ios tags with URL templates that contain the word bech32. The client must replace bech32 with the NIP-19 entity from the link, which gives a deep link to that exact event. The chain runs one way: the recommendation points at the handler, and the handler does not point back. A client may ask for recommendations from you and the people you follow.

### Your relay, your database

A reading app has settings, and this app has no backend. They can be stored as an event, and a different event can prove who you are to a web server.

{% viz scene="books/nips-an-app-on-every-kind/chapter-3" section="chapter-3" cue="0" from="0.000" to="94.912" title="Your Relay, Your Database" %}
{% endviz %}

NIP-78 gives kind 30078, an addressable event whose d tag holds some reference to the app name and context. If two apps choose the same d tag, they overwrite each other. NIP-98 defines kind 27235, an ephemeral event with a u tag (the absolute URL) and a method tag. It is base64 encoded into the header Authorization: Nostr. The server must check that the kind is 27235, that created_at is within a reasonable window (60 seconds is suggested), that u matches the request URL exactly, and that method matches. If a check fails, it should answer 401. NIP-98 is meant for HTTP services built for Nostr that deal with Nostr accounts, so an ordinary web service would have to add these checks.

### New colonies

Once a kind is an agreement, whole categories of software can be built on events: a code forge, a calendar, and live streaming.

{% viz scene="books/nips-an-app-on-every-kind/chapter-4" section="chapter-4" cue="0" from="0.000" to="99.218" title="New Colonies" %}
{% endviz %}

NIP-34 covers git. A repository announcement is kind 30617 and repository state is 30618. Patches are 1617, pull requests 1618, pull request updates 1619 and issues 1621. Status kinds are 1630 (open), 1631 (applied, merged or resolved), 1632 (closed) and 1633 (draft). NIP-52 covers calendars: kind 31923 for time-based events, 31922 for all-day events, and 31925 for an RSVP whose status is accepted, declined or tentative. NIP-53 defines kind 30311 for a live stream and kind 1311 for each live chat message. A reaction must carry an e tag with the id of the event it reacts to. A follow list is a list of profiles, so a follow still targets a person.

### An app on every kind

The whole series comes back to the one event: its id proves what was said, its signature proves who said it, relays carry it, and its kind says how to read it.

{% viz scene="books/nips-an-app-on-every-kind/chapter-5" section="chapter-5" cue="0" from="0.000" to="92.132" title="An App on Every Kind" %}
{% endviz %}

NIP-01 is still marked draft, and the repository says it aims never to hurt backwards compatibility, so nothing is promised forever. A new kind is cheap, not free: the criteria for acceptance say a NIP should be fully implemented in at least two clients and one relay. On the day a new kind exists, its events can be signed, reacted to and zapped. A client learns to open it once an app publishes a handler. The NIPs repository is kept by an owner who can revoke membership and rewrite history, so the namespace is open to proposals rather than owned by no one. Relays are run by operators, who can refuse events with replies such as blocked or restricted, but a user can choose which relays to use.

### Where this comes from

This article rests on the NIPs repository (NIP-01, NIP-23, NIP-25, NIP-34, NIP-52, NIP-53, NIP-57, NIP-78, NIP-89 and NIP-98) and on the registry of kinds, in the versions the research read for this book. It leaves out how relays store and filter events, how zaps are paid, and encryption. Several of these NIPs are still drafts.

**Main sources:** [nostr-protocol/nips](https://github.com/nostr-protocol/nips/tree/d3918715dcf5419cb8f17d93d580754112f6119c) · [nostr-protocol/registry-of-kinds](https://github.com/nostr-protocol/registry-of-kinds/tree/c3fb60fe13e9015f118f1f8df20c527cc51f9075)
