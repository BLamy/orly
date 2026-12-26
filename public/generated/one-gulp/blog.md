# One Gulp

**The compiler:** [FTLC](https://rysana.com/ftlc) · [code](https://github.com/rysana-os/ftlc/tree/2233c5577e30965c7735b2ea15bb3e5c34c0a0a5)

FTLC is a C and C++ compiler from Rysana, released on December 25, 2026. Its maker's page claims builds 405 times faster than GCC 16 at -O3, as a geometric mean over its own projects. This book asks what that speed costs. The makers credit one decision, removing the build pipeline, and in our reading it is also behind most of the things FTLC can't do. It follows the design through the maker's page (rysana.com/ftlc), the code, and the independent reports below. I read the 0.4.24 source at commit 2233c5577e30965c7735b2ea15bb3e5c34c0a0a5; the independent tests used 0.4.22. Nobody ran the compiler for this book.

### Nineteen minutes, two seconds

The maker's page shows a clean -O3 build of RocksDB, a database library: 1.98 seconds for FTLC, 19 minutes 7 seconds for GCC 16. The page's own caption says GCC and Clang ran on one thread, and FTLC uses every core by default. A compiler turns source code into a program; the usual toolchain does it one file at a time, writes each file's machine code to an object file, and has a linker join them. FTLC says it removes that pipeline.

{% viz scene="books/one-gulp/chapter-1" section="chapter-1" cue="0" from="0.000" to="102.178" title="Nineteen Minutes, Two Seconds" %}
{% endviz %}

The makers credit removing the pipeline, and with it looking at the whole program at once, for the speed. This book argues the costs come from the same choice. The question to carry: what do you give up to compile a whole program in one gulp?

### Everything in one gulp

In the code, ftlc -c does not make machine code. It parses the file and stops on any error, then writes an object file whose one custom section holds the unit's path, options and source text (serialize_unit and object_file, with the section .ftlc.tu in src/os/linux/elf.cpp). When you link, FTLC reads that text back, pulls all the units into one text, and parses it once. In a command with several C++ files, shared headers can be read once (plan.share); issue 2 reported that reuse once rejected valid code, which 0.4.24 fixed. The headers of FTLC's own C and C++ libraries were already cut into tokens when FTLC was built and ride in the binary (mkimage and load_library_image).

{% viz scene="books/one-gulp/chapter-2" section="chapter-2" cue="0" from="0.000" to="127.123" title="Everything In One Gulp" %}
{% endviz %}

Then functions, not files, are the unit of work: the optimizer runs over the functions on every core and hands each finished one to a sink that makes machine code and frees its body, identical functions are compiled once, and the executable is written directly with no assembler or linker program. Because everything is one module, calls can be inlined across files.

### Taking the cores away

The most honest single comparison in the sources is an independent blogger's, on an old laptop with version 0.4.22 and the same -O3 -march=haswell flags for every compiler. LZ4: GCC 18.5 s, Clang 4.3 s, FTLC 0.15 s on all cores and 0.32 s on one thread. Lua 5.4: GCC 10.5 s, Clang 4.0 s, FTLC 0.26 s and 0.49 s on one thread. The programs ran at about the same speed, though not always faster: a plain loop over 8-bit vectors took 1.7 ms against GCC's 1.2 ms. A second tester on a small shared VM measured about 12.5x over Clang on SQLite and on libfmt.a, the core of the fmt library (its full build did not complete), with the SQLite executable the largest of three. These are separate tests on different machines and programs; the book does not average them, and none of them says the vendor's 405 times is wrong, only that it is one geometric mean over many bars, each against GCC 16 at -O3.

{% viz scene="books/one-gulp/chapter-3" section="chapter-3" cue="0" from="0.000" to="126.379" title="Taking the Cores Away" %}
{% endviz %}

What the numbers do not say: the blogger did not test why FTLC is faster, a parallel GCC would narrow the gap on programs with many files, and every one of these timed a whole build.

### What won't go in

The costs we picked: no prebuilt .o, .a or .so, apart from the system's own libraries on macOS and Windows (the blogger's own library needed OpenMP and OpenBLAS); an edit redoes the build, per one user's report of a legacy game codebase (not exactly the main FTLC use case, they add) against a Clang that took 400 ms (the report does not say whether --cache was on), though FTLC has an optional --cache and works with ccache and sccache for file-by-file builds; files in one command share one parser (issue 90, open), including a link-time case reduced from Godot; and function pointers as numbers with a generated dispatcher, a deliberate design (docs/differences.md), where open issue 123 shows a silent case in which a call does nothing. There are more. FTLC accepts standard names without any #include, by design (issue 34); code GCC and Clang accept can fail on it, as with fmt's tests and with LLVM and DuckDB (issue 38); there is no AddressSanitizer and no OpenMP. Several reports were fixed in the 0.4.23 and 0.4.24 releases: the header bugs in issue 2, one vector-copy slowdown in issue 56; issues 90 and 123 are still open.

{% viz scene="books/one-gulp/chapter-4" section="chapter-4" cue="0" from="0.000" to="117.296" title="What Won't Go In" %}
{% endviz %}

Our reading, marked as inference: try it on self-contained programs built from source, and check the results with a second compiler. It does not yet suit code that needs prebuilt libraries or fast edit loops.

### Where this comes from

FTLC is by Rysana, Inc.: the product page is rysana.com/ftlc, the code is at github.com/rysana-os/ftlc. The independent tests are the blog post at seanpedersen.github.io/posts/c-plus-plus (0.4.22, an old laptop), plan-coder issue 266 at github.com/anchapin/plan-coder/issues/266 (0.4.22, a small shared VM), and the FTLC issues 2, 90, 123, 38, 34 and 56 on GitHub. Still open: whether the large speed-ups hold on more programs, how much an edit costs once the compiler matures, and whether the open bugs (issues 90 and 123) are fixed. Nobody ran FTLC for this book; every claim comes from those sources.
