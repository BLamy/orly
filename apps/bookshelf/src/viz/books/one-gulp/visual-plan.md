# One Gulp: what is drawn

The plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.

A near-black stage, sparse and flat, no logos and no real product marks. Cyan is source, amber is FTLC, grey is the old way, violet is contamination. Large objects, very little text. Sheet and function counts are illustrative everywhere.

- **sheet**: A thin, softly glowing rectangle with a few short lines of code text on it. Always pale cyan. One sheet is one source file. (#7fd7ff)
- **block**: A dark, opaque, slightly rounded slab with a thin grey seam and no visible text. It stands for an object file: sealed machine code. Always dark grey with a lighter edge. (#3a3f4a)
- **volume**: One large translucent cube, glowing amber, with lines of text visible inside it. It is the whole program. From chapter 2 on it is on stage the whole time. (#f2b04c)
- **cell**: A small glowing cube inside the volume: one function. Turns white while a core works on it, then dark and hollow when finished. (#ffe3a8)
- **core lights**: A row of small round pips along the bottom of the stage. Each lit pip is a core at work. (#8be9a8)
- **clock**: A thin white arc that fills, with large white digits. The old way gets a grey arc; FTLC gets an amber one. (#ffffff)
- **ghost pipeline**: The old way: plain grey machines and a steel clamp (the linker), faint outlines only from chapter 2 on. (#6b7280)
- **stain**: A violet haze that seeps from one sheet's edge onto another and changes some of its letters. Used only for files disturbing each other. (#b48cff)

## 1. Nineteen Minutes, Two Seconds

A stack of glowing cyan sheets of source text on a near-black stage. The old way plays out: each sheet slides into its own plain grey machine and leaves as a dark sealed block with no text on it; a steel clamp bolts the blocks into one lump. Two clock arcs sit beside it, a grey one that crawls and an amber one that is done almost at once. The last frame: one dark sealed block alone on the stage, with a crack in its side showing lines of glowing text inside, and the question faint above it.

0. “A compiler turns the source code you wrote into a program a machine can run. On the makers' page, GCC, a popular one, takes just over nineteen minutes to build the database RocksDB.”
   Black stage. A cyan sheet of code text floats in. On [compiler] it slides into a plain grey machine and a small dark program shape drops out the other side. A thin grey clock arc fills on [nineteen minutes] and stops at 19:07.
1. “FTLC, a new compiler from a company called Rysana, is shown doing the same build in just under two seconds.”
   Beside the grey arc, a second amber arc fills almost instantly on [just under two seconds] and stops at 1.98 s while the grey arc is barely moving. A small amber tag reads FTLC.
2. “Those are the makers' own numbers. And GCC and its rival Clang were held to one thread, while FTLC uses every core it can. Keep that in mind.”
   Both arcs get a label. The grey arc gets a single lit pip on [one thread]; the amber arc gets a whole row of lit pips along the base on [every core]. A small tag appears: maker's numbers.
3. “Here is how a normal build works. It handles one file at a time, and each file reads its headers: shared files that many source files include.”
   The clocks fade. The cyan sheet comes back and a grey machine reads it. On [headers] a smaller sheet labeled header is stamped on top of the first sheet; as three more sheets arrive, the same header sheet is stamped on each of them again.
4. “Each file is then turned into an object file: a sealed block of machine code, with the source left behind.”
   Four sheets slide, one each, into four grey machines. Each leaves as a dark opaque slab on [object file]; the glowing text drops away behind each slab and fades.
5. “A second program, the linker, then bolts all the blocks together into the finished program.”
   A steel-grey clamp slides across the stage on [linker] and squeezes the four dark slabs into one long lump labeled program. The old way is now complete: sheets, machines, slabs, clamp.
6. “FTLC's makers say they removed that pipeline: no headers read again and again, no object files, no linker. One process turns source into a finished program.”
   The machines and the clamp fade to faint outlines on [removed]. The dark slabs dissolve on [no object files]. Where the outlines were, a single warm amber volume glows on [One process].
7. “That is the bet: no pipeline, one look at the whole program. The makers credit it for the speed. The costs, in our reading, come from the same choice.”
   All the cyan sheets slide at once toward the amber volume on [the whole program]. On [costs] small blank dark price tags attach to the volume's edges.
8. “So what do you give up to compile a whole program in one gulp?”
   The amber volume sits large in the middle. On [give up] one corner of it peels away as a dark shape. The question fills the top of the stage in big type.
9. “A first clue is odd. Ask FTLC for an object file, and the block you get back has no machine code in it.”
   Everything dims except one dark slab. On [object file] a crack opens down its side and, on [no machine code], lines of glowing cyan text show inside it. The stage ends on that cracked slab.

## 2. Everything In One Gulp

The cracked block from chapter 1 opens like a lid and its text spills out as sheets. All the sheets slide into one large glowing amber volume, the program. The volume splits into hundreds of small cells, one per function, and a row of core lights lights them one by one; each cell sends a thin strip of machine code to the floor and goes dark. The last frame: a dark, hollow shell of spent cells above one bright finished bar, the executable, with a single core light left on.

0. “Ask FTLC for an object file with the dash c flag, and open it. There is no machine code. The source text is in there.”
   The cracked slab from last chapter opens like a lid on [open it]. Inside there is no strip of machine code, only glowing lines of cyan [source text].
1. “It holds the path, the build options and the full source text. The docs say to treat it as source.”
   Three labeled tabs peel off the glowing text: path, options, source. On [full source text] the text brightens. A stamp reads treat as source.
2. “Nothing becomes machine code at this step. FTLC parses the file, stops at any error, then wraps its text in an envelope: an ordinary object file.”
   A quick scan passes over the glowing text on [parses]. Then a thin envelope shape closes around the text on [envelope], and a standard-looking dark slab outline forms around it. No amber glow appears anywhere.
3. “At the link step it opens every envelope, pulls all the source into one text, and reads the lot once, as a single program.”
   Four envelopes slide in from the left and, on [opens every envelope], split open. The sheets pour out and, on [one text], slide together into a single large glowing amber volume: the program.
4. “With several C plus plus files in one command, a shared header can be read once and reused. Reuse once rejected valid code, a user found; 0.4.24 fixed that.”
   Three stamped copies of a small header sheet on the volume's faint source outlines vanish on [read once]; a single header stamp stays on the volume and a thin line fans out from it on [reused]. On [rejected valid code] the line flickers red for a beat, then steadies on [fixed].
5. “FTLC ships its own C and C plus plus libraries. Their headers were split into words and symbols when FTLC was built, and are stored inside its own program.”
   At the base of the volume sits a dense block of tiny pre-cut glowing pieces, already chopped. On [inside its own program] it is shown embedded in a frame labeled the compiler itself, and it does not need to be cut again.
6. “Now the program is one big pile in one place, and FTLC splits it up by function, not by file.”
   The volume cracks on [splits it up] into hundreds of small glowing cells, each one a function; a few flicker with made-up names. The word [function] sits large for a beat.
7. “Each function goes to whichever core is free. The core optimizes it, turns it into machine code, and hands the result on.”
   A row of core lights glows along the base. A cell lifts toward a free light on [whichever core is free], brightens white as the core [optimizes it], and a thin strip of machine code runs off to the side on [machine code].
8. “Then the core frees that function's memory. Functions that turn out identical can be compiled just once.”
   A finished cell goes dark and hollow on [frees]; its machine-code strip stays. On [just once] two cells with matching glow merge into one, a single strip of code serving both.
9. “The finished executable is written straight out. No separate tool, like a linker, runs in between.”
   All the strips drop to the floor and fuse into one bright bar on [written straight out]. The faded clamp from chapter one stays a ghost beside it on [linker], untouched.
10. “And because it is all one module, FTLC can inline across files. Inlining pastes a function's body where it is called.”
   Two cells that came from different sheets, one with a pale cyan edge and one with a deeper cyan edge, slide together on [inline]; the small one melts into the call site of the other on [pastes].
11. “One suspicion remains. In the makers' race, FTLC had every core and GCC had one. A fair race takes the cores away.”
   The row of core lights along the base begins to flicker. On [takes the cores away] they go out one by one until a single light is left, and all the volume's cells queue up for it.

## 3. Taking the Cores Away

The amber volume stands at left with its row of core lights; at right is a race clock and a dim ghost of the old way, grey blocks and a clamp, with its own grey counter. The core lights go out until one remains while the counters run. The last frame: the volume with one lit core light, its counter frozen at 0.32 s, beside the ghost whose grey counter is frozen at 18.5 s.

0. “An independent blogger tested FTLC's first release on an old laptop, building real programs with the same optimization flags for every compiler.”
   A small old-laptop shape appears beside the volume on [old laptop]. Three nameplates, GCC, Clang and FTLC, each get the same tag on [same optimization flags].
1. “They timed FTLC twice: once with all its cores, and once held to one thread. GCC and Clang had one thread each.”
   The row of core lights is fully lit. On [held to one thread] all but one go dark. On the ghost side, one lit pip stays lit throughout.
2. “First, LZ4, a compression library. GCC needed 18.5 seconds to build it.”
   On [GCC] the ghost's grey counter starts and runs up to 18.5 s on [18.5 seconds]. A label LZ4 sits on the sheet that feeds both sides.
3. “FTLC, held to one thread on the same machine, needed 0.32 seconds.”
   The volume, with one core light, counts up to 0.32 s on [0.32 seconds] and stops while the grey counter is still climbing.
4. “Lua, a scripting language: 10.5 seconds with GCC, and 0.49 with FTLC on one thread.”
   A second sheet labeled Lua feeds both sides. The grey counter stops at 10.5 s on [10.5 seconds]; the single-core volume's counter stops at 0.49 on [0.49].
5. “So the cores can't be the whole story, though a parallel GCC would narrow the gap on programs with many files. The makers credit the missing pipeline. The blog gives times, not causes.”
   The ghost pipeline, faint grey machines and a clamp, sits beside the volume. On [parallel GCC] a second grey pip lights and a thin grey bar shortens a little. On [missing pipeline] one grey slab on the ghost side flickers out and the clamp does the same. The volume stays lit.
6. “The programs it built ran at about the same speed as the others'. FTLC wasn't always ahead, and the blogger says so.”
   Three thin bars of nearly equal length stand over the volume on [about the same speed]; for one of the benchmarks the amber bar is clearly the longer on [wasn't always ahead].
7. “A second tester, on a small shared virtual machine, built SQLite and the core of a text-formatting library. FTLC was about twelve and a half times faster than Clang on both.”
   A second, smaller grey stack, Clang's, appears beside the ghost on [SQLite]. On [twelve and a half times] the volume's counter finishes while Clang's bar is about twelve and a half times as long.
8. “The makers' headline, 405 times faster to build, is a geometric mean, a kind of average for ratios, with one bar per project, each against GCC. Other programs, other machines, other answers.”
   A tall bar labeled 405 times towers at the side on [405 times], then folds down into a row of many short bars on [one bar per project], each tagged GCC. The earlier 12.5 test is not one of these bars. A label reads a sketch, not data.
9. “On that same SQLite build, FTLC's program came out the largest of the three compilers' outputs. The makers' claim of smaller programs is an average over their own projects, against GCC.”
   Three slabs of different length lie on the floor, FTLC's, Clang's and GCC's. On [largest of the three] the amber one is the longest.
10. “Those were all full builds. Change one small thing and build again, and the picture is different. That goes on the bill.”
   The clocks reset to zero. A single small cell near the edge of the volume turns white on [one small thing], and the stage holds on the volume with its single core light.

## 4. What Won't Go In

The amber volume again. A dark sealed block with no glow inside bounces off its side. One cell near the edge turns white and then every cell in the volume goes dark and relights, from first to last. Two sheets inside glow side by side and a violet stain seeps from one onto the other. The last frame: the clean volume at the center, the sealed block waiting outside it, a faint violet edge on one sheet, and the words self-contained, from source.

0. “Now the bill. First, prebuilt libraries can't go in. FTLC links only what it compiles, so dependencies must come as source.”
   A dark sealed slab, with no glow inside, slides toward the volume from the right. On [can't go in] it strikes the surface and bounces off with a dull ring; the volume stays whole.
1. “The blogger's own library needs OpenMP, for threads, and OpenBLAS, for fast math. FTLC has no OpenMP and takes no prebuilt libraries, so it was out.”
   Beside the first slab two more dark slabs, labeled OpenMP and OpenBLAS, sit outside the volume. On [it was out] a thin line crosses them.
2. “Second, edits. One user got a game's full build down to about a second, against twenty with Clang. After one edit, Clang took 400 milliseconds. FTLC redid it all.”
   A single bright flash lights every cell of the volume at once, and beside it the ghost stack of Clang takes much longer to fill on [twenty]. Then one cell near the edge turns white on [one edit]; the ghost relights only one slab on [400 milliseconds], while on [redid it all] every cell of the volume goes dark and relights, first to last.
3. “Third, files disturb each other. The project's own bug list says files built in one command share one parser so one can change what another sees.”
   Two sheets glow side by side inside the volume. On [share one parser] a thin cord joins them. On [change what another sees] a violet stain seeps from one sheet's edge onto the other and changes some of its letters.
4. “One report: a file links fine alone, but fails when linked with a second file that includes a system header.”
   One sheet, clean on [alone], sits in the volume. A second sheet is pushed in beside it on [linked with a second file]; a violet stain spreads from the second sheet's header corner onto the first, and a red error mark appears on the first sheet on [fails].
5. “Fourth, a design choice. A function pointer, which holds a function to call later, is a small number in FTLC. A generated dispatcher turns it into a call.”
   A cell reaches out with a thin thread ending in a small number on [small number], an example. The thread goes to a small amber switchboard, a list of cases, that routes it to the right cell on [into a call]. The words function pointer sit above.
6. “The dispatcher works from a list of possible targets. In one open bug, a call silently does nothing; the reporter traced it to a method missing from the list.”
   A signal arrives at the switchboard and vanishes without a sound on [does nothing]; a small tag reads no error message. One cell in the volume stays dark on [missing], with no line from the switchboard to it.
7. “One tester's verdict: monitor. Of one library's 21 test programs, 10 didn't compile; the rest passed. Some bugs have been fixed since; others are open.”
   A tray of twenty-one small test squares, ten of them red outlines on [10], eleven green. A stamp on the volume reads monitor. A fresh amber patch seals one corner of the volume on [fixed]; another corner stays cracked on [others are open].
8. “Our advice: try it on self-contained programs built from source, and check the results with a second compiler. Wait if you need prebuilt libraries or quick edits.”
   The volume sits at center, bright. On [self-contained programs] the sheets inside it are all cyan; on [prebuilt libraries] the dark slab outside is gently dimmed and on [quick edits] the white edge cell is dimmed too.
9. “So the answer: you give up prebuilt libraries, fast rebuilds, and walls between files. The pipeline was slow, but it kept things apart.”
   The three costs light one after another on the volume's edge: the dark slab outside on [prebuilt libraries], the white edge cell on [fast rebuilds], the violet haze between two sheets on [walls between files]. On [pipeline was slow] the amber volume brightens in full. On [kept things apart] the old grey slabs show once more as faint outlines around the volume, each in its own walls, then fade; the last frame is the volume alone with its three costs.
