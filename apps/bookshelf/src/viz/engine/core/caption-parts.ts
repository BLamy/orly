/**
 * Long captions, a piece at a time.
 *
 * A line of narration can run to two hundred characters. That is two lines of
 * text under a picture on a laptop and five over it on a phone. So a caption
 * also comes in pieces, cut where a reader would pause, with the moment each
 * one is spoken. Which of the two is shown is up to the stylesheet: it knows
 * how wide the stage is.
 */

/** About two lines of a caption on the narrowest stage. */
const MOST = 96;
/** Seconds of quiet that usually follow a line before the next one starts. */
const REST = 0.7;

/** What it costs to cut after a word, against pieces of uneven length. */
function cutCost(word: string, next: string): number {
  if (/[.!?…]["”’)]*$/.test(word)) return 0;
  if (/[,;:—–]["”’)]*$/.test(word)) return 0.08;
  if (/^(and|but|or|so|because|while|when|where|which|who|that|if|until|than|then|for|with|to|in|on|at|from|by|of|as)$/i.test(next)) return 0.16;
  return 0.32;
}

/** Cut a caption into the fewest pieces of at most `most` characters, as even as its sentences allow. */
export function captionParts(text: string, most = MOST): string[] {
  const words = text.trim().split(/\s+/);
  const whole = words.join(' ').length;
  if (whole <= most || words.length < 2) return [words.join(' ')];
  // Length of the words from `i` up to, not including, `j`.
  const upTo = [0];
  for (const w of words) upTo.push(upTo[upTo.length - 1] + w.length + 1);
  const length = (i: number, j: number) => upTo[j] - upTo[i] - 1;

  for (let pieces = Math.ceil(whole / most); pieces < words.length; pieces++) {
    const ideal = whole / pieces;
    // best[k][j]: the cheapest way to say the first j words in k pieces.
    const best: { cost: number; from: number }[][] = [words.map(() => ({ cost: Infinity, from: 0 }))];
    best[0].push({ cost: Infinity, from: 0 });
    best[0][0] = { cost: 0, from: 0 };
    for (let k = 1; k <= pieces; k++) {
      best.push(best[0].map(() => ({ cost: Infinity, from: 0 })));
      for (let j = k; j <= words.length; j++) {
        for (let i = j - 1; i >= k - 1 && length(i, j) <= most; i--) {
          const cut = j < words.length ? cutCost(words[j - 1], words[j]) : 0;
          const cost = best[k - 1][i].cost + ((length(i, j) - ideal) / most) ** 2 + cut;
          if (cost < best[k][j].cost) best[k][j] = { cost, from: i };
        }
      }
    }
    if (best[pieces][words.length].cost === Infinity) continue;
    const parts: string[] = [];
    for (let k = pieces, j = words.length; k > 0; k--) {
      const { from } = best[k][j];
      parts.unshift(words.slice(from, j).join(' '));
      j = from;
    }
    return parts;
  }
  return [words.join(' ')];
}

/** When each piece starts being said. `words` are the start times of the caption's words, for scenes that know them;
 *  otherwise the pieces share the line's time by their length. */
export function partStarts(
  parts: readonly string[],
  c: { at: number; dur: number },
  words?: readonly number[],
): number[] {
  const counts = parts.map((p) => p.split(/\s+/).length);
  const known = words?.length === counts.reduce((n, k) => n + k, 0) ? words : undefined;
  const whole = parts.reduce((n, p) => n + p.length, 0) || 1;
  let [said, letters] = [0, 0];
  return parts.map((p, i) => {
    const start = i === 0 ? c.at : (known?.[said] ?? c.at + Math.max(0, c.dur - REST) * (letters / whole));
    said += counts[i];
    letters += p.length;
    return start;
  });
}
