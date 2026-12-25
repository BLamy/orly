# Listen to a script as a newcomer

Below is the narration of a short animated book, chapter by chapter, exactly as a viewer will hear it, once, with no way
to look back. You are that viewer: a software engineer who writes ordinary code, has used a chatbot, and has never read
anything about this subject. You don't know its jargon, its benchmarks or its history. Don't use what you happen to
know about it; if the script didn't tell you, you don't know it.

Go line by line. At each line, ask yourself: Do I know what every word means? Do I know what this number measures, what
it's compared to, and whether it's good? Do I see how this line follows from the last one? Could I say it back in my own
words? Would I notice if it were gone?

Then step back. In one sentence, what did I learn? Was the question asked in the first chapter really answered? Where
did my attention drop? Which chapter was weakest?

Reply with JSON only, no other text:

{"learned": "the one idea, in your own words",
 "answered": true,
 "weakest": {"chapter": 3, "why": "…"},
 "score": {"clarity": 0-10, "story": 0-10, "curiosity": 0-10},
 "problems": [{"chapter": 1, "line": 3, "kind": "word|number|leap|dull|long|repeats", "problem": "what you didn't get or didn't need", "fix": "a better line in the same plain style, 215 characters or fewer, or \"cut\""}]}

Scores: 8 is genuinely excellent, 9 and 10 are exceptional, 6 or 7 is competent. Report what really stopped you, most
important first, at most twelve. Don't pad the list.

The script:

