// The Runbook Remembers, chapter 2: the arrow from execute to verify stretches into a corridor of six gates; a goto
// token is stopped by a missing receipt, recoils, is retried after repair, and crosses only at the commit line.
import { CAMERA_HOME, Camera, Timeline, cameraInterp, ease, voiceTrack } from '../../core';
import type { CameraState, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  AMBER_LIT,
  Arrow,
  BOARD_LEFT,
  CARD_INK,
  CREAM,
  CastDefs,
  Cross,
  DIM,
  FileIcon,
  GREEN_LIT,
  Gate,
  Label,
  PHASES,
  Pointer,
  RED,
  RED_LIT,
  SOFT,
  Scribbles,
  Station,
  Tag,
  Tick,
  Token,
  bump,
  clamp01,
  lerp,
  lerpRect,
  mono,
  smooth,
  textWidth,
  tokenWidth,
} from './cast';
import type { Rect } from './cast';

const voice = voiceTrack(recording);
const UID = 'statem-durable-runbooks-2';

// ── the corridor ───────────────────────────────────────────────────────────
const EXEC: Rect = { x: 50, y: 110, w: 240, h: 290 };
const VERI: Rect = { x: 990, y: 110, w: 240, h: 290 };
const CY = 255; // corridor centre line
const CH = 50; // half height
const GX = [430, 510, 590, 690, 770, 958];
const COMMIT_X = 852;
const GATE_Y = 180;
const GATE_H = 150;
const TOK_HALF = tokenWidth() / 2;
const stopBefore = (x: number) => x - 16 - TOK_HALF;
const TOK = {
  mouth: 250,
  g1: stopBefore(GX[0]),
  g3: stopBefore(GX[2]),
  past3: stopBefore(GX[3]),
  past4: stopBefore(GX[4]),
  commit: stopBefore(COMMIT_X),
  home: VERI.x + VERI.w / 2,
};
const GATE_NAMES = ['1 static checks', "2 this visit's checks", '3 edge condition'];
const LABEL_Y = [96, 134, 172];
const SLOT = { x: 590, y: 402 };
const SHELF = { x: 830, y: 400 };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const cam = tl.channel<CameraState>('cam', CAMERA_HOME, cameraInterp);
  const life = tl.channel('life', 0);

  const zoom = tl.channel('zoom', 0); // board → corridor
  const freeP = tl.channel('free', 0);
  const freeName = tl.channel('freeName', 0);
  const tokOn = tl.channel('tokOn', 0);
  const tokX = tl.channel('tokX', TOK.mouth);
  const tokY = tl.channel('tokY', CY);
  const tokS = tl.channel('tokS', 1);
  const recoil = tl.channel('recoil', 0);

  const gatesUp = tl.channel('gatesUp', 0);
  const lit = tl.channel('lit', 0); // 0..3 first gates lit
  const names = tl.channel('names', 0); // 0..3 gate labels
  const names12Out = tl.channel('names12Out', 0);
  const name3Out = tl.channel('name3Out', 0);
  const entryTag = tl.channel('entryTag', 0);
  const entryNote = tl.channel('entryNote', 0);

  const probe = tl.channel('probe', 0);
  const probeName = tl.channel('probeName', 0);
  const probeQ = tl.channel('probeQ', 0);
  const slot = tl.channel('slot', 0);
  const missing = tl.channel('missing', 0);
  const flash3 = tl.channel('flash3', 0);
  const shut3 = tl.channel('shut3', 0);

  const same = tl.channel('same', 0);
  const samePulse = tl.channel('samePulse', 0);
  const hist = tl.channel('hist', 0);
  const blocked = tl.channel('blocked', 0);

  const page = tl.channel('page', 0); // the repair page flying to the slot
  const filled = tl.channel('filled', 0);
  const rule = tl.channel('rule', 0);
  const written = tl.channel('written', 0);
  const again = tl.channel('again', 0);

  const pass3 = tl.channel('pass3', 0);
  const tick3 = tl.channel('tick3', 0);
  const flash4 = tl.channel('flash4', 0);
  const flash5 = tl.channel('flash5', 0);
  const names45 = tl.channel('names45', 0);
  const prog = tl.channel('prog', 0); // progress.md saved to the shelf
  const commitGlow = tl.channel('commitGlow', 0);
  const notYet = tl.channel('notYet', 0);

  const ptrMove = tl.channel('ptrMove', 0);
  const commitNow = tl.channel('commitNow', 0);
  const newEntry = tl.channel('newEntry', 0);
  const flash6 = tl.channel('flash6', 0);
  const name6 = tl.channel('name6', 0);
  const ctx = tl.channel('ctx', 0); // 0..3 rows of refreshed context
  const progFly = tl.channel('progFly', 0);

  const stamps = tl.channel('stamps', 0); // 0..3
  const commitLast = tl.channel('commitLast', 0);
  const email = tl.channel('email', 0);
  const undo = tl.channel('undo', 0);

  const kinds = tl.channel('kinds', 0); // 0..3 chips
  const host = tl.channel('host', 0);
  const word = tl.channel('word', 0);
  const pen = tl.channel('pen', 0);
  const agentTick = tl.channel('agentTick', 0);
  const caution = tl.channel('caution', 0);

  const D = voice.duration;
  tl.tween(life, D, { at: 0, dur: D, ease: ease.linear });
  const bumpOn = (ch: typeof flash3, at: number, up = 0.25, down = 1.1) => {
    tl.tween(ch, 1, { at, dur: up, ease: ease.enter });
    tl.tween(ch, 0, { at: at + up, dur: down, ease: ease.move });
  };

  // line 0 — the board swells into one corridor; free work inside execute; a token asks to cross
  tl.tween(zoom, 1, { at: 0.1, dur: 2.0, ease: ease.move });
  tl.tween(freeP, 1, { at: voice.on(0, 'reason') - 0.1, dur: 1.2, ease: ease.enter });
  tl.tween(freeName, 1, { at: voice.on(0, 'work') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(tokOn, 1, { at: voice.on(0, 'Crossing'), dur: 0.5, ease: ease.pop });
  tl.tween(tokX, TOK.mouth + 30, { at: voice.on(0, 'request'), dur: 1.2, ease: ease.move });

  // line 1 — the ordered protocol: six gates stand, the first three light as they are named
  tl.tween(freeName, 0, { at: voice.at(1) + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(freeP, 0.45, { at: voice.at(1), dur: 1.0, ease: ease.move });
  tl.tween(gatesUp, 1, { at: voice.on(1, 'ordered') - 0.05, dur: 1.3, ease: ease.enter });
  tl.tween(lit, 1, { at: voice.on(1, 'Static') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(names, 1, { at: voice.on(1, 'Static') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(lit, 2, { at: voice.on(1, 'current-entry') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(names, 2, { at: voice.on(1, 'current-entry') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(entryTag, 1, { at: voice.on(1, 'current-entry'), dur: 0.5, ease: ease.pop });
  tl.tween(entryNote, 1, { at: voice.on(1, 'current-entry') + 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(lit, 3, { at: voice.on(1, 'edge') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(names, 3, { at: voice.on(1, 'edge') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(tokX, TOK.g1, { at: voice.on(1, 'all'), dur: 1.0, ease: ease.move });

  // line 2 — a host-run predicate looks for receipt.md; it's missing; the gate closes
  tl.tween(names12Out, 1, { at: voice.at(2), dur: 0.5, ease: ease.move });
  tl.tween(entryNote, 0, { at: voice.at(2), dur: 0.5, ease: ease.move });
  tl.tween(tokX, TOK.g3, { at: voice.at(2), dur: 1.0, ease: ease.move });
  tl.tween(probeName, 1, { at: voice.on(2, 'host-run') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(probe, 1, { at: voice.on(2, 'predicate'), dur: 0.7, ease: ease.move });
  tl.tween(probeQ, 1, { at: voice.on(2, 'checks'), dur: 0.5, ease: ease.enter });
  tl.tween(slot, 1, { at: voice.on(2, 'receipt') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(missing, 1, { at: voice.on(2, 'missing') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(shut3, 1, { at: voice.on(2, 'gate') - 0.05, dur: 0.35, ease: ease.pop });
  bumpOn(flash3, voice.on(2, 'gate'), 0.2, 1.4);

  // line 3 — the token recoils; same phase, same entry; a blocked event is written
  tl.tween(probe, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });
  tl.tween(probeName, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });
  tl.tween(probeQ, 0, { at: voice.at(3), dur: 0.5, ease: ease.move });
  tl.tween(tokX, TOK.mouth, { at: voice.on(3, 'recoils') - 0.1, dur: 0.75, ease: ease.enter });
  bumpOn(recoil, voice.on(3, 'recoils') - 0.1, 0.15, 0.9);
  tl.tween(same, 1, { at: voice.on(3, 'stays'), dur: 0.5, ease: ease.enter });
  bumpOn(samePulse, voice.on(3, 'same'), 0.25, 0.9);
  tl.tween(hist, 1, { at: voice.on(3, 'visible') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(blocked, 1, { at: voice.on(3, 'blocked') - 0.05, dur: 0.35, ease: ease.pop });

  // line 4 — repair changes the evidence; the rule stays; try again
  tl.tween(same, 0, { at: voice.at(4), dur: 0.5, ease: ease.move });
  tl.tween(page, 1, { at: voice.on(4, 'Repair'), dur: 1.1, ease: ease.move });
  tl.tween(filled, 1, { at: voice.on(4, 'evidence') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(missing, 0, { at: voice.on(4, 'evidence') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(rule, 1, { at: voice.on(4, 'shared') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(written, 1, { at: voice.on(4, 'receipt') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(again, 1, { at: voice.on(4, 'tried') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(tokX, TOK.g1, { at: voice.on(4, 'tried') - 0.1, dur: 1.0, ease: ease.move });

  // line 5 — the pre-leave gates pass; out hook and edge hook; still before commit
  tl.tween(again, 0, { at: voice.at(5) + 0.3, dur: 0.5, ease: ease.move });
  tl.tween(hist, 0, { at: voice.at(5), dur: 0.5, ease: ease.move });
  tl.tween(rule, 0, { at: voice.at(5) + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(name3Out, 1, { at: voice.at(5) + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(tokX, TOK.g3, { at: voice.on(5, 'pre-leave') - 0.1, dur: 0.6, ease: ease.move });
  tl.tween(probe, 1, { at: voice.on(5, 'gates') - 0.2, dur: 0.35, ease: ease.move });
  tl.tween(tick3, 1, { at: voice.on(5, 'gates') + 0.1, dur: 0.35, ease: ease.enter });
  tl.tween(pass3, 1, { at: voice.on(5, 'pass') - 0.1, dur: 0.3, ease: ease.enter });
  tl.tween(probe, 0, { at: voice.on(5, 'pass') + 0.3, dur: 0.4, ease: ease.move });
  tl.tween(tokX, TOK.past3, { at: voice.on(5, 'pass') - 0.05, dur: 0.7, ease: ease.move });
  tl.tween(tokX, TOK.past4, { at: voice.on(5, 'out') - 0.05, dur: 0.6, ease: ease.move });
  bumpOn(flash4, voice.on(5, 'out'), 0.25, 1.4);
  tl.tween(names45, 1, { at: voice.on(5, 'out') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(prog, 1, { at: voice.on(5, 'persists'), dur: 1.0, ease: ease.move });
  tl.tween(tokX, TOK.commit, { at: voice.on(5, 'edge') - 0.05, dur: 0.6, ease: ease.move });
  bumpOn(flash5, voice.on(5, 'edge'), 0.25, 1.4);
  tl.tween(names45, 2, { at: voice.on(5, 'edge') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(commitGlow, 1, { at: voice.on(5, 'These') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(notYet, 1, { at: voice.on(5, 'still') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(tick3, 0, { at: voice.at(6), dur: 0.5, ease: ease.move });

  // line 6 — only now: commit, the pointer flips to verify, a new entry, the entry hook refreshes context
  tl.tween(names45, 3, { at: voice.at(6), dur: 0.5, ease: ease.move });
  tl.tween(notYet, 0, { at: voice.at(6), dur: 0.4, ease: ease.move });
  tl.tween(commitNow, 1, { at: voice.on(6, 'Only') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(tokX, TOK.home, { at: voice.on(6, 'Only'), dur: 1.6, ease: ease.move });
  tl.tween(tokY, 352, { at: voice.on(6, 'Only') + 0.9, dur: 0.8, ease: ease.move });
  tl.tween(tokS, 0.86, { at: voice.on(6, 'Only') + 0.9, dur: 0.8, ease: ease.move });
  tl.tween(ptrMove, 1, { at: voice.on(6, 'now') - 0.05, dur: 1.3, ease: ease.move });
  tl.tween(entryTag, 0, { at: voice.on(6, 'flip'), dur: 0.5, ease: ease.move });
  tl.tween(freeP, 0, { at: voice.on(6, 'flip'), dur: 0.8, ease: ease.move });
  tl.tween(commitNow, 0, { at: voice.on(6, 'new') - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(commitGlow, 0.35, { at: voice.on(6, 'new') - 0.2, dur: 0.6, ease: ease.move });
  tl.tween(newEntry, 1, { at: voice.on(6, 'new') - 0.05, dur: 0.45, ease: ease.pop });
  bumpOn(flash6, voice.on(6, 'entry#2') - 0.05, 0.25, 1.4);
  tl.tween(name6, 1, { at: voice.on(6, 'entry#2') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(ctx, 1, { at: voice.on(6, 'refreshes') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(ctx, 2, { at: voice.on(6, 'next') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(progFly, 1, { at: voice.on(6, 'phase’s') - 0.15, dur: 0.8, ease: ease.move });
  tl.tween(ctx, 3, { at: voice.on(6, 'context') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(written, 0, { at: voice.at(7) - 0.2, dur: 0.5, ease: ease.move });
  tl.tween(slot, 0, { at: voice.at(7), dur: 0.5, ease: ease.move });
  tl.tween(slot, 1, { at: voice.on(8, 'receipt') - 0.05, dur: 0.5, ease: ease.enter });

  // line 7 — checked, logged, recoverable; commit last; an outside effect can't be undone
  tl.tween(name6, 0, { at: voice.at(7) + 0.2, dur: 0.5, ease: ease.move });
  tl.tween(ctx, 0, { at: voice.at(7) + 0.4, dur: 0.6, ease: ease.move });
  tl.tween(stamps, 1, { at: voice.on(7, 'checked') - 0.05, dur: 0.35, ease: ease.pop });
  tl.tween(stamps, 2, { at: voice.on(7, 'logged') - 0.05, dur: 0.35, ease: ease.pop });
  tl.tween(stamps, 3, { at: voice.on(7, 'recoverable') - 0.05, dur: 0.35, ease: ease.pop });
  tl.tween(commitLast, 1, { at: voice.on(7, 'delays') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(commitGlow, 1, { at: voice.on(7, 'delays') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(email, 1, { at: voice.on(7, 'cannot') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(undo, 1, { at: voice.on(7, 'roll') - 0.05, dur: 0.45, ease: ease.pop });

  // line 8 — who can be trusted how far
  tl.tween(stamps, 0, { at: voice.at(8), dur: 0.6, ease: ease.move });
  tl.tween(commitLast, 0, { at: voice.at(8), dur: 0.6, ease: ease.move });
  tl.tween(commitGlow, 0.35, { at: voice.at(8), dur: 0.6, ease: ease.move });
  tl.tween(email, 0, { at: voice.at(8) + 0.5, dur: 0.6, ease: ease.move });
  tl.tween(undo, 0, { at: voice.at(8) + 0.5, dur: 0.6, ease: ease.move });
  tl.tween(pen, 1, { at: voice.on(8, 'write') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(kinds, 1, { at: voice.on(8, 'Command') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(kinds, 2, { at: voice.on(8, 'predicate') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(host, 1, { at: voice.on(8, 'run') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(kinds, 3, { at: voice.on(8, 'checklist') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(word, 1, { at: voice.on(8, "agent's") - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(probe, 1, { at: voice.on(8, 'writes') - 0.1, dur: 0.4, ease: ease.move });
  tl.tween(agentTick, 1, { at: voice.on(8, 'passes') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(caution, 1, { at: voice.on(8, 'whatever') - 0.05, dur: 0.5, ease: ease.enter });
  tl.tween(probe, 0, { at: voice.on(8, 'reads'), dur: 0.4, ease: ease.move });

  return {
    tl, cam, life, zoom, freeP, freeName, tokOn, tokX, tokY, tokS, recoil, gatesUp, lit, names, names12Out, name3Out,
    entryTag, entryNote, probe, probeName, probeQ, slot, missing, flash3, shut3, same, samePulse, hist, blocked, page,
    filled, rule, written, again, pass3, tick3, flash4, flash5, names45, prog, commitGlow, notYet, ptrMove, commitNow,
    newEntry, flash6, name6, ctx, progFly, stamps, commitLast, email, undo, kinds, host, word, pen, agentTick, caution,
  };
}
const scene = buildScene();

const STAMPS = [
  { text: 'checked', x: 455, tilt: -7 },
  { text: 'logged', x: 640, tilt: 4 },
  { text: 'recoverable', x: 830, tilt: -4 },
];
const KINDS = [
  { text: 'command', x: 420 },
  { text: 'predicate', x: 636 },
  { text: 'checklist', x: 852 },
];

export function Render({ s }: { s: SceneState }) {
  const t = s.get(scene.life);
  const zoom = smooth(s.get(scene.zoom));
  // the four stations, from chapter 1's board to the corridor
  const out = (r: Rect, dx: number): Rect => ({ ...r, x: r.x + dx });
  const rects = [
    out(BOARD_LEFT[0], -zoom * 420),
    lerpRect(BOARD_LEFT[1], EXEC, zoom),
    lerpRect(BOARD_LEFT[2], VERI, zoom),
    out(BOARD_LEFT[3], zoom * 520),
  ];
  const exec = rects[1];
  const veri = rects[2];
  const cy = lerp(BOARD_LEFT[1].y + BOARD_LEFT[1].h / 2, CY, zoom);
  const ch = lerp(2, CH, zoom);

  const tokX = s.get(scene.tokX);
  const tokRight = tokX + TOK_HALF;
  const pass3 = s.get(scene.pass3);
  const gatesUp = s.get(scene.gatesUp);
  const lit = s.get(scene.lit);
  const flashes = [0, 0, s.get(scene.flash3), s.get(scene.flash4), s.get(scene.flash5), s.get(scene.flash6)];
  const ptrMove = s.get(scene.ptrMove);
  const pr = lerpRect(exec, veri, ptrMove);
  const ptrR: Rect = { ...pr, y: pr.y - bump(ptrMove) * 18 };

  const openOf = (i: number) => {
    const o = clamp01((tokRight - (GX[i] - 10)) / 26);
    return i === 2 ? o * pass3 : o;
  };
  const litOf = (i: number) => (i < 3 ? 0.25 + 0.75 * clamp01(lit - i) : 0.25 + 0.75 * clamp01(flashes[i] * 2 + (openOf(i) > 0.5 ? 1 : 0)));

  const names = s.get(scene.names);
  const names12Out = s.get(scene.names12Out);
  const name3Out = s.get(scene.name3Out);
  const names45 = s.get(scene.names45);
  const probe = s.get(scene.probe);
  const slotOn = s.get(scene.slot);
  const missing = s.get(scene.missing);
  const filled = s.get(scene.filled);
  const written = s.get(scene.written);
  const pageP = s.get(scene.page);
  const prog = s.get(scene.prog);
  const progFly = s.get(scene.progFly);
  const shut3 = s.get(scene.shut3);
  const recoil = s.get(scene.recoil);
  const commitGlow = s.get(scene.commitGlow);
  const ctx = s.get(scene.ctx);
  const stamps = s.get(scene.stamps);
  const kinds = s.get(scene.kinds);
  const pen = s.get(scene.pen);
  const caution = s.get(scene.caution);
  const free = s.get(scene.freeP);

  // the repair page: from execute to the slot
  const pageX = lerp(exec.x + exec.w / 2, SLOT.x, smooth(pageP));
  const pageY = lerp(exec.y + exec.h / 2, SLOT.y, smooth(pageP)) - bump(pageP) * 90;
  // progress.md: from gate 4 to the shelf, later into verify's context card
  const progX0 = lerp(GX[3], SHELF.x, smooth(prog));
  const progY0 = lerp(CY, SHELF.y, smooth(prog)) - bump(prog) * 40;
  const progX = lerp(progX0, VERI.x + VERI.w / 2 + 70, smooth(progFly));
  const progY = lerp(progY0, 300, smooth(progFly)) - bump(progFly) * 70;

  return (
    <Camera {...s.get(scene.cam)}>
      <CastDefs uid={UID} />
      <g transform="translate(0, 30)">

      {/* the corridor: the arrow from execute to verify, stretched */}
      <g>
        <rect x={exec.x + exec.w - 4} y={cy - ch} width={veri.x - exec.x - exec.w + 8} height={ch * 2} fill={GREEN_LIT} fillOpacity={0.06 * zoom} />
        <line x1={exec.x + exec.w} x2={veri.x} y1={cy - ch} y2={cy - ch} stroke={GREEN_LIT} strokeOpacity={0.55} strokeWidth={zoom > 0.1 ? 3 : 4} />
        <line x1={exec.x + exec.w} x2={veri.x} y1={cy + ch} y2={cy + ch} stroke={GREEN_LIT} strokeOpacity={0.55 * zoom} strokeWidth={3} />
        {zoom > 0.5 &&
          Array.from({ length: 11 }, (_, k) => {
            const x = exec.x + exec.w + 20 + ((k * 64 + t * 26) % 700);
            if (x > veri.x - 20) return null;
            return <path key={k} d={`M${x - 8},${cy - 12} L${x + 4},${cy} L${x - 8},${cy + 12}`} fill="none" stroke={GREEN_LIT} strokeOpacity={0.22 * zoom} strokeWidth={3} strokeLinecap="round" />;
          })}
      </g>

      {/* the board's other arrows, leaving */}
      <Arrow x1={rects[0].x + rects[0].w + 10} y1={rects[0].y + rects[0].h / 2} x2={exec.x - 10} y2={exec.y + exec.h / 2} opacity={1 - zoom * 1.6} />
      <Arrow x1={veri.x + veri.w + 10} y1={veri.y + veri.h / 2} x2={rects[3].x - 10} y2={rects[3].y + rects[3].h / 2} opacity={1 - zoom * 1.6} />

      {rects.map((r, i) => (
        <Station
          key={i}
          r={r}
          uid={UID}
          name={PHASES[i]}
          opacity={i === 0 || i === 3 ? 1 - zoom : 1}
          fontSize={lerp(28, 36, i === 1 || i === 2 ? zoom : 0)}
          nameY={i === 1 || i === 2 ? lerp(r.h / 2 + 10, 54, zoom) : undefined}
        />
      ))}
      {free > 0 && <Scribbles r={{ x: exec.x + 18, y: exec.y + 78, w: exec.w - 36, h: exec.h - 100 }} uid={UID} t={t * 0.9} p={1} opacity={free} />}
      <Label x={EXEC.x + EXEC.w / 2} y={EXEC.y + EXEC.h + 44} text="free work" size={30} color={GREEN_LIT} opacity={s.get(scene.freeName)} />

      {/* the entry tags */}
      {(() => {
        const e = s.get(scene.entryTag);
        const pulse = s.get(scene.samePulse);
        return (
          <g opacity={clamp01(e)}>
            <Tag x={EXEC.x + EXEC.w / 2} y={EXEC.y + EXEC.h + 40} text="entry e3a1" size={26} color={AMBER_LIT} family={mono} weight={700} fill={`rgba(242,169,0,${0.1 + pulse * 0.3})`} />
          </g>
        );
      })()}
      <Label x={EXEC.x} y={EXEC.y + EXEC.h + 88} text="entry = one visit to a phase" size={26} color={SOFT} anchor="start" opacity={s.get(scene.entryNote)} />
      <Label x={EXEC.x} y={EXEC.y + EXEC.h + 88} text="same phase, same entry" size={28} color={AMBER_LIT} anchor="start" opacity={s.get(scene.same)} />
      <Tag x={VERI.x + VERI.w / 2} y={VERI.y + VERI.h + 40} text="new entry f902" size={26} color={AMBER_LIT} family={mono} weight={700} fill="rgba(242,169,0,0.12)" opacity={clamp01(s.get(scene.newEntry))} />
      {(() => {
        const a = s.get(scene.entryTag);
        const b = s.get(scene.newEntry);
        const x = b > 0.01 ? VERI.x + VERI.w / 2 : EXEC.x + EXEC.w / 2;
        const op = Math.max(clamp01(a) * (1 - clamp01(b * 3)), clamp01(b));
        return <Label x={x} y={EXEC.y + EXEC.h + 84} text="made-up id" size={21} color={DIM} opacity={op * (1 - s.get(scene.same)) * (1 - s.get(scene.entryNote))} />;
      })()}

      {/* the commit line */}
      {zoom > 0.6 && (
        <g>
          <line x1={COMMIT_X} x2={COMMIT_X} y1={cy - ch - 22} y2={cy + ch + 22} stroke="#ffffff" strokeOpacity={0.25 + 0.65 * Math.max(commitGlow, s.get(scene.commitNow))} strokeWidth={3 + 3 * s.get(scene.commitNow)} strokeDasharray="8 7" />
          <Label x={COMMIT_X} y={cy + ch + 52} text={s.get(scene.commitNow) > 0.01 ? 'commit: now' : s.get(scene.commitLast) > 0.01 ? 'commit: last' : 'commit'} size={26} color="#ffffff" opacity={Math.max(commitGlow, s.get(scene.commitNow))} />
          <Label x={COMMIT_X} y={LABEL_Y[0]} text="not committed yet" size={26} color={SOFT} opacity={s.get(scene.notYet)} />
        </g>
      )}

      {/* the gates */}
      {GX.map((x, i) => {
        const up = clamp01(gatesUp * 2.2 - i * 0.24);
        if (up <= 0) return null;
        const shake = i === 2 ? bump(clamp01(shut3)) * 8 * (1 - pass3) : 0;
        return (
          <Gate
            key={i}
            x={x}
            y={GATE_Y + (1 - up) * 40 - shake}
            h={GATE_H * up}
            uid={UID}
            w={i === 2 ? lerp(18, 24, clamp01(shut3) * (1 - pass3)) : 18}
            open={openOf(i)}
            lit={litOf(i)}
            flash={flashes[i]}
            opacity={up}
          />
        );
      })}
      {/* the first three gate names, as a staircase above the gates */}
      {GATE_NAMES.map((n, i) => {
        const p = clamp01(names - i) * (i < 2 ? 1 - names12Out : 1 - name3Out);
        if (p <= 0.004) return null;
        return (
          <g key={n} opacity={p}>
            <line x1={GX[i]} x2={GX[i]} y1={LABEL_Y[i] + 8} y2={GATE_Y - 4} stroke={RED_LIT} strokeOpacity={0.5} strokeWidth={1.5} />
            <Label x={GX[i] - 6} y={LABEL_Y[i]} text={n} size={28} color="#ffd0c2" anchor="start" />
          </g>
        );
      })}
      <Label x={GX[2] - 6} y={LABEL_Y[1]} text="same gate, same rule" size={28} color="#ffffff" anchor="start" opacity={s.get(scene.rule)} />
      {['4 out hook: save progress', '5 edge hook: prepare transfer'].map((n, i) => {
        const p = clamp01(names45 - i) * (1 - clamp01(names45 - 2));
        if (p <= 0.004) return null;
        const y = LABEL_Y[i + 1];
        return (
          <g key={n} opacity={p}>
            <line x1={GX[i + 3]} x2={GX[i + 3]} y1={y + 8} y2={GATE_Y - 4} stroke={RED_LIT} strokeOpacity={0.5} strokeWidth={1.5} />
            <Label x={GX[i + 3] + 8} y={y} text={n} size={28} color="#ffd0c2" anchor="end" />
          </g>
        );
      })}
      <Label x={GX[5] + 10} y={LABEL_Y[2]} text="6 entry hook: refresh context" size={28} color="#ffd0c2" anchor="end" opacity={s.get(scene.name6)} />

      {/* the probe and the receipt slot */}
      {probe > 0.004 && (
        <g>
          <line x1={GX[2]} x2={GX[2]} y1={GATE_Y + GATE_H} y2={GATE_Y + GATE_H + (SLOT.y - 40 - GATE_Y - GATE_H) * probe} stroke="#ffffff" strokeWidth={3} strokeDasharray="4 5" />
          <circle cx={GX[2]} cy={GATE_Y + GATE_H + (SLOT.y - 40 - GATE_Y - GATE_H) * probe} r={6} fill="#ffffff" opacity={probe} />
        </g>
      )}
      <Label x={GX[2] - 50} y={SLOT.y - 8} text="host-run predicate" size={26} color="#ffffff" anchor="end" opacity={s.get(scene.probeName)} />
      <Label x={GX[2] - 50} y={SLOT.y + 28} text="is the file there?" size={26} color={SOFT} anchor="end" opacity={s.get(scene.probeQ)} />
      {slotOn > 0.004 && (
        <g opacity={slotOn}>
          {caution > 0 && <circle cx={SLOT.x} cy={SLOT.y} r={48} fill="none" stroke={RED_LIT} strokeWidth={4} strokeDasharray="9 7" opacity={caution} />}
          <FileIcon x={SLOT.x} y={SLOT.y} fill={filled} color={CREAM} />
          <Cross x={SLOT.x} y={SLOT.y} size={44} p={missing} opacity={missing} />
          <Tick x={SLOT.x + 34} y={SLOT.y - 36} size={34} p={Math.max(s.get(scene.tick3), s.get(scene.agentTick))} />
          <Label x={SLOT.x + 44 + caution * 16} y={SLOT.y - 2} text="receipt.md" size={27} weight={700} family={mono} color="#ffffff" anchor="start" />
          <Label x={SLOT.x + 44} y={SLOT.y + 32} text="proof a step ran" size={23} color={DIM} anchor="start" opacity={(1 - missing) * (1 - written) * (1 - filled)} />
          <Label x={SLOT.x + 44} y={SLOT.y + 32} text="missing" size={26} weight={700} color={RED_LIT} anchor="start" opacity={missing} />
          <Label x={SLOT.x + 44} y={SLOT.y + 32} text="written" size={26} weight={700} color={GREEN_LIT} anchor="start" opacity={written} />
          <Label x={SLOT.x + 60} y={SLOT.y + 32} text="agent-written: passes" size={26} weight={700} color={RED_LIT} anchor="start" opacity={caution} />
        </g>
      )}
      {pageP > 0 && pageP < 1 && <FileIcon x={pageX} y={pageY} fill={1} w={44} h={56} />}
      {pen > 0.004 && (
        <g opacity={pen} transform={`translate(${SLOT.x - 6 + Math.sin(t * 5) * 5}, ${SLOT.y - 12}) rotate(-35)`}>
          <rect x={-6} y={-70} width={12} height={58} rx={3} fill="#e8edf5" />
          <path d="M -6 -12 L 0 4 L 6 -12 Z" fill="#c2c9d4" />
        </g>
      )}

      {/* progress.md */}
      {prog > 0.004 && progFly < 1 && (
        <g>
          <FileIcon x={progX} y={progY} w={46} h={58} fill={1} />
          <Label x={progX} y={progY + 58} text="progress.md" size={23} weight={700} family={mono} color="#ffffff" opacity={1 - progFly} />
        </g>
      )}

      {/* the history strip */}
      {(() => {
        const h = s.get(scene.hist);
        if (h <= 0.004) return null;
        const b = s.get(scene.blocked);
        return (
          <g opacity={h}>
            <rect x={400} y={472} width={440} height={48} rx={12} fill="#14181f" stroke="#5c6575" strokeWidth={1.5} />
            <Label x={418} y={505} text="history" size={22} color={DIM} anchor="start" />
            {[0, 1, 2].map((k) => (
              <rect key={k} x={510 + k * 26} y={490} width={18} height={12} rx={3} fill="#6d7686" />
            ))}
            <g opacity={clamp01(b)} transform={`translate(${720}, 496) scale(${lerp(1.4, 1, clamp01(b))}) translate(-720, -496)`}>
              <rect x={600} y={479} width={226} height={34} rx={8} fill="#5a1d14" stroke={RED_LIT} strokeWidth={2} />
              <Label x={713} y={504} text="goto_blocked" size={24} weight={700} family={mono} color="#ffd0c2" />
            </g>
          </g>
        );
      })()}

      {/* refreshed context inside verify */}
      {ctx > 0.004 && (
        <g>
          <rect x={VERI.x + 16} y={VERI.y + 82} width={VERI.w - 32} height={150} rx={12} fill={CREAM} opacity={clamp01(ctx)} />
          {['instructions', 'task facts', 'progress'].map((r, i) => (
            <Label key={r} x={VERI.x + 34} y={VERI.y + 122 + i * 42} text={r} size={26} weight={700} color={CARD_INK} anchor="start" opacity={clamp01(ctx - i)} />
          ))}
        </g>
      )}

      {/* the pointer */}
      <Pointer r={ptrR} uid={UID} pad={12} pulse={0.5 + 0.5 * Math.sin(t * 2)} />

      {/* the token */}
      <Token
        x={tokX}
        y={s.get(scene.tokY) + Math.sin(t * 2.2) * 2}
        opacity={clamp01(s.get(scene.tokOn))}
        scale={clamp01(s.get(scene.tokOn)) * s.get(scene.tokS)}
        tilt={-recoil * 9}
      />
      <Label x={TOK.g1} y={cy + ch + 44} text="try again" size={26} color="#ffffff" opacity={s.get(scene.again)} />

      {/* stamps */}
      {STAMPS.map((st, i) => {
        const p = clamp01(stamps - i);
        if (p <= 0.004) return null;
        const w = textWidth(st.text, 32, 800) + 40;
        const k = lerp(1.6, 1, Math.min(1, p));
        return (
          <g key={st.text} opacity={Math.min(1, p)} transform={`translate(${st.x}, ${CY}) rotate(${st.tilt}) scale(${k})`}>
            <rect x={-w / 2} y={-30} width={w} height={60} rx={10} fill="#10221a" fillOpacity={0.92} stroke={GREEN_LIT} strokeWidth={3.5} />
            <Label x={0} y={11} text={st.text} size={32} weight={800} color={GREEN_LIT} />
          </g>
        );
      })}

      {/* an outside effect */}
      {(() => {
        const e = s.get(scene.email);
        if (e <= 0.004) return null;
        const u = s.get(scene.undo);
        const x0 = 500;
        const y0 = 40;
        return (
          <g opacity={e} transform={`translate(0, ${(1 - e) * -16})`}>
            <rect x={x0} y={y0} width={360} height={108} rx={14} fill="#191d25" stroke="#7b8494" strokeWidth={1.5} strokeDasharray="7 6" />
            <rect x={x0 + 20} y={y0 + 24} width={66} height={46} rx={5} fill="none" stroke={SOFT} strokeWidth={3} />
            <path d={`M${x0 + 20},${y0 + 26} L${x0 + 53},${y0 + 52} L${x0 + 86},${y0 + 26}`} fill="none" stroke={SOFT} strokeWidth={3} />
            <Label x={x0 + 104} y={y0 + 42} text="outside the runtime" size={24} color={DIM} anchor="start" />
            <Label x={x0 + 104} y={y0 + 76} text="a sent email" size={28} weight={700} color="#ffffff" anchor="start" />
            <Tag x={x0 + 20} y={y0 + 136} text="an example" size={20} anchor="start" />
            <g opacity={clamp01(u)} transform={`translate(${x0 + 300}, ${y0 + 108}) rotate(-8) scale(${lerp(1.5, 1, clamp01(u))})`}>
              <rect x={-74} y={-20} width={148} height={40} rx={8} fill="#3d130c" stroke={RED_LIT} strokeWidth={3} />
              <Label x={0} y={9} text="can't undo" size={26} weight={800} color={RED_LIT} />
            </g>
          </g>
        );
      })()}

      {/* who runs each kind of check */}
      {KINDS.map((k, i) => {
        const p = clamp01(kinds - i);
        if (p <= 0.004) return null;
        const w = textWidth(k.text, 28, 700) + 64;
        return (
          <g key={k.text} opacity={p} transform={`translate(0, ${(1 - p) * -14})`}>
            <rect x={k.x - w / 2} y={62} width={w} height={50} rx={12} fill="#1b1f27" stroke={RED_LIT} strokeOpacity={0.6} strokeWidth={1.5} />
            <rect x={k.x - w / 2 + 14} y={72} width={9} height={30} rx={4} fill={RED} />
            <Label x={k.x + 12} y={97} text={k.text} size={28} weight={700} color="#ffffff" />
          </g>
        );
      })}
      {(() => {
        const h = s.get(scene.host);
        const w = s.get(scene.word);
        return (
          <g>
            <g opacity={h}>
              <path d={`M${330},${122} V${132} H${730} V${122}`} fill="none" stroke={GREEN_LIT} strokeWidth={3} />
              <Label x={530} y={164} text="host runs it" size={30} weight={700} color={GREEN_LIT} halo />
            </g>
            <g opacity={w}>
              <path d={`M${770},${122} V${132} H${934} V${122}`} fill="none" stroke={AMBER_LIT} strokeWidth={3} />
              <Label x={852} y={164} text="agent's own word" size={30} weight={700} color={AMBER_LIT} halo />
            </g>
          </g>
        );
      })()}
      </g>
    </Camera>
  );
}
export const vizScene = () => scene;
