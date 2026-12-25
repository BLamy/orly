#!/usr/bin/env node
// paper-book.mjs — turn a planned, recorded and drawn paper into a finished book on the shelf.
//
//   node generator/paper-book.mjs --paper <dir>
//
// <dir> holds what the earlier steps left (docs/paper-books.md):
//   plan.json     the checked plan: narration, evidence, written post (generator/book-plan.mjs)
//   paper.json    who wrote it, where it lives, the day it ranked and the votes it had, and which models did the work
// The chapters must be recorded (generator/narrate-book.mjs) and drawn, and the cover animal must be at
// public/generated/<slug>/animal.webp.
//
// Writes the stories, sources.json, blog.md and visual-plan.md, runs video.mjs (manifest and shelf), records the paper
// and the models in the manifest, and checks the sources and the post. Safe to run again after a change.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { upsertBook } from './library.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SERIES = 'Daily Papers by Hugging Face';
const read = (f) => JSON.parse(readFileSync(f, 'utf8'));
const run = (...args) => execFileSync('node', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
const longDate = (d) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

/** "Ada Lovelace, Alan Turing and 6 others" */
export function byline(authors, most = 3) {
  if (authors.length <= most + 1) return authors.length > 1 ? `${authors.slice(0, -1).join(', ')} and ${authors.at(-1)}` : authors[0];
  return `${authors.slice(0, most).join(', ')} and ${authors.length - most} others`;
}

export function story(title, n) {
  return `import type { Meta, StoryObj } from '@storybook/react-vite';
import { Player } from '../../core';
import { Render, vizScene } from './chapter-${n}';

function Chapter() {
  return (
    <div style={{ padding: '4vh 4vw' }}>
      <Player timeline={vizScene().tl} loop>{(s) => <Render s={s} />}</Player>
    </div>
  );
}

const meta: Meta<typeof Chapter> = { title: ${JSON.stringify(`Books/${title.replaceAll('/', ' ')}/Chapter ${n}`)}, component: Chapter };
export default meta;
export const Scene: StoryObj<typeof Chapter> = {};
`;
}

export function sources(plan) {
  return {
    version: 1,
    slug: plan.slug,
    chapters: plan.chapters.map((ch, i) => ({
      number: i + 1,
      title: ch.title,
      claims: ch.lines.flatMap((line, li) =>
        line.claim
          ? [{ id: `c${i + 1}-${li}`, claim: line.claim.claim, caption: li, status: line.claim.status, sources: line.claim.sources }]
          : [],
      ),
    })),
  };
}

export function post(plan, paper, chapters) {
  const links = [
    `**Paper:** [${paper.title}](${paper.canonicalUrl}) by ${byline(paper.authors)}`,
    `[Hugging Face](${paper.huggingFaceUrl}), paper of the day for ${longDate(paper.selectedForDate)}`,
    ...(paper.officialCodeUrl ? [`[code](${paper.officialCodeUrl})`] : []),
  ].join(' · ');
  const sections = plan.post.sections.map((s, i) => {
    const title = plan.chapters[i].title.replaceAll('"', '');
    return `### ${s.heading}

${s.before}

{% viz scene="books/${plan.slug}/chapter-${i + 1}" section="chapter-${i + 1}" cue="0" from="0.000" to="${chapters[i].duration.toFixed(3)}" title="${title}" %}
{% endviz %}

${s.after}
`;
  });
  return `# ${plan.title}\n\n${links}\n\n${plan.post.intro}\n\n${sections.join('\n')}\n### Where this comes from\n\n${plan.post.closing}\n`;
}

export function visualPlan(plan) {
  const cast = (plan.look.cast ?? []).map((c) => `- **${c.name}**: ${c.drawn}${c.color ? ` (${c.color})` : ''}`).join('\n');
  const chapters = plan.chapters.map((ch, i) => {
    const lines = ch.lines.map((l, li) => `${li}. “${l.say}”\n   ${l.show}`).join('\n');
    return `## ${i + 1}. ${ch.title}\n\n${ch.picture}\n\n${lines}`;
  });
  return `# ${plan.title}: what is drawn\n\nThe plan the scenes were drawn from. Words in [brackets] are the spoken words a change lands on.\n\n${plan.look.notes ?? ''}\n\n${cast}\n\n${chapters.join('\n\n')}\n`;
}

function main() {
  const argv = process.argv.slice(2);
  const dir = argv.includes('--paper') ? resolve(argv[argv.indexOf('--paper') + 1]) : null;
  if (!dir) {
    console.error('usage: node generator/paper-book.mjs --paper <dir with plan.json and paper.json>');
    process.exit(2);
  }
  const plan = read(join(dir, 'plan.json'));
  const { paper, authoring } = read(join(dir, 'paper.json'));
  const { slug } = plan;
  const scenes = join(ROOT, 'apps/bookshelf/src/viz/books', slug);
  const out = join(ROOT, 'public/generated', slug);
  const missing = plan.chapters.flatMap((_, i) =>
    [join(scenes, `chapter-${i + 1}.tsx`), join(scenes, `chapter-${i + 1}.voice.json`), join(out, 'audio', `chapter-${i + 1}.mp3`)].filter((f) => !existsSync(f)),
  );
  if (!existsSync(join(out, 'animal.webp'))) missing.push(join(out, 'animal.webp'));
  if (missing.length) {
    console.error(`not finished yet, missing:\n  ${missing.join('\n  ')}`);
    process.exit(1);
  }
  plan.chapters.forEach((_, i) => writeFileSync(join(scenes, `chapter-${i + 1}.stories.tsx`), story(plan.title, i + 1)));
  writeFileSync(join(scenes, 'visual-plan.md'), visualPlan(plan));

  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'sources.json'), `${JSON.stringify(sources(plan), null, 1)}\n`);
  const shelf = join(ROOT, 'public/generated/library.json');
  const added = read(shelf).books.find((b) => b.slug === slug)?.createdAt;
  run('generator/video.mjs', '--slug', slug, '--title', plan.title, '--subtitle', plan.subtitle, '--accent', plan.accent,
    '--chapter-titles', plan.chapters.map((c) => c.title).join('|'), '--blurbs', plan.chapters.map((c) => c.blurb).join('|'),
    '--no-cover', '--series', SERIES, '--paper-date', paper.selectedForDate);
  // A revised book isn't a new one: it keeps the date it was first added, and so its place under Recently Added.
  if (added) upsertBook(shelf, { slug, createdAt: added });

  const file = join(out, 'manifest.json');
  const { chapters, ...rest } = read(file);
  writeFileSync(file, JSON.stringify({ ...rest, series: SERIES, paper, authoring, chapters }, null, 2));
  writeFileSync(join(out, 'blog.md'), post(plan, paper, chapters));
  console.log(run('generator/book-sources.mjs', '--slug', slug).trim());
  console.log(run('generator/blog-viz.mjs', '--slug', slug).trim().split('\n').at(-1));
  console.log(`${slug}: ${chapters.length} chapters, ${Math.round(chapters.reduce((n, c) => n + c.duration, 0))} s, on the shelf for ${longDate(paper.selectedForDate)}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
