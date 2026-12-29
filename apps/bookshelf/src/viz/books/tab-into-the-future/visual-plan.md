# Tab Into the Future: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark calm background, one big object at a time, filling the frame on a phone. Text is large and rare: a name, a few words, a number. Things move slowly and settle; nothing flashes. Dashed means 'only suggested', solid means 'really happened'.

- **The page**: one large, simple sign-up form with a Display name field, an Email field and a Save button, drawn big and flat, filling most of the screen (slate)
- **Suggestion halo**: a dashed violet outline around one field, softly breathing, with a small label 'suggestion' (#a78bfa)
- **Focus ring**: a solid white outline around the field that has keyboard focus, thick enough to see from across a room (#f1f5f9)
- **Tab key**: a big keycap that presses down when used; Escape and Enter are drawn the same way (#2dd4bf)
- **Event beads**: round beads on a track: violet beads are made by the extension, green beads are made by the person (violet and green)

## 1. Anticipation without taking over

One large sign-up form fills the stage. A dashed halo appears on the Display name field, a solid focus ring jumps there when Tab is pressed, and then the ring goes back to ordinary navigation. At the end the form is unchanged: Save is untouched and the ring sits on the name field with the dashed halo gone.

0. “Now bring the machinery back to the person at the keyboard. They open a familiar page, and the local model recognizes a pattern it has seen before.”
   The big form fades in, with a single solid ring on the top-left menu. A small badge [familiar page] shows 'a page you have seen before'. A little pattern icon [recognizes a pattern] lights up beside a chip 'local model'.
1. “It predicts that the name field is the next useful target. A subtle visual suggestion appears, distinct from the focus ring that shows the current keyboard position.”
   A dashed violet halo grows around the Display name field [predicts] with a label 'suggested target'. The solid ring stays where it was, on the menu. Side by side two small legends [distinct from the focus ring]: dashed = 'suggestion', solid = 'keyboard focus'.
2. “If the person has opted in on a site, Tab could accept the suggestion and move focus there. That is this project's own proposal, not a standard.”
   A switch on the corner of the form flips [opted in] to 'on'. A big Tab keycap presses [Tab] and the solid ring slides from the menu onto the Display name field, over the dashed halo, which settles into it. A stamp [proposal, not a standard] appears on the keycap, and a small side card shows 'standard combobox: Enter accepts'.
3. “Focus is the full action in this assistive mode. It does not click save, submit the form, purchase anything, or silently complete an autonomous workflow.”
   The ring rests on the name field. The Save button is shown plain [does not click save]. Three small crossed-out icons slide in one after another: a submit arrow [submit the form], a cart [purchase anything], a robot gear [autonomous workflow]. Under them: 'Focus is the whole action'.
4. “If the model is unsure or the target has changed, ordinary navigation continues. A weak prediction should not create a fight between the person and the keyboard.”
   The dashed halo [unsure] flickers and goes faint, and a second, different field under it (Email) takes over [target has changed]. Tab is pressed and the ring simply moves to the next field in ordinary order. A calm label: 'ordinary navigation continues'. A thin tug-of-war icon between a hand and a halo is crossed out [fight].
5. “Escape dismisses the suggestion. Reverse navigation and editing shortcuts need to preserve their expected behavior, including in applications with their own use of Tab.”
   The halo is dismissed: an Escape keycap presses [Escape dismisses] and the dashed outline fades. Then a Shift-Tab keycap presses [Reverse navigation] and the ring steps backward one field. Last, the form turns into a text editor box where a Tab keycap [applications with their own use of Tab] indents a line, with the label 'Tab indents here'.
6. “That is why the first version should be opt-in and limited to declared sites and contexts. Compatibility is part of whether the assistance is actually helpful.”
   The form comes back with a small list of sites beside it: two with a tick [declared sites and contexts], the rest greyed out. The opt-in switch is 'on' only for the ticked ones. A note: 'a key that does something new needs an exit people are told about'.
7. “The experience we want is simple: the browser offers the next useful place, and the person remains the one who chooses to go there.”
   Final image: the form with the Display name field plain, the Tab key resting beside it, and nothing else moving. [offers the next useful place] a dashed halo pulses once on Display name, then fades; [the person remains the one who chooses] a hand icon is lit beside the keycap.

## 2. Learn from the person, not the echo

One long track of event beads runs across the stage, split into a violet extension lane on top and a green person lane below. The beads start unsorted, get sorted into lanes, and the feedback buffer on the right only ever takes beads from the green lane. At the end a single bead is shown with its tag and its chance of being shown.

0. “A personal model should improve as it sees useful examples. But a predictive interface can accidentally manufacture evidence that its own guesses were right.”
   The big track appears, holding two violet beads at first. A model icon on the left [improve as it sees useful examples] feeds on them. A curved violet arrow [its own guesses were right] loops from the model's suggestion back into the training pile, with a red mark on the loop.
1. “Suppose it suggests the name field and moves focus there. If that focus event becomes a positive training label, the system is learning from its own echo.”
   Two violet beads light up on the track, 'suggestion shown' then 'focus moved' [suggests the name field and moves focus there]. The second bead drops toward a pile marked 'positive labels' [positive training label] and a red cross stamps it: 'focus is not a positive label'. The loop arrow glows violet [echo].
2. “We must distinguish a suggestion, an accepted focus move, and what the person meaningfully does afterward. Those are different kinds of evidence.”
   The track splits into two lanes. Three beads slide into place one by one: 'suggestion shown' [a suggestion] and 'focus moved' [an accepted focus move] stay in the violet lane; 'person types' [what the person meaningfully does afterward] slides down into the green lane. Each lane is tagged 'exposure' or 'needs interpretation'.
3. “In our design, typing into the field counts as stronger evidence than a focus move. A dismissal says something else. That ranking is our own choice, and it still needs measuring.”
   A strength meter is drawn beside the green lane. The 'person types' bead [typing into the field] sits high on it; the 'focus moved' bead sits low [than a focus move]. A different bead, 'dismiss / move away' [a dismissal], slides off to its own side with a sideways arrow. A stamp [our own choice] on the meter reads 'our choice · not yet measured'.
4. “Even acceptance deserves careful interpretation. People sometimes follow a suggestion because it is convenient, not because it matches what they originally intended.”
   The 'focus moved' bead gets a question mark and a thought bubble with two guesses: 'it was what I wanted' and 'it was just easy' [because it is convenient, not because it matches what they originally intended]. Beside it a small card: 'trust bias: people trust items shown high up'.
5. “To learn from actions the suggestion shaped, keep some suggestions random. Then weight each action by one over how likely it was to be shown. Randomizing costs some ranking quality, on purpose.”
   A small dice icon appears on the violet lane [keep some suggestions random]: a few of the suggestion halos are replaced by a halo on a randomly chosen field. Then each green bead [weight each action] gets a tag 'weight = 1 ÷ chance shown'. A worked example, marked 'an example, made-up numbers': a bead shown 1 time in 2 counts double: 1 ÷ 0.5 = 2. A price tag [costs some ranking quality] hangs on the dice: 'random picks are sometimes worse, paid on purpose'.
6. “In our design, recording, training, and using a model are separate controls. The person can see the mode, stop collection, and roll back a bad model.”
   The right side shows the feedback buffer taking only green beads, and it stops taking them [stop collection]; then a candidate checkpoint card appears below it: 'train → evaluate → compare'. Three big switches [separate controls] appear at the bottom: Recording, Training, Model use. A mode label [see the mode] reads 'recording: on'; a back arrow [roll back a bad model] swings from the new checkpoint to the previous one.
7. “Personalization becomes useful when it follows the person's behavior faithfully, instead of making the person's behavior follow a mistake the model keeps reinforcing.”
   One last bead is shown large with its record card: 'Tab accepted · source: extension · chance shown: made-up example' next to 'dismissed · source: human'. The loop arrow from the start of the chapter is gone, replaced by a straight green arrow from the person lane into the buffer. The chapter ends on that one straight line [follows the person's behavior faithfully].

## 3. The first useful version

One large ribbon runs across the stage as a path of stages, from a small narrow baseline to a quiet suggestion. It grows stage by stage, and each stage lights only when its evidence is in. The ribbon ends back on the sign-up form with one dashed halo and a Tab key.

0. “The first useful version should be small enough to understand. Choose a limited site, a few supported workflows, and a simple local ranking baseline.”
   The big ribbon appears with only its first stage lit: 'narrow baseline'. Three plain labels [a limited site], [a few supported workflows], [a simple local ranking baseline] settle under it. A note [simple]: 'simple first, so you can tell if anything beats it'.
1. “Run it in shadow mode first. Let it predict without moving anything, and compare its choices with what people actually do in the supported context.”
   The second stage 'shadow mode' lights. On the form, the dashed halo is drawn faintly, labelled 'predicts · moves nothing' [without moving anything]. Beside it a second marker shows where the person really went. Two columns [compare] show 'model's choice' and 'person's choice' lining up or not.
2. “Then show suggestions. Only after the evidence supports it should we add opt-in keyboard acceptance and measure whether it helps people move through their work.”
   The third stage 'suggestions' lights [show suggestions]: the halo turns bright and a pill 'a suggestion' appears. Then the fourth stage 'opt-in focus' lights [opt-in keyboard acceptance] with a Tab keycap, and a gauge [measure whether it helps] with a label 'faster through the work?' and no number yet. A padlock on the gauge reads 'evidence first'.
3. “Alongside that, prove the constrained Qwen engine and build the recording, training, and evaluation tools. Each piece should remain independently inspectable.”
   Below the ribbon, three pills slide in one at a time: 'Qwen = the local model' [the constrained Qwen engine], 'Record / train / evaluate' [recording, training, and evaluation tools], and a small lock-picture on each [independently inspectable] with the words 'open each piece and look'. The project's own plan is marked 'this project's plan'.
4. “Autonomous tasks come through the checked runner, with explicit instructions, observed outcomes, and a clearly configured large-model fallback when that mode is enabled.”
   The fifth stage 'checked runner' lights at the end of the ribbon [Autonomous tasks come through the checked runner], with a small card of two things [explicit instructions, observed outcomes] and a third, shown dotted [large-model fallback when that mode is enabled] with a switch 'off unless enabled'.
5. “The final goal is bigger than predicting the next click. It is completing useful browser tasks faster at a level of reliability we chose before seeing the final results.”
   The ribbon pulls back to show its whole length. A big gate [reliability we chose before seeing the final results] sits at the end with the words 'faster tasks at a reliability chosen in advance', its meter empty. A small tag on the gate reads 'bigger than the next click'.
6. “That path joins three ideas: organize inference around bounded decisions, learn useful patterns from eligible recordings, and keep the live browser in the loop.”
   Three pills drop from the gate and join in a row [joins three ideas]: 'bounded decisions', 'eligible recordings', 'live browser loop'. A line connects all three into one braid under the ribbon.
7. “At the end, the visible experience can be just a quiet suggestion and a press of Tab. The work underneath is what makes that small moment worth trusting.”
   The ribbon fades down and the sign-up form fills the stage again, as in chapter 1. One dashed halo on Display name, a Tab key beside it [a quiet suggestion and a press of Tab]. Behind the form a faint ribbon and gate remain [the work underneath], like a foundation under the page.
