## The article

The book has one: `{{DIR}}/article.md`, with the animations set into it. It stays, except for sentences that say what a changed
line used to say, and sentences that describe the old pictures ("the green arc on the left"). Give those as `postChanges`, each
with text that occurs exactly once in the file, or leave the field out when there are none:

    "postChanges": [ { "find": "the sentence as it stands in the file", "put": "the sentence as it should be" } ]
<!-- none -->
## The article

The book has none. Write one as `post`:

    "post": {
      "intro": "…",                                                        // two short paragraphs
      "sections": [ { "heading": "…", "before": "…", "after": "…" } ],     // one per chapter; its animation sits between
      "closing": "…"                                                       // what this rests on, and what the book leaves out
    }

Someone may read it instead of watching: it has to make sense by itself. Plain prose, 500 to 900 words in all. In `after`, add
what the voice had no time for: the real name of the function, the exact number, the case where it stops working, from the
sources. Say only what they say. Name the main sources in the closing. Markdown is fine; don't add links to pages you didn't
see in the brief.
