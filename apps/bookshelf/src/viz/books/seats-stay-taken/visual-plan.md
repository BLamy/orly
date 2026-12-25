# The Seats Stay Taken: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

A near-black stage and one large object in the middle at all times. Quiet, precise and a little cinematic, like a theater lobby after the lights go down. Very little text, big and plain. Amber means taken or remembered; teal means the copy; red is only for something that failed.

- **Seat map**: A grid of rounded square seats, rows A to H, eight seats a row, small row letters down the left side. Free seats are slate. Booked seats are solid amber. (#e8b04a)
- **The cabinet**: A tall, sealed black machine with a glass front. The seat map is its front panel. Behind the glass is a dark mechanism with a row of levers that only becomes visible when the narration opens it up. (#262c3a)
- **The agent**: A small white cursor with a faint trail behind it, so every place it has been stays softly lit. (#cfe3ff)
- **The copy**: A translucent twin of the cabinet drawn with a dashed teal outline. Its front looks identical. Its levers are painted on flat and do not move. (#5fd0c4)
- **A failure**: A seat or lever that flashes red and goes dark. (#ff6b5e)

## 1. The Copy That Forgets

One seat map, rows A to H, centered on the black stage. It starts as a plain grid, gets walled off behind dark glass, then three seats in row E turn amber as they are booked. A flicker (the restart) runs across the stage and the seats in the real map stay amber. A translucent twin of the map appears beside it, looking the same, and its three seats go back to slate. Last frame: the two maps side by side, identical to the eye, one with three amber seats in row E and one with three empty ones, and the words LOOKS THE SAME / FORGETS between them.

0. “Here's one of the study's own examples. A cinema booking site is running, and an AI agent, a model that clicks and types for itself, can open it in a browser. It can't see its code.”
   Black stage. A seat map (rows A to H, slate seats) fades up in the middle. A small white cursor appears and [browser] ripples across the seats as it touches them. A sheet of dark glass slides in behind the map, hiding what is back there as the line says [code].
1. “The agent has sixteen hours to explore the site through a browser and build an offline copy that looks and acts the same.”
   A clock ring draws itself around the seat map on [sixteen hours], full circle. A dashed teal outline of a second, empty map starts to sketch itself beside the first on [build an offline copy].
2. “On this site, a person picks three seats next to each other in row E. The site adds fees and tax and shows one total.”
   Three seats in row E ([three seats]) pulse once and fill with a pale amber outline as a cursor clicks them. A small total tag drops down from the row on [one total]. The tag reads a blank amount with a dotted underline for fees and tax.
3. “They confirm. From then on the seats are taken for everyone, even when the site is switched off and on again, until the owner cancels or moves them.”
   The three outlined seats flood solid amber on [confirm]. A faint ring of other cursors around the map, one for each other person, all find the seats blocked on [for everyone]. A power-switch glyph flips off and on beside the map on [switched off and on again] and the seats stay amber. A small tag, Owner can cancel or move, appears beside the seats on [owner cancels or moves]; the seats stay amber.
4. “A sequence of steps like that is called a workflow. A copy can look identical and still fail it, if the seats come back empty after a restart.”
   A thin amber thread traces through the map, from the first seat to the confirm, and the word [workflow] sits along it. The dashed teal twin of the map fills in beside the real one on [copy], seat for seat, identical to the eye.
5. “A hidden test can check that. It books the seats, restarts the site with the same saved data, and looks at row E again.”
   A small disk glyph labeled Saved data sits under each map. A restart flicker runs across the stage on [restarts]; the disk glyph stays put on [same saved data] and is not wiped. A single probe line (a thin amber ruler) drops onto row E of the copy on [looks at row E]. In the example copy the three seats are slate again, because it never wrote them to its saved data. In the real map they stay amber. The copy is an example, not a measurement.
6. “Researchers built seventy sites like this, with more than forty-six thousand hidden tests, and called the set WebsiteBench. A fixed set of tasks like that is called a benchmark.”
   The single seat map multiplies on [seventy sites] into a faint wall of seat maps behind it, rows of ghost copies. A counter beside the map ticks up to the test total on [forty-six thousand hidden tests], and the title WebsiteBench appears across the wall on [benchmark].
7. “They tried eight leading models. The best passed about twenty-six percent of the tests, and the weakest about seven percent.”
   Eight solid bars, all filled and all the same width, rise from the base of the wall of maps on [eight], ordered tallest to shortest. Their heights are the paper's real overall scores: 26.1, 20.2, 17.1, 14.7, 13.5, 12.1, 10.6, 7.3 percent. Only the two ends carry a number: the tallest stops at a mark labeled 26% on [twenty-six percent]; the shortest at 7% on [seven percent]. A single bright caption, 8 models, sits under the row. The scale runs to 100%, so every bar sits low. No empty tracks.
8. “The odd part is where it fails. The best model passes seventy-one percent of the tests that fetch a single page, but only twenty-two percent of the tests that run a workflow in a real browser.”
   The tallest bar splits into two bars on [fails]: a tall one labeled SINGLE-PAGE TESTS and a short one labeled WORKFLOW TESTS. The tall bar rises to 71% on [seventy-one percent]; the short one stops at 22% on [twenty-two percent].
9. “So why can an AI explore a website's pages and still not rebuild what the website does?”
   Everything falls away except the pair at the center: the real seat map in amber and its twin in teal. The words FORGETS / LOOKS THE SAME appear between them on [rebuild], and the question settles above them in plain white type.

## 2. A Site You Learn by Pressing

The seat map pulls back and turns out to be the glass front of a tall sealed black cabinet. Behind the glass is a dark mechanism the agent can't see into. A cursor presses things on the front, and each press makes a faint light travel into the cabinet and a change show up on the front or somewhere else. In the last frame the cabinet stands alone, the front dimly lit and a wall of small test probes pressing in from every side, most of them aimed at the workflow levers behind the glass.

0. “The agent gets a browser. It can click, type and move between pages, and take screenshots.”
   The seat map from chapter 1 slowly pulls back on [browser]: it is the glass front of a tall black cabinet. The white cursor moves across the glass on [click, type and move], and a small screenshot frame blinks around the front on [screenshots].
1. “What it can't get is the machinery. The page's scripts and styles, the raw page source, and the replies the server sends back are all blocked.”
   Behind the glass a dark mechanism shows for a moment as a faint outline on [machinery], then three small sealed panels slide shut over it one after another: [scripts and styles], [raw page source], [replies the server sends back]. Padlock glyphs close on each.
2. “So a website is like a vending machine. The glass front shows what you can pick. It doesn't show what happens inside when you press a button.”
   Small price-tag-like labels glow on the glass on [what you can pick]. A cursor presses a seat on [press a button] and a tiny light goes into the dark cabinet and vanishes into it, with nothing visible coming back.
3. “Take a website's sign-up form. It shows its boxes and its button. It doesn't show which entries it will accept, or whether the new account is still there later.”
   A small sign-up form lights up on the glass on [sign-up form], two boxes and a button. A question mark hovers over each box on [which entries it will accept], and over the button on [still there later], then all three fade.
4. “The only way to learn is to press things. Book a seat, then look at what changed: on this page, on other pages, and for another person.”
   The cursor presses a seat and it fills amber on [book a seat]. Faint threads of light run out from the seat to three places on the cabinet front: the same page on [this page], a second small panel on [other pages], and a second cursor on [another person].
5. “Nothing tells the agent what to press. It has to pick which paths to try, without knowing what it has missed.”
   The cabinet front is covered in unlit buttons and seats. The cursor's trail lights a few of them on [pick which paths to try]. The rest stay dark, and a few of the dark ones blink on [what it has missed] and go dark again.
6. “It can go back to the real site whenever it likes while it builds. What it never gets is a score. The hidden tests only run once the work is frozen.”
   A dashed teal twin of the cabinet rises beside the real one on [builds]; the cursor hops between the two on [go back to the real site]. A scoreboard dial above them stays blank and crossed through on [never gets], then lights up only on [frozen] as a snowflake-like freeze glyph closes over the twin.
7. “Then the tests come, in three kinds. One fetches single pages. One drives a real browser through whole workflows. One checks that the site starts up and survives a restart.”
   Three probes enter the twin cabinet from three sides on [three kinds]: a flat thin blade at the front on [single pages], a cursor-shaped probe walking a thread through the levers on [whole workflows], and a power-switch glyph flipping at the base on [survives a restart].
8. “About a quarter of the tests that drive a browser also compare marked screenshot regions with the original. Fall short on one and the test scores zero, even when everything else works.”
   A row of four small test cards sits above the cabinets; on [a quarter] one of the four gets a small camera glyph. Marked rectangles on a screenshot of the twin's front slide over the real front on [marked screenshot regions]; one region shows a thin differing edge where the two disagree, not a big glow. A green check labeled Other checks: pass sits beside it. On [scores zero] a big red 0 stamps next to the check, and the card goes dark.
9. “About eighty-five percent of the tests are browser tests, which run workflows in a real browser. So the score leans on what a site does, more than on how it looks.”
   The wall of test probes presses in from every side of the cabinet. On [eighty-five percent] the probes aimed at the levers behind the glass fill most of the ring, leaving only a thin sliver aimed at the front. The cabinet stands alone in the last frame, front dimly lit, ringed by probes.

## 3. Seen, Not Built

The sealed cabinet, now opened at the back so its row of levers shows. The front glass is a field of small page tiles, each one lit by the agent's trail. Behind it only a few levers are pulled. A translucent copy of the cabinet is built beside it, with its levers painted flat on the surface so they do not move. At the end an expert's bright route lights across the front, and the copy's front tiles light up with it, while the painted levers stay flat. Last frame: a front fully lit along the expert's path, and levers behind that are still painted on.

0. “Now watch what agents actually do. One audit read twenty runs of a single model, Grok. Seventeen of them got as far as writing code.”
   The cabinet's back swings open on [watch] and the row of levers behind the front glass shows. Twenty faint trails appear in a stack on [twenty runs], tagged with the model's name on [Grok]; on [Seventeen] all but three of them reach a small code-editor glyph and stay lit, and three fade out short of it.
1. “Before that first line of code, they had visited about ninety-eight percent of the main kinds of page, and tried about ninety-nine percent of the main workflows.”
   The agent's trail sweeps across the front tiles on [ninety-eight percent] and almost all of them stay softly lit, the label reading 98% of pages. A cursor touches each lever on [ninety-nine percent] but pulls none, the label reading 99% of workflows tried.
2. “But only about three percent of those workflows, four in all, had reached a final outcome before the coding began.”
   The levers the cursor touched become a dense field of 122 tiny grey levers, all up. On [about three percent] a small label reads 3%. On [four in all] exactly four of the 122 swing down and a tiny amber light comes on behind each, the final outcome, on [final outcome]. The other 118 stay up and grey.
3. “Across all eight models, about ninety percent of the workflows that save changes, like a booking, failed in the copy, even when the agent had tried them on the real site.”
   The cursor works a booking lever on the real cabinet on [tried them on the real site]. A translucent copy of the cabinet stands beside it, levers painted flat on its surface; most of the copy's levers flash red on [failed in the copy], about nine in ten of them, and stay down.
4. “On that same cinema site, one agent's own local check of its confirm step saved the booking. The hidden test got not-found errors on seat selection and ticket submission.”
   Three amber seats E2 E3 E4 sit on the copy's front, the booking from chapter 1. A thin probe line pokes the copy's confirm lever on [local check] and a small green check glows on [saved the booking]. Then a probe from outside the ring presses two of the copy's levers in turn, labeled Select seats on [seat selection] and Submit tickets on [ticket submission]; each flashes red with the words NOT FOUND on [not-found errors]. The dashed path from the green check runs around its label, never through it.
5. “On a cinema chain's site, the agent built tabs that switched when clicked. A link that names a tab in its address didn't open that tab.”
   A row of tabs lights on the copy's glass. The cursor clicks one and it opens on [switched when clicked]. A link arrow from outside the stage points at another tab on [names a tab] and that tab stays shut on [didn't open], with a small red flash.
6. “That's two separate gaps: finding out what a site does, and turning that into code. To pull them apart, the authors gave one model a head start.”
   A brace splits the cabinet pair into two zones on [two separate gaps]: the front tiles labeled FIND OUT and the copy's painted levers labeled BUILD IT. A bright start flag rises at the edge of the stage on [head start].
7. “An expert had clicked through each site first. The agent got their trace, a record of their clicks and what each page said.”
   A second cursor, bright amber, draws a continuous route across the cabinet front on [clicked through each site first]; the route stays glowing. A scroll-like ribbon unrolls from its end on [trace] and is handed to the white cursor.
8. “The expert's session lasted minutes. The agent working alone took hours.”
   Two timer bars appear under the cabinet: the expert's is a tiny amber sliver that fills on [minutes]; the agent's is a long white bar that keeps filling on [hours] until it runs off the stage edge.
9. “With the trace, the agent had visited the last page of more workflows before it began to code: seventy-eight percent at the typical site, up from forty. That's a rougher measure than reaching an outcome.”
   The expert's route lights across the front on [With the trace]. A gauge along the cabinet's edge, titled Last page visited, climbs to 78% on [seventy-eight percent] and a tick lands at 40% exactly on [up from forty]. The tag on the gauge reads ROUGH COUNT: LAST PAGE VISITED, NOT AN OUTCOME on [rougher measure]. In the last frame the front is lit all along that path and the levers behind it are still painted on.

## 4. Look, Then Prove It

The same cabinet and its copy. The expert's lit route is on the front. Behind the glass the copy's levers are painted on, and one by one the right ones turn solid and connect as each piece of the story lands: the trace lights a few, a hook makes the agent stay and test, and a few more connect. The last frame is the real seat map and the copy's seat map side by side, three seats in row E amber in both, and under them a single line of text.

0. “The trace raised the hidden-test score too. Across the sites, that model's average went from two point eight percent to nine point eight percent.”
   A score dial above the cabinet, titled Grok: average of 18 sites, shows a hollow tick at 2.8% on [two point eight percent]. The dial then fills to 9.8% on [nine point eight percent], still a small sliver of a scale that runs to 100%. The dial goes straight from one value to the other with no other number shown on the way.
1. “Most of that rise came from sites that now started at all. Of the eighteen sites, seven of the ten that improved had scored zero without the trace.”
   Eighteen small cabinet icons line up under the dial on [eighteen sites]; ten of them are marked as improved. Seven of those ten start dark, a zero on each, then switch on on [seven of the ten] as the trace reaches them.
2. “The trace mostly helped a site start. It did much less to make the site behave: react to clicks, and remember the seats.”
   On the copy cabinet a front light switches on on [start] as the trace flows into it. The painted levers behind the glass stay flat on [behave], and the three row E seats on its front stay slate on [remember the seats].
3. “A separate problem is stopping early. Most models quit on their own, well before the sixteen hours are up.”
   The clock ring from chapter 1 comes back around the cabinet pair. Its sweep stops early on [stopping early] and a small white cursor sets itself down and fades on [quit on their own]. A pale remaining arc is left unused on [sixteen hours].
4. “One model was told to keep working toward its goal, and given a hook, a small program that runs when the agent tries to leave. It sent the agent back once.”
   The cursor reaches for an exit door at the side of the clock ring on [leave]. A small turnstile bar swings down across it on [hook] and flashes the word HOOK. The cursor is turned back toward the copy cabinet on [sent the agent back].
5. “It spent that extra time checking whether saved data, such as orders and accounts, survived a restart. Then it was allowed to stop.”
   On the copy cabinet the cursor presses a lever and flips a power glyph on [survived a restart]; orders and accounts appear as two small drawers on the front glass and each stays lit after the flip. The turnstile lifts on [allowed to stop].
6. “On one site, the goal rule kept that model working about eleven hours, not one, and its score went from zero to thirty-one percent.”
   A label, Goal rule on, one site, appears on the clock ring on [On one site] before any number. The ring sweeps most of the way around on [eleven hours] where before it covered a sliver. A score dial lifts from 0% to 31% on [thirty-one percent] and the copy's painted levers begin to turn solid and connect, one at a time, on [its score].
7. “The hook added under an hour of that. The paper can't say how much it mattered, so this suggests what can work, not how often.”
   On the clock ring, only a short bright segment at the very end is marked on [under an hour], labeled Hook. A question mark sits over the long segment before it, labeled Goal rule, on [how much it mattered]. All but one of the copy cabinet's levers dim back to painted-on flat on [not how often], leaving a single connected lever lit, and a thin outline of the other sixty-nine cabinets fades in behind.
8. “The authors name their limits. The tests cover only predefined workflows, and the logs show what happened, not why, so they give links, not proof of cause.”
   A boundary line draws itself around a part of the copy's levers on [predefined workflows]; levers outside it show as blank sockets. A trail of footprints on the front glass is marked with a question mark on [not why].
9. “So a page shows itself, but its hidden rules don't. Even with an expert's trace to follow, the model that got one mostly failed to rebuild them.”
   On [a page shows itself] the glass front lights whole. On [hidden rules] the levers behind it stay dark and painted flat. On [expert's trace] the expert's route lights across the front, and on [mostly failed to rebuild them] a few of the copy's levers turn solid while most stay flat.
10. “The real test of a copy: book the seats, restart the site, and see if they stay taken.”
   The real seat map and an example copy stand side by side, both with row E empty. Three seats light amber in both on [book the seats]. A restart flicker runs across the stage on [restart the site]. On [stay taken] the real map's three seats are still amber with a tag Kept, and the copy's three have gone slate and its row E turns red with a tag Gone. Hold this for two seconds. Last frame: the two maps with their two tags and, between them, the question Do the seats stay taken? The copy is an example, not a result.
