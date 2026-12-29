#!/usr/bin/env node
// watch-book.mjs — play a finished book in the real player and write down what a viewer sees and hears.
//
//   node generator/watch-book.mjs --slug <slug> [--base http://127.0.0.1:5199] [--chapter <n>] [--jobs 4] [--out .orly-work/watched]
//
// Grading needs evidence. This opens every chapter in the site's own player with its real recording and keeps:
//   - pages of frames, three or four per spoken line, each with the captions the player showed and the words being said right then;
//   - when every label is on the stage, and how closely it lands on the word it shows;
//   - what can be measured on the picture through the whole chapter (stage-measure.mjs): small, cut-off or overlapping
//     text, leftovers, crowded and empty stretches, stretches where nothing moves;
//   - two seconds of real playback: does the picture keep up with the sound;
//   - the recording itself: loudness, pace, pauses, and a speech-to-text transcript compared with the captions, so a
//     word the voice got wrong is found. That part needs whisper.cpp: set WHISPER_CLI and WHISPER_MODEL.
// Everything goes to <out>/<slug>/: evidence.json, and pictures ch<n>-<page>.png. generator/grade-book.mjs reads it.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { contactPages, momentsOf, secondsPages } from './scene-watch.mjs';
import { fingerprint } from './grade-book.mjs';
import { hearLines } from './listen.mjs';
import { captionWords, loudness } from './narrate-book.mjs';
import { LIMITS, labelTimes, labelsAgainstWords, measureStage, stills, summarise } from './stage-measure.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const round = (x, n = 2) => Number(x.toFixed(n));

/** What speech-to-text hears, kept by recording and script: a book is watched again after every fix, mostly with the same sound. */
async function hear(file, lines, duration) {
  const key = createHash('sha256').update(readFileSync(file)).update(JSON.stringify(lines)).update(readFileSync(join(ROOT, 'generator', 'listen.mjs'))).digest('hex').slice(0, 24);
  const kept = join(ROOT, '.orly-work', 'heard', `${key}.json`);
  if (existsSync(kept)) return JSON.parse(readFileSync(kept, 'utf8'));
  const heard = await hearLines(file, lines, duration);
  if (heard) {
    mkdirSync(dirname(kept), { recursive: true });
    writeFileSync(kept, JSON.stringify(heard));
  }
  return heard;
}

async function listen(file, lines, duration, voice) {
  const heard = await hear(file, lines.map((l, i) => ({ text: voice?.[i] ?? l.text, at: l.at })), duration).catch((e) => ({ error: String(e.message).slice(0, 200) }));
  const text = lines.map((l) => l.text).join(' ');
  const words = text.split(/\s+/).length;
  const silence = execFileSync('sh', ['-c', 'ffmpeg -hide_banner -nostats -i "$1" -af silencedetect=noise=-38dB:d=0.25 -f null - 2>&1', 'sh', file], { encoding: 'utf8' });
  const quiet = [...silence.matchAll(/silence_end: ([\d.]+) \| silence_duration: ([\d.]+)/g)].map((m) => ({ until: Number(m[1]), for: Number(m[2]) }));
  const inside = quiet.filter((q) => q.until < duration - 0.3);
  const speaking = duration - quiet.reduce((n, q) => n + q.for, 0);
  const peak = Number(/max_volume: (-?[\d.]+) dB/.exec(execFileSync('sh', ['-c', 'ffmpeg -hide_banner -nostats -i "$1" -af volumedetect -f null - 2>&1', 'sh', file], { encoding: 'utf8' }))?.[1]);
  const out = {
    loudness: round(loudness(file), 1),
    peak,
    wordsPerMinute: Math.round((words / duration) * 60),
    longestPause: round(Math.max(0, ...inside.map((q) => q.for))),
    speakingShare: round(speaking / duration),
  };
  if (Array.isArray(heard)) {
    const all = heard.flatMap((h, i) => h.differences.map((d) => ({ line: i, script: d.script, heard: d.heard, slip: d.slip })));
    Object.assign(out, { transcribed: true, slips: all.filter((d) => d.slip), spelledDifferently: all.filter((d) => !d.slip).slice(0, 14) });
    out.words = heard.map((h) => h.words);
  } else out.transcribed = false;
  return out;
}

/** Give each caption's words the times they were heard at. */
export const wordsPerLine = (lines, heard) => lines.map((l, i) => (heard[i]?.length ? { ...l, words: captionWords(l.text, heard[i]) } : l));

/** What a viewer finds under the video: the article and the list of sources, with where their links go. A busy computer takes
 *  its time to bring them, so whatever the book has is waited for. (Books were once graded as having neither, because the page
 *  was read after six seconds.) */
async function underTheVideo(page, slug) {
  const has = { article: existsSync(join(ROOT, 'public/generated', slug, 'blog.md')), sources: existsSync(join(ROOT, 'public/generated', slug, 'sources.json')) };
  await page.waitForFunction((want) => {
    const below = document.querySelector('.bp-below-video');
    if (document.querySelector('.bp-article-failed')) return true;
    const list = below?.querySelector('.bs');
    const words = [...(below?.children ?? [])].filter((x) => x !== list).map((x) => x.innerText).join(' ').trim().split(/\s+/).length;
    return (!want.article || words > 40) && (!want.sources || !!list?.querySelector('.bs-head span')?.textContent?.trim());
  }, has, { timeout: 90000 }).catch(() => { throw new Error(`${slug}: ${has.article ? 'its article' : ''}${has.article && has.sources ? ' or ' : ''}${has.sources ? 'its list of sources' : ''} never came up under the video`); });
  if (await page.evaluate(() => !!document.querySelector('.bp-article-failed'))) throw new Error(`${slug}: its article (blog.md) can't be rendered`);
  return page.evaluate(() => {
    const below = document.querySelector('.bp-below-video');
    if (!below) return null;
    const sources = below.querySelector('.bs');
    const article = [...below.children].filter((x) => x !== sources).map((x) => x.innerText).join(' ').trim();
    const links = [...below.querySelectorAll('a[href^="http"]')].map((x) => x.href.replace(/#.*/, ''));
    const often = [...links.reduce((m, l) => m.set(l, (m.get(l) ?? 0) + 1), new Map())].sort((a, b) => b[1] - a[1]).map(([l]) => l);
    return { articleWords: article ? article.split(/\s+/).length : 0, sources: sources?.querySelector('.bs-head span')?.textContent?.trim() ?? '', links: often.slice(0, 5) };
  });
}

async function watchChapter(browser, { base, slug, chapter, dir, keep }) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
  page.on('console', (m) => m.type() === 'error' && !/favicon|googletagmanager|google-analytics/.test(`${m.text()} ${m.location().url}`) && errors.push(m.text().slice(0, 200)));
  await page.route(/googletagmanager|google-analytics/, (r) => r.abort());
  try {
    await page.goto(`${base}/?bundle=${encodeURIComponent(slug)}&chapter=${chapter.number}`, { waitUntil: 'load', timeout: 60000 });
    await page.waitForFunction(() => document.querySelector('.bp-stage svg') && (document.querySelector('.bp-stage-msg') || !document.querySelector('.bp-spinner')), null, { timeout: 60000 });
    const sound = !!chapter.audio;
    if (sound) await page.waitForFunction(() => document.querySelector('audio')?.readyState > 0, null, { timeout: 60000 });
    // Now and then a browser stops handing out animation frames to a page, and a plain wait for one never ends.
    await page.evaluate(() => {
      window.nextFrame = () => new Promise((r) => {
        const late = setTimeout(r, 250);
        requestAnimationFrame(() => { clearTimeout(late); r(); });
      });
    });
    const goTo = (t) =>
      page.evaluate(async (time) => {
        const audio = document.querySelector('audio');
        if (audio && audio.readyState > 0) {
          // The browser takes this script for a visitor's tap, so the player may have started by itself: every picture is of a paused one.
          if (!audio.paused) {
            audio.pause();
            await new Promise((r) => setTimeout(r, 30));
          }
          if (Math.abs(audio.currentTime - time) > 0.001) {
            await new Promise((done) => {
              audio.addEventListener('seeked', done, { once: true });
              audio.currentTime = time;
              setTimeout(done, 1500);
            });
          }
        } else {
          const bar = document.querySelector('.bp-seek');
          const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
          set.call(bar, String(time));
          bar.dispatchEvent(new Event('input', { bubbles: true }));
        }
        for (let i = 0; i < 2; i++) await window.nextFrame();
        // on a busy computer the sound can be there before the picture is
        const shown = document.querySelector('.bp-seek');
        for (let i = 0; i < 300 && shown && Math.abs(Number(shown.value) - time) > 0.12; i++) await window.nextFrame();
      }, t);
    await goTo(0.01);
    // the big button is there only while the player is paused, which it is for every picture; someone watching never sees it
    await page.addStyleTag({ content: '.bp-bigplay{display:none!important}' });

    const around = chapter.number === 1 ? await underTheVideo(page, slug) : undefined;
    const duration = chapter.duration;
    // At the very end the player puts up its end card and, a moment later, starts the next chapter. Stay short of that.
    const last = Math.min(duration, await page.evaluate(() => document.querySelector('audio')?.duration || Infinity)) - 0.15;
    const caption = () => page.evaluate(() => document.querySelector('.captions-pill')?.textContent?.trim() ?? '');
    // the captions exactly as the player shows them
    const lines = [];
    for (const [i, at] of (chapter.cues ?? []).entries()) {
      const next = chapter.cues[i + 1] ?? duration;
      await goTo(Math.min(at + (next - at) * 0.5, last));
      lines.push({ text: await caption(), at, end: next });
    }
    /** Nothing is written down about a chapter while another one is on the stage. */
    const stillHere = async (t) => {
      const shown = await caption();
      const i = lines.findLastIndex((l) => l.at <= t + 0.05);
      if (shown && !lines.slice(Math.max(0, i - 1), i + 2).some((l) => l.text === shown)) {
        throw new Error(`${slug} chapter ${chapter.number} at ${t.toFixed(1)} s: the player shows “${shown.slice(0, 60)}”, which this line doesn't say. Did it move on to another chapter?`);
      }
    };

    const step = 0.5;
    const samples = [];
    const tmp = mkdtempSync(join(tmpdir(), 'orly-frames-'));
    const stage = page.locator('.bp-stagewrap');
    const seconds = [];
    for (let t = 0.02; t < last; t += step) {
      alive();
      await goTo(t);
      samples.push({ t: round(t), ...(await page.evaluate(measureStage, { selector: '.bp-stage', limits: LIMITS })) });
      if (samples.length % 2 === 0) continue;
      const file = join(tmp, `s${String(samples.length).padStart(4, '0')}.jpg`);
      await stage.screenshot({ path: file, type: 'jpeg', quality: 75 });
      seconds.push({ t, file, line: Math.max(0, lines.findLastIndex((l) => l.at <= t)) });
    }

    await stillHere(samples.at(-1).t);
    await goTo(duration * 0.4);   // don't wait at the end while the recording is listened to

    // does the picture keep up with the sound when it simply plays?
    const plays = async () => {
      if (!sound) return null;
      await goTo(duration * 0.4);
      return page.evaluate(async () => {
        const audio = document.querySelector('audio');
        const bar = document.querySelector('.bp-seek');
        audio.muted = true;
        document.querySelector('.bp-play[aria-label="Play"]')?.click();
        await new Promise((r) => setTimeout(r, 400));
        const from = performance.now();
        const lag = [];
        let last = from;
        let gap = 0;
        while (performance.now() - from < 2000) {
          await window.nextFrame();
          const now = performance.now();
          gap = Math.max(gap, now - last);
          last = now;
          lag.push(Math.abs(audio.currentTime - Number(bar.value)));
        }
        audio.pause();
        return { played: !audio.paused || audio.currentTime > 0, frames: lag.length, longestFrameMs: Math.round(gap), worstLagMs: Math.round(Math.max(...lag) * 1000) };
      });
    };

    const audioFile = sound ? join(ROOT, 'public', 'generated', slug, chapter.audio) : null;
    const voiceFile = join(ROOT, 'apps/bookshelf/src/viz', `${chapter.scene}.voice.json`);
    const recorded = existsSync(voiceFile) ? JSON.parse(readFileSync(voiceFile, 'utf8')) : null;
    const audio = sound ? await listen(audioFile, lines, duration) : null;
    const timed = recorded ? lines.map((l, i) => ({ ...l, words: recorded.lines[i]?.words })) : audio?.words ? wordsPerLine(lines, audio.words) : lines;
    if (audio) delete audio.words;

    const frames = [];
    for (const [i, t] of [...momentsOf(timed, duration).map((x) => Math.min(x, last)), last].entries()) {
      await goTo(t);
      await stillHere(t);
      alive();
      const file = join(tmp, `f${String(i).padStart(3, '0')}.png`);
      await stage.screenshot({ path: file });
      frames.push({ t, file });
    }
    const pages = await contactPages(browser, frames, timed, { out: dir, name: `ch${chapter.number}`, title: `chapter ${chapter.number}: ${chapter.title}` });
    const everySecond = await secondsPages(browser, seconds, { out: dir, name: `ch${chapter.number}`, title: `chapter ${chapter.number}` });
    if (!keep) rmSync(tmp, { recursive: true, force: true });
    const still = stills(samples);
    const labels = labelTimes(samples, step);
    const landed = labelsAgainstWords(labels, timed);
    const gaps = landed.map((l) => l.after).sort((a, b) => a - b);
    const seen = {
      ...(around ? { around } : {}),
      number: chapter.number,
      title: chapter.title,
      duration,
      lines: timed.map((l, i) => ({
        i,
        text: l.text,
        at: round(l.at),
        spokenFor: round((l.words?.at(-1)?.[2] ?? l.end) - l.at),
        // does anything start to change while this line is being said?
        moves: samples.some((s, k) => k > 0 && s.t > l.at && s.t < l.end && (s.canvas || s.hash !== samples[k - 1].hash)),
      })),
      pages,
      seconds: everySecond,
      measured: {
        problems: summarise(samples, step).map((p) => `${p.label}: ${p.what ?? ''} ${p.from.toFixed(1)}s to ${p.to.toFixed(1)}s`),
        still: still.map((s) => `nothing moves from ${s.from.toFixed(1)}s for ${s.length.toFixed(1)}s`),
        stillShare: round(still.reduce((n, s) => n + s.length, 0) / duration),
        mostWordsAtOnce: Math.max(...samples.map((s) => s.words)),
        medianWords: [...samples].sort((a, b) => a.words - b.words)[samples.length >> 1].words,
        labels: labels.map((l) => [l.text.slice(0, 60), round(l.from, 1), round(l.to, 1)]),
        // text that shows a word or number the narrator says: how long after the word it appears
        landing: { compared: landed.length, median: gaps[gaps.length >> 1] ?? null, off: landed.filter((l) => l.after > 1.2 || (l.number && l.after < -1.2)), early: landed.filter((l) => !l.number && l.after < -2.5) },
        averageReach: round(samples.reduce((n, s) => n + s.coverage, 0) / samples.length),
      },
      live: await plays(),
      audio,
    };
    return async () => {
      try {
        // played beside other chapters, a slow machine can look like a slow scene: listen again with nothing else running
        if (seen.live && (seen.live.worstLagMs > 80 || seen.live.longestFrameMs > 60)) seen.live = await plays();
        return { ...seen, errors: [...new Set(errors)].slice(0, 5) };
      } finally {
        await page.close();
      }
    };
  } catch (e) {
    await page.close();
    throw e;
  }
}

/** A browser can still freeze as a whole. Then say so and stop, so whoever started this can try again. */
function stopWhenStuck(minutes) {
  let timer;
  return () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      console.error(`TimeoutError: nothing happened for ${minutes} minutes; the browser is stuck`);
      process.exit(1);
    }, minutes * 60000);
    timer.unref();
  };
}
const alive = stopWhenStuck(4);

async function main() {
  const argv = process.argv.slice(2);
  const opt = (k, d) => (argv.includes(`--${k}`) ? argv[argv.indexOf(`--${k}`) + 1] : d);
  const slug = opt('slug');
  if (!slug) {
    console.error('usage: node generator/watch-book.mjs --slug <slug> [--base url] [--chapter n] [--out dir]');
    process.exit(2);
  }
  const base = opt('base', process.env.ORLY_DEV_URL || 'http://localhost:5173');
  const dir = resolve(opt('out', join(ROOT, '.orly-work', 'watched')), slug);
  const manifest = JSON.parse(readFileSync(join(ROOT, 'public', 'generated', slug, 'manifest.json'), 'utf8'));
  mkdirSync(dir, { recursive: true });
  const only = opt('chapter');
  const print = fingerprint(slug);
  const browser = await chromium.launch();
  try {
    const queue = manifest.chapters.filter((c) => !only || c.number === Number(only));
    const watched = [];
    await Promise.all(Array.from({ length: Math.min(Number(opt('jobs', 4)), queue.length) }, async () => {
      while (queue.length) {
        const chapter = queue.shift();
        alive();
        watched[chapter.number] = await watchChapter(browser, { base, slug, chapter, dir });
      }
    }));
    const chapters = [];
    for (const finish of watched.filter(Boolean)) {
      alive();
      chapters.push(await finish());
      const c = chapters.at(-1);
      console.log(`${slug} ${c.number}/${manifest.chapters.length}: ${c.pages.length} pages, ${c.measured.problems.length} measured problems, still ${Math.round(c.measured.stillShare * 100)}%, ${c.audio ? `${c.audio.wordsPerMinute} wpm, ${c.audio.loudness} LUFS, ${c.audio.transcribed ? `${c.audio.slips.length} slips of the voice` : 'not transcribed'}` : 'no sound'}`);
    }
    const file = join(dir, 'evidence.json');
    const before = only && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).chapters.filter((c) => c.number !== Number(only)) : [];
    writeFileSync(file, JSON.stringify({ slug, title: manifest.title, watchedAt: new Date().toISOString(), base, fingerprint: print, chapters: [...before, ...chapters].sort((a, b) => a.number - b.number) }, null, 1));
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
