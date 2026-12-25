#!/usr/bin/env node
// scene-watch.mjs — look at a chapter the way a viewer does: frames in order, with the words being spoken under each.
//
//   ORLY_DEV_URL=http://127.0.0.1:5290 node generator/scene-watch.mjs --slug <slug> --chapter <n>
//       [--lines 3-5] [--times 12,12.5,13] [--per 2] [--out .orly-work/watch] [--no-pictures]
//
// Needs the dev server. Writes pages of six frames to <out>/<slug>/ch<n>-<page>.png and prints what a program can see
// is wrong: text under 18px on the stage, text cut off or on top of other text or behind the captions, leftovers
// showing through, crowded and empty stretches, stretches where nothing moves, and labels that show words the narrator
// says but not when he says them. It samples the whole chapter four times a second, so a problem between the pictured
// frames is still caught.
//
// --lines looks closer at a few lines (six frames each). --times takes exact seconds.
import { mkdirSync, mkdtempSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { LIMITS, doubles, labelTimes, labelsAgainstWords, measureStage, stills, summarise } from './stage-measure.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** The line being spoken, with the words said so far bright and the current one marked. */
export function spokenStrip(lines, t) {
  const i = lines.findLastIndex((l) => t >= l.at - 0.05);
  if (i < 0) return '<i>before the first word</i>';
  const line = lines[i];
  if (!line.words) return `<b>${i}</b> ${escape(line.text)}`;
  const words = line.words.map(([w, from, to]) => {
    const cls = t >= from && t < Math.max(to, from + 0.12) ? 'now' : t >= to ? 'said' : 'next';
    return `<span class="${cls}">${escape(String(w))}</span>`;
  });
  return `<b>${i}</b> ${words.join(' ')}`;
}

/** Lay frames out six to a page, each with its time and its words. */
export async function contactPages(browser, frames, lines, { out, name, title = '', perPage = 6 }) {
  mkdirSync(out, { recursive: true });
  const page = await browser.newPage({ viewport: { width: 1560, height: 1000 } });
  const files = [];
  for (let p = 0; p * perPage < frames.length; p++) {
    const some = frames.slice(p * perPage, (p + 1) * perPage);
    const html = `<!doctype html><meta charset="utf-8"><style>
      body{margin:0;background:#000;color:#9fb0c8;font:500 17px/1.35 system-ui,sans-serif;width:1560px}
      h1{font-size:15px;margin:0;padding:6px 10px;color:#64748b;font-weight:600}
      main{display:grid;grid-template-columns:1fr 1fr;gap:10px 8px;padding:0 4px 8px}
      img{width:772px;height:434px;display:block;background:#0a0e1a}
      p{margin:4px 6px 0;min-height:46px} b{color:#fbbf24;margin-right:6px} em{color:#fff;font-style:normal;font-weight:700;margin-right:8px}
      .said{color:#e6edf6}.now{color:#0a0e1a;background:#fbbf24;border-radius:4px;padding:0 4px}.next{color:#55617a}
    </style><h1>${escape(title)} page ${p + 1}</h1><main>${some
      .map((f) => `<figure style="margin:0"><img src="${pathToFileURL(f.file)}"><p><em>${f.t.toFixed(1)}s</em>${spokenStrip(lines, f.t)}</p></figure>`)
      .join('')}</main>`;
    const holder = join(dirname(some[0].file), `page-${p}.html`);
    writeFileSync(holder, html);
    await page.goto(pathToFileURL(holder).href);
    const file = join(out, `${name}-${p + 1}.png`);
    await page.screenshot({ path: file, fullPage: true });
    files.push(file);
  }
  await page.close();
  return files;
}

/** The whole chapter in small pictures, one for every second: what moves, when it starts and how far it gets. The big
 *  pages show three or four moments of a line, and a quick change can happen between two of them. */
export async function secondsPages(browser, frames, { out, name, title = '', perPage = 54 }) {
  const page = await browser.newPage({ viewport: { width: 1560, height: 1000 } });
  const files = [];
  for (let p = 0; p * perPage < frames.length; p++) {
    const some = frames.slice(p * perPage, (p + 1) * perPage);
    const holder = join(dirname(some[0].file), `seconds-${p}.html`);
    writeFileSync(holder, `<!doctype html><meta charset="utf-8"><style>
      body{margin:0;background:#000;color:#9fb0c8;font:600 13px/16px system-ui,sans-serif;width:1560px}
      h1{font-size:15px;line-height:20px;margin:0;padding:4px 10px;color:#64748b;font-weight:600}
      main{display:grid;grid-template-columns:repeat(6,1fr);gap:4px;padding:0 4px 6px}
      img{width:255px;height:143px;display:block;background:#0a0e1a} figure{margin:0} b{color:#fff}
    </style><h1>${escape(title)}: every second, ${some[0].t.toFixed(0)} s to ${some.at(-1).t.toFixed(0)} s</h1><main>${some
      .map((f) => `<figure><img src="${pathToFileURL(f.file)}"><b>${f.t.toFixed(0)}s</b> line ${f.line}</figure>`).join('')}</main>`);
    await page.goto(pathToFileURL(holder).href);
    const file = join(out, `${name}-seconds-${p + 1}.jpg`);
    await page.screenshot({ path: file, fullPage: true, type: 'jpeg', quality: 82 });
    files.push(file);
  }
  await page.close();
  return files;
}

/** Frame times that show each line starting to act and having acted. */
export function framesFor(lines, duration, per = 2) {
  const at = per === 1 ? [0.75] : per === 2 ? [0.35, 0.88] : Array.from({ length: per }, (_, i) => (i + 0.5) / per);
  return lines.flatMap((l, i) => {
    const next = lines[i + 1]?.at ?? duration;
    return at.map((u) => Math.min(duration - 0.05, l.at + (next - l.at) * u));
  });
}

/** The moments a grader sees: early in the line, in its middle (twice when it is long), and just before the next one
 *  starts, when whatever was named last has finished arriving. */
export function momentsOf(lines, duration) {
  return lines.flatMap((l, i) => {
    const next = lines[i + 1]?.at ?? duration;
    const long = next - l.at;
    return [...(long > 9 ? [0.17, 0.42, 0.69] : [0.2, 0.55]).map((u) => l.at + long * u), next - 0.2].map((t) => Math.min(duration - 0.05, t));
  });
}

async function main() {
  const argv = process.argv.slice(2);
  const opt = (k, d) => (argv.includes(`--${k}`) ? argv[argv.indexOf(`--${k}`) + 1] : d);
  const slug = opt('slug');
  const n = Number(opt('chapter'));
  if (!slug || !n) {
    console.error('usage: node generator/scene-watch.mjs --slug <slug> --chapter <n> [--lines 3-5] [--times a,b] [--per 2] [--no-pictures]');
    process.exit(2);
  }
  const base = process.env.ORLY_DEV_URL || 'http://localhost:5173';
  const out = resolve(opt('out', '.orly-work/watch'), slug);
  const voiceFile = join(ROOT, 'apps/bookshelf/src/viz/books', slug, `chapter-${n}.voice.json`);
  const voice = existsSync(voiceFile) ? JSON.parse(readFileSync(voiceFile, 'utf8')) : null;

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !/favicon/.test(m.text()) && pageErrors.push(m.text().slice(0, 300)));
  try {
    await page.goto(`${base}/scene-sheet.html?scene=${encodeURIComponent(`books/${slug}/chapter-${n}`)}`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__sheet?.ready, null, { timeout: 45000 }).catch(() => {});
    const info = await page.evaluate(() => ({ ready: window.__sheet?.ready, error: window.__sheet?.error, duration: window.__sheet?.duration, captions: window.__sheet?.captions }));
    if (!info.ready || info.error) {
      console.log(`The chapter doesn't load: ${info.error ?? 'no scene'}\n${pageErrors.join('\n')}`);
      process.exitCode = 1;
      return;
    }
    const lines = voice?.lines ?? info.captions.map((c) => ({ text: c.text, at: c.at, end: c.at + c.dur }));
    if (voice) {
      const said = voice.lines.map((l) => l.text);
      if (info.captions.length !== said.length || said.some((s, i) => s !== info.captions[i].text)) {
        console.log('ERROR: the captions differ from the recording. Use voice.captions(tl) and add no captions of your own.');
      }
      if (info.duration > voice.duration + 0.05) console.log(`ERROR: the scene runs ${(info.duration - voice.duration).toFixed(2)}s past the recording (${voice.duration}s). End every change before then.`);
    }

    // the whole chapter, four times a second
    const step = 0.25;
    const samples = await page.evaluate(
      async ({ fn, arg, step, duration }) => {
        const measure = new Function(`return (${fn})`)();
        const all = [];
        for (let t = 0; t <= duration + 1e-6; t += step) {
          await window.__sheet.seek(t);
          all.push({ t: Math.round(t * 100) / 100, ...measure(arg) });
        }
        return all;
      },
      { fn: measureStage.toString(), arg: { selector: '.bp-stage', limits: LIMITS }, step, duration: info.duration },
    );
    const problems = summarise(samples, step);
    const clock = (t) => {
      const i = lines.findLastIndex((l) => t >= l.at - 0.05);
      return `${t.toFixed(1)}s (line ${Math.max(0, i)})`;
    };
    console.log(`${slug} chapter ${n}: ${info.duration.toFixed(1)}s, ${lines.length} lines`);
    if (pageErrors.length) console.log(`PAGE ERRORS:\n  ${[...new Set(pageErrors)].slice(0, 6).join('\n  ')}`);
    const off = voice ? labelsAgainstWords(labelTimes(samples, step), voice.lines).filter((l) => l.after > 0.8 || l.after < (l.number ? -0.8 : -2.5)) : [];
    if (!problems.length && !off.length) console.log('Nothing wrong that can be measured. Look at the pictures.');
    for (const p of problems.slice(0, 40)) console.log(`- ${p.label}: ${p.what ?? ''} from ${clock(p.from)} to ${p.to.toFixed(1)}s`);
    if (problems.length > 40) console.log(`  … and ${problems.length - 40} more`);
    for (const l of off) {
      console.log(`- “${l.text}” appears at ${clock(l.at)}, ${Math.abs(l.after)}s ${l.after > 0 ? 'after' : 'before'} the narrator says it${l.after < 0 && !l.number ? ' (right if the thing it names belongs to the line being spoken)' : ''}`);
    }
    for (const d of doubles(samples, step)) console.log(`- “${d.text}” is written in two places from ${clock(d.from)} to ${d.to.toFixed(1)}s: can a viewer tell which is which?`);
    for (const s of stills(samples)) console.log(`- nothing moves for ${s.length.toFixed(1)}s, from ${clock(s.from)}`);
    const wordy = samples.reduce((a, b) => (b.words > a.words ? b : a));
    console.log(`Most text at once: ${wordy.words} words in ${wordy.labels} labels at ${clock(wordy.t)}. Average reach of the drawing: ${Math.round((samples.reduce((a, s) => a + s.coverage, 0) / samples.length) * 100)}% of the stage.`);
    if (argv.includes('--no-pictures')) return;

    let times;
    if (opt('times')) times = opt('times').split(',').map(Number);
    else if (opt('lines')) {
      const [a, b = a] = opt('lines').split('-').map(Number);
      times = framesFor(lines.slice(a, b + 1), lines[b + 1]?.at ?? info.duration, 6);
    } else times = [...framesFor(lines, info.duration, Number(opt('per', 2))), info.duration - 0.02];
    const tmp = mkdtempSync(join(tmpdir(), 'orly-watch-'));
    const frames = [];
    for (const [i, t] of times.entries()) {
      await page.evaluate((x) => window.__sheet.seek(x), t);
      const file = join(tmp, `f${String(i).padStart(3, '0')}.png`);
      await page.screenshot({ path: file });
      frames.push({ t, file });
    }
    const name = opt('lines') ? `ch${n}-lines-${opt('lines')}` : opt('times') ? `ch${n}-times` : `ch${n}`;
    const pages = await contactPages(browser, frames, lines, { out, name, title: `${slug} · chapter ${n}` });
    rmSync(tmp, { recursive: true, force: true });
    console.log(`Pictures (read them all):\n${pages.map((f) => `  ${f}`).join('\n')}`);
  } finally {
    await browser.close();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
