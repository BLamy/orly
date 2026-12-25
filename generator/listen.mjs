// listen.mjs — hear a recording and compare it with its script, line by line.
//
// The voice sometimes slips: a made-up word, a repeat, a word left out. Speech-to-text (whisper.cpp, run on this machine:
// set WHISPER_CLI and WHISPER_MODEL) finds those. Whisper works in windows of thirty seconds and invents or drops words
// where a window cuts a sentence, so the recording is handed over in clips that begin and end in the pauses between lines,
// and a difference only counts when the line sounds the same way a second time, on its own.
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { numberIn } from './numbers.mjs';

const run = promisify(execFile);
/** Longest clip given to whisper, in seconds. Its window is thirty. */
const CLIP = 27;
const LEAD = 0.12;

export const canListen = () => Boolean(process.env.WHISPER_CLI && process.env.WHISPER_MODEL);

/** Letters and digits only, with the point of a decimal kept: "Dréam," → "dream", "40,375.5." → "40375.5". */
const bare = (w) =>
  w.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}.]+/gu, '').replace(/(?<!\d)\.|\.(?!\d)/g, '');

/** What whisper hears in some stretches of a recording: for each [from, to], a list of [word, start, end] in seconds. */
export async function transcribe(file, stretches) {
  const { WHISPER_CLI: cli, WHISPER_MODEL: model } = process.env;
  if (!cli || !model) return null;
  const tmp = mkdtempSync(join(tmpdir(), 'orly-ear-'));
  try {
    const clips = stretches.map((_, i) => join(tmp, `${String(i).padStart(3, '0')}.wav`));
    const cuts = stretches.map(([from, to], i) => `[0:a]atrim=${from.toFixed(3)}:${to.toFixed(3)},asetpts=PTS-STARTPTS,apad=pad_dur=0.4[c${i}]`);
    await run('ffmpeg', ['-v', 'error', '-y', '-i', file, '-filter_complex', cuts.join(';'),
      ...clips.flatMap((c, i) => ['-map', `[c${i}]`, '-ar', '16000', '-ac', '1', c])], { maxBuffer: 1 << 24 });
    await run(cli, ['-m', model, '-t', '4', '-np', '-oj', '-ml', '1', '-sow', ...clips.flatMap((c) => ['-f', c])], { maxBuffer: 1 << 26 });
    return clips.map((c, i) => {
      const { transcription } = JSON.parse(readFileSync(`${c}.json`, 'utf8'));
      const from = stretches[i][0];
      return transcription.map((x) => [x.text.trim(), from + x.offsets.from / 1000, from + x.offsets.to / 1000]).filter(([w]) => bare(w));
    });
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

const UNITS = { mm: 'millimeters', cm: 'centimeters', km: 'kilometers', kg: 'kilograms', ms: 'milliseconds', x: 'times' };

/** Words as they sound: no punctuation, compounds split, signs and units spelled out. */
export const soundWords = (s) =>
  s.replace(/%/g, ' percent ').replace(/&/g, ' and ').replace(/(\d)\s?(mm|cm|km|kg|ms|x)\b/g, (_, digit, unit) => `${digit} ${UNITS[unit]}`).split(/[\s\u2010-\u2015/-]+/).map(bare).filter(Boolean);

/** Signs that stand after a number. Once a line has spoken of percent, the transcriber writes "30.6%" where the voice said
 *  only "thirty point six": it copies the number before, and a voice doesn't add a unit it wasn't given. */
const SIGNS = new Set(['percent', ...Object.values(UNITS)]);

/** Words that sound exactly alike. The transcriber picks one of them by its own guess, so either is right. */
const ALIKE = new Map(['write right rite', 'writes rights', 'wait weight', 'waits weights', 'cache cash', 'whole hole', 'cite site sight',
  'piece peace', 'break brake', 'their there theyre', 'new knew', 'know no', 'scene seen', 'hour our', 'through threw', 'past passed',
  'principle principal', 'led lead', 'base bass', 'plain plane', 'pair pear', 'role roll', 'steal steel', 'tail tale', 'week weak',
  'cell sell', 'cells sells'].flatMap((g) => g.split(' ').map((w, _, all) => [w, all[0]])));
const asHeard = (w) => ALIKE.get(w) ?? w;

function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

/**
 * Stretches where what was heard differs from the script. Numbers written another way and letters run together aren't
 * differences. Each has the words of the script, the words heard, the script word it starts at, and `slip`: true when
 * the voice (not the spelling) seems to be at fault, so it said another number, or words were added, lost, or sound
 * nothing like the script's.
 */
export function misheard(script, heard) {
  // "3.01 out of five" sometimes comes back as "3.01/5"
  const written = /\bout of\b/.test(script) ? heard.replace(/(\d)\s?\/\s?(?=\d)/g, '$1 out of ') : heard;
  const a = soundWords(script).map(asHeard);
  const b = soundWords(written).map(asHeard);
  const best = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) best[i][j] = a[i] === b[j] ? best[i + 1][j + 1] + 1 : Math.max(best[i + 1][j], best[i][j + 1]);
  const differences = [];
  let [i, j, missed] = [0, 0, 0];
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    const [i0, j0] = [i, j];
    while ((i < a.length || j < b.length) && !(i < a.length && j < b.length && a[i] === b[j])) {
      if (j >= b.length || (i < a.length && best[i + 1][j] >= best[i][j + 1])) i++;
      else j++;
    }
    const said = a.slice(i0, i);
    const got = b.slice(j0, j);
    const [x, y] = [said.join(''), got.join('')];
    if (x === y) continue;
    const [p, q] = [numberIn(said), numberIn(got)];
    const extra = Math.abs(p.others.join('').length - q.others.join('').length) > 3;
    if (p.value === q.value && !p.others.length && !q.others.length && (p.value || p.vague)) continue;
    missed += Math.max(said.length, got.length);
    const alike = 1 - distance(x, y) / Math.max(x.length, y.length);
    const habit = !said.length && got.length === 1 && SIGNS.has(got[0]) && /\d/.test(b[j0 - 1] ?? '');
    // A short word the transcriber tidied away ("a", "the") isn't the voice's fault.
    const slip = habit ? false : (p.value || p.vague) && (q.value || q.vague) ? extra || (!p.vague && !q.vague && p.value !== q.value)
      : !said.length ? y.length > 3 : !got.length ? x.length > 3 : alike < 0.3 && Math.max(x.length, y.length) > 3;
    differences.push({ at: i0, script: said.join(' '), heard: got.join(' '), slip });
  }
  return { differences, rate: a.length ? missed / a.length : 0 };
}

/** Group neighbouring lines into clips that fit whisper's window. */
function clipsOf(lines, duration) {
  const clips = [];
  lines.forEach((l, i) => {
    const from = Math.max(0, l.at - LEAD);
    const to = Math.min(duration, (lines[i + 1]?.at ?? duration) - LEAD);
    const last = clips.at(-1);
    if (last && to - last.from <= CLIP) {
      last.to = to;
      last.lines.push(i);
    } else clips.push({ from, to, lines: [i] });
  });
  return clips;
}

/**
 * Listen to every line. `lines` are [{ text, at }] with the words the voice was given and when each line starts.
 * Returns, per line, the words heard (with times) and what differs from the script, or null without whisper.
 */
export async function hearLines(file, lines, duration) {
  if (!canListen()) return null;
  const clips = clipsOf(lines, duration);
  const heard = await transcribe(file, clips.map((c) => [c.from, c.to]));
  const out = lines.map(() => ({ words: [], differences: [] }));
  const ends = lines.map((l, i) => (lines[i + 1]?.at ?? duration) - LEAD);
  clips.forEach((c, k) => {
    for (const w of heard[k]) {
      const line = c.lines.find((i) => w[1] < ends[i]) ?? c.lines.at(-1);
      out[line].words.push(w);
    }
    // Compare the clip as a whole: a word heard a little early may have been filed under the line before.
    const starts = [];
    let n = 0;
    for (const i of c.lines) {
      starts.push(n);
      n += soundWords(lines[i].text).length;
    }
    for (const d of misheard(c.lines.map((i) => lines[i].text).join(' '), heard[k].map(([w]) => w).join(' ')).differences) {
      const line = c.lines[starts.findLastIndex((s) => s <= d.at)];
      out[line].differences.push({ ...d, at: d.at - starts[c.lines.indexOf(line)] });
    }
  });
  // A slip has to be heard twice.
  const doubtful = out.flatMap((o, i) => (o.differences.some((d) => d.slip) ? [i] : []));
  if (doubtful.length) {
    const again = await transcribe(file, doubtful.map((i) => [Math.max(0, lines[i].at - LEAD), Math.min(duration, ends[i] + LEAD / 2)]));
    doubtful.forEach((i, k) => {
      const second = misheard(lines[i].text, again[k].map(([w]) => w).join(' ')).differences;
      const confirmed = second.filter((d) => d.slip).length > 0;
      if (!confirmed) out[i].words = again[k];
      out[i].differences = confirmed ? second : second.length < out[i].differences.length ? second : out[i].differences.map((d) => ({ ...d, slip: false }));
    });
  }
  return out;
}
