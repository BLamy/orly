# orly — the O'RLY explainer bookshelf

This repo is a **published library of generated explainers**. Each "book" is a
narrated, animated D3 data‑flow explainer of one subsystem of some codebase, bound
as an **O'RLY‑parody** O'Reilly‑style book. The shelf deploys to Cloudflare Workers:
**https://orly.brett-lamy.workers.dev/**

## Authoring model routing

Use **GPT-6 Astra (`gpt-6-astra`) for planning and Blender 3D modeling** and
**Claude Opus 5.5 (`claude-opus-5-5`) for D3/SVG animations**. Follow
[the authoring model workflow](docs/authoring-models.md) for handoffs, provider
provenance and hybrid scene verification. Always launch Claude with
`npx --yes @anthropic-ai/claude-code@latest`, never the installed global CLI.
Use Opus 5.5 first. If it reaches a session, weekly, usage or rate limit, preserve
progress and continue D3/SVG authoring with GPT-6.1 Sol (`gpt-6.1-sol`). Record the
limit and both requested and actual models. Stop if Sol is also unavailable; do
not substitute another model. Astra may continue independent 3D/integration work.

## The main thing you do here
**Create a new book** when asked: run **`/new-book <repo> | <subsystem> | <title>`**
(see `.claude/commands/new-book.md`). It digests the repo, Astra writes the visual plan and Opus authors D3 scenes,
then the pipeline narrates it (ElevenLabs), generates an O'RLY cover (Codex
built-in ImageGen when available; API fallback otherwise), adds Noun Project
icons, and you commit + push to redeploy.

**Book quality doctrine:** every book is proactive (researches past the digest, verifies before
narrating, self-grades on the eight-dimension rubric, runs its own checks), cites its sources in
`public/generated/<slug>/sources.json` (`npm run book:sources`), and can carry a Strudel music bed
(`npm run book:score`). See [docs/book-quality.md](docs/book-quality.md).

## Architecture
- `generator/` — the pipeline (run via `npm run explain`):
  - `repo.mjs` digest · `storyboard.mjs` (retired automatic planner) · `validate.mjs`
    (cover‑first/reveal‑union checks + the **layered layout** that prevents node
    overlap and hidden arrows) · `tts.mjs` (ElevenLabs `convertWithTimestamps` →
    exact per‑step cues) · `noun.mjs` + `iconize.mjs` (icons for nodes/packets) ·
    `cover.mjs` + `seeds.mjs` (API fallback for the cover, seeded by parody
    covers, with a vision QA loop) · `transform.mjs` (→ manifest) ·
    `library.mjs` · `cli.mjs`.
- `apps/bookshelf/src/` — the Vite/React app: `App.tsx` routes (shelf default / `?bundle=<slug>`
  explainer / `?book=almostnode` static); `library/` is the iBooks‑style shelf
  (canvas 3‑D books with the cover skewed on); `engine/` is the D3 slideshow
  (audio‑synced, icon‑aware); `stories/` are the built‑in almostnode chapters.
- **Shelf** — `library/Bookcase.tsx` draws the desktop bookcase; `library/layout.ts`
  decides what stands on each board. Every stretch of books keeps enough bare board
  for a cover to open, so books and tapes never overlap a plant and plants never move.
  `npm run test:shelf` opens every book to check. The plants are Blender models
  (`tools/blender/plants/`) drawn by `shelf-decor/`; `tools/shelf/wood.mjs` makes the wood.
- `packages/mobile-ui/` — reusable mobile tab bar, collapsing header,
  hide-on-scroll state, and alphabetized list/index navigation.
- `public/generated/<slug>/` — each book's `manifest.json` + `audio/` + `animal.png`;
  `blog.md` is the written companion post and `library.json` is the shelf registry.
- `apps/bookshelf/src/viz/` — the **3blue1brown-style animation suite** (pure `sample(t)`
  timeline engine, primitives, explainers), cataloged in Storybook
  (`npm run storybook`; the **Motion** panel edits timelines and saves timings
  back to each scene's `overrides.json`). **To author a new scene, use the
  `viz-scene` skill** (`.agents/skills/viz-scene/SKILL.md`) — it has the full
  API, conventions, and verification steps. Narration: in-browser voice while
  editing; ElevenLabs only at publish via `npm run viz:narrate`.
- **Playback** — `apps/bookshelf/src/viz/engine/core/` is the engine: `timeline`,
  `narration` (fits a scene to its recording), `clock` and `controller`. None of
  those need React or a browser; test them with `npm run test:engine`. Whatever
  plays a chapter in the app does it through `player/useChapter.tsx`. The
  published `@brett_lamy/viz-engine` is a separate, older copy; the blog windows
  and the `electric-stream-protocol` scenes use it.

## Hard rules
- **Never** render the real publisher **"O'Reilly"** — only the parody **"O'RLY?"**.
  Covers are composited in‑browser (text is under our control); cover art must
  contain no lettering.
- **Always use Codex built-in ImageGen for cover animals when it is available.**
  Generate only the animal on a uniform pure-white (`#FFFFFF`) field—never tan,
  cream, ivory, textured paper, a vignette, or a scene—and visually reject any
  lettering before creating the committed `animal.webp`. Run `video.mjs` with
  `--no-cover` when that asset is already prepared. Use the `cover.mjs` API path
  only when built-in ImageGen is unavailable.
- **Ground everything in real code** — no invented components/files/flows. The
  storyboard system prompt (`generator/prompts/storyboard.txt`) enforces this.
- Keys live in a **gitignored `.env`** (ElevenLabs, OpenAI, Noun Project). Never
  commit secrets. Planning uses Astra; D3 authoring uses the signed-in latest Claude CLI.
  See docs/authoring-models.md for CI credentials.

## Blog posts are live Docstream viz sections

- The latest published packages are `@brett_lamy/docstream` **0.3.7** and
  `@brett_lamy/viz-engine` **0.2.1**. `BlogPanel.tsx` uses Docstream's
  `VizEmbed` component to mount the real scene viewer inside the markdown flow.
- Blog windows are a **blog-only consumer** of
  `manifest.chapters[].cues`. They must never replace or silence the normal
  narrated chapter player. `BlogPanel` maps each manifest-clock window back to
  the authored scene clock, so chapters that are not currently playing do not
  clamp every section to the same final frame.
- Author `blog.md` as a small number of semantic sections, not one viewer per
  narration cue. Each section has one `###` title, one lead paragraph, one
  live viewer, and optionally one paragraph after it. Use adjacent,
  non-overlapping `from`/`to` windows so a source frame belongs to only one
  section:
  ```md
  ### The authority record is the commit point

  This paragraph introduces the complete visual section, rather than a single narration sentence.

  {% viz scene="books/example/chapter-1" section="chapter-1-authority" cue="3" from="21.000" to="42.000" title="The authority record is the commit point." %}
  {% endviz %}

  This optional paragraph gives the takeaway before the next section starts.
  ```
- `scene` is the exact manifest scene id; `from`/`to` are manifest-clock
  seconds and `section` is a stable semantic id. The blog renderer slices the
  corresponding authored scene interval, hides chapter navigation/captions/
  audio, and lets the scene's own timeline decide which SVG elements are
  relevant. If a beat has distracting persistent elements, fix the scene's
  timeline/render visibility rather than exporting a crop.
- Run `node generator/blog-viz.mjs --slug <slug>` after authoring. It validates
  section headings, manifest bounds, and non-overlap. For an older post with
  cue figures, its compatibility path bundles contiguous cues into at most
  four sections per chapter before validating; replace generic fallback prose
  with source-grounded section writing before publishing.
- Do not use Docstream's direct-video `{% embed %}` syntax for these posts:
  that is for actual media files. Viz sections are React `VizEmbed` blocks
  bridged by `BlogPanel`, which is the supported way to embed a live
  `viz-engine` scene in this markdown document.
- A standalone post is available at `?blog=<slug>`. It uses the same generated
  slug and manifest, renders only the blog (no chapter video or sidebar), and
  ends with a link back to `?bundle=<slug>`.

## Run locally
`npm run dev` → http://localhost:5173/ (shelf). Deploy is automatic on push to
`main` via `.github/workflows/deploy.yml` (`npm run build`, base `/`, then
`wrangler deploy` to the **`orly`** Worker). Book PRs get a Cloudflare **preview**
(`preview.yml`) and stay open; reply **@Codex** on a book PR to revise it
(`comment-edit.yml`); merging redeploys production.

## Reusable 3D math models

Before building new mathematical or neural-network geometry, consult
`apps/bookshelf/src/viz/three/README.md` and reuse its tensor volumes, feature maps,
neurons, connections, receptive fields, surfaces, vectors and probability bars.
Compose examples with the shared sampled-clock viewer and subject-focused camera.
Keep true tensor shapes distinct from display sampling; label illustrative data.
The Storybook `3D Library/Compositions` group is the reference gallery. Astra owns
these Three.js primitives; Opus 5.5 remains responsible for new D3/SVG choreography.
