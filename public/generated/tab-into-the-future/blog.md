# Tab Into the Future

A browser that meets you halfway. Book 6 of *From RLCD to Predictive Tab*.

This series explains a proposed product grounded in the project charter. Page examples and work diagrams are illustrative; they are not measured performance results.

Source note: the narration is pinned to the September 16, 2026 source snapshot. References to the imported native implementation describe that snapshot; subsequent foundation work may have advanced.

### A suggestion becomes focus only when accepted

The proposed local assistant distinguishes a predicted-target halo from actual keyboard focus. In opted-in contexts, the proposal is that Tab accepts the visible suggestion and moves focus; it does not activate the target or complete an autonomous task. The standard combobox pattern accepts with Enter instead, so this is a proposal, not a standard.

{% viz scene="books/tab-into-the-future/chapter-1" section="chapter-1-a-suggestion-becomes-focus-only-when-accepted" cue="1" from="0.000" to="43.609" title="A suggestion becomes focus only when accepted" %}
{% endviz %}

### Helpful assistance preserves a way through the page

Uncertainty and stale targets return control to ordinary navigation. Escape, reverse navigation, and application editing shortcuts retain their meaning. Site and context compatibility are part of the product's usefulness.

{% viz scene="books/tab-into-the-future/chapter-1" section="chapter-1-helpful-assistance-preserves-a-way-through-the-page" cue="5" from="43.609" to="87.787" title="Helpful assistance preserves a way through the page" %}
{% endviz %}

### Separate human feedback from the system's own echo

Showing a suggestion, moving focus, and seeing meaningful subsequent interaction are different events. Treating extension-produced focus as confirmation would manufacture a self-reinforcing training signal.

{% viz scene="books/tab-into-the-future/chapter-2" section="chapter-2-separate-human-feedback-from-the-system-s-own-echo" cue="1" from="0.000" to="44.635" title="Separate human feedback from the system's own echo" %}
{% endviz %}

### Evaluate each new personal checkpoint

Acceptance alone can be ambiguous. Keeping some suggestions random, and weighting each recorded action by how likely it was to be shown, lets the system learn from actions it shaped, at a deliberate cost in ranking quality. Controlled feedback, retained provenance, separate recording, training and use controls, and rollback let personalization follow the person.

{% viz scene="books/tab-into-the-future/chapter-2" section="chapter-2-evaluate-each-new-personal-checkpoint" cue="5" from="44.635" to="93.545" title="Evaluate each new personal checkpoint" %}
{% endviz %}

### Prove one useful workflow before broadening the scope

Start on a limited site with a small ranking baseline. Shadow predictions reveal errors before anything moves; visible suggestions and opt-in acceptance follow only when evidence supports them.

{% viz scene="books/tab-into-the-future/chapter-3" section="chapter-3-prove-one-useful-workflow-before-broadening-the-scope" cue="1" from="0.000" to="43.026" title="Prove one useful workflow before broadening the scope" %}
{% endviz %}

### The destination is useful work completed with less waiting

The checked autonomous runner and explicit hybrid mode extend the same foundation. The final gate is faster completed tasks at a predeclared reliability level, while predictive Tab remains a small user-controlled moment built on that evidence.

{% viz scene="books/tab-into-the-future/chapter-3" section="chapter-3-the-destination-is-useful-work-completed-with-less-waiting" cue="5" from="43.026" to="90.169" title="The destination is useful work completed with less waiting" %}
{% endviz %}

The project charter and its dated scope decision distinguish the native Qwen reference, the current browser prototype, and the planned product. Source anchors and the fixed narration contract are retained with this series’s source files.

[Open the complete book](?bundle=tab-into-the-future)

Compatibility reference: [W3C focus-order guidance](https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html). The predictive Tab interaction remains a proposed, opt-in pilot; this explanation makes no conformance claim.
