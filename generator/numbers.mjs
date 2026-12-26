// numbers.mjs — numbers as a narrator says them, and back again.
//
// Text-to-speech can turn "0.916" into "zero point nine or six", so numbers go to the voice in words while the captions
// keep their digits. The other direction lets a transcript that writes "48.7" be compared with a script that says
// "forty-eight point seven": by value, so a number the voice got wrong is always noticed.
const SMALL = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen',
  'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const SCALES = [[1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']];

/** 40375 → "forty thousand three hundred seventy-five" */
export function inWords(n) {
  if (n < 20) return SMALL[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? `-${SMALL[n % 10]}` : '');
  if (n < 1000) return `${SMALL[Math.floor(n / 100)]} hundred${n % 100 ? ` ${inWords(n % 100)}` : ''}`;
  const [size, name] = SCALES.find(([s]) => n >= s);
  return `${inWords(Math.floor(n / size))} ${name}${n % size ? ` ${inWords(n % size)}` : ''}`;
}

/** Spell out the numbers in a line. Years, money, and digits that are part of a name ("3D", "GPT-5") stay as they are. */
export function spellNumbers(text) {
  return text.replace(/(?<![\w.,$€£-])(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?(?![\w]|-\w|\.\d|,\d)/g, (all, whole, part) => {
    const n = Number(whole.replaceAll(',', ''));
    if (!part && !whole.includes(',') && whole.length === 4 && n >= 1500 && n < 2100) return all;
    if (n >= 1e12 || (whole.length > 1 && whole.startsWith('0'))) return all;
    return inWords(n) + (part ? ` point ${[...part.slice(1)].map((d) => SMALL[Number(d)]).join(' ')}` : '');
  });
}

/**
 * Words of a script or transcript (lower case, no punctuation but the point of a decimal) as they are read out, one number after another:
 * "kind27235" is "kind twenty seven thousand two hundred thirty five", and "32000 16" and "thirty two thousand sixteen" are the same.
 * "a hundred and four" is read as "one hundred four", and "zero point five" as "point five".
 */
export const readAloud = (text) => text
  .replace(/(?<=\p{L})(?=\d)|(?<=\d)(?=\p{L})/gu, ' ')
  .replace(/\d+(?:\.\d+)*/g, (all) => {
    const [whole, ...parts] = all.split('.');
    const one = (digits) => [...digits].map((d) => SMALL[Number(d)]).join(' ');
    return [Number(whole) < 1e12 && !/^0\d/.test(whole) ? inWords(Number(whole)).replaceAll('-', ' ') : one(whole), ...parts.map(one)].join(' point ');
  })
  .replace(/\ba (?=hundred\b|thousand\b|million\b|billion\b)/g, 'one ')
  .replace(/(?<=\b(?:hundred|thousand|million|billion)) and\b/g, '')
  .replace(/(?<!\bpoint )\bzero (?=point\b)/g, '')
  .replace(/\s+/g, ' ').trim();

const VALUE = new Map([...SMALL.map((w, i) => [w, i]), ...TENS.map((w, i) => [w, i * 10]).filter(([w]) => w)]);
/** One number word as digits: "twelve" is "12". */
export const inDigits = (w) => String(VALUE.get(w) ?? w);
const POWER = new Map([['hundred', 100], ['thousand', 1e3], ['million', 1e6], ['billion', 1e9]]);
const ARTICLE = new Set(['a', 'an']);
/** "third", "tenths", "4th", "half": a place in a row or part of a whole, which can be written too many ways to compare. */
const PART = /^(first|second|third|fifth|eighth|ninth|twelfth|half|halve|quarter|\d+(st|nd|rd|th)|(four|six|seven|ten|eleven|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|hundred|thousand|million|billion)th|(twen|thir|for|fif|six|seven|eigh|nine)tieth)s?$/;
/** Words a transcript adds to a number, or leaves out, on its own account: "from 64 to 40 mm" can come back as "64mm to 40mm". */
const UNIT = /^(and|percent|(milli|centi|kilo)met(er|re)s?|kilograms?|milliseconds?)$/;
/** The number word inside "fours", "sixes", or "one's" once its apostrophe is gone. */
const stem = (w) => [w, w.replace(/s$/, ''), w.replace(/es$/, '')].find((x) => VALUE.has(x) || POWER.has(x));

const isNumber = (w) => /^\d/.test(w) || w === 'point' || !!stem(w);

/**
 * The number in a few words of a script or transcript (lower case, no punctuation but the point of a decimal):
 * ["forty", "eight", "point", "seven"], ["48", "point", "7"] and ["48.7"] are all "48.7"; 0.5 is ".5", because the zero is often left out. `others` are the words that
 * aren't part of it. `value` is null when there is no number, `vague` true for an order or a fraction.
 */
export function numberIn(words) {
  const others = [];
  let [value, total, group, open, decimals, vague, any] = ['', 0, 0, false, false, false, false];
  const close = () => {
    if (open) value += String(total + group);
    [total, group, open] = [0, 0, false];
  };
  words.forEach((w, i) => {
    if (PART.test(w)) {
      vague = true;
      return;
    }
    if (ARTICLE.has(w) && POWER.has(words[i + 1])) {
      close();
      [group, open, any] = [1, true, true];
      return;
    }
    // "Version two point oh" is written 2.0, "twenty six oh seven" 2607.
    if (w === 'oh' && (decimals || (i > 0 && isNumber(words[i - 1]) && isNumber(words[i + 1] ?? '')))) {
      close();
      value += '0';
      return;
    }
    if (!isNumber(w)) {
      if (!UNIT.test(w)) others.push(w);
      return;
    }
    any ||= w !== 'point';
    if (w === 'point') {
      close();
      value += '.';
      decimals = true;
    } else if (/^\d/.test(w)) {
      const digits = /^[\d.]+/.exec(w)[0];
      if (decimals || digits.includes('.') || /^0\d/.test(digits)) {
        close();
        value += digits;
      } else {
        close();
        [group, open] = [Number(digits), true];
      }
    } else if (POWER.has(stem(w))) {
      const power = POWER.get(stem(w));
      decimals = false;
      if (!open && value) value += String(power).slice(1);
      else if (power === 100) [group, open] = [(group || 1) * 100, true];
      else [total, group, open] = [total + (group || 1) * power, 0, true];
    } else {
      const v = VALUE.get(stem(w));
      if (decimals) {
        value += String(v);
        return;
      }
      // "nineteen eighty" and "one one two" are said as separate numbers; "eighty four" and "hundred five" are one.
      const joins = !open || (group === 0 && total > 0) || (group > 0 && group % 100 === 0) || (v > 0 && v < 10 && group % 100 >= 20 && group % 10 === 0);
      if (!joins) close();
      group += v;
      open = true;
    }
  });
  close();
  return { value: any ? value.replace(/(?<![\d.])0(?=\.\d)/g, '') : null, others, vague };
}
