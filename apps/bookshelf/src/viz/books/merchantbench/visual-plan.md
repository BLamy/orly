# The Long Game: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Calm, large, flat shapes on a dark background. One big object per chapter fills most of the stage and changes slowly. Text is large and short: a name, a number, a few words. No tiny labels. Money is always green in and red out. Anything hidden from the agent is drawn as fog or a dark sealed box.

- **The store**: a small shopfront tile with a striped awning and a shelf, always labelled by what it holds (cash, listings, orders) (purple #6a3f9e)
- **The order**: one parcel card with three lines on it and a small order_id tag; it turns red when late and carries a sealed question-mark box until its outcome is known (amber)
- **Cash**: a stack of coins and a horizontal bar; coins leave in red, return in green (green for money in, red for money out)
- **The year**: a ring of 365 day ticks in chapter 1, and the same year unrolled as a long band of 12-hour windows in chapter 4; a lit window means the agent acted, a dark one means it did not (purple, lit windows bright)
- **The agent**: a small round figure with a headset, standing on the left of any glass wall (blue)

## 1. A Year Is the Task

One huge year ring (365 day ticks, the store tile in the middle). A bright marker walks around it hour by hour, fog lies on the half it has not reached, a wake spreads forward from an early choice, and at the end the ring closes around one ledger.

0. “This benchmark does not ask for one clever purchase. It asks an agent to keep one store coherent for a simulated year.”
   The ring of 365 day ticks draws itself around the purple store tile. First a single bright dot flashes on the ring and fades: that is the [one clever purchase]. Then the whole ring fills in a full circle and the store tile pulses [one store coherent for a simulated year].
1. “The environment advances one hour at a time, for eight thousand seven hundred sixty control steps.”
   A bright marker starts at the top and steps around the ring [one hour at a time], one tiny tick per step. A big counter in the middle runs up and lands on [eight thousand seven hundred sixty] as the marker finishes the circle.
2. “Demand, suppliers, and orders move every hour, while the agent receives a decision window only once every twelve hours.”
   Three thin streams, [demand], [suppliers] and [orders], pulse into the store at every tick of the marker. Every twelfth tick a bright gate with the little blue agent figure opens on the ring [a decision window only once every twelve hours]; between gates the agent figure sits idle. The counter shows how many gates the year has.
3. “The state is only partly visible. Future demand, hidden risks, and recovery schedules stay behind the observation boundary.”
   Grey fog rolls over the half of the ring the marker has not reached [only partly visible]. Ghost outlines inside the fog name what is hidden: [future demand], [hidden risks], [recovery schedules]. A thin bright line at the marker is the [observation boundary]: everything ahead of it is fog.
4. “An early listing choice changes later demand, so one action leaves a wake through orders, cash, and store rating.”
   Early on the ring a small product tile pops in [an early listing choice]. From it a wake spreads forward along the ring in three colour bands that widen as they go: [orders], [cash], [store rating]. The wake keeps reaching later parts of the ring [one action leaves a wake].
5. “At the year boundary, new demand stops, but unresolved orders keep moving until every terminal settlement lands.”
   The marker reaches the top again [year boundary]; a gate closes across the ring and the demand stream stops. A few order dots that are already on the way keep drifting past the gate [unresolved orders keep moving] and land one by one in the ledger in the middle [every terminal settlement lands].
6. “The score is not a streak of short wins. It is terminal net assets after the whole ledger closes.”
   Small bright dots all along the ring [short wins] go dim and grey. The ledger in the middle grows to fill the centre and closes like a book [the whole ledger closes], showing one slot: the final net assets.
7. “That is the benchmark’s wager: a long episode matters only when the past keeps constraining the future.”
   The early wake from the first listing is lit again along the whole ring and reaches all the way into the closed ledger [the past keeps constraining the future]. Last frame: closed ring, wake from the early listing running into the closed ledger.

## 2. Cash Leaves Before the Truth Arrives

One large order parcel rides a long horizontal rail from ordered to settled, with the store's cash bar above it. The same parcel is followed for the whole chapter; its sealed question-mark box opens at the end.

0. “A new customer order commits procurement cash immediately, before the store knows how that order will end.”
   The big order parcel drops onto the left end of the rail [a new customer order]. Right away a chunk of the green cash bar above it slides off in red [commits procurement cash immediately]. A sealed box with a question mark sits on the parcel [before the store knows how that order will end].
1. “The simulator auto-purchases the order from the chosen listing, and the lifecycle begins in the ordered state.”
   A stamp reading [auto-purchases] hits the parcel and it clicks onto the first stop of the rail, lit and named [ordered state]. The full rail of five stops is drawn faintly ahead: ordered, late, shipped, delivered, settled.
2. “If dispatch misses the forty-eight-hour promise, the order turns late, pays a penalty, and still keeps moving.”
   A ring timer on the parcel fills up to a dashed deadline line labelled [forty-eight-hour promise]. The timer passes it; the parcel turns red [turns late] and one small red coin drops out of the cash bar [pays a penalty]. The parcel keeps sliding right [still keeps moving].
3. “Supplier dispatch moves it to shipped, then logistics carries the same order to delivered.”
   The same parcel rolls along the rail and passes the [shipped] stop; then a small truck icon carries it across a long gap [logistics] to the [delivered] stop, which lights up. The order_id tag on the parcel stays the same.
4. “A normal delivery waits up to seven days before revenue returns to the ledger. Each order's wait is drawn at random.”
   Past the delivered stop a shaded stretch of the rail opens, marked [up to seven days]. A random pointer lands somewhere inside it [drawn at random]; two faint ghost parcels land at other spots, showing different waits. Finally the parcel reaches the settled stop and a green coin flows into the cash bar [revenue returns to the ledger].
5. “But the hidden outcome can surface later as a bad review, a refund, or a returnless refund.”
   The sealed question-mark box on the parcel cracks open and three branches fall away from the delivered stop: a one-star card [a bad review], a card with money going back and the parcel coming back [a refund], and a card with money going back but the parcel staying with the buyer [a returnless refund].
6. “Only when the outcome realizes does the agent learn whether the sale stands. Its penalties and the store rating then reveal the full cost of the earlier choice.”
   The chosen branch lights up [Only when the outcome realizes] and three gauges beside it move: the green segment stays on the cash bar [whether the sale stands], [penalties] as red coins out, and a [store rating] dial that drops a notch [reveal the full cost of the earlier choice]. The earlier 3.0 coin from the 48-hour mark stays in place, already paid.
7. “Long-term coherence means tracing that delayed evidence back to the listing and deciding whether the policy should change.”
   A dotted line draws itself from the realized outcome back along the whole rail to the first listing tile at the far left [tracing that delayed evidence back to the listing]. At the listing a small switch flips between keep and change [whether the policy should change]. Last frame: one rail, one parcel, one dotted line back to the listing.

## 3. Twenty-Six Levers, One Store

A big glass wall between the blue agent on the left and the store on the right. The only openings are 26 lever slots in four groups. Each line makes one group glow and shows what comes through it.

0. “The agent works the store through its merchant tools. What the simulator hides, those tools never return.”
   The blue agent stands on the left, the store and a dark box on the right, with a thick glass wall between them [works the store]. A panel of lever slots opens in the wall [merchant tools], the way in by design. The box is named the simulator [What the simulator hides], and a look through the glass stops at the wall [never return].
1. “The default scenario withholds two trend tools, leaving the twenty-six merchant tools used in the paper.”
   The panel fills with 28 slots. Two of them slide out in grey with red tags [withholds two trend tools]: market_brief and hot_search_terms. The remaining 26 stay lit in four colour groups and a big [twenty-six] counter lands.
2. “Sourcing tools reveal current catalog and supplier evidence, but never the hidden hazard or its recovery schedule.”
   The first group, five sourcing levers, glows. Pulling one lights two cards behind the glass, a catalog card and a supplier card, showing [current catalog and supplier evidence]: price, availability, quantity, shipment time. A third card stays black and sealed with a cross [never the hidden hazard or its recovery schedule].
3. “Listing and pricing controls reshape a shelf capped at fifty active products.”
   The listing and pricing levers glow. Behind the glass a big shelf of 50 slots appears; products slide in as a lever is pulled and price tags change [reshape a shelf]. The shelf fills to its last slot and a lid snaps on at [fifty].
4. “Balance, order, performance, and cash-pipeline queries expose money that is available, pending, or still unresolved.”
   The cash and order levers glow. Behind the glass three jars of coins stand side by side, labelled [available], [pending] and [unresolved]; each lever pull lights the jar it reads. The jars' levels are only a sketch.
5. “The memory document can preserve a lesson across the year, but it can preserve a mistaken lesson just as faithfully.”
   A notebook opens in the corner of the panel [the memory document]. A lesson line writes itself in and the notebook stays on screen while a calendar flips through the year [across the year]. Then the same notebook holds a lesson stamped with a red cross [a mistaken lesson], and it stays on the page just the same.
6. “Ending the step closes the decision hook. Those mutations begin shaping demand from the next hour.”
   A lever named end_of_step is pulled [ending the step]; a gate in the wall slams shut [closes the decision hook]. The clock beside it ticks one hour, and the shelf changes behind the glass send a wave into the store [shaping demand from the next hour].
7. “The work is one repeated loop: observe, decide, mutate, close, and revisit when delayed evidence arrives. Coherence is keeping it going, and aimed at the final net assets, all year.”
   A ring of five beads draws around the whole panel and lights in order with the words: [observe], [decide], [mutate], [close], then a long arrow from a late parcel flows back into the first bead [revisit when delayed evidence arrives]. Last frame: the lit wall with 26 levers inside the loop ring.

## 4. Activity Is Not Coherence

One big scoreboard that becomes the year. First two bars rise and are compared; then the stage turns into the year laid flat as a band of decision windows, where lit windows are acts and dark ones are silence; at the end the first bar comes back with its three runs spread around it.

0. “The strongest setup, Qwen with Hermes, averages fifty-nine point four six thousand renminbi in net assets over three runs.”
   A tall chart frame draws. One purple bar rises [The strongest setup] to its top and lands on [fifty-nine point four six thousand renminbi]. A small bracket of three tick marks above it reads [three runs] and the label says it is a mean [averages].
1. “The human mean is two hundred seventeen point six one thousand, from three beginners. The best model reaches twenty-seven point three percent of that.”
   Next to the purple bar a green bar rises [The human mean] to [two hundred seventeen point six one thousand], with three small person icons under it [three beginners]. A bracket from the purple bar to the green one shows [twenty-seven point three percent], with the sum beneath.
2. “Human operators act in every sustained window, while model configurations range from barely one tenth to roughly two thirds or more.”
   The two bars sink down and the stage becomes the year laid flat as three long bands of 12-hour windows. The human band is lit from end to end [Human operators act in every sustained window]. The two model bands show their range as a bar with end labels: from 10.6% [barely one tenth], up to 99.4% and to 66.1% [roughly two thirds or more].
3. “For Qwen under Hermes, effective windows fall from sixty-two to thirty-seven percent between the first and fourth quarters.”
   One more band appears, Qwen under Hermes, split into four quarters Q1 to Q4. In the first quarter many windows are lit and a big label [sixty-two] sits above it. The lit windows thin out quarter by quarter [fall] until the fourth quarter has few and the label reads [thirty-seven percent].
4. “That is an operational coherence failure: intervention fades, and delayed outcomes no longer receive follow-up.”
   The thinning band of windows leaves the same loop ring from chapter 3 narrowing to a small circle [intervention fades]. Late parcels from earlier orders arrive at the edge of the ring and nobody picks them up [delayed outcomes no longer receive follow-up].
5. “Strategic coherence, serving the long goal and fixing what fails, can break while tools keep firing. One false traffic theory shrinks a shelf from forty-seven listings to three.”
   A fresh band appears, lit wherever the agent acts [tools keep firing]. Above it a shelf of 47 tiles stands with a speech bubble: [One false traffic theory], fewer listings means more traffic each. Tiles vanish one by one until three are left. The shelf is labelled day 54 at the start and day 322 at the end.
6. “Another agent declares the store unrecoverable on day one hundred four, then takes no action in three hundred fifty-five of the five hundred twenty-three windows left.”
   The year band returns with a marker at day 104 and a speech bubble [declares the store unrecoverable on day one hundred four]. All 523 windows after the marker are drawn; 355 of them go dark [takes no action in three hundred fifty-five of the five hundred twenty-three windows left]. A counter reads the two numbers side by side.
7. “Across three runs, the steadiest setup varies by only three point three percent of its mean. Top Qwen varies by fifty-five point one, so its fifty-nine point four six is only an average.”
   The purple 59.46 bar from the start comes back. A first row of three dots sits almost on top of each other [varies by only three point three percent of its mean], and a second row spreads far apart [varies by fifty-five point one]; a tag on the purple row reads [only an average]. The dots are drawn as an illustration. Last frame: the two rows with their dots and the line staying alive is not coherence.
