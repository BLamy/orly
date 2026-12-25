# The Social Feed: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

Dark, calm stage; one big object fills most of the frame and everything else is small beside it. Purple always means the tweet, amber always means the cache, coral always means the celebrity. Words on screen are large (a name, a number, a few words). Motion is slow and follows the voice: things travel along one path left to right, and counters climb as the words are spoken. Made-up example values are tagged 'an example' or 'made-up names' on screen.

- **The tweet**: a rounded card with a purple edge and a small id tag in the corner; a copy is the same card, smaller and paler (#6a3f9e)
- **Home timeline**: a tall column of narrow strips, newest on top, one strip per tweet; each strip is a short tweet id in monospace (#d89a2b)
- **Memory cache**: a wide amber-edged slab that home timelines sit inside; always labelled 'memory cache' (#d89a2b)
- **SQL database**: a slate-blue cylinder, the one place full tweets are kept (#3f5f8f)
- **Follower**: a small pale grey dot; active followers are bright, inactive ones are dim (#b9b9c4)
- **Celebrity**: the same kind of account, drawn three times larger, with a coral ring around it (#e0603f)

## 1. Written Once, Read Relentlessly

One huge tweet card in the middle of the stage. First it is written once (one mark). Then reads pile onto it: eye ticks and a crowd of follower dots around it. Then the card steps aside to the left and two tall bars grow beside it, writes per second against reads per second, until they become one tile against seventeen tiles, tipped like a scale. The last frame: one fat write tile marked 'once, at write time' on the left, seventeen thin read tiles marked 'cheap' on the right, and the word 'fan-out' under the fat tile.

0. “Here is one tweet: hello world. It gets written exactly once, by one person.”
   The big tweet card is empty; the words [hello world] type into it. An author dot sits beside it. A single tick stamps beside the card when it is [written exactly once]: 'WRITES: 1'.
1. “But it doesn't get read once. Every follower who scrolls past reads it — today, tomorrow, every refresh.”
   Around the card, follower dots appear one by one. Each time one [scrolls past], an eye tick lands on the card and the read counter goes up. When the voice says [every refresh], the same dots light up again and the counter keeps climbing while the write counter stays at 1.
2. “In 2013, Twitter reported about five hundred million new tweets a day — about six thousand writes every second.”
   The card slides to the left and shrinks. A bar rises at its side. The label [five hundred million] writes 'new tweets per day' above it, then the bar is marked with [six thousand] writes every second, the bar's height.
3. “Reads dwarf that: the design assumes two hundred fifty billion read requests a month, about a hundred thousand every second.”
   A second bar shoots up next to the writes bar, far taller. [Reads dwarf] that: the writes bar looks tiny beside it. Its label appears: [two hundred fifty billion] read requests a month, with the tag that this is the design's assumption. The bar's top reads [hundred thousand] a second.
4. “Side by side, the imbalance is the design brief: seventeen reads arrive for every write, before anything goes viral.”
   Both bars melt into tiles of equal size, side by side, each with its name: one tile marked WRITE, and a row of [seventeen reads] tiles. The row is counted aloud, 1 to 17, as the tiles light. The caption under them shows the sum. Nothing spikes, since this is the ordinary case, [before anything goes viral].
5. “And averages hide the skew. One tweet from a big account is read thousands, even millions of times. It was still written once.”
   A new, much larger card with a coral ring appears: a [big account]. Dots swarm around it and its read counter runs from thousands into [millions of times] while a single tick sits beside it: [still written once]. The tag says this is an example.
6. “So the system is read heavy, and the rule follows: optimize for fast reads, even if writes must do extra work.”
   The 1-write and 17-read tiles tip like a scale toward reads: the system is [read heavy]. Two chips appear, one on each side: on the reads side 'fast' under [optimize for fast reads]; on the writes side 'allowed to do more' under [extra work].
7. “The whole design is that one trade. Do the expensive part once, at write time, so every read is cheap. That move is called fan-out.”
   The single write tile swells fat and glows: the [expensive part once]. The seventeen read tiles thin out until they are slim lines: [every read is cheap]. Then the word [fan-out] writes itself under the fat tile with two words beside it: 'copy to every follower's feed'. Last frame: the fat tile marked 'once, at write time' on the left, the seventeen slim tiles marked 'cheap' on the right, 'fan-out' under the fat tile.

## 2. Fan-Out on Write

The write path drawn as one long pipeline that the tweet travels along from the phone on the left. At its centre sits one large object: the fan-out service, a hub. The tweet card enters it, then it fans out into a tall wall of follower home timelines in the memory cache on the right. At the end of the chapter that wall is the picture: every active follower's list holds the new tweet id on top, inactive ones are dim, and no eye is open.

0. “You hit tweet. Your phone posts it to a web server, which hands it to the write service.”
   A phone at the left; a thumb [hit tweet] and the purple tweet card lifts off the screen. It slides to a box 'Web Server' and then to a box 'Write API' as the voice says [web server] and [write service]. Both box labels are shown, so 'write service' and 'Write API' are seen to be one box.
1. “The easy half comes first: the tweet is stored once, as a row in a relational database. That row is your own user timeline.”
   From the Write API a short arrow drops the card into the blue SQL cylinder: the tweet is [stored once]. In the cylinder, one row lights up with the card's id (987) and author (123): a row in a [relational database]. A bracket around that row reads [your own user timeline].
2. “Then the write service calls the fan-out service. Its whole job is delivery — getting this tweet into every follower's feed.”
   The pipeline continues to a big hub, the [fan-out service], which grows to fill the centre of the stage; the card goes inside it. Beside the hub a tall empty column appears with two words of explanation: 'home timeline = the feed you scroll'. The hub's job is written in two words, [every follower's feed], as thin lines sprout from it toward the right.
3. “Step one: ask the user graph service who follows this account. The follower list comes straight out of a memory cache.”
   A small box [user graph service] sits above the hub; a question mark pulses and an arrow carries 'who follows this account?' to it. It answers with a list of dots, taken from a wide amber slab marked [memory cache]: the [follower list] floats down into the hub.
4. “Step two is the fan-out itself: push the tweet's id onto every follower's home timeline, each one a list held in the same memory cache.”
   Out of the hub, one copy of the tweet's id per follower: a wide fan of lines lands on a wall of tall lists. Each [push the tweet's id] sends a small id strip that drops onto the top of one [home timeline] list, newest first. The wall of lists sits inside the amber slab, the [same memory cache].
5. “Zoom in. One possible layout makes each entry tiny — seventeen bytes: tweet id, author id, one byte of metadata. The text itself lives elsewhere, not in the list.”
   The camera zooms into one strip from one list until it fills the stage. The strip splits into three cells: tweet id, author id, and metadata. The voice says [seventeen bytes]: the cells' widths are 8, 8, and 1 and the total 17 lights up. The text is not in the strip: a thin arrow from the strip to a small box 'tweet text' is crossed out, and the card with the text sits in the blue database with the note [lives elsewhere].
6. “The price is linear: a thousand followers cost a thousand lookups and inserts. Remember that — it becomes a problem later.”
   Back to the wall: a counter starts at 0. [The price is linear]: for a follower count of 1,000 the counter climbs to 1,000, one tick per follower. The label '[lookups and inserts]' sits on the counter. The hub is circled with a small flag that says 'remember this': the [becomes a problem] later.
7. “The same write also feeds the search index, parks media in the object store, and queues up push notifications.”
   Three more lines leave the hub, each to its own small box: the [search index], the [object store] holding a picture, and a queue feeding [push notifications] to phones. They are small beside the hub, which stays the large object.
8. “Step back and notice the state we're left in: every active follower's feed already contains this tweet, and nobody has read anything yet.”
   The camera pulls back to the whole wall of lists. The bright lists, the [active follower's] ones, each show the purple id on top. A few dim lists on the edge are empty and tagged 'inactive: could be rebuilt later'. Every eye icon over the wall is closed: [nobody has read] anything. Last frame: the wall, active lists filled, dim lists empty, all eyes shut.

## 3. The Home-Timeline Cache

The read path, with the home timeline list as the one large object. First a phone pulls to refresh; a heap of tweets from many accounts is built on demand and buckles. Then the picture swaps to the cached list of ids, a tall skeleton of strips with empty text and name areas. The refresh request travels to it in one hop, and the strips fill with text and names. The last frame: the same list, filled, capped at a few hundred entries, with an arrow from the blue database to show a returning user's list being rebuilt.

0. “Now the other side. You open the app and pull to refresh — and the design assumes a hundred thousand reads every second.”
   A phone fills the left; a thumb pulls the screen down: [pull to refresh]. Dozens of other phones appear behind it, then thousands as a wave, with a counter reading [hundred thousand] reads a second.
1. “The naive plan builds your feed on demand: query everyone you follow, collect their recent tweets, then merge and sort the pile.”
   Four example accounts appear in a ring. Arrows go from the phone to each as it [query everyone you follow]; their recent tweets are [collect their recent tweets] into a heap in the middle. Then the heap is [merge and sort] into one tidy line. Account names are made up.
2. “Do that on every refresh and the same work is redone forever. At a hundred thousand reads a second, the naive plan repeats that build a hundred thousand times a second.”
   The same build runs again, and again, a stack of identical copies of the work: [same work is redone] every refresh, the stack growing taller with the counter 100,000 a second. The stack starts to lean and bend, and turns red as [a hundred thousand times a second] repeats.
3. “But the feed's skeleton already exists. Chapter two built it at write time, and the memory cache holds its list of tweet ids.”
   The collapsing heap fades away. In its place, from the amber memory cache, rises a tall [skeleton]: a list of strips each holding just an id, with empty, outlined areas where text and a name will go. The list's label reads [list of tweet ids], and the cache is named beside it.
4. “So the read service asks the timeline service, and the timeline service grabs your list in one constant-time lookup, no matter how many people you follow.”
   The request leaves the phone and travels as a small dot: first to a box 'Read API' (the [read service]), then to the [timeline service], which reaches the skeleton list and grabs it in [one constant-time lookup]. A pair of examples slides beside it: someone who follows 10 accounts and someone who follows 2,000 get the same single hop, as in [no matter how many people you follow]. 'O(1)' is written with its meaning.
5. “The list holds ids, not tweets. One batched lookup swaps tweet ids for text, another swaps author ids for names. A skeleton becomes a feed.”
   The skeleton's empty areas fill. [One batched lookup] goes to a box 'Tweet Info Service' and every tweet id strip gets its tweet text. [another swaps author ids for names]: a second batched lookup goes to 'User Info Service' and the author ids become names. By [A skeleton becomes a feed] the list is a full feed on the phone. The tweets and names are made up.
6. “That's the trade, closed: writes did linear work so that the timeline lookup stays constant, and reads outnumber writes seventeen to one.”
   A chart with two lines over 'followers' and 'people you follow'. The write line climbs: [linear work], 1,000 followers = 1,000 inserts. The read line, for the cost of finding your list, stays flat as the number of accounts you follow grows: don't grow. Beside the chart the 1-to-17 tiles from chapter one return, and the voice's [seventeen to one] lights them.
7. “The cache stays lean: a few hundred entries per feed, active users only. Go quiet for a month and the design could have your list rebuilt from the database when you return.”
   The filled list is trimmed to a window of [a few hundred entries]: older strips fall off the bottom. Only bright, [active users only], lists stay in the cache. A calendar of 30 days empties for a dim user, whose list disappears; when the user returns, an arrow from the blue database could rebuild the list: [rebuilt from the database]. Last frame: one filled list with a cap marker 'a few hundred', and the database arrow marked 'back after 30 days: could rebuild'.

## 4. The Celebrity Problem

One large crowd of follower dots around an account. First the account is ordinary and its crowd tiny; then it is the celebrity and the crowd is millions of dots with the wave of delivery crawling across it. The crowd is the large object: it first shows the fan-out being slow, then the fan-out is switched off for the celebrity and the crowd stays still, and finally a merged feed is zipped together from two columns. The last frame: three words at the top of the board, 'fan out: most accounts', 'cache: active feeds', 'merge: the few', over the merged feed.

0. “Chapter two hid an assumption: fanning out is cheap because the average tweet reaches about ten followers.”
   A small account with a ring of about [ten followers]. One tweet leaves it, and ten small dots light up, 10 inserts, done at once. The label reads the [average tweet] reach, tagged as the design's assumption.
1. “Then a celebrity tweets. Millions of followers means millions of inserts, and one tweet can take minutes to finish delivering.”
   The account swells into a coral-ringed [celebrity tweets] account; the crowd around it grows to a vast cloud. The delivery wave sets off across it and crawls: an insert counter climbs toward 5,000,000 as the voice says [millions of inserts], and a timer arc sweeps for [minutes]. The 5,000,000 is tagged as an example.
2. “Minutes are enough to break conversations: a reply can finish fanning out before the original, so feeds show an answer with no question.”
   Two feeds are drawn as phones. While the wave is still crawling, a reply card ('made-up reply') lands in one of them before the original card does, so the feed shows [a reply can finish fanning out] first. The phone's feed ends up showing an [an answer with no question]: the reply, with a gap where the original should be.
3. “One fix is a hybrid. Most accounts keep fanning out on write, exactly as before — their audiences are small enough.”
   The vast crowd shrinks back to a field of many small accounts, each with its small crowd, each fanning out as before. A tag says [Most accounts keep fanning out on write]. A line [hybrid] names the new mixed plan. The words 'small enough' sit under the many small crowds.
4. “But highly followed accounts skip the fan-out entirely. Their tweets stay in one searchable place instead of being copied millions of times.”
   Back to the celebrity. The wave of fan-out lines out of it is cut: they [skip the fan-out] and the crowd stays still. Instead its tweets stack in a single column marked 'search index', [one searchable place]. Ghost copies, faded and crossed out, show what is not done: no [copied millions of times].
5. “At read time, the timeline service merges the two: your precomputed list, plus a live lookup of the stars you follow, re-ordered at serve time.”
   Two columns slide together over a phone: on the left your list, [precomputed list], 'built in advance' by fan-out; on the right the celebrity's column, a [live lookup]. The Timeline Service [merges the two] like a zipper, [re-ordered at serve time] into one feed by time, 09:41, 09:43, 09:44, 09:47, 09:50, 09:52. The same re-ordering would put a reply behind its original.
6. “Everyone gets the part they need: writes stop waiting on the loudest accounts, reads stay near constant for most people, and only the loudest voices cost a merge at read time.”
   On the board: the celebrity's long timer has disappeared, [writes stop waiting] on it. The flat read line from chapter three returns, [reads stay near constant]. In the merged feed only the celebrity cells are highlighted coral: these are what [cost a merge], and every other cell is plain.
7. “That's the social feed, as far as this design goes. Written once, read relentlessly: fan out to most accounts on write, cache active feeds, and merge in the few when someone looks.”
   The board clears to one clean image: the merged feed in the middle with three short labels over it, one for each part: most accounts [fan out to most accounts] on write, active feeds [cache active feeds], the few [merge in the few]. The words [Written once, read relentlessly] sit across the top. Last frame: this board, with the closing question from the start, 'who should do the work?', answered in two words under it: 'both, split'.
