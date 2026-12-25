// Grading the Unknown, chapter 2: the gauge gets an amber reference locked on it, a brass stamp arrives that scores
// what is handed in, the rules let papers in and throw an audited run out, the agent's file becomes a certificate and
// splits into a pattern of 24 errors and numbered proof steps that a separate, proven checker reads, and the range
// closes at 24. Then the gauge becomes a score scale, and the stamp shows a crack.
import type { ReactNode } from 'react';
import { Camera, Timeline, cameraInterp, ease, mulberry32, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import {
  AGENT,
  AMBER,
  Agent,
  BRASS,
  Claim,
  DIM,
  ERR,
  ErrorColumn,
  FILE,
  FileBook,
  FONT,
  GAP,
  GLASS,
  Gauge,
  Haze,
  INK,
  Label,
  Loupe,
  Mark,
  PASS,
  Padlock,
  Seal,
  Stamp,
  clamp,
  gy,
  lerp,
  smooth,
  span,
  stag,
} from './cast';
import type { GaugeGeom, Pt } from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const ID = 'grading-the-unknown-2';

const G: GaugeGeom = { x: 430, top: 96, bot: 470, w: 128 };
const Y16 = gy(G, 16, 0, 28);
const Y24 = gy(G, 24, 0, 28);
const SY0 = gy(G, 0, 0, 105);
const SY20 = gy(G, 20, 0, 105);
const SY100 = gy(G, 100, 0, 105);
const RIGHT = G.x + G.w / 2;
const LEFT = G.x - G.w / 2;

const RAIL_Y = 46;
const DIE_Y = 250; // bottom of the stamp's die at rest
const ST_HOME = 880;
const ST_AWAY = 1130;
const FILE_C: Pt = [ST_HOME, 372];
const STRIP_C: Pt = [680, 372];
const SCROLL = { x: 1046, y: 344, w: 170, h: 250 };
const CHK = { x: 1092, y: 344, w: 210, h: 300 };
const STEPS = 7;
const STEP_PITCH = 30;

// line 1: the agent that tests its own work
const AG: Pt = [1130, 344];
const SHEET_Y = 352;

// line 2: the cloud of attempts, the rule line, three papers and a run
const RULE_X = 712;
const RULE_TOP = 176;
const RULE_BOT = 470;
const CLOUD: Pt = [880, 330];
const SCRIB = (() => {
  const rnd = mulberry32(2203);
  return Array.from({ length: 22 }, () => ({ r: 70 + rnd() * 100, a: rnd() * Math.PI * 2, sp: 0.25 + rnd() * 0.35, tilt: (rnd() - 0.5) * 40, ph: rnd() * 6 }));
})();
const PAPER_LANE: Pt[] = [
  [880, 206],
  [950, 284],
  [880, 362],
];
const PAPER_IN: Pt[] = [
  [614, 206],
  [614, 284],
  [614, 362],
];
const RUN_LANE: Pt = [970, 444];
const RUN_AT_LINE: Pt = [RULE_X, 444];

// the reference: one line of amber handwriting, "16 to 24", with its padlock, parked left of the gauge's foot for the
// whole chapter. In line 8 it slides off to the far left edge, smaller, well clear of the 0 to 100 scale, so it can't be
// read as a number of points. (x, y) is the padlock.
const PARK: Pt = [112, 412];
const PARK8: Pt = [62, 226];
const PARK8_S = 0.84;
const REF_TEXT_DX = 26;
const SCORE_X = RIGHT + 30; // where the score scale's words start, right of the glass
const STAMP_SCORE_X = 1050; // the stamp steps right in line 8 so the score words have room

// line 7: the proof checker and its proof steps
const LIST = { x: 1084, top: 300, w: 216, pitch: 38, n: 5, bad: 2 };
const listY = (i: number) => LIST.top + 26 + i * LIST.pitch;

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const D = voice.duration;
  const cam = tl.channel<CameraState>('cam', { x: 640, y: 300, k: 1 }, cameraInterp);
  const life = tl.channel('life', 0);
  const write = tl.channel('write', 0);
  const write2 = tl.channel('write2', 0);
  const lock = tl.channel('lock', 0);
  const refName = tl.channel('refName', 0);
  const refDim = tl.channel('refDim', 0);
  const park = tl.channel('park', 0);
  const codeNote = tl.channel('codeNote', 0);
  const notePat = tl.channel('notePat', 0);
  const noteLow = tl.channel('noteLow', 0);
  const fromCh1 = tl.channel('fromCh1', 0);
  const loupe = tl.channel('loupe', 0);
  const loupeSweep = tl.channel('loupeSweep', 0);
  const expert = tl.channel('expert', 0);
  const kinds = tl.channel('kinds', 0);
  const stampIn = tl.channel('stampIn', 0);
  const stampX = tl.channel('stampX', ST_HOME);
  const press = tl.channel('press', 0);
  const verName = tl.channel('verName', 0);
  const sheet = tl.channel('sheet', 0); // 0 off right, 1 under the stamp, 2 at the agent, 3 under again, 4 gone
  const markRed = tl.channel('markRed', 0);
  const markGreen = tl.channel('markGreen', 0);
  const agent = tl.channel('agent', 0);
  const cloud = tl.channel('cloud', 0);
  const thin = tl.channel('thin', 0);
  const rule = tl.channel('rule', 0);
  const ruleName = tl.channel('ruleName', 0);
  const papersIn = tl.channel('papersIn', 0);
  const runIn = tl.channel('runIn', 0);
  const audit = tl.channel('audit', 0);
  const strike = tl.channel('strike', 0);
  const runDrop = tl.channel('runDrop', 0);
  const claim = tl.channel('claim', 0);
  const pop = tl.channel('pop', 0);
  const gather = tl.channel('gather', 0);
  const file = tl.channel('file', 0);
  const coverProof = tl.channel('coverProof', 0);
  const coverCalc = tl.channel('coverCalc', 0);
  const certBand = tl.channel('certBand', 0);
  const split = tl.channel('split', 0);
  const patName = tl.channel('patName', 0);
  const proofName = tl.channel('proofName', 0);
  const stripSeal = tl.channel('stripSeal', 0);
  const checker = tl.channel('checker', 0);
  const proven = tl.channel('proven', 0);
  const intoChk = tl.channel('intoChk', 0);
  const ticks = tl.channel('ticks', 0);
  const runs = tl.channel('runs', 0);
  const merge = tl.channel('merge', 0);
  const fileSeal = tl.channel('fileSeal', 0);
  const climb = tl.channel('climb', 0);
  const errs24 = tl.channel('errs24', 0);
  const top24 = tl.channel('top24', 0);
  const fileOut = tl.channel('fileOut', 0);
  const list = tl.channel('list', 0);
  const plate = tl.channel('plate', 0);
  const readK = tl.channel('readK', 0);
  const reject = tl.channel('reject', 0);
  const scale = tl.channel('scale', 0);
  const n0 = tl.channel('n0', 0);
  const n20 = tl.channel('n20', 0);
  const n100 = tl.channel('n100', 0);
  const swing = tl.channel('swing', 0);
  const crack = tl.channel('crack', 0);

  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  tl.tween(cam, { x: 640, y: 296, k: 1.03 }, { at: 0, dur: D, ease: ease.linear });

  // 0 — write down an established result and freeze it: one written line, locked, called the reference
  tl.tween(write, 1, { at: voice.on(0, 'write down'), dur: 1.3, ease: ease.draw });
  tl.tween(write2, 1, { at: voice.on(0, 'write down') + 1.2, dur: 0.9, ease: ease.draw });
  tl.tween(lock, 1, { at: voice.on(0, 'frozen') - 0.1, dur: 0.45, ease: ease.pop });
  tl.tween(refName, 1, { at: voice.on(0, 'reference'), dur: 0.6, ease: ease.enter });

  // 1 — the verifier scores the evidence handed in; agents use it to test and refine their work
  tl.tween(stampIn, 1, { at: voice.on(1, 'comes with') - 0.1, dur: 0.9, ease: ease.move });
  tl.tween(sheet, 1, { at: voice.on(1, 'scores') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(press, 64, { at: voice.on(1, 'evidence') + 0.1, dur: 0.25, ease: ease.move });
  tl.tween(markRed, 1, { at: voice.on(1, 'evidence') + 0.33, dur: 0.4, ease: ease.enter });
  tl.tween(press, 0, { at: voice.on(1, 'evidence') + 0.45, dur: 0.4, ease: ease.move });
  tl.tween(verName, 1, { at: voice.on(1, 'verifier'), dur: 0.6, ease: ease.enter });
  tl.tween(agent, 1, { at: voice.on(1, 'Agents') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(sheet, 2, { at: voice.on(1, 'Agents') + 0.2, dur: 0.6, ease: ease.move });
  tl.tween(markRed, 0, { at: voice.on(1, 'run it') + 0.1, dur: 0.4, ease: ease.move });
  tl.tween(sheet, 3, { at: voice.on(1, 'test') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(press, 64, { at: voice.on(1, 'test') + 0.5, dur: 0.25, ease: ease.move });
  tl.tween(markGreen, 1, { at: voice.on(1, 'test') + 0.73, dur: 0.4, ease: ease.enter });
  tl.tween(press, 0, { at: voice.on(1, 'test') + 0.85, dur: 0.4, ease: ease.move });
  tl.tween(sheet, 4, { at: voice.end(1) + 0.2, dur: 0.7, ease: ease.move });
  tl.tween(agent, 0, { at: voice.end(1) + 0.2, dur: 0.6, ease: ease.move });

  // 2 — the method is up to the agent; within the rules; a run that breaks them is excluded
  tl.tween(stampX, ST_AWAY, { at: voice.at(2), dur: 1.0, ease: ease.move });
  tl.tween(cloud, 1, { at: voice.on(2, 'read papers') - 0.1, dur: 0.9, ease: ease.enter });
  tl.tween(thin, 1, { at: voice.on(2, 'many routes'), dur: 1.0, ease: ease.move });
  tl.tween(rule, 1, { at: voice.on(2, 'within the rules') - 0.05, dur: 0.9, ease: ease.draw });
  tl.tween(ruleName, 1, { at: voice.on(2, 'eligible literature') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(papersIn, 1, { at: voice.on(2, 'eligible literature'), dur: 1.0, ease: ease.move });
  tl.tween(runIn, 1, { at: voice.on(2, 'runs that break') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(audit, 1, { at: voice.on(2, 'break') + 0.2, dur: 0.5, ease: ease.enter });
  tl.tween(strike, 1, { at: voice.on(2, 'excluded') - 0.05, dur: 0.35, ease: ease.draw });
  // the struck card and its word hold through the whole quiet after the line, and drop away only when line 3 starts
  const tDrop = voice.at(3);
  tl.tween(runDrop, 1, { at: tDrop, dur: 0.9, ease: ease.enter });
  tl.tween(rule, 0, { at: tDrop, dur: 0.6, ease: ease.move });
  tl.tween(ruleName, 0, { at: tDrop, dur: 0.6, ease: ease.move });

  // 3 — not a number: evidence a program can check, such as a proof or an exact calculation; a certificate
  tl.tween(stampX, ST_HOME, { at: voice.at(3) - 0.5, dur: 1.0, ease: ease.move });
  tl.tween(claim, 1, { at: voice.at(3) + 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(pop, 1, { at: voice.on(3, 'state') - 0.05, dur: 0.45, ease: ease.enter });
  tl.tween(gather, 1, { at: voice.on(3, 'hand in') - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(file, 1, { at: voice.on(3, 'evidence') - 0.1, dur: 0.7, ease: ease.pop });
  tl.tween(coverProof, 1, { at: voice.on(3, 'proof') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(coverCalc, 1, { at: voice.on(3, 'exact calculation') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(certBand, 1, { at: voice.on(3, 'certificate') - 0.05, dur: 0.45, ease: ease.pop });

  // 4 — for our code: a pattern of errors, and a proof. "our code" is the one from chapter 1, and a tag says so.
  tl.tween(fromCh1, 1, { at: voice.on(4, 'our code') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(fromCh1, 0, { at: voice.end(4) + 0.15, dur: 0.5, ease: ease.move });
  tl.tween(split, 1, { at: voice.on(4, 'two things') - 0.05, dur: 1.0, ease: ease.move });
  tl.tween(stampX, 790, { at: voice.on(4, 'two things'), dur: 1.0, ease: ease.move });
  tl.tween(patName, 1, { at: voice.on(4, 'pattern'), dur: 0.5, ease: ease.enter });
  tl.tween(proofName, 1, { at: voice.on(4, 'proof'), dur: 0.5, ease: ease.enter });

  // 5 — experts check the pattern (the loupe, as everywhere in the book); the proof goes to a formally verified checker
  tl.tween(loupe, 1, { at: voice.on(5, 'Experts') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(loupeSweep, 1, { at: voice.on(5, 'check the pattern') - 0.1, dur: 1.0, ease: ease.move });
  tl.tween(expert, 1, { at: voice.on(5, 'check the pattern'), dur: 0.5, ease: ease.enter });
  tl.tween(stripSeal, 1, { at: voice.on(5, 'pattern') + 0.1, dur: 0.45, ease: ease.enter });
  tl.tween(loupe, 0, { at: voice.at(6) - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(expert, 0, { at: voice.at(6) - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(stampX, ST_HOME - 40, { at: voice.on(5, 'proof') - 0.3, dur: 1.0, ease: ease.move });
  tl.tween(checker, 1, { at: voice.on(5, 'formally') - 0.1, dur: 0.6, ease: ease.enter });
  tl.tween(proven, 1, { at: voice.on(5, 'proven correct') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(intoChk, 1, { at: voice.on(5, 'formally') + 0.1, dur: 0.8, ease: ease.move });
  tl.tween(ticks, STEPS, { at: voice.on(5, 'program whose'), dur: 2.2, ease: ease.linear });

  // 6 — four runs handed in both, and both passed; exactly twenty-four, the top of the old range. The ticks say what
  // kind of bound each is; on "exactly" the proved floor climbs to the tried ceiling.
  tl.tween(kinds, 1, { at: 0.5, dur: 0.6, ease: ease.enter });
  tl.tween(kinds, 0, { at: voice.at(1), dur: 0.5, ease: ease.move });
  tl.tween(kinds, 1, { at: voice.on(6, 'handed'), dur: 0.6, ease: ease.enter });
  tl.tween(stampX, ST_HOME, { at: voice.on(6, 'Four'), dur: 0.8, ease: ease.move });
  tl.tween(merge, 1, { at: voice.on(6, 'Four') + 0.1, dur: 0.9, ease: ease.move });
  tl.tween(checker, 0, { at: voice.on(6, 'Four') + 0.3, dur: 0.7, ease: ease.move });
  tl.tween(runs, 1, { at: voice.on(6, 'runs'), dur: 0.5, ease: ease.enter });
  tl.tween(press, 32, { at: voice.on(6, 'passed') - 0.15, dur: 0.22, ease: ease.move });
  tl.tween(fileSeal, 1, { at: voice.on(6, 'passed') + 0.05, dur: 0.45, ease: ease.enter });
  tl.tween(press, 0, { at: voice.on(6, 'passed') + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(climb, 1, { at: voice.on(6, 'exactly'), dur: 1.3, ease: ease.move });
  tl.tween(errs24, 1, { at: voice.on(6, 'exactly'), dur: 0.5, ease: ease.enter });
  tl.tween(top24, 1, { at: voice.on(6, 'twenty-four'), dur: 0.6, ease: ease.pop });

  // 7 — other checkers: a proof checker reads a proof step by step and rejects one. The bound labels have done their
  // work; only the 24 stays on the gauge.
  tl.tween(kinds, 0, { at: voice.at(7), dur: 0.6, ease: ease.move });
  tl.tween(fileOut, 1, { at: voice.on(7, 'other checkers') - 0.3, dur: 0.6, ease: ease.move });
  tl.tween(runs, 0, { at: voice.on(7, 'other checkers') - 0.3, dur: 0.5, ease: ease.move });
  tl.tween(list, 1, { at: voice.on(7, 'other checkers') - 0.1, dur: 0.7, ease: ease.move });
  tl.tween(plate, 1, { at: voice.on(7, 'other checkers') + 0.1, dur: 0.7, ease: ease.move });
  tl.tween(readK, LIST.bad, { at: voice.on(7, 'reads') - 0.1, dur: 1.2, ease: ease.linear });
  tl.tween(reject, 1, { at: voice.on(7, 'rejects') - 0.05, dur: 0.4, ease: ease.enter });

  // 8 — on most problems: the gauge becomes a plain score scale with nothing docked on it, and the locked 16 to 24
  // slides off to the far left edge, small, so it can't be read as points. 20 = the reference on most problems,
  // 100 = the target set in advance. Then one label by the card: this code is paid by milestones.
  tl.tween(list, 2, { at: voice.at(8) - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(plate, 0, { at: voice.at(8) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(top24, 2, { at: voice.at(8), dur: 0.6, ease: ease.move });
  tl.tween(stampX, STAMP_SCORE_X, { at: voice.at(8), dur: 1.0, ease: ease.move });
  tl.tween(park, 1, { at: voice.at(8), dur: 1.1, ease: ease.move });
  tl.tween(scale, 1, { at: voice.at(8) + 0.1, dur: 1.2, ease: ease.move });
  tl.tween(n0, 1, { at: voice.at(8) + 0.8, dur: 0.5, ease: ease.enter });
  tl.tween(n20, 1, { at: voice.on(8, 'matching the reference') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(n100, 1, { at: voice.on(8, 'a target set in advance') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(codeNote, 1, { at: voice.on(8, 'This code') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(notePat, 1, { at: voice.on(8, 'an explicit pattern') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(noteLow, 1, { at: voice.on(8, 'a proved lower bound') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(codeNote, 0, { at: voice.at(9), dur: 0.6, ease: ease.move });
  tl.tween(cam, { x: 650, y: 284, k: 1.07 }, { at: voice.at(9), dur: 2.0, ease: ease.move });

  // 9 — a checker is only as good as its rules: a gap
  tl.tween(swing, 1, { at: voice.on(9, 'checker'), dur: 1.2, ease: ease.move });
  tl.tween(crack, 1, { at: voice.on(9, 'gap') - 0.1, dur: 0.9, ease: ease.draw });

  return { tl, cam, life, write, write2, lock, refName, refDim, park, codeNote, notePat, noteLow, fromCh1, loupe, loupeSweep, expert, kinds, stampIn, stampX, press, verName, sheet, markRed, markGreen, agent, cloud, thin, rule, ruleName, papersIn, runIn, audit, strike, runDrop, claim, pop, gather, file, coverProof, coverCalc, certBand, split, patName, proofName, stripSeal, checker, proven, intoChk, ticks, runs, merge, fileSeal, climb, errs24, top24, fileOut, list, plate, readK, reject, scale, n0, n20, n100, swing, crack };
}
const scene = buildScene();

/** A scrap of paper with one word on it: a paper the agent may read, or one of its runs. */
function Scrap({ x, y, tilt, opacity, word, kind = 'paper', strike = 0 }: { x: number; y: number; tilt: number; opacity: number; word?: string; kind?: 'paper' | 'run' | 'blank'; strike?: number }) {
  if (opacity <= 0.001) return null;
  const w = kind === 'blank' ? 52 : 96;
  const h = kind === 'blank' ? 38 : 56;
  const fill = kind === 'run' ? '#c6d8f6' : '#dfe6ee';
  return (
    <g transform={`translate(${x},${y}) rotate(${tilt})`} opacity={opacity}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={5} fill={fill} fillOpacity={0.94} />
      {kind === 'blank' ? (
        <>
          <path d="M-18,-8 q6,-6 12,0 t12,0 t10,0" fill="none" stroke="#4b5563" strokeWidth={2.2} />
          <line x1={-18} x2={8} y1={8} y2={8} stroke="#4b5563" strokeWidth={2.2} />
        </>
      ) : (
        <>
          <line x1={-w / 2 + 12} x2={w / 2 - 12} y1={h / 2 - 12} y2={h / 2 - 12} stroke="#6b7280" strokeWidth={2} opacity={0.6} />
          <Label x={0} y={-4} text={word ?? ''} size={22} weight={700} color={kind === 'run' ? '#1e3a66' : '#1c2430'} />
        </>
      )}
      {strike > 0.001 && <line x1={-w / 2 - 6} x2={lerp(-w / 2 - 6, w / 2 + 6, strike)} y1={-4} y2={-4} stroke={GAP} strokeWidth={4.5} strokeLinecap="round" />}
    </g>
  );
}

/** Exactly 24 lit beads in three rows of eight, large enough to count: the pattern of errors. */
function Strip({ x, y, s, opacity, life, glow }: { x: number; y: number; s: number; opacity: number; life: number; glow: number }) {
  if (opacity <= 0.001) return null;
  const out: ReactNode[] = [];
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 8; c++) {
      const bx = (c - 3.5) * 25;
      const by = (r - 1) * 25;
      const tw = 0.85 + 0.15 * Math.sin(life * 3 + c * 0.7 + r * 2);
      out.push(
        <g key={`${r}-${c}`}>
          <circle cx={bx} cy={by} r={10.5 + glow * 1.5} fill={ERR} opacity={(0.14 + glow * 0.12) * tw} />
          <circle cx={bx} cy={by} r={7.5} fill={ERR} opacity={0.95 * tw} />
        </g>,
      );
    }
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <rect x={-114} y={-48} width={228} height={96} rx={12} fill="#141b26" stroke={GLASS} strokeOpacity={0.35 + glow * 0.3} />
      {out}
    </g>
  );
}

/** The proof: a scroll of numbered steps, counted from 1. `ticked` steps carry a green tick; `scan` is the row the
 *  checker is reading. */
function Scroll({ x, y, s, opacity, ticked, scan }: { x: number; y: number; s: number; opacity: number; ticked: number; scan: number }) {
  if (opacity <= 0.001) return null;
  const { w, h } = SCROLL;
  const rows: ReactNode[] = [];
  for (let j = 0; j < STEPS; j++) {
    const ly = -h / 2 + 34 + j * STEP_PITCH;
    const len = 40 + ((j * 37) % 46);
    const tk = clamp(ticked - j);
    rows.push(
      <g key={j}>
        <text x={-w / 2 + 16} y={ly} fill="#3b4656" fontFamily="ui-monospace, Menlo, monospace" fontSize={20} fontWeight={600} dominantBaseline="middle" opacity={clamp((s - 0.88) * 12)}>
          {j + 1}
        </text>
        <line x1={-w / 2 + 46} x2={-w / 2 + 46 + len} y1={ly} y2={ly} stroke="#5b6573" strokeWidth={5} strokeLinecap="round" opacity={0.6} />
        {tk > 0.01 && <path d={`M${w / 2 - 32},${ly} l6,6 l12,-12`} fill="none" stroke="#15803d" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" opacity={tk} />}
      </g>,
    );
  }
  const scanY = -h / 2 + 34 + Math.min(STEPS - 1, scan) * STEP_PITCH;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={opacity}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={6} fill="#e9edf2" />
      <ellipse cx={0} cy={-h / 2} rx={w / 2 + 6} ry={10} fill="#c9d1da" />
      <ellipse cx={0} cy={h / 2} rx={w / 2 + 6} ry={10} fill="#c9d1da" />
      {scan > 0.001 && scan < STEPS && <rect x={-w / 2 + 4} y={scanY - 14} width={w - 8} height={28} rx={4} fill={PASS} opacity={0.22} />}
      {rows}
    </g>
  );
}

/** The checker: a separate machine of dark steel, not brass, with a seal that says it was itself proven correct. */
function CheckerBack({ opacity }: { opacity: number }) {
  if (opacity <= 0.001) return null;
  const { x, y, w, h } = CHK;
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2 - 10} y={y - h / 2 - 10} width={w + 20} height={h + 20} rx={16} fill="#5eead4" opacity={0.05} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={12} fill="#1b2532" stroke="#9fb4c8" strokeOpacity={0.6} strokeWidth={2} />
    </g>
  );
}
function CheckerFront({ opacity }: { opacity: number }) {
  if (opacity <= 0.001) return null;
  const { x, y, w, h } = CHK;
  const t = y - h / 2;
  const b = y + h / 2;
  return (
    <g opacity={opacity}>
      <rect x={x - w / 2} y={t} width={w} height={30} rx={10} fill="#2c3a4b" stroke="#9fb4c8" strokeOpacity={0.6} strokeWidth={2} />
      <rect x={x - w / 2} y={b - 24} width={w} height={24} rx={10} fill="#2c3a4b" stroke="#9fb4c8" strokeOpacity={0.6} strokeWidth={2} />
      <rect x={x - w / 2} y={t + 20} width={12} height={h - 40} fill="#2c3a4b" />
      <rect x={x + w / 2 - 12} y={t + 20} width={12} height={h - 40} fill="#2c3a4b" />
      <circle cx={x + w / 2 - 6} cy={t + 6} r={22} fill="#0f1a14" stroke={PASS} strokeWidth={3} />
      <path d={`M${x + w / 2 - 16},${t + 6} l7,8 l13,-15`} fill="none" stroke={PASS} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

/** The cover words of the certificate, drawn in the file's own frame so they scale with it. */
function CoverWords({ x, y, s, proof, calc, band, opacity }: { x: number; y: number; s: number; proof: number; calc: number; band: number; opacity: number }) {
  if (opacity <= 0.001) return null;
  const bs = band < 1 ? 0.6 + 0.4 * band + Math.sin(band * Math.PI) * 0.2 : 1;
  return (
    <g transform={`translate(${x + 9 * s},${y}) scale(${s})`} opacity={opacity}>
      <Label x={0} y={-60} text="proof" size={20} weight={700} color="#0d2a22" opacity={proof} />
      <Label x={0} y={-36} text="or" size={20} weight={700} color="#0d2a22" opacity={calc} />
      <Label x={0} y={-12} text="exact" size={20} weight={700} color="#0d2a22" opacity={calc} />
      <Label x={0} y={12} text="calculation" size={20} weight={700} color="#0d2a22" opacity={calc} />
      {band > 0.001 && (
        <g transform={`translate(0,56) rotate(-6) scale(${bs})`} opacity={clamp(band * 2)}>
          <rect x={-70} y={-17} width={140} height={34} rx={5} fill="#0d2a22" stroke="#d8fff0" strokeWidth={2} />
          <Label x={0} y={1} text="certificate" size={20} weight={800} color="#d8fff0" />
        </g>
      )}
    </g>
  );
}

/** The reference: "16 to 24" in amber handwriting, written on from the left, a padlock at its head, its name "the
 *  reference" above it and "for this code" below. (x, y) is the padlock; `dim` fades the whole of it to a quiet 40%. */
function WrittenRef({ x, y, write, write2, lock, name, sub = 1, dim }: { x: number; y: number; write: number; write2: number; lock: number; name: number; sub?: number; dim: number }) {
  if (write <= 0.001) return null;
  const tx = x + REF_TEXT_DX;
  const clipW = 190 * clamp(write);
  const clipW2 = 200 * clamp(write2);
  return (
    <g opacity={1 - 0.6 * dim}>
      <defs>
        <clipPath id={`${ID}-write`}>
          <rect x={tx - 4} y={y - 40} width={clipW} height={70} />
        </clipPath>
        <clipPath id={`${ID}-write2`}>
          <rect x={tx - 4} y={y + 22} width={clipW2} height={40} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${ID}-write)`}>
        <text x={tx} y={y + 2} fill={AMBER} fontFamily={FONT} fontStyle="italic" fontSize={44} fontWeight={600} dominantBaseline="middle">
          16 to 24
        </text>
        <path d={`M${tx},${y + 26} q60,-6 120,-1 t52,-2`} fill="none" stroke={AMBER} strokeWidth={2.5} strokeLinecap="round" opacity={0.7} />
      </g>
      {write2 > 0.001 && sub > 0.001 && (
        <g clipPath={`url(#${ID}-write2)`} opacity={sub}>
          <Label x={tx} y={y + 44} text="for this code" size={24} color={AMBER} anchor="start" weight={500} />
        </g>
      )}
      <Label x={tx} y={y - 46} text="the reference" size={30} color={AMBER} anchor="start" weight={700} opacity={name} />
      {lock > 0.001 && <Padlock x={x} y={y} closed={lock} opacity={clamp(lock * 3)} s={1.15} />}
    </g>
  );
}

const sheetPos = (u: number): number => {
  if (u <= 1) return lerp(1320, ST_HOME, smooth(u));
  if (u <= 2) return lerp(ST_HOME, AG[0] - 96, smooth(u - 1));
  if (u <= 3) return lerp(AG[0] - 96, ST_HOME, smooth(u - 2));
  return lerp(ST_HOME, 1320, smooth(u - 3));
};

export function Render({ s }: { s: SceneState }) {
  const S = scene;
  const life = s.get(S.life);
  const write = s.get(S.write);
  const write2 = s.get(S.write2);
  const lock = s.get(S.lock);
  const refName = s.get(S.refName);
  const refDim = s.get(S.refDim);
  const park = s.get(S.park);
  const codeNote = s.get(S.codeNote);
  const notePat = s.get(S.notePat);
  const noteLow = s.get(S.noteLow);
  const fromCh1 = s.get(S.fromCh1);
  const loupe = s.get(S.loupe);
  const loupeSweep = s.get(S.loupeSweep);
  const expert = s.get(S.expert);
  const kinds = s.get(S.kinds);
  const stampIn = s.get(S.stampIn);
  const stampX = s.get(S.stampX);
  const press = s.get(S.press);
  const verName = s.get(S.verName);
  const sheet = s.get(S.sheet);
  const markRed = s.get(S.markRed);
  const markGreen = s.get(S.markGreen);
  const agent = s.get(S.agent);
  const cloud = s.get(S.cloud);
  const thin = s.get(S.thin);
  const rule = s.get(S.rule);
  const ruleName = s.get(S.ruleName);
  const papersIn = s.get(S.papersIn);
  const runIn = s.get(S.runIn);
  const audit = s.get(S.audit);
  const strike = s.get(S.strike);
  const runDrop = s.get(S.runDrop);
  const claim = s.get(S.claim);
  const pop = s.get(S.pop);
  const gather = s.get(S.gather);
  const file = s.get(S.file);
  const coverProof = s.get(S.coverProof);
  const coverCalc = s.get(S.coverCalc);
  const certBand = s.get(S.certBand);
  const split = s.get(S.split);
  const patName = s.get(S.patName);
  const proofName = s.get(S.proofName);
  const stripSeal = s.get(S.stripSeal);
  const checker = s.get(S.checker);
  const proven = s.get(S.proven);
  const intoChk = s.get(S.intoChk);
  const ticks = s.get(S.ticks);
  const runs = s.get(S.runs);
  const merge = s.get(S.merge);
  const fileSeal = s.get(S.fileSeal);
  const climb = s.get(S.climb);
  const errs24 = s.get(S.errs24);
  const top24 = s.get(S.top24);
  const fileOut = s.get(S.fileOut);
  const list = s.get(S.list);
  const plate = s.get(S.plate);
  const readK = s.get(S.readK);
  const reject = s.get(S.reject);
  const scale = s.get(S.scale);
  const n0 = s.get(S.n0);
  const n20 = s.get(S.n20);
  const n100 = s.get(S.n100);
  const swing = s.get(S.swing);
  const crack = s.get(S.crack);

  // the distance face fades as the score face arrives
  const distFace = 1 - smooth(span(scale, 0, 0.5));
  const scoreFace = smooth(span(scale, 0.4, 1));
  const cl = smooth(climb);
  const pk = smooth(park);
  const low = lerp(Y16, Y24, cl);
  const known = lerp(16, 24, cl);
  const hazeOp = 1 - smooth(span(climb, 0.7, 1));
  const big24 = top24 <= 1 ? top24 : 1;
  const ruledOut = smooth(span(climb, 0.3, 0.6));
  // the low tick's label: proved: at least 16, which becomes proved: at least 24 as it arrives
  const lowText = climb > 0.9 ? 'proved: at least 24' : 'proved: at least 16';
  const lowSwap = climb > 0.8 && climb < 1 ? Math.abs((climb - 0.9) / 0.1) : 1;

  // the stamp
  const stampDrop = lerp(-320, 0, smooth(stampIn));
  const sw = smooth(swing);

  // the file: built, split, merged, sent away
  const sp = smooth(split);
  const mg = smooth(merge);
  const fileGone = smooth(fileOut);
  const fileOp = clamp(file * 1.5) * (1 - sp) + mg;
  const fileS = lerp(lerp(0.4, 1.2, smooth(Math.min(1, file))), 1, mg) * (1 - 0.3 * sp * (1 - mg));
  const pieces = sp;
  const stripPos: Pt = [lerp(FILE_C[0], STRIP_C[0], sp), lerp(FILE_C[1], STRIP_C[1], sp)];
  const chk = smooth(intoChk);
  const scrollBase: Pt = [lerp(SCROLL.x, CHK.x, chk), SCROLL.y];
  const scrollPos: Pt = [lerp(lerp(FILE_C[0], scrollBase[0], sp), FILE_C[0], mg), lerp(lerp(FILE_C[1], scrollBase[1], sp), FILE_C[1], mg)];
  const scrollOp = pieces * (1 - smooth(span(merge, 0.3, 0.9)));
  const scrollS = (0.4 + 0.6 * pieces) * (1 - 0.5 * mg);
  const stripOp = pieces * (1 - fileGone);

  // the test sheet in line 1
  const sheetX = sheetPos(sheet);
  const sheetOp = sheet <= 0.001 || sheet >= 3.999 ? 0 : 1;

  // the cloud of attempts, then three papers and a run
  const scrapEls: ReactNode[] = [];
  if (cloud > 0.001) {
    const t = smooth(thin);
    SCRIB.forEach((d, i) => {
      const a = d.a + life * d.sp;
      const op = stag(cloud, i, SCRIB.length, 0.25) * (1 - t);
      if (op <= 0.001) return;
      scrapEls.push(<Scrap key={`c${i}`} kind="blank" x={CLOUD[0] + Math.cos(a) * d.r} y={CLOUD[1] + Math.sin(a) * d.r * 0.7} tilt={d.tilt + Math.sin(life + d.ph) * 6} opacity={op} />);
    });
    const g = smooth(gather);
    PAPER_LANE.forEach((lane, i) => {
      const ph = i * 1.7;
      const orbit: Pt = [CLOUD[0] + Math.cos(i * 2.1 + life * 0.3) * 120, CLOUD[1] + Math.sin(i * 2.1 + life * 0.3) * 84];
      const sway = Math.sin(life * 1.2 + ph) * 6;
      let x = lerp(orbit[0], lane[0] + sway, t);
      let y = lerp(orbit[1], lane[1], t);
      const pin = smooth(stag(papersIn, i, 3, 0.5));
      x = lerp(x, PAPER_IN[i][0], pin) - Math.sin(pin * Math.PI) * 0;
      y = lerp(y, PAPER_IN[i][1], pin) - Math.sin(pin * Math.PI) * 18;
      x = lerp(x, FILE_C[0], g);
      y = lerp(y, FILE_C[1], g);
      const op = smooth(thin) * (1 - span(gather, 0.6, 1));
      scrapEls.push(<Scrap key={`p${i}`} word="paper" x={x} y={y} tilt={lerp(-8 + i * 7, 0, pin) + Math.sin(life + ph) * 3} opacity={op} />);
    });
    {
      const orbit: Pt = [CLOUD[0] + Math.cos(4.2 + life * 0.3) * 140, CLOUD[1] + Math.sin(4.2 + life * 0.3) * 90];
      const ri = smooth(runIn);
      let x = lerp(lerp(orbit[0], RUN_LANE[0], t), RUN_AT_LINE[0], ri);
      let y = lerp(lerp(orbit[1], RUN_LANE[1], t), RUN_AT_LINE[1], ri) - Math.sin(ri * Math.PI) * 16;
      const dr = runDrop;
      y += dr * dr * 260;
      x -= dr * 30;
      const op = smooth(thin) * (1 - smooth(dr));
      scrapEls.push(<Scrap key="run" kind="run" word="run" x={x} y={y} tilt={6 + dr * 40 + Math.sin(life * 1.1) * 3} opacity={op} strike={strike} />);
      if (audit > 0.001 && op > 0.001) {
        scrapEls.push(<Label key="audit" x={RUN_AT_LINE[0] + 64} y={RUN_AT_LINE[1] - 12} text="found in an audit" size={22} color={DIM} anchor="start" opacity={audit * op} />);
        scrapEls.push(<Label key="excl" x={RUN_AT_LINE[0] + 64} y={RUN_AT_LINE[1] + 18} text="excluded" size={26} color={GAP} anchor="start" weight={700} opacity={strike * op} />);
      }
    }
  }

  // the proof checker's proof steps
  const listOp = list <= 1 ? smooth(list) : 1 - smooth(list - 1);
  const listX = list <= 1 ? lerp(1320, LIST.x, smooth(list)) : LIST.x;
  const plateY = listY(Math.min(LIST.bad, readK));
  const plateOp = smooth(plate) * listOp;

  return (
    <Camera {...s.get(S.cam)}>
      {/* the rail the stamp rides on */}
      <line x1={600} x2={1200} y1={RAIL_Y} y2={RAIL_Y} stroke={BRASS} strokeOpacity={0.35 * stampIn} strokeWidth={3} />

      {/* the gauge */}
      <Gauge id={ID} g={G} glow={0.5 + 0.08 * Math.sin(life * 0.9) + 0.25 * (top24 > 0 && top24 <= 1 ? Math.sin(top24 * Math.PI) : 0)}>
        <Haze g={G} y1={Y24} y2={low} life={life} opacity={hazeOp * distFace} />
        <ErrorColumn g={G} lo={0} hi={28} known={known} life={life} opacity={distFace} />
      </Gauge>
      {/* distance face */}
      <g opacity={distFace}>
        <Label x={G.x} y={G.top - 40} text="distance" size={34} color={GLASS} weight={600} />
        <Mark g={G} y={low} size={88} opacity={1 - smooth(span(climb, 0.85, 1))} />
        <Label x={LEFT - 20} y={low + 2} text="16" size={88} weight={600} color={INK} anchor="end" opacity={1 - smooth(span(climb, 0, 0.3))} />
        {ruledOut * kinds > 0.001 && (
          <g opacity={ruledOut * kinds}>
            <line x1={LEFT - 8} x2={LEFT - 8} y1={Math.min(Y16 - 4, low + 8)} y2={Y16 - 4} stroke={ERR} strokeWidth={3} strokeLinecap="round" />
            <Label x={LEFT - 30} y={Y16 - 20} text="proof:" size={26} weight={700} color={ERR} anchor="end" />
            <Label x={LEFT - 30} y={Y16 + 10} text="16 to 23 ruled out" size={26} weight={600} color={ERR} anchor="end" />
          </g>
        )}
        <Mark g={G} y={Y24} label="24" size={lerp(88, 124, big24)} />
        {/* what kind of bound each tick is */}
        <Label x={RIGHT + 24} y={Y24 - 24} text="tried: at most 24" size={26} color={INK} anchor="start" weight={600} opacity={kinds} />
        <Label x={RIGHT + 24} y={low + 26} text={lowText} size={26} color={PASS} anchor="start" weight={600} opacity={kinds * lowSwap} />
      </g>
      {/* score face: a plain scale, 20 = matches the reference, 100 = the target set in advance, nothing docked on it */}
      {scoreFace > 0.001 && (
        <g opacity={scoreFace}>
          <Label x={G.x} y={G.top - 40} text="points" size={34} color={GLASS} weight={600} />
          <Mark g={G} y={SY0} label="0" side="right" size={44} weight={600} color={INK} opacity={n0} />
          <Mark g={G} y={SY20} side="right" color={INK} opacity={n20} grow={n20} />
          <Label x={SCORE_X} y={SY20 + 2} text="most problems: the reference = 20" size={28} color={INK} anchor="start" weight={600} opacity={n20} />
          <Mark g={G} y={SY100} side="right" color={INK} opacity={n100} grow={n100} />
          <Label x={SCORE_X} y={SY100 + 2} text="target set in advance = 100" size={28} color={INK} anchor="start" weight={600} opacity={n100} />
        </g>
      )}

      {/* the reference, locked, for the whole chapter; in line 8 it slides off to the far left edge, smaller */}
      <g transform={`translate(${lerp(PARK[0], PARK8[0], pk)},${lerp(PARK[1], PARK8[1], pk)}) scale(${lerp(1, PARK8_S, pk)}) translate(${-PARK[0]},${-PARK[1]})`}>
        <WrittenRef x={PARK[0]} y={PARK[1]} write={write} write2={write2} lock={lock} name={refName * (1 - clamp(park * 2))} sub={1 - codeNote} dim={refDim} />
      </g>
      {/* how this code is paid, by the card, from "an explicit pattern" to the end of line 8 */}
      {codeNote > 0.001 && (
        <g opacity={codeNote}>
          <Label x={PARK8[0] + 4} y={PARK8[1] + 70} text="this code:" size={24} color={AMBER} anchor="start" weight={700} />
          <Label x={PARK8[0] + 4} y={PARK8[1] + 100} text="a pattern +" size={24} color={INK} anchor="start" weight={500} opacity={notePat} />
          <Label x={PARK8[0] + 4} y={PARK8[1] + 130} text="a proved lower bound" size={24} color={INK} anchor="start" weight={500} opacity={noteLow} />
        </g>
      )}
      {/* "our code" is the one from chapter 1 */}
      <Label x={LEFT - 30} y={Y16 + 66} text="the code from chapter 1" size={24} color={GLASS} anchor="end" weight={500} opacity={fromCh1} />

      {/* the agent that tests its own work, and the test sheet */}
      <Agent x={AG[0]} y={AG[1]} s={0.95} opacity={agent} work={life * 1.5} />
      <Label x={AG[0]} y={AG[1] - 104} text="agent" size={30} color={AGENT} opacity={agent} weight={600} />
      {sheetOp > 0 && (
        <g transform={`translate(${sheetX},${SHEET_Y})`}>
          <rect x={-60} y={-42} width={120} height={84} rx={6} fill="#dfe6ee" />
          <path d="M-42,-18 q8,-8 16,0 t16,0 t16,0" fill="none" stroke="#4b5563" strokeWidth={2.5} />
          <line x1={-42} x2={30} y1={4} y2={4} stroke="#4b5563" strokeWidth={2.5} />
          <line x1={-42} x2={10} y1={22} y2={22} stroke="#4b5563" strokeWidth={2.5} />
          <Seal x={30} y={14} r={20} u={markRed} pass={false} />
          <Seal x={30} y={14} r={20} u={markGreen} />
        </g>
      )}

      {/* the rule line: eligible literature only */}
      {rule > 0.001 && (
        <g opacity={Math.min(1, rule)}>
          <line x1={RULE_X} x2={RULE_X} y1={RULE_TOP} y2={lerp(RULE_TOP, RULE_BOT, clamp(rule))} stroke={BRASS} strokeWidth={3} strokeDasharray="14 8" />
          <Label x={RULE_X} y={RULE_TOP - 30} text="rules" size={30} color={BRASS} weight={700} opacity={1 - ruleName} />
          <Label x={RULE_X} y={RULE_TOP - 30} text="eligible literature only" size={26} color={BRASS} weight={600} opacity={ruleName} />
        </g>
      )}
      {scrapEls}

      {/* the claim that pops */}
      {claim > 0.001 && pop < 0.999 && (
        <g>
          <Claim x={1080} y={330} w={170} scale={1 + pop * 0.35} opacity={claim * (1 - pop)} text="d = ?" textSize={30} />
          {pop > 0.01 &&
            Array.from({ length: 10 }, (_, i) => {
              const a = (i / 10) * Math.PI * 2;
              const r0 = 70 + pop * 40;
              const r1 = r0 + 22;
              return <line key={i} x1={1080 + Math.cos(a) * r0} y1={330 + Math.sin(a) * r0 * 0.75} x2={1080 + Math.cos(a) * r1} y2={330 + Math.sin(a) * r1 * 0.75} stroke={INK} strokeWidth={2.5} strokeLinecap="round" opacity={1 - pop} />;
            })}
        </g>
      )}

      {/* the checker, behind the scroll */}
      <CheckerBack opacity={checker} />

      {/* the pattern and the proof */}
      {pieces > 0.001 && (
        <>
          <Strip x={stripPos[0]} y={stripPos[1]} s={0.5 + 0.5 * pieces} opacity={stripOp} life={life} glow={errs24 * (1 - fileGone)} />
          <Scroll x={scrollPos[0]} y={scrollPos[1]} s={scrollS} opacity={scrollOp} ticked={ticks} scan={ticks > 0.001 && ticks < STEPS ? ticks : 0} />
          <Label x={STRIP_C[0]} y={STRIP_C[1] + 78} text="a pattern" size={30} color={ERR} opacity={patName * stripOp * (1 - errs24)} weight={600} />
          <Label x={STRIP_C[0]} y={STRIP_C[1] + 78} text="24 errors" size={34} color={ERR} opacity={errs24 * stripOp} weight={700} />
          <Label x={scrollBase[0]} y={SCROLL.y - SCROLL.h / 2 - 34} text="proof steps" size={30} color={INK} opacity={proofName * scrollOp * (1 - checker)} weight={600} />
          <Seal x={STRIP_C[0] + 142} y={STRIP_C[1] - 30} r={22} u={stripSeal} opacity={stripOp} />
          <Label x={STRIP_C[0]} y={STRIP_C[1] - 82} text="expert check" size={26} color="#dfe8f2" opacity={expert * stripOp} weight={600} />
        </>
      )}
      {/* the experts' loupe sweeps across the pattern */}
      <Loupe id={ID} x={lerp(STRIP_C[0] - 120, STRIP_C[0] + 70, smooth(loupeSweep)) + Math.sin(life * 1.3) * 3} y={STRIP_C[1] - 4 + Math.cos(life * 1.1) * 3} r={44} angle={50} opacity={loupe * stripOp} />
      <CheckerFront opacity={checker} />
      <Label x={CHK.x - 10} y={CHK.y - CHK.h / 2 - 56} text="checker" size={32} color="#cfe0f0" opacity={checker} weight={700} />
      <Label x={CHK.x - 10} y={CHK.y - CHK.h / 2 - 24} text="proven correct" size={24} color={PASS} opacity={checker * proven} weight={600} />

      {/* the file */}
      {fileOp > 0.001 && (
        <g transform={`translate(${fileGone * 500},0)`} opacity={1 - fileGone}>
          <FileBook id={ID} x={FILE_C[0]} y={FILE_C[1]} scale={fileS} opacity={clamp(fileOp)} />
          <CoverWords x={FILE_C[0]} y={FILE_C[1]} s={fileS} proof={coverProof * (1 - mg)} calc={coverCalc * (1 - mg)} band={certBand} opacity={clamp(fileOp)} />
          <Seal x={FILE_C[0] + 8} y={FILE_C[1] - 30} r={34} u={fileSeal} />
        </g>
      )}
      <Label x={FILE_C[0] + 104} y={FILE_C[1] + 10} text="4 runs" size={34} color={INK} anchor="start" opacity={runs * (1 - fileGone)} weight={600} />

      {/* the proof steps a second checker reads */}
      {listOp > 0.001 && (
        <g opacity={listOp} transform={`translate(${listX - LIST.x},0)`}>
          <Label x={LIST.x} y={LIST.top - 28} text="proof steps" size={30} color={INK} weight={600} />
          <Label x={LIST.x} y={LIST.top + LIST.n * LIST.pitch + 14 + 30} text="an example" size={22} color={DIM} />
          <rect x={LIST.x - LIST.w / 2} y={LIST.top} width={LIST.w} height={LIST.n * LIST.pitch + 14} rx={6} fill="#e9edf2" />
          {Array.from({ length: LIST.n }, (_, i) => {
            const ly = listY(i);
            const passed = readK > i + 0.5;
            const bad = i === LIST.bad && reject > 0.01;
            return (
              <g key={i}>
                {bad && <rect x={LIST.x - LIST.w / 2 + 4} y={ly - 16} width={LIST.w - 8} height={32} fill={GAP} opacity={0.25 * reject} />}
                <text x={LIST.x - LIST.w / 2 + 16} y={ly} fill="#3b4656" fontFamily="ui-monospace, Menlo, monospace" fontSize={20} fontWeight={600} dominantBaseline="middle">
                  {i + 1}
                </text>
                <line x1={LIST.x - LIST.w / 2 + 46} x2={LIST.x - LIST.w / 2 + 110 + ((i * 41) % 50)} y1={ly} y2={ly} stroke="#5b6573" strokeWidth={5} strokeLinecap="round" opacity={0.6} />
                {bad && <line x1={LIST.x - LIST.w / 2 + 10} x2={lerp(LIST.x - LIST.w / 2 + 10, LIST.x + LIST.w / 2 - 50, reject)} y1={ly} y2={ly} stroke={GAP} strokeWidth={3.5} strokeLinecap="round" />}
                {passed && !bad && <path d={`M${LIST.x + LIST.w / 2 - 34},${ly} l6,6 l12,-12`} fill="none" stroke="#15803d" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />}
                {bad && <Seal x={LIST.x + LIST.w / 2 - 24} y={ly} r={15} u={reject} pass={false} />}
              </g>
            );
          })}
        </g>
      )}

      {/* the stamp, last, so it presses on top */}
      <g transform={`translate(0,${stampDrop})`} opacity={stampIn}>
        <Stamp id={ID} x={stampX} y={DIE_Y} press={press} drop={1} rodTop={RAIL_Y} swing={-sw * 7} crack={crack} glow={0.35 + crack * 0.2} s={1.45} />
      </g>
      {/* the proof-checker plate, swung in on the stamp's rim, reading the proof step by step */}
      {plateOp > 0.001 && (
        <g opacity={plateOp}>
          <line x1={stampX + 60} y1={DIE_Y - 6} x2={LIST.x - LIST.w / 2 - 100} y2={plateY - 18} stroke={BRASS} strokeWidth={3} />
          <g transform={`rotate(${(1 - smooth(plate)) * -40},${stampX + 60},${DIE_Y - 6})`}>
            <rect x={LIST.x - LIST.w / 2 - 182} y={plateY - 18} width={162} height={36} rx={6} fill="#3b2a12" stroke={BRASS} strokeWidth={2} />
            <Label x={LIST.x - LIST.w / 2 - 101} y={plateY + 1} text="proof checker" size={22} color="#f3dca8" weight={700} />
            <polygon points={`${LIST.x - LIST.w / 2 - 20},${plateY - 7} ${LIST.x - LIST.w / 2 - 6},${plateY} ${LIST.x - LIST.w / 2 - 20},${plateY + 7}`} fill={BRASS} />
          </g>
        </g>
      )}
      <Label x={stampX + 22} y={RAIL_Y + 44 + stampDrop * 0.3} text="verifier" size={32} color={BRASS} anchor="start" opacity={verName * stampIn * clamp((ST_AWAY - stampX) / 40 - 0.5)} weight={600} />
      <Label x={stampX - 104} y={DIE_Y - 60} text="gap" size={34} color={GAP} anchor="end" opacity={crack} weight={700} />
    </Camera>
  );
}
export const vizScene = () => scene;
