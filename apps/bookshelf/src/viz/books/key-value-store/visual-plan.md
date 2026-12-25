# The Key-Value Store: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark navy background, one big object centered and filling most of the frame. Labels are few and large (at least 28 px on a 1280 wide stage); one idea on screen at a time. Moves are slow and smooth; nothing sits still for long, a pulse or a glow marks the word being said. Red is only for loss and errors, green only for success. The ring from chapter 2 on keeps the same node positions: A, B, C, D and E clockwise, with user:42 just before B.

- **user:42**: a small warm-orange key chip with the text user:42, always the same size and always the only orange thing on stage (#e8913a)
- **Node**: a rounded square with one big white letter (A to E), a dark outline when idle, a bright fill when it holds a copy, grey and cracked when it is dead (A slate blue #5b7fb5, B teal #198a8a, C green #4aa86b, D purple #8e6bbf, E coral #d96a5b)
- **Copy**: a small card stamped with the key and a version (v1, v2), sitting on a node; a copy in flight is the same card with a trail (#f2efe6 on the node's color)
- **Hint**: a yellow sticky note with the words for C stuck on a copy card (#f2d45c)

## 1. One Big Hash Table: the first answer

One machine drawn as a single large box that fills most of the stage, with its hash table inside as a column of eight big numbered drawers (0 to 7). A key goes into drawer 2, then a flood of keys fills every drawer and the memory bar beside them, the box turns red and cracks, and at the end it separates into two labelled answers: partition and replicate.

0. “Here is the classic opener: design a key-value store. Two operations — put a value under a key, and get it back, fast.”
   The empty box fades in, big, with eight numbered drawers inside. On the left an orange user:42 chip carrying a small value card slides toward it as the voice says [put a value]; then the same card slides back out to the right as it says [get it back].
1. “The primer answers with a data structure before it answers with servers. A key-value store is, at heart, a hash table — this exact class from the solutions folder.”
   The box's drawers light up one by one and the box gets a label while the voice says [hash table]; a monospace tag [this exact class] slides in beside it, reading the class name from the primer's solutions folder.
2. “The hash function turns a key into a bucket number: take the key, mod the table size. Our key, user forty-two, counts as the number forty-two here, and lands in bucket two of an eight-bucket table.”
   The key 42 drops from the top into a gate above the drawers where the formula 42 % 8 lights up as the voice says [mod the table size]; the result 2 glows and a beam runs down to drawer 2, which lights, and the orange chip settles inside as the voice says [bucket two].
3. “Reads retrace the same arithmetic. One hash finds the bucket, then a short search inside it: constant time on average.”
   A get(42) arrow runs the same gate and beam to drawer 2 as the voice says [One hash]; the drawer opens to show two items, 10 and 42, and a magnifier steps over them and stops on 42 as the voice says [short search].
4. “And at small scale, you're done. A hash table in memory on one machine really is a key-value store.”
   The whole box now sits calm, centered, with a small check mark and a plain label [in memory on one machine]; drawers hold a few orange and grey chips, nothing moving.
5. “But the interview is never about small scale. Turn up the traffic: millions of keys, thousands of requests a second, all aimed at this one box.”
   Key chips pour in from the top edge as the voice says [millions of keys] and a fan of request arrows converges on the one box from the sides as it says [thousands of requests a second]; the box shakes slightly under the load.
6. “Memory fills first. One machine holds the entire keyspace, so the entire keyspace has to fit in one machine.”
   A tall memory bar on the box's side rises to full as the voice says [Memory fills first]; every drawer overflows with chips and a banner holds all of them under one lid as it says [entire keyspace].
7. “And it's worse than full — this box is now a single point of failure. The day it dies, every key it holds dies with it.”
   The box turns red and cracks across the middle as the voice says [single point of failure]; then it goes dark and all its chips fall away and fade as it says [every key it holds dies].
8. “So the problem splits cleanly in two. Too much data for one machine: partition it. Any machine can vanish: replicate it.”
   The dark box is restored and splits into two answers: the drawers divide into several smaller boxes as the voice says [partition it], and then one of those boxes is stamped into three identical copies as it says [replicate it].
9. “The rest of this book is those two answers, and the price they charge. First, the split — done so that growing the cluster never triggers a stampede.”
   The two answers settle side by side as large words; the word partition is bright and a bold arrow points at it as the voice says [First, the split], while replicate waits dimmer on the right with a small price tag. Last frame: the box in pieces, partition lit, replicate waiting.

## 2. Consistent Hashing: slicing the keyspace

The keyspace itself. It starts as twelve numbered keys sorted into bins by arithmetic, then becomes one long fixed line, then bends into a large ring that stays on stage to the end of the chapter, where nodes A to D sit and forty small key dots take their colors from the node they walk clockwise to.

0. “How do you split the keyspace across machines? The obvious move is arithmetic again: hash the key, mod the number of nodes.”
   Twelve big numbered keys, 0 to 11, sit in a row above three tall bins numbered 0, 1 and 2; as the voice says [hash the key] each key lights, and as it says [mod the number of nodes] it falls into the bin whose number is its remainder.
1. “Then the cluster grows by one. N changes from 3 to 4, and redoing the arithmetic moves about three keys in four. Growth becomes a stampede.”
   A fourth bin slides in as the voice says [N changes from 3 to 4]; the keys redo k % 4 and nine of them jump bins in red arcs while only 0, 1 and 2 stay grey, and a bar fills to three quarters as it says [three keys in four].
2. “Consistent hashing throws away N. Hash keys and nodes into one fixed space that never changes size: everything a hash function can output.”
   The formula key % N is crossed out and the bins fall away as the voice says [throws away N]; keys and nodes A, B, C drop onto one long horizontal line that stretches across the stage, both ends marked, as it says [one fixed space].
3. “Keys and nodes now live on the same line. But a line has two ends, and hash values wrap around — so glue the ends together.”
   The line bends like a flexible strip as the voice says [glue the ends together]: it curls until its two ends meet at the seam and become a closed ring; all key dots and nodes ride the bend.
4. “This is the hash ring. Every key walks clockwise and belongs to the first node it meets.”
   On the finished ring a few dotted arrows start at key dots and run clockwise as the voice says [walks clockwise], stopping at the first node diamond as it says [first node it meets]; every key dot takes the color of its node in a sweep around the ring.
5. “Watch what growth costs now. A fourth node joins, claims one arc of the ring — and only the keys inside that arc move.”
   A fourth node D pops onto the ring at 0.845 as the voice says [fourth node joins]; the arc from C to D glows as it says [one arc] and only the dots inside it change from A's color to D's while all the others stay still as it says [only the keys inside that arc move].
6. “Count it: about one key in four moves, and the others never notice. Compare that with the stampede. This is the whole sales pitch.”
   The dots in D's arc pulse once while the other dots stay perfectly still as the voice says [about one key in four]; a comparison card slides in at the side as it says [Compare that with the stampede], the ring row small and green, the mod N row long and red.
7. “Now put our key back in the picture. User forty-two hashes to a point on the ring, walks clockwise — and finds its home: node B.”
   The camera moves in on the ring's left side: an orange user:42 chip appears at position 0.302 as the voice says [hashes to a point]; a warm line walks it clockwise as it says [walks clockwise] and node B at 0.35 lights up with the words [node B] beside it.
8. “And notice who's standing just past B: node C, then node D. Next in line. Hold that thought — it is the whole next chapter.”
   The camera pulls back to the whole ring: dashed halos appear on C then D, just past B, as the voice says [node C, then node D]; small tags read [Next in line] 1 and 2. Last frame: the ring with user:42 behind B, B glowing, C and D haloed.

## 3. Replication: three copies or it didn't happen

The ring with five nodes A to E, large, and the key user:42 at B. Copies of the key grow from one to three along the clockwise arc B, C, D; B is killed twice, once with one copy, which ends in zero, and once with three, which does not; at the end the three copies are shown disagreeing.

0. “Chapter two gave every key exactly one home. Our key lives on node B — one copy, guarded by one machine.”
   The ring appears large, with five nodes A to E; user:42 lies just before B, and a single copy card appears on B only, with a faint spotlight, as the voice says [one copy] and [node B].
1. “The primer's availability section is blunt about it: if a machine fails before its data is copied anywhere else, that data is simply gone.”
   A new write arrow arrives at B and a copy card is stamped on it, but the arrows toward the other nodes stay empty; B flickers as the voice says [fails before its data is copied] and the copy card fades as it says [simply gone].
2. “So let node B die. No drama, just a Tuesday. The key had one copy — and now it has zero.”
   Node B goes grey and cracked as the voice says [node B die]; its copy card dissolves, and a counter beside the ring drops from 1 to 0 as it says [now it has zero], in red.
3. “That's not a database, that's a bet. Rewind.”
   A big question-mark sign reads [a bet] over the dead node for a beat, then the whole ring spins back like a rewind, B is restored and bright, and the copies counter returns to 1 as the voice says [Rewind].
4. “This time the write doesn't stop at B. B stores it, then hands copies to the next two nodes clockwise — C and D. Three copies. That's N.”
   From B, copy cards fly clockwise as the voice says [hands copies]: one to C, then one to D, as it says [C and D]; three bright nodes now hold a card, joined by a glowing arc, and a counter reads 3 as it says [That's N].
5. “That clockwise order isn't decoration. Your home node and the next ones clockwise are the preference list. The first three on it, B, C and D, hold your replicas.”
   Below the ring a horizontal strip builds node by node in clockwise order as the voice says [preference list]: B, C, D, E, A; a bracket closes over the first three and lights them as it says [hold your replicas] while E and A stay dim.
6. “Here is what three copies buy. One node with three nines of availability is down almost nine hours a year. Put three in parallel — the formula is in the primer.”
   The ring shrinks to one side and a big card shows one node with a bar at 99.9% as the voice says [three nines]; a text reads the yearly downtime as it says [down almost nine hours a year]; then three bars stack in parallel under a formula as it says [Put three in parallel].
7. “Nine nines. Failure drops from a yearly certainty to a rounding error — as long as the copies live on different machines.”
   The three-node bar fills past full to nine nines as the voice says [Nine nines]; a tiny sliver of downtime shrinks to almost nothing as it says [rounding error]; below, B, C and D sit on three separate machines with a note as it says [different machines].
8. “Now kill B again. The key doesn't blink: C and D are still holding it, and reads simply route to the survivors.”
   The ring returns large; B is killed again as the voice says [kill B again] and goes grey, but C and D stay bright with their copy cards; the read arrow bends from the client around B to C as it says [route to the survivors].
9. “This is replication doing its one job: the write outlives the writer. B can even come back later and quietly catch up.”
   The write arrow, still alive, shows the copy sitting at C and D as the voice says [outlives the writer]; later B lights again, empty, and a copy card slides from C into it as it says [quietly catch up]; the counter returns to 3.
10. “But we've created a new problem. There are three copies of the truth now — and the moment they can disagree, someone has to decide who's right. That's the next chapter.”
   The three copy cards on B, C and D grow and show three different values (v1, v2, v3) as the voice says [three copies of the truth]; a large question mark swells over the ring as it says [who's right]. Last frame: ring, three disagreeing cards, one question mark.

## 4. Quorums: two dials on the front panel

The three replicas of user:42 as three large side-by-side slabs, B, C and D, each holding a value card and a version tag; B is larger and wears two big dials, W and R. A write, a read, a quorum overlap, and a miss happen on these three slabs, and at the end the dials become a panel reading the Dynamo setting.

0. “Three replicas now hold our key. Usually the first of them, B, coordinates each request. Two dials set how many must answer: W and R.”
   Three big slabs B, C, D fade in, all holding v1; B gets a crown and grows slightly as the voice says [B, coordinates]; two big round dials labelled W and R rise out of B as it says [Two dials].
1. “W is how many replicas must confirm a write before you call it done. R is how many replicas you ask before you trust a read.”
   The W dial lights and a check mark counter appears over the slabs as the voice says [confirm a write]; then the R dial lights and an ear symbol over the slabs counts replies as it says [you ask before you trust a read].
2. “Watch a write with W at two. The new value goes out to all three replicas — but the coordinator only waits for two confirmations.”
   The W dial turns to 2 as the voice says [W at two]; a new value card v2 leaves B and flies to all three slabs together as it says [goes out to all three replicas], and a counter starts at 0 of 2 as it says [two confirmations].
3. “B and C confirm, and done is declared. D has not confirmed, and nobody waited for it. That's a stale replica, and it's allowed.”
   Check marks pop on B and C as the voice says [B and C confirm]; the counter reads 2 of 2 and a green done stamp lands as it says [done is declared]; D still shows v1 with the v2 card still arriving, dimmed, labelled as it says [stale replica].
4. “Now a read with R at two. The coordinator asks all three and answers once two reply. D says old, C says new. Their vector clocks show the new has seen all the old did: the old is an ancestor, so the new wins.”
   The R dial turns to 2 and three arrows go from B to all three slabs as the voice says [asks all three]; the first two replies to arrive, from C and D, light as it says [two reply]; small clock tags appear on the cards as it says [vector clocks], then the old tag is struck out and v2 is sent to the client as it says [the new wins].
5. “Why did that work? Touch two replicas writing and two reading, out of three total — the write set and the read set must share at least one node.”
   A colored outline wraps B and C as the voice says [two replicas writing]; a second outline wraps C and D as it says [two reading]; the two outlines overlap on C, which glows, as it says [share at least one node].
6. “With a strict quorum, that's the whole guarantee in one line: W plus R, greater than N.”
   The two overlapping outlines shrink aside and a huge equation builds across the stage as the voice says [W plus R, greater than N], showing 2 + 2 > 3, with a small badge [strict quorum] naming the case it holds in.
7. “The dials trade speed for certainty. Crank W to three: every write now waits for the slowest machine, and write latency stretches out.”
   The W dial cranks to 3 as the voice says [Crank W to three]; three horizontal bars race from B toward the confirmations line, with D's bar the longest, and the write waits at the line until the last bar arrives as it says [slowest machine].
8. “In exchange, reads relax to R of one — any single replica is guaranteed fresh. The primer calls this strong consistency: after a write, reads will see it.”
   All three slabs now show v2 together; the R dial turns down to 1 as the voice says [R of one] and one arrow to C returns v2 with a green check; a stamp appears as it says [strong consistency].
9. “Now spin both dials down to one. Writes barely wait, reads barely ask — and the two bands can miss each other completely.”
   Both dials spin down to 1 as the voice says [both dials down to one]; the write outline shrinks to B alone and the read outline to D alone, and the two outlines slide apart with a gap between them as it says [miss each other].
10. “Here's the miss, live: the write lands on B alone, the read asks D — and the customer sees yesterday's value. Not broken. Eventual: reads will eventually see it.”
   A new value v2 lands on B alone as the voice says [write lands on B alone]; a read arrow reaches D as it says [the read asks D], and D answers with a dim v1 card labelled as it says [yesterday's value]; then a slow arrow carries v2 from B to D and D brightens as it says [reads will eventually see it].
11. “This is the C-A-P theorem with knobs on. When the network partitions you can't have both perfect consistency and perfect availability — the dials let you choose your loss.”
   A jagged break cuts across the slab row between B and the other two as the voice says [network partitions]; two big buttons light on either side as it says [C-A-P theorem], consistency and availability, and the dials slide between them as it says [choose your loss].
12. “A Dynamo-style key-value store doesn't pick consistency or availability once and for all. It exposes N, W, and R, and every team dials in the loss it can live with.”
   The slabs shrink to the background and three dials N, W and R appear large on one panel as the voice says [exposes N, W, and R]; their readout settles on a common setting as it says [dials in the loss]. Last frame: the panel reading the setting.

## 5. Death Mid-Write: hinted handoff

The ring with five nodes A to E, large, and one write in flight to the preference list B, C, D. C dies mid-write, the copy meant for C walks clockwise past D to E carrying a sticky note, E keeps it in a side pocket, and later E carries it back to C, so the ring ends with every replica agreeing.

0. “One more scenario, because the interviewer will ask it: what happens when a node dies while your write is still in the air?”
   The ring, large, with nodes A to E, user:42 just before B; a write card hangs above it as the voice says [in the air]; a small dark figure of a node blinks warning as it says [a node dies].
1. “Here it comes. The write fans out to the preference list: B, C, and D. This time W is three, so the coordinator needs all three to confirm.”
   Three copies of the write card fan out to B, C and D at once as the voice says [fans out to the preference list]; a counter appears and W jumps to 3 as it says [W is three]; a thin bar reads acks 1 of 3 as B answers first, needing all of them as it says [all three to confirm].
2. “And right now, mid-flight, node C dies. The copy aimed at it thuds into a dead machine.”
   Node C goes grey and cracks as the voice says [node C dies]; the copy card aimed at it thuds against it and stops dead as it says [thuds into a dead machine]; D still confirms and the counter reads 2 of 3.
3. “The strict move is to give up and return an error. Consistency protected, availability sacrificed — one corner of the C-A-P trade.”
   A red banner stamps on the ring as the voice says [return an error] with the counter stuck at 2 of 3; a small label ties it to a corner of a triangle as it says [availability sacrificed].
4. “Dynamo, the paper the primer links to, takes the other corner. Stay available. Bend the quorum. They call it a sloppy quorum. A stand-in may take the write, so chapter four's overlap is no longer guaranteed.”
   The red banner swaps to green on the other corner of the triangle as the voice says [Stay available]; a label slides in under the ring as it says [sloppy quorum], reading the rule: the first N healthy nodes.
5. “The dying copy doesn't vanish. It keeps walking clockwise, past the dead machine, and past D, which has a copy of its own, to the next healthy node: node E.”
   The stuck copy card lifts off the dead C and walks clockwise around the ring as the voice says [walking clockwise]; it passes D, which lights with its own copy as it says [a copy of its own], and lands on E as it says [node E].
6. “But E isn't pretending to be C. The write carries a hint — a sticky note that says: this really belongs to C. E keeps it in a side pocket.”
   A yellow sticky note reading for C appears stuck on the card as the voice says [a hint]; E opens a small drawer on its side and the card slides in as it says [side pocket].
7. “E acknowledges, the count reaches three, and the write succeeds, right in the middle of the failure. Availability held.”
   E lights and sends a green check back as the voice says [E acknowledges]; the counter fills to 3 of 3 and a green success stamp lands on the ring as it says [the write succeeds], with the dead C still grey.
8. “When C comes back, it has missed the write, so a read there can be stale. Then E hands the hinted write home, and the side pocket empties.”
   C lights again, empty, with a dim old v1 card as the voice says [C comes back], tagged stale as it says [a read there can be stale]; the sticky-note card travels from E back to C as it says [hands the hinted write home] and E's side pocket closes empty.
9. “Every replica of our key agrees again. That's eventual consistency doing what the name promises — with hinted handoff as the courier.”
   B, C and D all show the same v2 card side by side with equal brightness as the voice says [agrees again]; the sticky note becomes a small courier icon and a glow runs along the arc as it says [hinted handoff].
10. “And that is the interview answer, end to end. A key becomes a point on a ring; the ring gives it a home and two understudies; two dials decide how much certainty each read and write buys.”
   A recap builds on the ring: the orange chip as a dot on the ring as the voice says [a point on a ring]; B is highlighted with C and D shaded behind it as it says [a home and two understudies]; the W and R dials appear above as it says [two dials].
11. “And when a machine dies holding your write, a hint walks the data around the corpse and back. Partition, replicate, tune, survive — now go design a key-value store.”
   One last time the hint card walks the arc around the dark C and back as the voice says [around the corpse]; four words light around the ring as it says [Partition, replicate, tune, survive]. Last frame: the ring with four words around it and nothing else.
