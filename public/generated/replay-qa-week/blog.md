# A Week With Replay QA

Replay QA is a service that tests a web app for you. You give it the app's address. An AI agent then opens the app in a real browser, works out what people do there, and turns those flows into journeys it can run again.

The book follows one week to ask a single question. When a tester tells you something is broken, or later that it is fixed, how do you know it is true? The answer, every time, is a recording you can open.

### Monday: give it an address

On Monday you create a project and paste your app's address. The agent starts exploring, and you go back to work.

{% viz scene="books/replay-qa-week/chapter-1" section="chapter-1" cue="0" from="0.000" to="68.273" title="Monday: Paste a Link" %}
{% endviz %}

A public address is the simplest case: you enter it and exploring can begin. An app that only runs on your computer goes through a managed reverse proxy, which opens an outbound tunnel so Replay QA can reach it. A build that exists only inside CI uses the Replay QA command-line tool to keep a tunnel open. Before the first run the project asks its setup questions together. The output of an exploration is a set of journeys, each one user flow such as signing up, searching for a product or checking out. Journeys are what gets tested repeatedly. Two limits shape this: a credit budget, and a bug limit. An exploration can also end blocked, for example at a login it does not have. Replay QA submits forms and creates records, so point it at a test environment.

### Tuesday: a bug with a recording

On Tuesday there is a list of confirmed problems, grouped so you can see where to start. Open one and it carries the steps and a recording.

{% viz scene="books/replay-qa-week/chapter-2" section="chapter-2" cue="0" from="0.000" to="62.958" title="Tuesday: Bugs That Come With a Movie" %}
{% endviz %}

A bug is only filed after Replay QA has confirmed it against the recording and checked that it is not a duplicate. Each report has a title, a description, a severity (critical, high, medium or low), steps with a screenshot each, expected and actual behavior, a root cause, and a link to the recording. The recording is deterministic, so the session behaves the same every time it is replayed. That is why 'cannot reproduce' has nowhere to hide. Replay QA does not write the patch; it names the cause and the code location. On a first pass of an app that has never been tested, the list can be long, which is what the bug limit is for.

### Wednesday: fix it, then it checks

You fix the checkout. Then you tell Replay QA it is fixed, and it runs the journey again.

{% viz scene="books/replay-qa-week/chapter-3" section="chapter-3" cue="0" from="0.000" to="86.396" title="You Fix It. It Checks." %}
{% endviz %}

A bug's status is open, fixed, wontfix or invalid. You set fixed, and Replay QA reruns the affected journey. A journey starts as a description; once Replay QA is confident in the flow it records concrete steps, so later runs are faster and more repeatable. Every journey run produces its own recording. If the problem is still there, the bug is reopened with a new recording. The bug reference puts it two ways: reopened, or filed as a new bug. The docs describe a rerun that verifies the fix. They do not describe a side-by-side comparison of the two recordings.

### Thursday: pull requests

When a teammate opens a pull request, Replay QA treats it as a new version of the app and tests it on its preview.

{% viz scene="books/replay-qa-week/chapter-4" section="chapter-4" cue="0" from="0.000" to="93.576" title="Thursday: It Reads Your Pull Requests" %}
{% endviz %}

The preview is made by your hosting service. Replay QA learns its address from a GitHub Deployment, or from a commit status that carries a preview URL, which is how Netlify reports previews. It posts one comment on the pull request and edits it as results come in, and reports a check on the commit. With 'require approval' off, which is the default, the check reports failure when bugs are found and neutral otherwise, and never blocks a merge. With it on, a clean run is success, and you can make it a required status check in branch protection to block merges. A new push supersedes a running round, closing the pull request cancels it, and GitHub is the only supported host. A project can also point at staging and run on a daily or weekly schedule, separately from any pull request.

### A month later: the map

Over a month, the map of what has been walked grows. Each walk leaves a recording.

{% viz scene="books/replay-qa-week/chapter-5" section="chapter-5" cue="0" from="0.000" to="84.306" title="A Month Later" %}
{% endviz %}

Later explorations add coverage; they do not replace existing journeys. Runs on a schedule re-test journeys the project already has. Main-branch rounds may create, update or remove journeys, because the main branch is the app. A lit dot means the last walk through it worked. A run can also end with journeys that found bugs or that were blocked or incomplete for reasons outside the app, such as rate limiting or a verification code that never arrived. How fast the map fills depends on how many explorations you start and on the credit budget.

### Where this comes from

This rests on the Replay QA documentation (the overview, how Replay QA models your app, Continuous QA from GitHub, bug reports and getting good results) and the 'How Replay QA works' page. The apps, addresses, bug titles and counts in the pictures are made-up examples, and nothing here is a measured result. The book leaves out the polish passes, security testing, issue trackers, pricing, and the API, and it does not compare Replay QA with other tools.

**Main sources:** [Project setup](https://docs.replay.io) · [06 The Loop](https://www.replay.io/how-it-works) · [Overview](https://www.replay.io/for-teams) · [How Replay QA works](https://docs.replay.io/basics/replay-qa/overview) · [Keep coverage current](https://docs.replay.io/basics/replay-qa/getting-good-results) · [Recording](https://docs.replay.io/basics/replay-qa/concepts)
