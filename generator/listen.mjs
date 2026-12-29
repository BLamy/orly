// listen.mjs — hear a recording and compare it with its script, line by line.
//
// The voice sometimes slips: a made-up word, a repeat, a word left out. Speech-to-text (whisper.cpp, run on this machine:
// set WHISPER_CLI and WHISPER_MODEL) finds those. Whisper works in windows of thirty seconds and invents or drops words
// where a window cuts a sentence, so the recording is handed over in clips that begin and end in the pauses between lines,
// and a difference only counts when the line sounds the same way a second time, on its own. Words that seem to be missing or
// added are heard a third time, by themselves.
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { numberIn, inDigits, readAloud } from './numbers.mjs';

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
      return transcription.map((x) => [x.text.trim(), from + x.offsets.from / 1000, from + x.offsets.to / 1000]).filter(([w]) => soundWords(w).length);
    });
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

const UNITS = { mm: 'millimeters', cm: 'centimeters', km: 'kilometers', kg: 'kilograms', ms: 'milliseconds', x: 'times',
  Hz: 'hertz', kHz: 'kilohertz', MHz: 'megahertz', GHz: 'gigahertz', KB: 'kilobytes', MB: 'megabytes', GB: 'gigabytes', TB: 'terabytes' };
const UNIT = new RegExp(`(\\d)\\s?(${Object.keys(UNITS).join('|')})\\b`, 'g');
const SPOKEN = { '%': 'percent', '&': 'and', '+': 'plus', '=': 'equals', '>': 'greater than', '<': 'less than', '×': 'times' };
/** "$1,200" is said "twelve hundred dollars": the sign is read after the number. */
const MONEY = { $: 'dollars', '€': 'euros', '£': 'pounds' };
const PRICE = /([$€£])\s?(\d[\d,]*(?:\.\d+)?(?:\s?(?:thousand|million|billion|trillion)\b)?)/g;

/** Words as they sound: no punctuation, compounds split, signs and units spelled out, ".05" written 0.05. */
export const soundWords = (s) =>
  s.replace(/(?<![\p{L}\p{N}.])\.(?=\d)/gu, '0.').replace(PRICE, (_, sign, amount) => `${amount} ${MONEY[sign]}`).replace(/(?<=\p{L})\s?\/\s?s(?:ec)?\b/gu, ' per second').replace(/[%&+=<>×]/g, (sign) => ` ${SPOKEN[sign]} `).replace(UNIT, (_, digit, unit) => `${digit} ${UNITS[unit]}`).split(/[\s\u2010-\u2015/-]+/).map(bare).filter(Boolean);

/** Signs that stand after a number. Once a line has spoken of percent, the transcriber writes "30.6%" where the voice said
 *  only "thirty point six": it copies the number before, and a voice doesn't add a unit it wasn't given. */
const SIGNS = new Set(['percent', ...Object.values(UNITS)]);

/** Signs that stand for a word only where somebody said it: "-5" is "minus five" or "negative five", "10^-18" "ten to the minus eighteen", "n/2"
 *  "n over two", "3.01/5" "three point zero one out of five", "$L2" "dollar L two". The transcriber writes them that way however
 *  clearly the words are spoken. */
const READ_AS = { '-': ['minus', 'dash', 'hyphen'], '\u2212': ['minus'], '/': ['out of', 'over', 'slash'], '^': ['to the'], $: ['dollar'], '@': ['at'], '?': ['question mark'],
  '#': ['hash'], _: ['underscore'], '*': ['star', 'times'], ':': ['colon'] };
/** What was heard, with its signs read as words of the script. */
const readSigns = (raw, said) => raw.replace(/[-\u2212/^$@?#_*:]/g, (sign) => {
  const word = READ_AS[sign].find((w) => ` ${said.join(' ')} `.includes(` ${w} `));
  return word ? ` ${word} ` : sign;
});

/** Words that sound exactly alike ("cores" and "cause", "pour" and "paw" do in the narrator's accent), or that an abbreviation or
 *  a sign doesn't tell apart ("14 GB" is "fourteen gigabyte" too). The transcriber picks one by its own guess, so either is right. */
const ALIKE = new Map(['write right rite', 'writes rights', 'wait weight', 'waits weights', 'cache cash', 'whole hole', 'cite site sight',
  'piece peace', 'break brake', 'their there theyre', 'new knew', 'know no', 'scene seen', 'hour our', 'through threw', 'past passed',
  'principle principal', 'led lead', 'base bass', 'plain plane', 'pair pear', 'role roll', 'steal steel', 'tail tale', 'week weak',
  'cell sell', 'cells sells', 'cores cause', 'pour poor paw', 'caulk cork', 'caulked corked', 'chute shoot', 'chutes shoots', 'queue q cue', 'queues cues',
  'two too', 'of have', 'weyl vial vile', 'minus negative',
  'kilobytes kilobyte', 'megabytes megabyte', 'gigabytes gigabyte', 'terabytes terabyte'].flatMap((g) => g.split(' ').map((w, _, all) => [w, all[0]])));
const asHeard = (w) => ALIKE.get(w) ?? w;

/** A name with a number in it, a formula, or two numbers in a row, as they are written: "f p eight" is "FP8", "y squared equals
 *  x cubed" is "y²=x³", "in twenty twenty. One point four" is "in 2020. 1.4". The transcriber writes them that way however clearly
 *  they are spoken. */
const SYMBOLS = { squared: '2', cubed: '3', equals: '', plus: '', times: 'x', by: 'x', point: '.', dot: '.' };
/** "fours" in "two by fours" is the "4s" of "2x4s", "the nineties" are "the 90s", and "4o" is said like "40" digit by digit. */
const digits = (w) => {
  if (/^\d+o$/.test(w)) return w.replace('o', '0');
  const one = w.replace(/ties$/, 'ty').replace(/s$/, '');
  return inDigits(w) !== w || !w.endsWith('s') || inDigits(one) === one ? inDigits(w) : `${inDigits(one)}s`;
};
const asWritten = (words) => words.map((w) => SYMBOLS[w] ?? digits(w)).join('').replaceAll('times', 'x');
/** All the ways to write what was said: "sixty four" is "64" in "H264" and "60 4" where a sentence ends in between; "nine oh seven" is
 *  "907", "9:07" and "9.07". */
const waysToWrite = (words) => new RegExp(`^${words.map((w, i) => (w === 'oh' ? '\\.?0'
  : /ty$/.test(w) && /^[2-9]0$/.test(inDigits(w)) && /^[1-9]s?$/.test(digits(words[i + 1] ?? '')) ? `${inDigits(w)[0]}0?`
    : asWritten([w]).replaceAll('.', '\\.'))).join('')}$`);
const sameWritten = (said, got) => /\d/.test(asWritten(got)) && (got.length > 1 || /[a-z.]/.test(asWritten(got))) && waysToWrite(said).test(asWritten(got));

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
 * differences. Each has the words of the script, the words heard, the script word it starts at (`from` and `to`: the heard
 * ones), and `slip`: true when
 * the voice (not the spelling) seems to be at fault, so it said another number, or words were added, lost, or sound
 * nothing like the script's.
 */
export function misheard(script, heard) {
  const [scriptWords, heardWords] = [soundWords(script), soundWords(heard)];
  const [a, b] = [scriptWords.map(asHeard), heardWords.map(asHeard)];
  // the word of the transcript each sound belongs to, with the signs on it
  const words = heard.split(/\s+/).filter(Boolean);
  const owner = words.flatMap((w, k) => soundWords(w).map(() => k));
  /** The heard sounds from `j0` to `j`, with the signs on and between their words read as the script reads them. */
  const read = (said, j0, j) => {
    const plain = b.slice(j0, j);
    if (!said.length || owner.length !== b.length) return plain;
    const left = owner[j0 - 1] ?? -1;
    const right = owner[j] ?? words.length;
    // with nothing heard, the sign is on a neighbour: "auth-required" for "auth dash required"
    const [from, to] = j > j0 ? [Math.min(owner[j0], left + 1), Math.max(owner[j - 1], right - 1)] : [Math.max(left, 0), Math.min(right, words.length - 1)];
    const all = soundWords(readSigns(words.slice(from, to + 1).join(' '), said)).map(asHeard);
    const before = b.slice(0, j0).filter((_, k) => owner[k] >= from);
    const after = b.slice(j).filter((_, k) => owner[j + k] <= to);
    const mine = all.slice(before.length, all.length - after.length);
    return [...before, ...mine, ...after].join(' ') === all.join(' ') ? mine : plain;
  };
  // the same habit with money: in a line about six hundred dollars, "a hundred and twenty" comes back as "$120"
  const money = Object.values(MONEY).filter((m) => a.includes(m));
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
    const got = read(said, j0, j);
    const [x, y] = [said.join(''), got.join('')];
    if (x === y || sameWritten(said, got) || readAloud(said.join(' ')) === readAloud(got.join(' '))) continue;
    const copied = money.includes(got.at(-1)) && !said.includes(got.at(-1));
    const [p, q] = [said, copied ? got.slice(0, -1) : got].map((w) => numberIn(w.flatMap((x) => (/^\p{L}+\d+$/u.test(x) ? x.split(/(?<=\p{L})(?=\d)/u) : x))));   // "betch32" is "betch 32"
    const extra = Math.abs(p.others.join('').length - q.others.join('').length) > 3;
    if (p.value === q.value && !p.others.length && !q.others.length && (p.value || p.vague)) continue;
    missed += Math.max(said.length, got.length);
    const alike = 1 - distance(x, y) / Math.max(x.length, y.length);
    const habit = !said.length && got.length === 1 && (SIGNS.has(got[0]) || copied) && /\d/.test(b[j0 - 1] ?? '');
    // A short word the transcriber tidied away ("a", "the") isn't the voice's fault.
    const slip = habit ? false : (p.value || p.vague) && (q.value || q.vague) ? extra || (!p.vague && !q.vague && p.value !== q.value)
      : !said.length ? y.length > 3 : !got.length ? x.length > 3 : alike < 0.3 && Math.max(x.length, y.length) > 3;
    differences.push({ at: i0, from: j0, to: j, script: scriptWords.slice(i0, i).join(' '), heard: heardWords.slice(j0, j).join(' '), slip });
  }
  return { differences, rate: a.length ? missed / a.length : 0 };
}

/**
 * Where words that are only missing, or only added, have to be in the recording: [from, to] in seconds. `words` are the ones
 * heard in the line ([word, start, end]), `line` is where it starts and ends.
 */
export function placeOf(d, words, line) {
  const sounds = words.flatMap((w) => soundWords(w[0]).map(() => w));   // the heard word each sound belongs to
  if (d.heard) return [(sounds[d.from]?.[1] ?? line[0]) - 0.05, (sounds[d.to - 1]?.[2] ?? line[1]) + 0.1];
  return [Math.max(line[0], (sounds[d.from - 1]?.[2] ?? line[0]) - 0.05), Math.min(line[1], (sounds[d.from]?.[2] ?? line[1]) + 0.15)];
}

/** Whether a word is still missing, or still there although nobody wrote it, when only its own seconds are heard. */
export function stillSo(d, heard) {
  if (!d.heard) return misheard(d.script, heard).differences.some((x) => x.slip && x.script);
  const now = new Set(soundWords(heard));
  const extra = d.heard.split(' ');
  return extra.filter((w) => now.has(w)).length * 2 >= extra.length;
}

/** The third time. The transcriber leaves out a ">" it won't write and makes words up in a silence; with only those seconds to
 *  hear it does neither. Returns the doubts that are settled: nothing was wrong there. */
async function closeLook(file, doubts) {
  if (!doubts.length) return new Set();
  const places = doubts.map(({ d, words, line }) => placeOf(d, words, line)).map(([a, b]) => [Math.max(0, a), Math.max(a + 0.3, b)]);
  const heard = await transcribe(file, places);
  return new Set(doubts.map(({ d }) => d).filter((d, i) => !stillSo(d, heard[i].map(([w]) => w).join(' '))));
}

/** Group neighbouring lines into clips that fit whisper's window. */
export function clipsOf(lines, duration) {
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
  // A slip has to be heard twice, and a word that is only missing or only added a third time.
  const doubtful = out.flatMap((o, i) => (o.differences.some((d) => d.slip) ? [i] : []));
  if (doubtful.length) {
    const again = await transcribe(file, doubtful.map((i) => [Math.max(0, lines[i].at - LEAD), Math.min(duration, ends[i] + LEAD / 2)]));
    const seconds = doubtful.map((i, k) => misheard(lines[i].text, again[k].map(([w]) => w).join(' ')).differences);
    const settled = await closeLook(file, doubtful.flatMap((i, k) => seconds[k].filter((d) => d.slip && !(d.script && d.heard))
      .map((d) => ({ d, words: again[k], line: [Math.max(0, lines[i].at - LEAD), Math.min(duration, ends[i] + LEAD / 2)] }))));
    doubtful.forEach((i, k) => {
      const second = seconds[k].filter((d) => !settled.has(d));
      const confirmed = second.filter((d) => d.slip).length > 0;
      if (!confirmed) out[i].words = again[k];
      out[i].differences = confirmed ? second : second.length < out[i].differences.length ? second : out[i].differences.map((d) => ({ ...d, slip: false }));
    });
  }
  return out;
}
