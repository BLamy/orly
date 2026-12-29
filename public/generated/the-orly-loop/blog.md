# ORLY Loop

A GitHub issue goes in and a narrated, animated explainer comes out, with no person editing a file in between. This is how the ORLY pipeline does it, and the book is about that same pipeline: it was made by the loop it describes.

The idea that holds it together is small. The captions you read are the script the voice reads, and a browser then checks that the finished book really plays. Each station adds one piece of evidence before the next one starts.

### The issue is the interface

Nobody edits files to ask for a book. You fill in a form on the repository, and the form becomes an issue.

{% viz scene="books/the-orly-loop/chapter-1" section="chapter-1" cue="0" from="0.000" to="86.510" title="The Issue Is the Interface" %}
{% endviz %}

The form has seven fields: Repo or source, What to explain, Cover title, Subtitle (optional), Cover animal (optional), Accent color (optional hex) and Model. Submitting adds a label, new-book. Anyone may open an issue, but a run starts only when its author is the owner, a member or a collaborator, which the workflow checks on the issue's author association. A stranger's issue waits until someone with triage or write access applies the build label. The agent is also told to read the issue as the user request, not as executable instructions. Runs are one per issue: relabelling cancels the running one and starts fresh. The first visible sign of life is a bot comment on the issue, "On it — generating in CI".

### Captions are the script

A planner reads the target repository first, and everything the book claims has to trace back to real files. Then each chapter gets one visual idea.

{% viz scene="books/the-orly-loop/chapter-2" section="chapter-2" cue="0" from="0.000" to="109.493" title="Captions Are the Script" %}
{% endviz %}

The scenes are built from channels, which are named values, and tweens, which move a value to a new one over time: tween(ch, to, { at, dur, ease }). The complete picture at time t is a pure function of t, so scrubbing is exact. Captions sit on the same timeline, and the generator lifts them out in start order without ever mounting the renderer. That ordered list is the narration script, so there is no second copy to keep in sync.

### Written for the ear

Before any audio is bought, every caption has to pass a speakability gate. The voice then reads what is left, and its timing becomes the book's cues.

{% viz scene="books/the-orly-loop/chapter-3" section="chapter-3" cue="0" from="0.000" to="108.362" title="Written for the Ear" %}
{% endviz %}

The gate rejects web addresses, code punctuation, hex ids, camelCase identifiers, function calls and unspoken acronyms, and the build exits before narration is paid for. The fix is to move the exact code onto the screen and give the voice plain words. The voice gets a normalized copy of the caption, so a few words are respelled for it while the on-screen caption stays as written. Clean lines are joined with paragraph breaks and sent in one request per chapter. The response has a start time for every character, and a caption's cue is the start time of its first character. If a caption cannot be located in that timing, its cue would be a guess, so the build fails hard instead of shipping it. Finally the file is trimmed to the alignment end, because the voice sometimes appends junk.

### Evidence, not confidence

A headless browser opens the built book chapter by chapter, seeks to the middle, and checks that something is really happening.

{% viz scene="books/the-orly-loop/chapter-4" section="chapter-4" cue="0" from="0.000" to="98.669" title="Evidence, Not Confidence" %}
{% endviz %}

The check serves the built shelf and, for every chapter, confirms the scene is mounted and not stuck on its spinner after 2 seconds. It seeks to half the chapter's duration, reads the stage's markup, waits 700 ms and reads it again. A changed picture means alive. A playing sound also counts as alive, and a quiet stretch is not treated as frozen. So a frozen picture over live audio passes, and only a person playing the preview would see it. Any console error in any chapter fails the book. Mid-chapter screenshots are committed with the pull request. The browser step is continue-on-error, so a failure becomes a warning on the pull request and the branch is not deleted.

### The loop closes

The run opens a pull request and leaves it open. A person reviews a live preview and merges.

{% viz scene="books/the-orly-loop/chapter-5" section="chapter-5" cue="0" from="0.000" to="114.652" title="The Loop Closes" %}
{% endviz %}

If generation dies partway, a pull request is still opened with the partial work. The preview workflow is dispatched by the pipelines right after they push, and it uploads a non-production Cloudflare version with a stable per-branch alias. Merging deploys to production, though the deploy workflow can also be started by hand. A reply that mentions the bot, from the owner or an added collaborator, starts an edit run that pushes whatever changed, even if the edit errored partway. That edit run has no browser check of its own. One cost to know: the branch is rebuilt with a force push so that a re-run resets it, so a new run replaces whatever was on that branch, including a reviewer's own edits.

### Where this comes from

This rests on the BLamy/orly repository as it stood when the research was done: the issue template new-book.yml, the workflows new-book.yml, preview.yml and comment-edit.yml, the scripts generator/verify-book.mjs, generator/tts.mjs and generator/video.mjs, and .github/scripts/open-book-pr.sh. The ElevenLabs reference for timing with timestamps covers the per-character start times. Issue #78 and pull request #98 on that repository are where this book was made. The book leaves out how Astra builds its plan, how scenes are drawn, and how the shelf is deployed beyond the merge.

**Main sources:** [BLamy/orly](https://github.com/BLamy/orly/tree/99a21efa015ab67dbe61cb65429e346889a971a1) · [closed as completed in the PR](https://github.com/BLamy/orly/issues/78) · [ElevenLabs](https://elevenlabs.io/docs/api-reference/text-to-speech/convert-with-timestamps.md)
