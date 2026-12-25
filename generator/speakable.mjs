// What a narrator can read aloud. Captions are the spoken script, so code, paths and ids belong on screen, not in the
// voice. Shared by the pipeline (video.mjs) and the plan checker (book-plan.mjs).
import { spellNumbers } from './numbers.mjs';
import { sanitizeSpoken } from './tts.mjs';

export const SPEAK_ALLOW = new Set(['QA', 'AI', 'OK', 'URL', 'A', 'I', 'TV', 'CEO', 'PR', 'CI', 'GPS', 'CPU', 'GPU', 'OS', 'ID', 'UI', 'AND']);

/** Reasons a line would be mangled by text-to-speech. Pass the text that is really sent to the voice. */
export function speakabilityProblems(text) {
  const problems = [];
  if (/https?:\/\/|www\.|\.(com|io|dev|md|ts|tsx|js|json)\b/.test(text)) problems.push('URL/domain/file extension');
  if (/[{}<>#\\`_|~^]|\/[a-z0-9-]+\/|=>/.test(text)) problems.push('code punctuation');
  if (/\b(?=[a-f]*\d)[0-9a-f]{6,}\b/i.test(text)) problems.push('hash/hex id');   // with a digit in it: “decade” and “facade” are words
  if (/\b\w+-\d+\b|\b\d+[a-z]\d+\b/.test(text)) problems.push('machine id (e.g. run-001)');
  if (/[a-z][A-Z]/.test(text)) problems.push('camelCase identifier');
  if (/\w\(\)/.test(text)) problems.push('function call');
  if (/\brrweb\b|\bmjs\b|\btsx?\b|\bjsonl?\b/i.test(text)) problems.push('tech token TTS mangles');
  for (const m of text.match(/\b[A-Z]{2,}\b/g) ?? []) {
    if (!SPEAK_ALLOW.has(m)) { problems.push(`unspoken acronym "${m}"`); break; }
  }
  return problems;
}

/** The words the voice reads for a line: its own respelling when it has one, tidied the way tts.mjs does, with numbers in
 *  words. A plan's line says `say` (its `text` is the few words drawn on the stage); a scene's caption is `text`. */
export const spokenForm = (line) => spellNumbers(sanitizeSpoken(typeof line === 'string' ? line : (line.voice ?? line.say ?? line.text)));
