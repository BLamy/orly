import type { Timeline } from './timeline';

/**
 * Drawing a scene to a recording that already exists.
 *
 * `generator/narrate-book.mjs` records a chapter before it is drawn and writes
 * `chapter-<n>.voice.json` beside the scene, with the moment every word is
 * spoken. A scene built on it runs on the recording's own clock, so a change
 * can land on the word that causes it:
 *
 *   import recording from './chapter-1.voice.json';
 *   const voice = voiceTrack(recording);
 *
 *   voice.captions(tl);
 *   tl.tween(split, 1, { at: voice.on(2, 'splits in two'), dur: 0.8, ease: ease.move });
 *
 * Lines count from 0, in the order they are spoken.
 */

export interface VoiceRecording {
  /** length of the recording, including the quiet at the end */
  duration: number;
  lines: {
    /** the caption, as shown */
    text: string;
    at: number;
    end: number;
    /** [word, start, end], seconds */
    words: (string | number)[][];
  }[];
}

export interface VoiceTrack {
  readonly duration: number;
  readonly lines: number;
  /** when a line's first word starts */
  at(line: number): number;
  /** when its last word has been said */
  end(line: number): number;
  /** When a word or phrase in the line starts. `'the#2'` is the second "the". */
  on(line: number, phrase: string): number;
  /** when that word or phrase has been said */
  after(line: number, phrase: string): number;
  /** Show every line as a caption while it is spoken, and make the scene last
   *  exactly as long as the recording. */
  captions(tl: Timeline): void;
}

const bare = (word: string): string =>
  word
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '');

export function voiceTrack(recording: VoiceRecording): VoiceTrack {
  const { lines, duration } = recording;

  const lineAt = (i: number) => {
    const line = lines[i];
    if (!line) throw new Error(`voice: there is no line ${i} (0 to ${lines.length - 1})`);
    return line;
  };

  /** First and last word of the phrase, as indexes into the line's words. */
  const find = (i: number, phrase: string): [number, number] => {
    const line = lineAt(i);
    const [, wanted = '', nth = '1'] = /^(.*?)(?:#(\d+))?$/s.exec(phrase) ?? [];
    const target = bare(wanted);
    // Letters only, run together, so "360-degree" and "three sixty" need no
    // special care. `edges` is where each word starts in that run.
    let said = '';
    const edges: number[] = [];
    for (const [word] of line.words) {
      edges.push(said.length);
      said += bare(String(word));
    }
    const wordAt = (at: number) => {
      let word = edges.length - 1;
      while (edges[word] > at) word--;
      return word;
    };
    const starts = (at: number) => edges[wordAt(at)] === at;
    const ends = (at: number) => at === said.length || starts(at);
    // Whole words first; then the start of a longer one ("spin" in
    // "spinning"); then any part of one.
    const rules = [
      (at: number) => starts(at) && ends(at + target.length),
      (at: number) => starts(at),
      () => true,
    ];
    for (const fits of target ? rules : []) {
      let left = Number(nth);
      for (let at = said.indexOf(target); at >= 0; at = said.indexOf(target, at + 1)) {
        if (fits(at) && --left === 0) return [wordAt(at), wordAt(at + target.length - 1)];
      }
    }
    throw new Error(`voice: line ${i} doesn't say “${phrase}”: “${line.text}”`);
  };

  return {
    duration,
    lines: lines.length,
    at: (i) => lineAt(i).at,
    end: (i) => lineAt(i).end,
    on: (i, phrase) => Number(lineAt(i).words[find(i, phrase)[0]][1]),
    after: (i, phrase) => Number(lineAt(i).words[find(i, phrase)[1]][2]),
    captions(tl) {
      lines.forEach((line, i) => {
        const next = lines[i + 1]?.at ?? duration;
        tl.caption({ at: line.at, dur: next - line.at, text: line.text, words: line.words.map(([, start]) => Number(start)) });
      });
      tl.hold(0, duration);
    },
  };
}
