#!/usr/bin/env node
// narrate-book.mjs — record a book's narration BEFORE its scenes are drawn, and keep the time of every spoken word.
//
//   node generator/narrate-book.mjs --slug <slug> --plan <dir>/plan.json [--chapter <n>] [--voice <id>] [--dry-run]
//                                   [--again <chapter>.<line>,…]   records those lines once more, read slowly
//
// Reads each chapter's lines from the plan (generator/book-plan.mjs checks it) and writes
//   public/generated/<slug>/audio/chapter-<n>.mp3                      the recording, paced and leveled, with a quiet second at the end
//   apps/bookshelf/src/viz/books/<slug>/chapter-<n>.voice.json         when every word is said, for the scene (engine/core/voice.ts)
// A chapter whose words haven't changed is not recorded again, so running this twice costs nothing. The untouched
// recording is kept in .orly-work/voice/ (private), so pace and loudness can be changed without paying for the words again.
// When a few lines of a recorded chapter are reworded, only those lines are recorded, and set into the take there is.
//
// Every recording is listened to (listen.mjs). Now and then the voice adds a word that isn't one, repeats itself or drops
// something; that line alone is recorded again and set into the chapter.
//
// video.mjs then uses these files instead of calling ElevenLabs.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deadSpots } from './dead-spots.mjs';
import { canListen, hearLines, misheard } from './listen.mjs';
import { sanitizeSpoken, synthesizeChapter } from './tts.mjs';
import { speakabilityProblems, spokenForm } from './speakable.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const VOICE_DEFAULT = 'Fahco4VZzobUeiPqni1S';
/** How often a line the voice got wrong is recorded again before a person has to look at it. */
const TAKES = 3;
/** Quiet after the last word, so the closing picture is seen before the chapter ends. The plan's `hold` on the last line
 *  makes it longer; the last line of a book gets `CLOSING` more seconds when the plan doesn't say. */
const TAIL = 1.1;
const CLOSING = 1.4;
/** The voice reads quickly, about 180 words a minute. A book is played a little slower than it was recorded, with a longer
 *  rest after every line for the picture to land: about 150, rests included. */
export const PACE = { tempo: 0.91, rest: 0.4 };
/** The rubric allows 110 to 170 words a minute, and no line should run faster than that between its own first and last word.
 *  A line that would, in words a minute or in syllables a second, is slowed by itself, down to `most` times slower than the
 *  others. Beyond that it sounds dragged: such a line needs another take, which the program says. */
export const CALM = { words: 168, syllables: 4.2, most: 1.22 };
/** Loudness every recording is brought to (LUFS), and the peak it may reach (dBTP). */
export const LOUDNESS = { integrated: -17, peak: -1.5 };

const bookDir = (slug) => join(ROOT, 'apps', 'bookshelf', 'src', 'viz', 'books', slug);
const voicePath = (slug, n) => join(bookDir(slug), `chapter-${n}.voice.json`);
const audioPath = (slug, n) => join(ROOT, 'public', 'generated', slug, 'audio', `chapter-${n}.mp3`);
const round = (t) => Math.round(t * 1000) / 1000;
const letters = (s) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

/** When each word of each spoken line is said, from the per-character times ElevenLabs returns. */
export function wordTimes(spokenLines, alignment) {
  const { characters, characterStartTimesSeconds: starts, characterEndTimesSeconds: ends } = alignment;
  // The API may tidy punctuation and spaces, so match letters only.
  let heard = '';
  const index = [];
  characters.forEach((c, i) => {
    for (const x of letters(c)) {
      heard += x;
      index.push(i);
    }
  });
  let from = 0;
  return spokenLines.map((line, li) => {
    const words = [];
    for (const word of line.split(/\s+/)) {
      const bare = letters(word);
      if (!bare) continue;
      const at = heard.indexOf(bare, from);
      if (at < 0 || at > from + 40) throw new Error(`line ${li}: couldn't find “${word}” in the recording's timing`);
      words.push([word, round(starts[index[at]]), round(ends[index[at + bare.length - 1]])]);
      from = at + bare.length;
    }
    return words;
  });
}

/**
 * Give the caption's words times when the voice read a respelling of them. Words both have in common keep their own
 * times; a stretch that was respelled ("GPT-5.5" read as "G P T five point five") shares the time it took.
 */
export function captionWords(caption, spoken) {
  const shown = caption.split(/\s+/).filter((w) => letters(w));
  const a = shown.map(letters);
  const b = spoken.map(([w]) => letters(w));
  const best = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      best[i][j] = a[i] === b[j] ? best[i + 1][j + 1] + 1 : Math.max(best[i + 1][j], best[i][j + 1]);
    }
  }
  const out = [];
  let i = 0;
  let j = 0;
  while (i < a.length) {
    if (j < b.length && a[i] === b[j]) {
      out.push([shown[i], spoken[j][1], spoken[j][2]]);
      i++;
      j++;
      continue;
    }
    // walk both sides to the next word they share
    const [i0, j0] = [i, j];
    while (i < a.length && !(j < b.length && a[i] === b[j])) {
      if (j >= b.length || best[i + 1][j] >= best[i][j + 1]) i++;
      else j++;
    }
    if (i >= a.length) j = b.length;
    const from = spoken[j0]?.[1] ?? spoken.at(-1)[2];
    const to = spoken[Math.max(j0, j - 1)]?.[2] ?? from;
    const each = (to - from) / (i - i0);
    for (let k = i0; k < i; k++) out.push([shown[k], round(from + each * (k - i0)), round(from + each * (k - i0 + 1))]);
  }
  return out;
}

/** The cues and length of a chapter recorded ahead of time, or null if it has no recording. Refuses a scene whose
 *  captions say something else: it would play out of step with its voice. */
export function recordedChapter(slug, n, { captions, duration }) {
  if (!existsSync(voicePath(slug, n)) || !existsSync(audioPath(slug, n))) return null;
  const voice = JSON.parse(readFileSync(voicePath(slug, n), 'utf8'));
  const same = captions.length === voice.lines.length && voice.lines.every((l, i) => l.text === captions[i].text);
  if (!same) throw new Error(`chapter ${n}: the scene's captions aren't the words that were recorded. Use voice.captions(tl), or record again`);
  if (duration > voice.duration + 0.05) {
    throw new Error(`chapter ${n}: the scene runs ${(duration - voice.duration).toFixed(2)} s past its recording`);
  }
  return { cues: voice.lines.map((l) => l.at), duration: voice.duration };
}

const slips = (h) => h.differences.filter((d) => d.slip);
const describe = (d) => (d.script ? `“${d.script}” sounded like “${d.heard}”` : `an extra “${d.heard}”`);

const memo = async (file, make) => {
  if (!existsSync(file)) writeFileSync(file, JSON.stringify(await make()));
  return JSON.parse(readFileSync(file, 'utf8'));
};

/** A hearing kept from an earlier run, read again by today's listener. The words heard stay; a slip that today's listener
 *  explains away (it has learned that "2x4s" is "two by fours") is no longer one. A line whose words today's listener
 *  still finds wrong keeps what was found then. */
export const readAgain = (heard, texts) =>
  heard.map((h, i) => (h.differences.some((d) => d.slip) && !misheard(texts[i], h.words.map(([w]) => w).join(' ')).differences.some((d) => d.slip) ? { ...h, differences: h.differences.filter((d) => !d.slip) } : h));

/** How slowly a line is read that has to be recorded again because the voice rushed it (1 is the voice's own pace). */
const SLOWLY = 0.86;

/** Record one line on its own, up to a few times, until it is heard as written. Null when it never is. */
async function recordLine({ spoken, i, voiceId, work, slowly = false }) {
  const id = createHash('sha256').update(JSON.stringify([voiceId, spoken[i]])).digest('hex').slice(0, 12);
  for (let take = 1; take <= TAKES; take++) {
    const base = join(work, `line-${id}-${slowly ? 'slowly-' : ''}${take}`);
    const alignment = await memo(`${base}.json`, async () => {
      const r = await synthesizeChapter({ spokenSegments: [spoken[i]], voiceId, outputFormat: 'mp3_44100_192',
        previousText: spoken[i - 1], nextText: spoken[i + 1], ...(slowly ? { speed: SLOWLY } : {}) });
      writeFileSync(`${base}.mp3`, r.mp3);
      return r.alignment;
    });
    const words = wordTimes([sanitizeSpoken(spoken[i])], alignment)[0];
    if (!canListen()) return { file: `${base}.mp3`, words };
    const [again] = readAgain(await memo(`${base}.heard.json`, () => hearLines(`${base}.mp3`, [{ text: spoken[i], at: words[0][1] }], words.at(-1)[2] + 0.25)), [spoken[i]]);
    if (!slips(again).length) return { file: `${base}.mp3`, words };
  }
  return null;
}

/** Listen to a chapter's take; record again, on their own, the lines the voice got wrong, and set them into it. */
async function mend({ raw, said, spoken, voiceId, work, key }) {
  if (!canListen()) return { file: raw, said, notes: ['not listened to (set WHISPER_CLI and WHISPER_MODEL)'] };
  const notes = [];
  const lines = spoken.map((text, i) => ({ text, at: said[i][0][1] }));
  const heard = readAgain(await memo(join(work, `${key}.heard.json`), () => hearLines(raw, lines, said.at(-1).at(-1)[2] + 0.25)), spoken);
  const patches = new Map();
  for (const [i, h] of heard.entries()) {
    if (!slips(h).length) continue;
    const patch = await recordLine({ spoken, i, voiceId, work });
    if (patch) patches.set(i, patch);
    notes.push(`line ${i}: ${slips(h).map(describe).join('; ')}. ${patch ? 'Recorded again.' : `STILL WRONG after ${TAKES} more takes: reword it, or give it a "voice" spelling`}`);
  }
  for (const [i, h] of heard.entries()) {
    const names = h.differences.filter((d) => !d.slip);
    if (names.length) notes.push(`line ${i}: ${names.map((d) => `“${d.script}” written as “${d.heard}”`).join(', ')}`);
  }
  if (!patches.size) return { file: raw, said, notes };
  return { ...splice({ raw, said, patches, out: join(work, `${key}.mended.wav`) }), notes };
}

/**
 * Which lines of a recorded chapter have to be recorded for it to say something new: for every new line, the old line
 * with the same words, in order. A caption that only gets its apostrophe (“the paper's numbers”) sounds as it did. Null when
 * more than `most` of the lines are new: then the old take isn't worth keeping.
 */
export function reuse(before, after, most = 0.6) {
  [before, after] = [before, after].map((lines) => lines.map((l) => l.replace(/['’](?=s\b)/g, '')));
  const best = Array.from({ length: before.length + 1 }, () => new Array(after.length + 1).fill(0));
  for (let i = before.length - 1; i >= 0; i--) for (let j = after.length - 1; j >= 0; j--) best[i][j] = before[i] === after[j] ? best[i + 1][j + 1] + 1 : Math.max(best[i + 1][j], best[i][j + 1]);
  const from = [];
  for (let i = 0, j = 0; j < after.length;) {
    if (i < before.length && before[i] === after[j]) { from.push(i); i++; j++; }
    else if (i < before.length && best[i + 1][j] >= best[i][j + 1]) i++;
    else { from.push(null); j++; }
  }
  const fresh = from.filter((i) => i === null).length;
  return fresh <= after.length * most ? from : null;
}

/** Set a chapter together from the lines of an earlier take and lines recorded on their own. */
function assemble({ old, from, patches, out }) {
  const level = loudness(old.file);
  const files = [old.file, ...patches.map((p) => p.file)];
  const parts = [];
  const said = [];
  let t = 0;
  const gap = 0.36;   // the pause between lines, before PACE adds its own
  from.forEach((i, k) => {
    const words = i === null ? patches.find((p) => p.line === k).words : old.said[i];
    const [first, last] = [words[0][1], words.at(-1)[2]];
    const start = Math.max(0, first - 0.05, i > 0 ? (old.said[i - 1].at(-1)[2] + first) / 2 : 0);
    const end = i !== null && i < old.said.length - 1 ? Math.min(last + 0.14, (last + old.said[i + 1][0][1]) / 2) : last + 0.12;
    const lead = k ? gap - (first - start) : 0;
    const input = i === null ? 1 + patches.findIndex((p) => p.line === k) : 0;
    const gain = i === null ? Math.max(-4, Math.min(4, level - loudness(files[input]))) : 0;
    const long = end - start;
    parts.push(`[${input}:a]atrim=${start.toFixed(3)}:${end.toFixed(3)},asetpts=PTS-STARTPTS,aformat=sample_rates=44100:channel_layouts=mono,volume=${gain.toFixed(2)}dB,`
      + `afade=t=in:d=0.015,afade=t=out:st=${(long - 0.05).toFixed(3)}:d=0.05,adelay=${Math.round(Math.max(0, lead) * 1000)}:all=1[p${k}]`);
    const shift = t + Math.max(0, lead) - start;
    said.push(words.map(([w, a, b]) => [w, round(a + shift), round(b + shift)]));
    t += Math.max(0, lead) + long;
  });
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...files.flatMap((f) => ['-i', f]),
    '-filter_complex', `${parts.join(';')};${from.map((_, k) => `[p${k}]`).join('')}concat=n=${from.length}:v=0:a=1[all]`,
    '-map', '[all]', '-c:a', 'pcm_s16le', out]);
  return { file: out, said };
}

/** The chapter as it was last recorded: its words as the voice was given them, the finished take and its times. */
const lastTake = (work, n) => {
  const file = join(work, `chapter-${n}.last.json`);
  if (!existsSync(file)) return null;
  const last = JSON.parse(readFileSync(file, 'utf8'));
  return existsSync(last.file) ? last : null;
};

/** Put lines recorded on their own into a chapter's take, cutting in the middle of the pauses around them. */
export function planSplice(said, patches) {
  const start = (i) => said[i][0][1];
  const end = (i) => said[i].at(-1)[2];
  const before = (i) => (i === 0 ? 0 : (end(i - 1) + start(i)) / 2);
  const after = (i) => (i === said.length - 1 ? end(i) + 0.12 : (end(i) + start(i + 1)) / 2);
  const pieces = [];
  const times = [];
  let t = 0;
  let from = 0;
  const keep = (to) => {
    if (to - from < 0.001) return;
    pieces.push({ from, to });
    t += to - from;
  };
  said.forEach((words, i) => {
    const patch = patches.get(i);
    if (!patch) {
      times.push(words.map(([w, a, b]) => [w, round(a - from + t), round(b - from + t)]));
      return;
    }
    keep(before(i));
    const [first, last] = [patch.words[0][1], patch.words.at(-1)[2]];
    const own = Math.min(first, 0.05);
    const lead = Math.max(0, start(i) - before(i) - own);
    const tail = Math.max(0, after(i) - end(i) - 0.1);
    pieces.push({ patch: i, from: first - own, to: last + 0.1, lead, tail });
    times.push(patch.words.map(([w, a, b]) => [w, round(a - first + own + t + lead), round(b - first + own + t + lead)]));
    t += lead + (last + 0.1 - (first - own)) + tail;
    from = after(i);
  });
  // close the last stretch of the original take
  if (!patches.has(said.length - 1)) keep(end(said.length - 1) + 0.12);
  return { pieces, times };
}

function splice({ raw, said, patches, out }) {
  const { pieces, times } = planSplice(said, patches);
  const level = loudness(raw);
  const files = [raw, ...[...patches.values()].map((p) => p.file)];
  const index = new Map([...patches.keys()].map((i, k) => [i, k + 1]));
  const parts = pieces.map((p, k) => {
    const cut = `atrim=${p.from.toFixed(3)}:${p.to.toFixed(3)},asetpts=PTS-STARTPTS,aformat=sample_rates=44100:channel_layouts=mono`;
    if (p.patch === undefined) return `[0:a]${cut}[p${k}]`;
    const gain = Math.max(-4, Math.min(4, level - loudness(patches.get(p.patch).file)));
    const long = p.to - p.from;
    return `[${index.get(p.patch)}:a]${cut},volume=${gain.toFixed(2)}dB,afade=t=in:d=0.02,afade=t=out:st=${(long - 0.06).toFixed(3)}:d=0.06,`
      + `adelay=${Math.round(p.lead * 1000)}:all=1,apad=pad_dur=${p.tail.toFixed(3)}[p${k}]`;
  });
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...files.flatMap((f) => ['-i', f]),
    '-filter_complex', `${parts.join(';')};${pieces.map((_, k) => `[p${k}]`).join('')}concat=n=${pieces.length}:v=0:a=1[all]`,
    '-map', '[all]', '-c:a', 'pcm_s16le', out]);
  return { file: out, said: times };
}

async function record({ slug, n, chapter, voiceId, dryRun, again = [], closes = false }) {
  const spoken = chapter.lines.map((l) => spokenForm(l));
  const id = createHash('sha256').update(JSON.stringify([voiceId, spoken])).digest('hex').slice(0, 16);
  const work = join(ROOT, '.orly-work', 'voice', slug);
  const raw = join(work, `chapter-${n}-${id}.mp3`);
  const rawTimes = join(work, `chapter-${n}-${id}.json`);
  const characters = spoken.join('\n\n').length;
  const last = lastTake(work, n);
  const from = last?.voiceId === voiceId ? reuse(last.spoken, spoken, last.shelf ? 1 : undefined)?.map((i, k) => (again.includes(k) ? null : i)) : null;
  // a line that has been recorded already was read aloud: only new ones have to pass
  const bad = spoken.flatMap((s, i) => (from && from[i] !== null ? [] : speakabilityProblems(s).map((p) => `line ${i}: ${p}: “${s}”`)));
  if (bad.length) throw new Error(`chapter ${n} can't be read aloud:\n  ${bad.join('\n  ')}`);
  if (again.length && !from) throw new Error(`chapter ${n}: only lines of a recorded chapter can be recorded again`);
  const fresh = again.length > 0 || !existsSync(raw) || !existsSync(rawTimes);
  let made;
  if (from && from.length === last.spoken.length && from.every((i, k) => i === k)) {
    made = { file: last.file, said: last.said, notes: [] };   // not a word has changed
  } else if (fresh && from) {
    const lines = from.flatMap((i, k) => (i === null ? [k] : []));
    if (dryRun) return { n, characters, recorded: false, notes: [`only ${lines.length} of ${spoken.length} lines have to be recorded`] };
    const patches = [];
    const notes = [];
    for (const line of lines) {
      const patch = await recordLine({ spoken, i: line, voiceId, work, slowly: again.includes(line) });
      if (!patch) throw new Error(`chapter ${n} line ${line} isn't heard as written after ${TAKES} takes: reword it, or give it a "voice" spelling: “${spoken[line]}”`);
      patches.push({ ...patch, line });
      notes.push(`line ${line}: recorded on its own`);
    }
    const out = join(work, `chapter-${n}-${id}.joined.wav`);
    made = { ...assemble({ old: last, from, patches, out: out === last.file ? out.replace('.joined.', '.joined-again.') : out }), notes };
  } else {
    if (fresh) {
      if (dryRun) return { n, characters, recorded: false };
      const r = await synthesizeChapter({ spokenSegments: spoken, voiceId, sep: '\n\n', outputFormat: 'mp3_44100_192' });
      mkdirSync(work, { recursive: true });
      writeFileSync(raw, r.mp3);
      writeFileSync(rawTimes, JSON.stringify(r.alignment));
    }
    const alignment = JSON.parse(readFileSync(rawTimes, 'utf8'));
    made = await mend({ raw, said: wordTimes(spoken.map(sanitizeSpoken), alignment), spoken, voiceId, work, key: `chapter-${n}-${id}` });
  }
  const { file, said, notes } = made;
  if (!dryRun) writeFileSync(join(work, `chapter-${n}.last.json`), JSON.stringify({ voiceId, spoken, file, said, ...(last?.shelf ? { shelf: true } : {}) }));

  mkdirSync(dirname(audioPath(slug, n)), { recursive: true });
  mkdirSync(bookDir(slug), { recursive: true });
  const holds = chapter.lines.map((l, i) => l.hold ?? (closes && i === chapter.lines.length - 1 ? CLOSING : 0));
  const { cuts, times } = paced(said, { holds });
  finish(file, audioPath(slug, n), cuts);
  const rushed = times.flatMap((words, i) => (speed(words).words > CALM.words * 1.12 && words.length > 6 ? [`line ${i}: still hurried at ${Math.round(speed(words).words)} words a minute; --again ${n}.${i} records it once more`] : []));

  const lines = chapter.lines.map((l, i) => {
    const words = captionWords(l.say, times[i]);
    return { text: l.say, at: i === 0 ? 0 : words[0][1], end: times[i].at(-1)[2], words };
  });
  const voice = { duration: round(lines.at(-1).end + TAIL + holds.at(-1)), lines };
  const body = `{\n  "duration": ${voice.duration},\n  "lines": [\n${lines.map((l) => `    ${JSON.stringify(l)}`).join(',\n')}\n  ]\n}\n`;
  writeFileSync(voicePath(slug, n), body);
  return { n, characters, recorded: true, duration: voice.duration, notes: [...notes, ...rushed] };
}

/** How loud a recording is, in LUFS. */
export function loudness(file, filters = '') {
  const log = execFileSync('sh', ['-c', 'exec ffmpeg "$@" 2>&1', 'sh', '-hide_banner', '-nostats', '-i', file, '-af', `${filters}ebur128`, '-f', 'null', '-'], {
    encoding: 'utf8',
    maxBuffer: 1 << 24,
  });
  return Number(/Integrated loudness:\s+I:\s+(-?[\d.]+) LUFS/.exec(log)[1]);
}

/** Syllables in a word as it is spoken, near enough to compare one line with another. */
export const syllables = (word) => Math.max(1, (letters(word).replace(/(?<=[a-z]{2})e(s|d)?$/, '').match(/[aeiouy]+/g) ?? []).length);

/** How fast a line is said, from its first word to its last. */
export function speed(words) {
  const minutes = Math.max(0.01, words.at(-1)[2] - words[0][1]) / 60;
  return { words: words.length / minutes, syllables: words.reduce((n, [w]) => n + syllables(w), 0) / minutes / 60 };
}

/** The tempo a line is played at: the book's own, or slower when the voice hurried through it. */
export function tempoOf(words, tempo = PACE.tempo) {
  const said = speed(words);
  const hurry = Math.max(1, (said.words * tempo) / CALM.words, (said.syllables * tempo) / CALM.syllables);
  return round(tempo / Math.min(hurry, CALM.most));
}

/**
 * When every word is said once each line is slowed and a rest is added after it (with the plan's `hold`, in seconds, when a
 * line should be left alone for a moment), and how to cut the recording for that: for each line where it starts and ends in
 * the recording, meeting its neighbours in the middle of the pauses, its tempo, how long it lasts then, and its rest.
 */
export function paced(said, { tempo = PACE.tempo, rest = PACE.rest, holds = [], calm = true } = {}) {
  const middle = (i) => (said[i].at(-1)[2] + said[i + 1][0][1]) / 2;
  const cuts = [];
  const times = [];
  let t = 0;
  said.forEach((words, i) => {
    const last = i === said.length - 1;
    const from = i === 0 ? 0 : middle(i - 1);
    const own = calm ? tempoOf(words, tempo) : tempo;
    const to = last ? words.at(-1)[2] + 0.12 * own : middle(i);
    const lasts = (to - from) / own;
    cuts.push({ from, to, tempo: own, lasts, rest: (last ? 0 : rest) + (holds[i] ?? 0) });
    times.push(words.map(([w, a, b]) => [w, round(t + (a - from) / own), round(t + (b - from) / own)]));
    t += lasts + cuts[i].rest;
  });
  return { cuts, times };
}

/** Pace a recording, bring it to the shelf's loudness, end it after the last word and leave a quiet second. One gain for
 *  the whole chapter and a limiter for the odd peak, so the voice doesn't pump. */
function finish(raw, out, cuts) {
  const last = cuts.length - 1;
  const gain = LOUDNESS.integrated - loudness(raw, `atrim=0:${cuts[last].to.toFixed(3)},`);
  const limit = 10 ** (LOUDNESS.peak / 20);
  const lines = cuts.map(({ from, to, tempo, lasts, rest }, i) => {
    const fade = i === last ? 0.12 : 0.02;
    // a slowed piece can come out a few milliseconds long or short: give it exactly the length the word times count on
    return `[s${i}]atrim=${from.toFixed(3)}:${to.toFixed(3)},asetpts=PTS-STARTPTS,atempo=${tempo},apad=pad_dur=0.2,atrim=0:${lasts.toFixed(3)},asetpts=PTS-STARTPTS${i ? ',afade=t=in:d=0.02' : ''}`
      + `,afade=t=out:st=${(lasts - fade).toFixed(3)}:d=${fade},apad=pad_dur=${(i === last ? TAIL - 0.12 + rest : rest).toFixed(3)}[l${i}]`;
  });
  const encode = (softer) => execFileSync('ffmpeg', [
    '-v', 'error', '-y', '-i', raw, '-filter_complex',
    `[0:a]aformat=sample_rates=44100:channel_layouts=mono,asplit=${cuts.length}${cuts.map((_, i) => `[s${i}]`).join('')};${lines.join(';')};`
      + `${cuts.map((_, i) => `[l${i}]`).join('')}concat=n=${cuts.length}:v=0:a=1,volume=${(gain - softer).toFixed(2)}dB,alimiter=limit=${limit.toFixed(3)}:attack=3:release=60:level=false[all]`,
    '-map', '[all]', '-ac', '1', '-ar', '44100', '-codec:a', 'libmp3lame', '-b:a', '96k', out,
  ]);
  // Nobody can hear a fiftieth of a decibel, but it changes every byte, and with them the places a player can't jump to.
  for (let i = 0; i < 10; i++) {
    encode(i * 0.02);
    if (!deadSpots(readFileSync(out)).length) return;
  }
  console.warn(`${out}: jumping to ${deadSpots(readFileSync(out)).join(' or ')} s will trip the player`);
}

async function main() {
  const argv = process.argv.slice(2);
  const opt = (k, d) => (argv.includes(`--${k}`) ? argv[argv.indexOf(`--${k}`) + 1] : d);
  const planFile = opt('plan');
  if (!planFile) {
    console.error('usage: node generator/narrate-book.mjs --slug <slug> --plan <dir>/plan.json [--chapter <n>] [--voice <id>] [--dry-run]');
    process.exit(2);
  }
  try { process.loadEnvFile(join(ROOT, '.env')); } catch { /* rely on the environment */ }
  const plan = JSON.parse(readFileSync(resolve(planFile), 'utf8'));
  const slug = opt('slug', plan.slug);
  const only = opt('chapter');
  const again = opt('again', '').split(',').filter(Boolean).map((x) => x.split('.').map(Number));
  const jobs = plan.chapters
    .map((chapter, i) => ({ slug, n: i + 1, chapter, voiceId: opt('voice', VOICE_DEFAULT), dryRun: argv.includes('--dry-run'), closes: i === plan.chapters.length - 1, again: again.filter(([n]) => n === i + 1).map(([, line]) => line) }))
    .filter((j) => (!only || j.n === Number(only)) && (!again.length || j.again.length));
  // ElevenLabs allows five requests at once on this plan; leave room for others.
  const results = [];
  const queue = [...jobs];
  await Promise.all([0, 1].map(async () => {
    while (queue.length) results.push(await record(queue.shift()));
  }));
  for (const r of results.sort((x, y) => x.n - y.n)) {
    console.log(`${slug} chapter ${r.n}: ${r.characters} characters${r.recorded ? `, ${r.duration.toFixed(1)} s` : ' (not recorded yet)'}`);
    for (const note of r.notes ?? []) console.log(`  ${note}`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(`\x1b[31m✗\x1b[0m ${e.message}`);
    process.exit(1);
  });
}
