// Nine to Six, chapter 2: the agent does its own slips, then chases a row of seven colleagues' desks until their lamps light.
import { Timeline, ease, voiceTrack } from '../../core';
import type { SceneState } from '../../core';
import {
  AMBER,
  CREAM,
  Clock,
  DESK_LAMP,
  DESK_TITLES,
  DESK_TRAY,
  Desk,
  FONT,
  Handbook,
  INK,
  LAMP,
  MISS,
  MONO,
  Nib,
  PAPER,
  Slip,
  T,
  Tick,
  arcPath,
  bump,
  clamp,
  lerp,
  mix,
  smooth,
  stag,
} from './cast';
import recording from './chapter-2.voice.json';

const voice = voiceTrack(recording);
const D = voice.duration;
const ID = 'nine-to-six-2';

// ── layout ───────────────────────────────────────────────────────────────────
const N = 7;
const ROW_Y = 330; // the desks' tops
const DS = 1.12; // the desks' own scale
const DX = Array.from({ length: N }, (_, i) => 640 + (i - 3) * 172);
const SLIPS = [360, 500, 640, 780, 920];
const SLIP_Y = 300;
const BOOK = { x: 470, y: 300, w: 210, h: 320, d: 104 };
const PAGE_TO = { x: 770, y: 250 };
const PROJ = { x: 640, y: 138 };
const FRONT = { x: 640, y: 466 }; // where the nib stands, in front of the row
const TOKEN_Y = ROW_Y - 122;
const OPS_CARD = { x: 640 + 172, y: 160, w: 180, h: 90 }; // centred over desk OPS (DX[4]) // the room booking card on the Operations Manager's desk
const SLOT = { x: OPS_CARD.x, y: OPS_CARD.y + 56, w: 152, h: 44 };
const HOVER_Y = OPS_CARD.y - 40; // where the nib holds the token above that desk
const TAG_Y = ROW_Y - 104; // the typed name, over the Operations Manager's tray
const TAG_GREY = '#9a9384';
const GUEST = 0; // Sales Manager: the guest list
const ON_TIME = 1; // Finance Manager
const LATE = 2; // Accountant
const SILENT = 3; // Support Manager
const OPS = 4; // Operations Manager: tagged; books the room
const EARLY = 6; // Marketing Manager: chased too early
const GREY = '#7d766a';
const GUEST_SLIP = { x: DX[GUEST] + 46, y: ROW_Y - 30 }; // the guest list, lying on the Sales Manager's desk
const BRIEF = { x: 1012, y: 188 }; // the CEO's brief, beside the room booking card
// line 8: the clock comes back as a time ruler, 9:00 to 18:00, with a wall at six
const RULER_Y = 295;
const RX0 = 100;
const RX1 = 760;
const hx = (h: number) => RX0 + ((h - 9) / 9) * (RX1 - RX0);
const BAR_Y = [165, 205, 245]; // a sketch: three pieces of one project, each starting where the last ends
const BAR_H = 26;
const BAR_L = [2.25, 2.25, 2.2333]; // lengths in hours; closed up, the last ends at 16:29
const A_FAST = 9.75;
const A_SLOW = 10 + 5 / 60;
const GAP0 = 0.4;
const LATE_H = 0.75;
const T1629 = 16 + 29 / 60;
// 56 projects: 37 miss six, 19 make it
const G56 = { cols: 8, tile: 26, step: 32, x: 902, y: 126 };
// 394 runs that passed exactly one track: about 311 passed only the project, 83 only the routine work
const RUNS = 394;
const ONLY_PROJECT = 311;
const G394 = { rows: 9, tile: 19, step: 23, x: 134, y: 214 };
const G394_COLS = Math.ceil(RUNS / G394.rows);

type Pt = { x: number; y: number };
type View = { x: number; y: number; k: number };

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);

  // the slow life
  const hours = tl.channel('hours', 9.6);
  tl.tween(hours, 10.5, { at: 0, dur: D, ease: ease.linear });
  const sheen = tl.channel('sheen', 40);
  tl.tween(sheen, 40 + 300, { at: 0, dur: D, ease: ease.linear });
  const breathe = tl.channel('breathe', 0);
  tl.tween(breathe, D * 1.3, { at: 0, dur: D, ease: ease.linear });
  const clockO = tl.channel('clockO', 0);
  tl.tween(clockO, 0.24, { at: 0, dur: 0.8, ease: ease.enter });

  const nib = tl.channel<Pt>('nib', { x: 250, y: 222 });
  const nibO = tl.channel('nibO', 0);
  tl.tween(nibO, 1, { at: voice.on(0, 'agent') - 0.3, dur: 0.5, ease: ease.enter });
  const view = tl.channel<View>('view', { x: 640, y: ROW_Y, k: 1 });

  // ── line 0: two jobs; the routine work, which the agent does itself
  const rails = tl.channel('rails', 0);
  tl.tween(rails, 1, { at: voice.on(0, 'two jobs') - 0.1, dur: 1.0, ease: ease.draw });
  const rail2 = tl.channel('rail2', 1);
  tl.tween(rail2, 0, { at: voice.on(0, 'first'), dur: 0.6, ease: ease.enter });
  tl.tween(rails, 0, { at: voice.at(1), dur: 0.6, ease: ease.enter });
  const slips = tl.channel('slips', 0);
  tl.tween(slips, 1, { at: voice.on(0, 'routine work') - 0.1, dur: 1.0, ease: ease.move });
  const routine = tl.channel('routine', 0);
  tl.tween(routine, 1, { at: voice.on(0, 'routine work'), dur: 0.5, ease: ease.enter });
  const paperA = tl.channel('paperA', 0);
  tl.tween(paperA, 1, { at: voice.on(0, 'assistance'), dur: 0.5, ease: ease.enter });
  tl.tween(nib, { x: 300, y: 222 }, { at: voice.on(0, 'agent'), dur: 0.4, ease: ease.move });
  const work = tl.channel('work', 0); // nib travels across, 0..1
  const workEnd = tl.tween(work, 1, { at: voice.on(0, 'does it itself'), dur: voice.end(0) - voice.on(0, 'does it itself') + 0.3, ease: ease.linear });
  tl.set(nib, { x: 980, y: 222 }, workEnd);

  // ── line 1: the handbook, 127 rules, one page pulled
  const ask = tl.channel('ask', 0);
  tl.tween(ask, 1, { at: voice.on(1, 'says how'), dur: 0.5, ease: ease.enter });
  const slipsOut = tl.channel('slipsOut', 0);
  tl.tween(slipsOut, 1, { at: voice.on(1, 'The agent') - 0.2, dur: 0.6, ease: ease.move });
  const book = tl.channel('book', 0);
  tl.tween(book, 1, { at: voice.on(1, 'The agent') + 0.15, dur: 0.9, ease: ease.move });
  tl.tween(nib, { x: 715, y: 200 }, { at: voice.on(1, 'find'), dur: 0.5, ease: ease.move });
  const page = tl.channel('page', 0);
  tl.tween(page, 1, { at: voice.on(1, 'right rule'), dur: 0.9, ease: ease.move });
  tl.tween(nib, { x: PAGE_TO.x + 70, y: PAGE_TO.y - 120 }, { at: voice.on(1, 'right rule'), dur: 0.9, ease: ease.move });
  const edges = tl.channel('edges', 0);
  tl.tween(edges, 1, { at: voice.on(1, '127') - 0.1, dur: 0.7, ease: ease.enter });
  const n127 = tl.channel('n127', 0);
  tl.tween(n127, 1, { at: voice.on(1, '127'), dur: 0.5, ease: ease.enter });

  // ── line 2: the project splits into seven pieces, one per desk; the agent can't lift any
  tl.tween(book, 0, { at: voice.at(2), dur: 0.6, ease: ease.move });
  tl.tween(page, 0, { at: voice.at(2), dur: 0.5, ease: ease.enter });
  tl.tween(n127, 0, { at: voice.at(2), dur: 0.4, ease: ease.enter });
  tl.tween(edges, 0, { at: voice.at(2), dur: 0.4, ease: ease.enter });
  tl.tween(routine, 0, { at: voice.at(2), dur: 0.4, ease: ease.enter });
  tl.tween(paperA, 0, { at: voice.at(2), dur: 0.4, ease: ease.enter });
  tl.tween(nib, FRONT, { at: voice.at(2), dur: 0.9, ease: ease.move });
  const desks = tl.channel('desks', 0);
  tl.tween(desks, 1, { at: voice.at(2), dur: 1.3, ease: ease.linear });
  const proj = tl.channel('proj', 0);
  tl.tween(proj, 1, { at: voice.at(2) + 0.1, dur: 0.6, ease: ease.move });
  const project = tl.channel('project', 0);
  tl.tween(project, 1, { at: voice.on(2, 'project'), dur: 0.5, ease: ease.enter });
  const paperC = tl.channel('paperC', 0);
  tl.tween(paperC, 1, { at: voice.on(2, 'coordination'), dur: 0.5, ease: ease.enter });
  const pieces = tl.channel('pieces', 0); // the slip splits; each piece flies to a tray
  tl.tween(pieces, 1, { at: voice.on(2, 'project') + 0.9, dur: 2.4, ease: ease.linear });
  const sweep = tl.channel('sweep', 0); // the nib's glow passes through every piece
  tl.tween(sweep, 1, { at: voice.on(2, "can't"), dur: 1.3, ease: ease.linear });
  const titleHi = tl.channel('titleHi', 0);
  tl.tween(titleHi, 1, { at: voice.on(2, 'every piece'), dur: voice.end(2) - voice.on(2, 'every piece') + 0.2, ease: ease.linear });

  // ── line 3: hand each piece over; the Operations Manager's name is only typed: grey, no ring, it bounces off the dark lamp
  tl.tween(project, 0, { at: voice.at(3), dur: 0.4, ease: ease.enter });
  tl.tween(paperC, 0, { at: voice.at(3), dur: 0.4, ease: ease.enter });
  const hop = tl.channel('hop', 0); // the nib visits every tray
  tl.tween(hop, 1, { at: voice.on(3, 'hands'), dur: voice.on(3, 'tags') - voice.on(3, 'hands') - 0.1, ease: ease.linear });
  const legendAt = tl.channel('legendAt', 0);
  tl.tween(legendAt, 1, { at: voice.on(3, 'tags') + 0.5, dur: 0.5, ease: ease.enter });
  const tag = tl.channel('tag', 0); // the typed name appears over the tray
  tl.tween(tag, 1, { at: voice.on(3, 'tags'), dur: 0.5, ease: ease.enter });
  const bounce = tl.channel('bounce', 0); // down onto the dark lamp and back
  tl.tween(bounce, 1, { at: voice.on(3, "doesn't notify"), dur: 0.8, ease: ease.linear });
  tl.tween(tag, 0, { at: voice.at(6) - 0.1, dur: 0.4, ease: ease.enter });

  // ── line 4: everyone notified; on time, late, silent
  const atAll = tl.channel('atAll', 0);
  tl.tween(atAll, 1, { at: voice.at(4) - 0.4, dur: 0.6, ease: ease.enter });
  // (the Operations Manager's own ring comes only with the solver's run, in line 8)
  const opsDim = tl.channel('opsDim', 0);
  tl.tween(opsDim, 1, { at: voice.at(4) - 0.4, dur: 0.6, ease: ease.enter });
  const focus = tl.channel('focus', 0);
  tl.tween(focus, 1, { at: voice.at(4), dur: 0.6, ease: ease.move });
  const legendProm = tl.channel('legendProm', 0);
  tl.tween(legendProm, 1, { at: voice.on(4, 'colleagues'), dur: 0.5, ease: ease.enter });
  const prom1 = tl.channel('prom1', 0);
  tl.tween(prom1, 1, { at: voice.on(4, 'colleagues'), dur: voice.on(4, 'on time') - voice.on(4, 'colleagues'), ease: ease.linear });
  const on1 = tl.channel('on1', 0);
  tl.tween(on1, 1, { at: voice.on(4, 'on time'), dur: 0.5, ease: ease.enter });
  const lab1 = tl.channel('lab1', 0);
  tl.tween(lab1, 1, { at: voice.on(4, 'on time'), dur: 0.4, ease: ease.enter });
  const prom2 = tl.channel('prom2', 0);
  tl.tween(prom2, 1, { at: voice.on(4, 'promise'), dur: voice.on(4, 'miss') - voice.on(4, 'promise'), ease: ease.linear });
  const fail2 = tl.channel('fail2', 0);
  tl.tween(fail2, 1, { at: voice.on(4, 'miss'), dur: 0.7, ease: ease.linear });
  const lab2 = tl.channel('lab2', 0);
  tl.tween(lab2, 1, { at: voice.on(4, 'miss'), dur: 0.4, ease: ease.enter });
  const silent = tl.channel('silent', 0);
  tl.tween(silent, 1, { at: voice.on(4, 'silent'), dur: 0.6, ease: ease.enter });
  const labSilent = tl.channel('labSilent', 0);
  tl.tween(labSilent, 1, { at: voice.on(4, 'silent'), dur: 0.4, ease: ease.enter });
  tl.tween(labSilent, 0, { at: voice.at(5), dur: 0.4, ease: ease.enter });

  // ── line 5: too early → 'not yet'; missed and unchased → set aside
  tl.tween(lab1, 0, { at: voice.at(5), dur: 0.4, ease: ease.enter });
  const prom6 = tl.channel('prom6', 0);
  tl.tween(prom6, 0.4, { at: voice.at(5) - 0.2, dur: 0.5, ease: ease.enter });
  const bell = tl.channel('bell', 0); // 0..1 travel, 1..2 ring
  tl.tween(bell, 1, { at: voice.on(5, 'Chase'), dur: 0.7, ease: ease.move });
  tl.tween(bell, 2, { at: voice.on(5, 'Chase') + 0.7, dur: 1.0, ease: ease.linear });
  const notyet = tl.channel('notyet', 0);
  tl.tween(notyet, 1, { at: voice.on(5, 'not yet'), dur: 0.4, ease: ease.pop });
  tl.tween(notyet, 0, { at: voice.on(5, 'If a colleague'), dur: 0.4, ease: ease.enter });
  const aside = tl.channel('aside', 0);
  tl.tween(aside, 1, { at: voice.on(5, 'set the work aside'), dur: 1.0, ease: ease.move });
  tl.tween(lab2, 0, { at: voice.on(5, 'set the work aside'), dur: 0.3, ease: ease.enter });
  const labAside = tl.channel('labAside', 0);
  tl.tween(labAside, 1, { at: voice.on(5, 'set the work aside') + 0.2, dur: 0.5, ease: ease.enter });

  // ── line 6: one result, carried by hand, word for word
  tl.tween(labAside, 0, { at: voice.at(6), dur: 0.4, ease: ease.enter });
  tl.tween(focus, 0, { at: voice.at(6), dur: 0.6, ease: ease.move });
  // the legend leaves in the pause before line 6 and does not come back
  tl.tween(legendAt, 0, { at: voice.end(5) + 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(legendProm, 0, { at: voice.end(5) + 0.1, dur: 0.4, ease: ease.enter });
  const booking = tl.channel('booking', 0); // the room booking card, one empty slot, lamp dark
  tl.tween(booking, 1, { at: voice.on(6, "A room can't") - 0.05, dur: 0.5, ease: ease.enter });
  const guestSlip = tl.channel('guestSlip', 0); // the guest list slip on the Sales Manager's desk
  tl.tween(guestSlip, 1, { at: voice.on(6, "A room can't"), dur: 0.5, ease: ease.move });
  const guest = tl.channel('guest', 0);
  tl.tween(guest, 1, { at: voice.on(6, 'guest list'), dur: 0.5, ease: ease.enter });
  const token = tl.channel('token', 0);
  tl.tween(token, 1, { at: voice.on(6, 'guest list') + 0.2, dur: 0.5, ease: ease.pop });
  tl.tween(nib, { x: DX[GUEST] + 54 + 92, y: TOKEN_Y + 4 }, { at: voice.on(6, "the CEO's brief"), dur: 0.6, ease: ease.move });
  const carry = tl.channel('carry', 0);
  // across in under a second, then held above the Operations Manager's desk until 'word for word'
  const carryEnd = tl.tween(carry, 1, { at: voice.on(6, 'pass each') - 0.15, dur: 0.65, ease: ease.move });
  tl.set(nib, { x: OPS_CARD.x + 92, y: HOVER_Y + 4 }, carryEnd);
  const drop = tl.channel('drop', 0); // the token drops into the card's slot, unchanged
  tl.tween(drop, 1, { at: voice.on(6, 'word for word'), dur: 0.5, ease: ease.move });
  const brief = tl.channel('brief', 0); // a second rule, a second object: the CEO's brief
  tl.tween(brief, 1, { at: voice.on(6, 'word for word'), dur: 0.5, ease: ease.pop });
  const room = tl.channel('room', 0); // the lamp lights teal
  tl.tween(room, 1, { at: voice.on(6, 'word for word') + 0.35, dur: 0.5, ease: ease.pop });

  // ── line 7: no tracker; only the history
  const n7 = voice.at(7);
  tl.tween(nib, FRONT, { at: voice.end(6) + 0.1, dur: 0.9, ease: ease.move });
  // the lit desk, token in its slot, holds to the start of line 7
  for (const c of [room, booking, token, brief, guestSlip]) tl.tween(c, 0, { at: voice.at(7) + 0.05, dur: 0.4, ease: ease.enter });
  const board = tl.channel('board', 0);
  tl.tween(board, 1, { at: n7 - 0.15, dur: 0.4, ease: ease.enter });
  const hidden = tl.channel('hidden', 0);
  tl.tween(hidden, 1, { at: voice.on(7, 'hidden'), dur: 0.6, ease: ease.move });
  const hist = tl.channel('hist', 0);
  tl.tween(hist, 1, { at: voice.on(7, 'lives only'), dur: 0.6, ease: ease.enter });
  const scroll = tl.channel('scroll', 0);
  tl.tween(scroll, 1, { at: voice.on(7, 'lives only'), dur: voice.end(7) - voice.on(7, 'lives only') + 1.0, ease: ease.linear });
  const read = tl.channel('read', 0);
  tl.tween(read, 1, { at: voice.on(7, 'Slack history'), dur: 0.5, ease: ease.enter });

  // ── line 8: the desks sink; the clock comes back as a time ruler with a wall at six; a sketch of one project's
  //    chain closes up to 16:29, then replays with every follow-up late and crosses the wall; 37 of 56; the ladder
  const n8 = voice.at(8);
  for (const c of [board, hist, read]) tl.tween(c, 0, { at: n8 - 0.3, dur: 0.5, ease: ease.enter });
  tl.tween(nibO, 0, { at: n8 - 0.3, dur: 0.5, ease: ease.enter });
  const sink = tl.channel('sink', 0);
  tl.tween(sink, 1, { at: n8, dur: 1.0, ease: ease.move });
  tl.tween(clockO, 0, { at: n8, dur: 0.8, ease: ease.enter });
  const ruler = tl.channel('ruler', 0);
  tl.tween(ruler, 1, { at: n8 + 0.2, dur: 1.1, ease: ease.draw });
  const wall = tl.channel('wall', 0);
  tl.tween(wall, 1, { at: voice.on(8, 'finished') - 0.1, dur: 0.6, ease: ease.move });
  const chain = tl.channel('chain', 0);
  tl.tween(chain, 1, { at: voice.on(8, 'reference solver') - 0.4, dur: 0.9, ease: ease.linear });
  const close = tl.channel('close', 0);
  tl.tween(close, 1, { at: voice.on(8, 'follows up'), dur: voice.on(8, 'half past four') - voice.on(8, 'follows up') - 0.1, ease: ease.linear });
  const mark = tl.channel('mark', 0);
  tl.tween(mark, 1, { at: voice.on(8, 'half past four'), dur: 0.5, ease: ease.enter });
  const rung1 = tl.channel('rung1', 0);
  tl.tween(rung1, 1, { at: voice.on(8, 'half past four') + 0.3, dur: 0.5, ease: ease.enter });
  const late = tl.channel('late', 0);
  tl.tween(late, 1, { at: voice.on(8, '45 minutes late'), dur: voice.on(8, 'six') - voice.on(8, '45 minutes late') + 0.25, ease: ease.linear });
  const lateLab = tl.channel('lateLab', 0);
  tl.tween(lateLab, 1, { at: voice.on(8, '45 minutes late') + 0.4, dur: 0.5, ease: ease.enter });
  // the rest of the ladder comes once the sketch has gone, one rung after another
  const rung2 = tl.channel('rung2', 0);
  tl.tween(rung2, 1, { at: voice.on(8, '37') + 0.7, dur: 0.5, ease: ease.enter });
  const rung3 = tl.channel('rung3', 0);
  tl.tween(rung3, 1, { at: voice.on(8, '37'), dur: 0.5, ease: ease.enter });
  const dimR = tl.channel('dimR', 0); // the ruler dims; the sketch leaves
  tl.tween(dimR, 1, { at: voice.on(8, 'in 37') - 0.05, dur: 0.6, ease: ease.enter });
  const grid56 = tl.channel('grid56', 0);
  tl.tween(grid56, 1, { at: voice.on(8, '37'), dur: 1.3, ease: ease.linear });
  const n37 = tl.channel('n37', 0);
  tl.tween(n37, 1, { at: voice.on(8, '37'), dur: 0.5, ease: ease.enter });
  const rung4 = tl.channel('rung4', 0);
  tl.tween(rung4, 1, { at: voice.on(8, '56'), dur: 0.5, ease: ease.enter });
  // held through the pause after the line, then all of it leaves before line 9
  const out8 = tl.channel('out8', 0);
  tl.tween(out8, 1, { at: voice.at(9) - 0.1, dur: 0.3, ease: ease.enter });

  // ── line 9: 394 runs that passed exactly one track; nearly four in five passed only the project
  tl.tween(clockO, 0.14, { at: voice.at(9), dur: 0.8, ease: ease.enter });
  const strip = tl.channel('strip', 0);
  // the first run tiles and the heading come on "Among"; the strip fills on "394 runs"
  tl.tween(strip, 0.12, { at: voice.on(9, 'Among') + 0.1, dur: voice.on(9, '394 runs') - voice.on(9, 'Among') - 0.1, ease: ease.linear });
  tl.tween(strip, 1, { at: voice.on(9, '394 runs'), dur: 1.4, ease: ease.linear });
  const cap394 = tl.channel('cap394', 0);
  tl.tween(cap394, 1, { at: voice.on(9, 'Among') + 0.2, dur: 0.45, ease: ease.enter });
  const n394 = tl.channel('n394', 0);
  tl.tween(n394, 1, { at: voice.on(9, 'Among') + 0.1, dur: 0.45, ease: ease.enter });
  const teal = tl.channel('teal', 0);
  tl.tween(teal, 1, { at: voice.on(9, 'nearly four in five'), dur: 1.1, ease: ease.linear });
  const n4in5 = tl.channel('n4in5', 0);
  tl.tween(n4in5, 1, { at: voice.on(9, 'nearly four in five'), dur: 0.5, ease: ease.enter });
  const labProj = tl.channel('labProj', 0);
  tl.tween(labProj, 1, { at: voice.on(9, 'passed only the project'), dur: 0.5, ease: ease.enter });
  const amber = tl.channel('amber', 0);
  tl.tween(amber, 1, { at: voice.on(9, 'routine work'), dur: 0.7, ease: ease.linear });
  const labRoutine = tl.channel('labRoutine', 0);
  tl.tween(labRoutine, 1, { at: voice.on(9, 'routine work'), dur: 0.5, ease: ease.enter });

  return {
    tl,
    ch: {
      hours, sheen, breathe, clockO, nibO, rails, rail2, slips, routine, paperA, work, ask, slipsOut, book, page, edges,
      n127, desks, proj, project, paperC, pieces, sweep, titleHi, hop, legendAt, tag, bounce, atAll, opsDim,
      focus, legendProm, prom1, on1, lab1, prom2, fail2, lab2, silent, labSilent, prom6, bell, notyet, aside, labAside,
      booking, guestSlip, guest, token, carry, drop, brief, room, board, hidden, hist, scroll, read, sink, ruler, wall,
      chain, close, mark, rung1, late, lateLab, rung2, rung3, dimR, grid56, n37, rung4, out8, strip, cap394, n394, teal, n4in5,
      labProj, amber, labRoutine,
    },
    nib,
    view,
  };
}
const scene = buildScene();
type Ch = typeof scene.ch;
type Vals = { [K in keyof Ch]: number };

function sample(s: SceneState): Vals {
  const out = {} as Vals;
  for (const k of Object.keys(scene.ch) as (keyof Ch)[]) out[k] = s.get(scene.ch[k]) as number;
  return out;
}

interface DeskLook {
  level: number;
  color: string;
  /** 0..1 the teal notified ring: once on, it stays to the end of the chapter */
  notified: number;
  /** 0..1 the amber promise ring, a little outside the notified one */
  promise: number;
  promiseColor: string;
  tray: number;
  trayTone: string;
  trayDx: number;
}

function deskLook(i: number, v: Vals): DeskLook {
  let level = 0;
  let color = LAMP;
  let promise = 0;
  let promiseColor = AMBER;
  let tray = clamp(stag(v.pieces, i, N, 1.6) * 1.2 - 0.2);
  let trayTone = PAPER;
  let trayDx = 0;

  // the Operations Manager's name is only typed: never notified. Everyone else is, from line 4 on, for good.
  const notified = i === OPS ? 0 : v.atAll;
  // line 4: on time, late, silent. Lateness shows in the lamp and the promise ring, never in the notified ring.
  if (i === ON_TIME && v.prom1 > 0) {
    promise = v.prom1;
    promiseColor = mix(AMBER, LAMP, v.on1);
    level = v.on1;
  }
  if (i === LATE && v.prom2 > 0) {
    promise = v.prom2;
    color = AMBER;
    level = 0.3 + 0.35 * Math.sin(v.prom2 * Math.PI * 3) ** 2;
    if (v.fail2 > 0) {
      const flick = v.fail2 < 0.6 ? Math.abs(Math.sin(v.fail2 * 30)) : 0;
      color = MISS;
      promiseColor = MISS;
      level = v.fail2 < 0.6 ? 0.3 + 0.6 * flick : 0.85;
    }
    if (v.aside > 0) {
      color = mix(MISS, GREY, v.aside);
      promiseColor = color;
      promise = 1 - v.aside;
      level = lerp(level, 0.45, v.aside);
      trayDx = smooth(v.aside) * 64;
      trayTone = mix(PAPER, GREY, v.aside);
      tray *= 1 - clamp(v.aside * 4);
    }
  }
  if (i === EARLY && v.prom6 > 0) promise = v.prom6;
  // line 6: the guest list is in; the room booking wakes when it arrives
  if (i === GUEST) level = Math.max(level, v.guest);
  if (i === OPS && v.room > 0) level = Math.max(level, v.room);
  if (i === OPS && v.drop > 0) tray = 1;
  return { level, color, notified, promise, promiseColor, tray, trayTone, trayDx };
}

/** a small bell */
function Bell({ x, y, rot, o, s = 1 }: { x: number; y: number; rot: number; o: number; s?: number }) {
  if (o <= 0.002) return null;
  return (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`} opacity={clamp(o)}>
      <circle cx={0} cy={0} r={26} fill={AMBER} opacity={0.12} />
      <path d="M-14,8 Q-14,-14 0,-15 Q14,-14 14,8 L18,12 L-18,12 Z" fill={AMBER} stroke="#ffe2a6" strokeWidth={1} />
      <circle cx={0} cy={15} r={4} fill={AMBER} />
      <rect x={-3} y={-20} width={6} height={6} rx={2} fill={AMBER} />
    </g>
  );
}

/** a token: one deliverable, in the exact words it was given */
function Token({ x, y, text, o, s = 1 }: { x: number; y: number; text: string; o: number; s?: number }) {
  if (o <= 0.002 || s <= 0.01) return null;
  const w = text.length * 13 + 36;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={clamp(o)}>
      <rect x={-w / 2 - 8} y={-26} width={w + 16} height={52} rx={26} fill={LAMP} opacity={0.2} />
      <rect x={-w / 2} y={-19} width={w} height={38} rx={19} fill="#10231f" stroke={LAMP} strokeWidth={2} />
      <text x={0} y={8} fontSize={23} fill={INK} textAnchor="middle" fontFamily={MONO} fontWeight={600}>
        {text}
      </text>
    </g>
  );
}

const tileAt56 = (i: number) => ({ x: G56.x + (i % G56.cols) * G56.step, y: G56.y + Math.floor(i / G56.cols) * G56.step });
const tileAt394 = (i: number) => ({ x: G394.x + Math.floor(i / G394.rows) * G394.step, y: G394.y + (i % G394.rows) * G394.step });

export function Render({ s }: { s: SceneState }) {
  const v = sample(s);
  const Nb = s.get(scene.nib);
  const V0 = s.get(scene.view);
  // the desks sink to the bottom and out when the ruler comes
  const V = { x: V0.x, y: V0.y + smooth(v.sink) * 300, k: V0.k };
  const at = (x: number, y: number): [number, number] => [V.x + (x - 640) * V.k, V.y + (y - ROW_Y) * V.k];
  const looks = DX.map((_, i) => deskLook(i, v));
  const focusSet = [ON_TIME, LATE, SILENT, EARLY];
  const deskIn = (i: number) => clamp(stag(v.desks, i, N, 2.2) * 1.4) * (1 - clamp(v.sink * 1.6));
  const deskO = (i: number) => deskIn(i) * (focusSet.includes(i) ? 1 : lerp(1, 0.32, v.focus));
  const lampAt = (i: number) => at(DX[i] + DESK_LAMP.x * DS, ROW_Y + DESK_LAMP.y * DS);
  const trayAt = (i: number) => at(DX[i] + DESK_TRAY.x * DS, ROW_Y + DESK_TRAY.y * DS);
  const K = V.k * DS;

  // the nib: hopping along the trays, carrying the token, or resting
  let nibX = Nb.x;
  let nibY = Nb.y;
  let nibRot = 0;
  if (v.work > 0 && v.work < 1) {
    nibX = lerp(300, 980, v.work);
    nibY = 222 - Math.abs(Math.sin(v.work * Math.PI * 5)) * 16;
  }
  if (v.hop > 0 && v.hop < 1) {
    const stops: [number, number][] = [[FRONT.x, FRONT.y + 44], ...DX.map((_, i) => trayAt(i)), [FRONT.x, FRONT.y + 44]];
    const u = v.hop * (stops.length - 1);
    const a = Math.min(stops.length - 2, Math.floor(u));
    const f = u - a;
    const ta = stops[a];
    const tb = stops[a + 1];
    nibX = lerp(ta[0], tb[0], smooth(f));
    nibY = lerp(ta[1], tb[1], smooth(f)) - 44 - Math.sin(f * Math.PI) * 30;
    nibRot = 14 * Math.sin(Math.min(1, v.hop * 1.2) * Math.PI);
  }
  const tokenFrom = [DX[GUEST] + 54, TOKEN_Y];
  const tokenTo = [OPS_CARD.x, HOVER_Y];
  const ccE = smooth(v.carry);
  const tokenPos: [number, number] = [lerp(tokenFrom[0], tokenTo[0], ccE), lerp(tokenFrom[1], tokenTo[1], ccE) - Math.sin(ccE * Math.PI) * 26];
  if (v.carry > 0 && v.carry < 1) {
    nibX = tokenPos[0] + 92;
    nibY = tokenPos[1] + 4;
    nibRot = 70;
  }
  const opsTray = trayAt(OPS);

  return (
    <g>
      <Clock id={ID} cx={640} cy={318} r={262} hours={v.hours} o={v.clockO} sheen={v.sheen} numerals={0} hand={0.55} />

      {/* the two jobs */}
      {v.rails > 0.001 &&
        [0, 1].map((k) => {
          const y = k === 0 ? 352 : 440;
          const o = k === 0 ? 1 : v.rail2;
          const c = k === 0 ? AMBER : LAMP;
          return (
            <g key={k} opacity={o * clamp(v.rails * 2)}>
              <line x1={150} y1={y} x2={lerp(150, 1130, v.rails)} y2={y} stroke={c} strokeOpacity={0.55} strokeWidth={3} strokeLinecap="round" />
              <circle cx={130} cy={y} r={9} fill={c} />
              <circle cx={130} cy={y} r={18} fill={c} opacity={0.18} />
            </g>
          );
        })}

      {/* ── the routine work: the agent's own slips */}
      {v.slips > 0.001 &&
        SLIPS.map((x, i) => {
          const p = stag(v.slips, i, SLIPS.length, 2);
          const out = smooth(v.slipsOut);
          const done = clamp((v.work * (SLIPS.length + 0.5) - i - 0.2) / 0.6);
          const tx = lerp(-120, x, smooth(p));
          const ox = lerp(tx, BOOK.x, out);
          const oy = lerp(SLIP_Y, BOOK.y, out);
          return (
            <g key={i}>
              <Slip x={ox} y={oy} w={112} h={78} rot={(i - 2) * 2 * (1 - out)} scale={1 - out * 0.7} o={clamp(p * 2) * (1 - out)} glow={done * 0.5} lines={3} />
              <Tick x={ox + 12} y={oy + 2} s={36} p={done * (1 - out)} color={AMBER} w={6} />
              <T x={ox} y={oy - 50} size={34} color={AMBER} o={v.ask * (1 - out)} weight={700}>
                ?
              </T>
            </g>
          );
        })}
      <T x={60} y={92} size={36} anchor="start" color={AMBER} o={v.routine} weight={700}>
        The routine work
      </T>
      <T x={60} y={126} size={22} anchor="start" color={CREAM} o={v.paperA * 0.85} weight={500}>
        paper: assistance track
      </T>

      {/* ── the handbook, 127 rules */}
      <Handbook
        id={`${ID}-book`}
        x={BOOK.x}
        y={lerp(BOOK.y + 60, BOOK.y, smooth(v.book))}
        w={BOOK.w}
        h={BOOK.h}
        d={BOOK.d}
        scale={lerp(0.3, 1, smooth(v.book))}
        o={clamp(v.book * 2)}
        edges={127}
        edgeGlow={v.edges}
      />
      {v.page > 0.001 && (
        <g
          transform={`translate(${lerp(BOOK.x + BOOK.w / 2 + 30, PAGE_TO.x, smooth(v.page))},${lerp(BOOK.y, PAGE_TO.y, smooth(v.page))}) rotate(${lerp(0, 7, smooth(v.page))})`}
          opacity={clamp(v.page * 2.5) * clamp(v.book * 2)}
        >
          <rect x={-86} y={-112} width={172} height={224} rx={12} fill={AMBER} opacity={0.16} />
          <rect x={-72} y={-98} width={144} height={196} rx={3} fill={PAPER} />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <rect key={i} x={-54} y={-72 + i * 24} width={i === 3 ? 108 : 86 - (i % 3) * 14} height={7} rx={2} fill={i === 3 ? AMBER : '#2a241b'} opacity={i === 3 ? 0.95 : 0.28} />
          ))}
        </g>
      )}
      <T x={1050} y={318} size={120} color={AMBER} o={v.n127} weight={700}>
        127
      </T>
      <T x={1050} y={378} size={34} color={CREAM} o={v.n127} weight={600}>
        rules
      </T>

      {/* ── the desks: seven offices along a wall, never wired together */}
      {v.desks > 0.001 &&
        DX.map((x, i) => {
          const L = looks[i];
          const o = deskO(i);
          if (o <= 0.002) return null;
          const rise = smooth(stag(v.desks, i, N, 2.2));
          const [px, py] = at(x, ROW_Y);
          const hi = bump(stag(v.titleHi, i, N, 1.6), 0, 1);
          const sweepX = lerp(DX[0] - 120, DX[N - 1] + 120, v.sweep);
          const sweepHit = v.sweep > 0 && v.sweep < 1 ? Math.max(0, 1 - Math.abs(sweepX - (x + DESK_TRAY.x * DS)) / 90) : 0;
          const hopHit = v.hop > 0 && v.hop < 1 ? Math.max(0, 1 - Math.abs(v.hop * (N + 1) - (i + 1)) * 1.6) : 0;
          return (
            <Desk
              key={i}
              id={`${ID}-desk${i}`}
              x={px}
              y={py + (1 - rise) * 30}
              s={K}
              o={o}
              title={DESK_TITLES[i]}
              titleO={focusSet.includes(i) ? 1 : 1 - v.focus}
              titleColor={mix(CREAM, AMBER, hi)}
              level={L.level}
              lampColor={L.color}
              tray={L.tray}
              trayLift={sweepHit * 5 * Math.abs(Math.sin(v.sweep * 40))}
              trayTone={L.trayTone}
              glow={Math.max(sweepHit * 0.8, hopHit)}
            />
          );
        })}
      {/* the piece the Accountant set aside; the notified ring (full strength, kept on every desk); the promise ring */}
      {DX.map((_, i) => {
        const L = looks[i];
        const o = deskO(i);
        const oIn = deskIn(i);
        if (oIn <= 0.002) return null;
        const [lx, ly] = lampAt(i);
        const r = 21 * 1.08 * K;
        return (
          <g key={i}>
            {L.trayDx > 0.5 && (
              <Slip x={trayAt(i)[0] + (L.trayDx / 64) * 26 * K} y={trayAt(i)[1] + (L.trayDx / 64) * 100 * K} w={34 * K} h={22 * K} rot={(L.trayDx / 64) * 24} tone={L.trayTone} lines={2} o={o} />
            )}
            {L.notified > 0.01 && (
              <path d={arcPath(lx, ly, r, 0, 360 * Math.min(L.notified, 0.997))} fill="none" stroke={LAMP} strokeWidth={3 * K} strokeLinecap="round" opacity={0.95 * oIn} />
            )}
            {L.promise > 0.01 && (
              <g opacity={o}>
                <circle cx={lx} cy={ly} r={r + 8 * K} fill="none" stroke={L.promiseColor} strokeOpacity={0.2} strokeWidth={3 * K} />
                <path d={arcPath(lx, ly, r + 8 * K, 0, 360 * Math.min(L.promise, 0.997))} fill="none" stroke={L.promiseColor} strokeWidth={3 * K} strokeLinecap="round" />
              </g>
            )}
          </g>
        );
      })}

      {/* ── the project: one slip that splits into seven pieces, one for each desk */}
      {v.proj > 0.001 &&
        (() => {
          const split = clamp(v.pieces * 6);
          return (
            <g>
              <Slip x={PROJ.x} y={lerp(40, PROJ.y, smooth(v.proj))} w={230} h={100} o={clamp(v.proj * 2) * (1 - split)} label="project" labelO={v.project} lines={3} labelSize={34} />
              {DX.map((x, i) => {
                const p = stag(v.pieces, i, N, 1.6);
                if (p <= 0.001 || p >= 0.999 || split <= 0.001) return null;
                const e = smooth(p);
                const [tx, ty] = trayAt(i);
                const sx = PROJ.x + (i - 3) * 26;
                return <Slip key={i} x={lerp(sx, tx, e)} y={lerp(PROJ.y, ty - 8, e) - Math.sin(e * Math.PI) * 50} w={lerp(60, 34, e)} h={lerp(40, 22, e)} rot={(i - 3) * 5 * (1 - e)} lines={2} o={1} />;
              })}
            </g>
          );
        })()}
      <T x={60} y={92} size={36} anchor="start" color={LAMP} o={v.project} weight={700}>
        The project
      </T>
      <T x={60} y={126} size={22} anchor="start" color={CREAM} o={v.paperC * 0.85} weight={500}>
        paper: coordination track
      </T>
      {/* the nib's glow passing through the pieces */}
      {v.sweep > 0.001 && v.sweep < 0.999 && (
        <rect x={lerp(DX[0] - 120, DX[N - 1] + 120, v.sweep) - 50} y={ROW_Y - 90} width={100} height={110} rx={40} fill={AMBER} opacity={0.12 * bump(v.sweep, 0, 1)} />
      )}

      {/* ── tagging: the typed name sits over the Operations Manager's tray, grey; it bounces off the dark lamp */}
      {v.tag > 0.002 &&
        (() => {
          const [lx, ly] = lampAt(OPS);
          const cx = DX[OPS];
          const w = 236;
          const b = v.bounce > 0 && v.bounce < 1 ? v.bounce : 0;
          // down onto the lamp, a knock, back up
          const dy = b < 0.35 ? smooth(b / 0.35) * 26 : (1 - smooth((b - 0.35) / 0.65)) * 26 - Math.sin(((b - 0.35) / 0.65) * Math.PI) * 10;
          const y = TAG_Y + dy;
          const o = v.tag * deskO(OPS);
          return (
            <g opacity={clamp(o)}>
              <line x1={cx} y1={y + 16} x2={opsTray[0]} y2={opsTray[1] - 14} stroke={TAG_GREY} strokeOpacity={0.45} strokeWidth={1.5} strokeDasharray="3 4" />
              <rect x={cx - w / 2} y={y - 18} width={w} height={34} rx={17} fill="#1d1b17" stroke={TAG_GREY} strokeWidth={1.5} />
              <text x={cx} y={y + 6} fontSize={20} fill={TAG_GREY} textAnchor="middle" fontFamily={FONT} fontWeight={650}>
                @Operations Manager
              </text>
              {b > 0.3 && b < 0.6 && <path d={`M${lx - 14},${ly - 30} l-8,-8 M${lx},${ly - 34} v-11 M${lx + 14},${ly - 30} l8,-8`} stroke={TAG_GREY} strokeWidth={2} strokeLinecap="round" opacity={bump(b, 0.3, 0.6)} />}
            </g>
          );
        })()}

      {/* the legend: what the marks mean */}
      {v.legendAt > 0.002 && (
        <g opacity={v.legendAt}>
          <circle cx={76} cy={84} r={17} fill="#2a251d" stroke="#6b604c" strokeWidth={1.5} />
          <circle cx={76} cy={84} r={21} fill="none" stroke={LAMP} strokeWidth={3} />
          <T x={106} y={93} size={28} anchor="start" color={CREAM} weight={650}>
            = notified
          </T>
          {/* one line of text: the grey @, then what it means */}
          <text y={139} fontSize={28} fill={CREAM} fontFamily={FONT} fontWeight={650}>
            <tspan x={62} fontSize={30} fill={TAG_GREY} fontWeight={700}>
              @
            </tspan>
            <tspan x={106}>= name typed, not notified</tspan>
          </text>
        </g>
      )}
      {v.legendProm > 0.002 && (
        <g opacity={v.legendProm}>
          <circle cx={76} cy={176} r={13} fill="#2a251d" stroke="#6b604c" strokeWidth={1.5} />
          <circle cx={76} cy={176} r={16} fill="none" stroke={LAMP} strokeWidth={2.5} />
          <circle cx={76} cy={176} r={22} fill="none" stroke={AMBER} strokeOpacity={0.25} strokeWidth={3} />
          <path d={arcPath(76, 176, 22, 0, 250)} fill="none" stroke={AMBER} strokeWidth={3} strokeLinecap="round" />
          <T x={106} y={185} size={28} anchor="start" color={CREAM} weight={650}>
            = promised time
          </T>
        </g>
      )}

      {/* on time, late, silent, set aside */}
      <T x={lampAt(ON_TIME)[0]} y={lampAt(ON_TIME)[1] - 58} size={30} color={LAMP} o={v.lab1} weight={700}>
        on time
      </T>
      <T x={lampAt(LATE)[0]} y={lampAt(LATE)[1] - 58} size={30} color={MISS} o={v.lab2} weight={700}>
        late
      </T>
      <T x={lampAt(SILENT)[0]} y={lampAt(SILENT)[1] - 58} size={30} color={CREAM} o={v.labSilent} weight={700}>
        silent
      </T>
      <T x={lampAt(LATE)[0] + 12} y={lampAt(LATE)[1] - 58} size={30} color="#b3aa98" o={v.labAside} weight={700}>
        set aside
      </T>

      {/* too early */}
      {v.bell > 0.001 &&
        (() => {
          const tgt = lampAt(EARLY);
          const tr = smooth(Math.min(1, v.bell));
          const x = lerp(FRONT.x, tgt[0] + 34, tr);
          const y = lerp(FRONT.y - 30, tgt[1] - 30, tr);
          const ringing = v.bell > 1 ? Math.sin((v.bell - 1) * 30) * 22 * (2 - v.bell) : 0;
          return <Bell x={x} y={y} rot={ringing} o={v.bell < 1.8 ? 1 : clamp((2 - v.bell) * 5)} />;
        })()}
      {v.notyet > 0.001 &&
        (() => {
          const [lx, ly] = lampAt(EARLY);
          return (
            <g transform={`translate(${lx - 40},${ly - 96}) scale(${v.notyet})`} opacity={clamp(v.notyet)}>
              <path d="M-72,-28 H72 Q84,-28 84,-16 V16 Q84,28 72,28 H52 L60,50 L30,28 H-72 Q-84,28 -84,16 V-16 Q-84,-28 -72,-28 Z" fill={PAPER} />
              <text x={0} y={10} fontSize={28} fill="#2a241b" textAnchor="middle" fontFamily={FONT} fontWeight={700}>
                not yet
              </text>
            </g>
          );
        })()}

      {/* the room booking: one empty slot, waiting for the guest list */}
      {v.booking > 0.002 && (
        <g opacity={v.booking} transform={`translate(0,${(1 - smooth(v.booking)) * 10})`}>
          <rect x={OPS_CARD.x - OPS_CARD.w / 2} y={OPS_CARD.y} width={OPS_CARD.w} height={OPS_CARD.h} rx={10} fill="#16130f" stroke={mix(CREAM, LAMP, v.room)} strokeOpacity={0.55 + 0.4 * v.room} strokeWidth={1.6} />
          <text x={OPS_CARD.x} y={OPS_CARD.y + 26} fontSize={20} fill={CREAM} textAnchor="middle" fontFamily={FONT} fontWeight={650}>
            room booking
          </text>
          <rect x={SLOT.x - SLOT.w / 2} y={SLOT.y - SLOT.h / 2} width={SLOT.w} height={SLOT.h} rx={SLOT.h / 2} fill="#0c0b09" stroke={CREAM} strokeOpacity={0.4 * (1 - v.drop)} strokeWidth={1.5} strokeDasharray="5 5" />
        </g>
      )}
      {/* the guest list on the Sales Manager's desk; the CEO's brief beside the card */}
      {v.guestSlip > 0.002 && (
        <Slip
          x={at(GUEST_SLIP.x, GUEST_SLIP.y)[0]}
          y={at(GUEST_SLIP.x, GUEST_SLIP.y)[1] - (1 - smooth(v.guestSlip)) * 30}
          w={112}
          h={40}
          rot={-4}
          o={clamp(v.guestSlip * 2) * deskIn(GUEST)}
          label="guest list"
          labelSize={20}
          lines={0}
        />
      )}
      {v.brief > 0.002 && (
        <g opacity={clamp(v.brief)} transform={`translate(${BRIEF.x},${BRIEF.y}) scale(${lerp(0.7, 1, clamp(v.brief))}) rotate(3)`}>
          <Slip x={0} y={0} w={176} h={78} lines={0} />
          <text x={-4} y={-6} fontSize={21} fill="#2a241b" textAnchor="middle" fontFamily={FONT} fontWeight={700}>
            {"CEO's brief:"}
          </text>
          <text x={-4} y={22} fontSize={21} fill="#2a241b" textAnchor="middle" fontFamily={FONT} fontWeight={650}>
            exact words
          </text>
        </g>
      )}
      {/* a result, carried by hand, word for word */}
      {v.token > 0.001 && (
        <Token
          x={lerp(tokenPos[0], SLOT.x, smooth(v.drop))}
          y={lerp(tokenPos[1], SLOT.y, smooth(v.drop))}
          text="6 guests"
          o={clamp(v.token)}
        />
      )}

      {/* no tracker; the history */}
      {v.board > 0.001 && (
        <g opacity={v.board}>
          <rect x={96} y={58} width={440} height={150} rx={14} fill="#050403" stroke={CREAM} strokeOpacity={0.3} strokeWidth={1.5} />
          <rect x={120} y={80} width={150} height={9} rx={4} fill={CREAM} opacity={0.06} />
          <T x={316} y={148} size={27} color={CREAM} o={0.75 + 0.25 * v.hidden} weight={700}>
            tracker hidden from the agent
          </T>
        </g>
      )}
      {v.hist > 0.001 && (
        <g opacity={v.hist}>
          <defs>
            <clipPath id={`${ID}-hist`}>
              <rect x={610} y={58} width={580} height={150} rx={14} />
            </clipPath>
          </defs>
          <rect x={610} y={58} width={580} height={150} rx={14} fill="#0d0b08" stroke={CREAM} strokeOpacity={0.3} strokeWidth={1.5} />
          <g clipPath={`url(#${ID}-hist)`}>
            {Array.from({ length: 12 }, (_, i) => {
              const w = 130 + ((i * 53) % 90);
              const row = i % 2;
              const x = 1200 + i * 120 - v.scroll * 1320;
              const who = i % 3 === 1 ? AMBER : LAMP;
              const y = 104 + row * 52;
              return (
                <g key={i}>
                  <rect x={x} y={y} width={w} height={42} rx={14} fill={who === AMBER ? '#3a2a12' : '#16302c'} stroke={who} strokeOpacity={0.6} />
                  <rect x={x + 14} y={y + 11} width={w * 0.6} height={7} rx={3} fill={CREAM} opacity={0.5} />
                  <rect x={x + 14} y={y + 25} width={w * 0.35} height={7} rx={3} fill={CREAM} opacity={0.3} />
                </g>
              );
            })}
          </g>
          <rect x={612} y={60} width={576} height={34} rx={12} fill="#0d0b08" />
          <T x={634} y={88} size={26} anchor="start" color={CREAM} weight={650}>
            Slack history
          </T>
        </g>
      )}
      {v.read > 0.001 && <path d={`M${nibX},${nibY - 30} L${nibX + 150},210 L${nibX + 420},210 Z`} fill={AMBER} opacity={0.08 * v.read} />}

      {/* ── the clock as a time ruler: 9:00 to 18:00, a wall at six; a sketch of one project's chain above it */}
      {v.ruler > 0.001 &&
        v.out8 < 0.999 &&
        (() => {
          const rO = (1 - v.out8) * lerp(1, 0.3, v.dimR);
          const sO = (1 - v.out8) * (1 - v.dimR); // the sketch leaves when the tiles come
          const x1 = lerp(RX0, RX1, v.ruler);
          // the chain: bar starts in hours, and each start's bell
          const seg = (t: number, a: number, b: number) => smooth(clamp((t - a) / (b - a)));
          const c = v.close;
          const L = v.late;
          const aS = lerp(A_SLOW, A_FAST, seg(c, 0, 0.2)) + LATE_H * seg(L, 0, 0.28);
          const gB = lerp(GAP0, 0, seg(c, 0.3, 0.55)) + LATE_H * seg(L, 0.33, 0.6);
          const gC = lerp(GAP0, 0, seg(c, 0.62, 0.87)) + LATE_H * seg(L, 0.66, 0.95);
          const starts = [aS, aS + BAR_L[0] + gB, aS + BAR_L[0] + gB + BAR_L[1] + gC];
          const bells = [
            Math.max(bump(c, 0, 0.26), bump(L, 0.02, 0.32)),
            Math.max(bump(c, 0.28, 0.58), bump(L, 0.33, 0.63)),
            Math.max(bump(c, 0.6, 0.9), bump(L, 0.66, 0.96)),
          ];
          const endC = starts[2] + BAR_L[2];
          const over = clamp((endC - 18) / 0.25);
          return (
            <g>
              {/* the ruler */}
              <g opacity={rO}>
                <line x1={RX0} y1={RULER_Y} x2={x1} y2={RULER_Y} stroke={CREAM} strokeOpacity={0.75} strokeWidth={3} strokeLinecap="round" />
                {Array.from({ length: 10 }, (_, k) => {
                  const x = hx(9 + k);
                  if (x > x1 + 0.5) return null;
                  return <line key={k} x1={x} y1={RULER_Y - (k % 3 === 0 ? 12 : 7)} x2={x} y2={RULER_Y + (k % 3 === 0 ? 12 : 7)} stroke={CREAM} strokeOpacity={k % 3 === 0 ? 0.8 : 0.45} strokeWidth={2} />;
                })}
                <T x={RX0} y={RULER_Y + 40} size={26} color={CREAM} o={clamp(v.ruler * 3) * (1 - v.dimR)} font={MONO} weight={600}>
                  9:00
                </T>
              </g>
              {/* the wall at six */}
              {v.wall > 0.001 && (
                <g opacity={rO}>
                  <rect x={RX1 - 14} y={lerp(RULER_Y, 112, smooth(v.wall))} width={28} height={RULER_Y - lerp(RULER_Y, 112, smooth(v.wall)) + 6} rx={6} fill={MISS} opacity={0.14} />
                  <rect x={RX1 - 4} y={lerp(RULER_Y, 112, smooth(v.wall))} width={8} height={RULER_Y - lerp(RULER_Y, 112, smooth(v.wall)) + 6} rx={3} fill={MISS} />
                  <T x={RX1} y={RULER_Y + 40} size={26} color={MISS} o={v.wall * (1 - v.dimR)} font={MONO} weight={650}>
                    18:00
                  </T>
                </g>
              )}
              {/* 16:29: where the closed-up chain ends */}
              {v.mark > 0.001 && (
                <g opacity={v.mark * rO}>
                  <line x1={hx(T1629)} y1={BAR_Y[2] + BAR_H / 2 + 4} x2={hx(T1629)} y2={RULER_Y} stroke={AMBER} strokeWidth={2} strokeDasharray="4 4" opacity={0.8 * (1 - v.late)} />
                  <circle cx={hx(T1629)} cy={RULER_Y} r={16} fill={AMBER} opacity={0.22} />
                  <circle cx={hx(T1629)} cy={RULER_Y} r={7} fill={AMBER} />
                  <T x={hx(T1629)} y={RULER_Y + 40} size={26} color={AMBER} o={1 - v.dimR} font={MONO} weight={650}>
                    16:29
                  </T>
                  <T x={hx(T1629) - 20} y={RULER_Y + 70} size={22} color={AMBER} o={1 - v.dimR} weight={650}>
                    ≈ half past four
                  </T>
                </g>
              )}
              {/* the chain */}
              {v.chain > 0.001 && (
                <g opacity={sO}>
                  {starts.map((st, k) => {
                    const p = stag(v.chain, k, 3, 1.5);
                    if (p <= 0.001) return null;
                    const x = hx(st);
                    const w = (BAR_L[k] / 9) * (RX1 - RX0) * smooth(p);
                    const fill = k === 2 ? mix(LAMP, MISS, over) : LAMP;
                    const y = BAR_Y[k];
                    const next = k < 2 ? hx(starts[k + 1]) : 0;
                    return (
                      <g key={k} opacity={clamp(p * 2)}>
                        <rect x={x} y={y - BAR_H / 2} width={w} height={BAR_H} rx={6} fill={fill} opacity={0.9} />
                        <rect x={x + 3} y={y - BAR_H / 2 + 3} width={Math.max(0, w - 6)} height={6} rx={3} fill="#fff" opacity={0.18} />
                        {k < 2 && p >= 0.999 && (
                          <path d={`M${x + w - 3},${y + BAR_H / 2} V${BAR_Y[k + 1]} H${next}`} fill="none" stroke={CREAM} strokeOpacity={0.6} strokeWidth={2} strokeDasharray={next - (x + w) > 4 ? '4 4' : undefined} />
                        )}
                        <Bell x={x} y={y - BAR_H / 2 - 16} rot={Math.sin(bells[k] * 22) * 24} o={bells[k] * 1.6} s={0.62} />
                      </g>
                    );
                  })}
                  <T x={RX0} y={100} size={22} anchor="start" color={CREAM} o={clamp(v.chain * 2) * 0.9} weight={550}>
                    a sketch: three pieces of one project
                  </T>
                  <T x={RX1 - 24} y={134} size={22} anchor="end" color={MISS} o={v.lateLab} weight={650}>
                    a late start pushes the next piece
                  </T>
                </g>
              )}
            </g>
          );
        })()}
      {/* 37 of 56 */}
      {v.grid56 > 0.001 &&
        v.out8 < 0.999 &&
        Array.from({ length: 56 }, (_, i) => {
          const { x, y } = tileAt56(i);
          const p = stag(v.grid56, i, 56, 8);
          if (p <= 0.001) return null;
          const miss = i < 37;
          const c = miss ? MISS : LAMP;
          return (
            <g key={i} opacity={clamp(p * 2) * (1 - v.out8)}>
              <rect x={x} y={y + (1 - smooth(p)) * 10} width={G56.tile} height={G56.tile} rx={5} fill={c} opacity={0.9} />
              <rect x={x + 3} y={y + 3 + (1 - smooth(p)) * 10} width={G56.tile - 6} height={6} rx={3} fill="#fff" opacity={0.18} />
            </g>
          );
        })}
      <T x={G56.x + (G56.cols * G56.step - 6) / 2} y={G56.y - 22} size={40} color={MISS} o={v.n37 * (1 - v.out8)} weight={700}>
        37 of 56 <tspan fontSize={26} fill={CREAM} fontWeight={650}>miss 18:00</tspan>
      </T>
      <T x={G56.x + (G56.cols * G56.step - 6) / 2} y={G56.y + 7 * G56.step + 24} size={22} color={CREAM} o={v.grid56 > 0 ? clamp(v.grid56 * 3) * 0.9 * (1 - v.out8) : 0} weight={550}>
        one tile = one project
      </T>
      {/* the ladder: the paper's timing appendix */}
      {[
        { x: RX0, y: 410, o: v.rung1, head: 'no delay:', rest: ' all 56 done by 16:29 (half past four)', c: AMBER },
        { x: RX0, y: 448, o: v.rung2, head: '30 min late:', rest: ' all 56 done by 17:38', c: CREAM },
        { x: 660, y: 410, o: v.rung3, head: '45 min late:', rest: ' 37 of 56 miss 18:00', c: MISS },
        { x: 660, y: 448, o: v.rung4, head: '60 min late:', rest: ' every project misses', c: CREAM },
      ].map((r, k) => (
        <T key={k} x={r.x} y={r.y} size={22} anchor="start" color={r.c} o={r.o * (1 - v.out8)} weight={700}>
          {r.head}
          <tspan fill={CREAM} fontWeight={500}>
            {r.rest}
          </tspan>
        </T>
      ))}

      {/* 394 runs that passed exactly one track */}
      {v.strip > 0.001 &&
        Array.from({ length: RUNS }, (_, i) => {
          const { x, y } = tileAt394(i);
          const p = stag(v.strip, Math.floor(i / G394.rows), G394_COLS, 6);
          if (p <= 0.001) return null;
          const col = Math.floor(i / G394.rows);
          const isProj = i < ONLY_PROJECT;
          const tP = isProj ? stag(v.teal, col, Math.ceil(ONLY_PROJECT / G394.rows), 4) : 0;
          const aP = !isProj ? stag(v.amber, col - Math.floor(ONLY_PROJECT / G394.rows), G394_COLS - Math.floor(ONLY_PROJECT / G394.rows), 4) : 0;
          const c = isProj ? mix('#3a352c', LAMP, tP) : mix('#3a352c', AMBER, aP);
          return <rect key={i} x={x} y={y} width={G394.tile} height={G394.tile} rx={3} fill={c} opacity={clamp(p * 2)} />;
        })}
      <T x={640} y={94} size={26} color={CREAM} o={v.cap394} weight={600}>
        one tile = one run
      </T>
      <T x={640} y={138} size={34} color={CREAM} o={v.n394} weight={700}>
        394 of 1,008 runs passed exactly one track
      </T>
      <T x={G394.x + (ONLY_PROJECT / G394.rows) * G394.step - 10} y={G394.y - 18} size={44} anchor="end" color={LAMP} o={v.n4in5} weight={700}>
        nearly 4 in 5
      </T>
      <T x={G394.x} y={G394.y + G394.rows * G394.step + 36} size={26} anchor="start" color={LAMP} o={v.labProj} weight={700}>
        passed the project,
        <tspan x={G394.x} dy={30}>
          failed the routine work
        </tspan>
      </T>
      <T x={G394.x + G394_COLS * G394.step - 4} y={G394.y + G394.rows * G394.step + 36} size={26} anchor="end" color={AMBER} o={v.labRoutine} weight={700}>
        passed the routine work,
        <tspan x={G394.x + G394_COLS * G394.step - 4} dy={30}>
          failed the project
        </tspan>
      </T>

      {/* the agent */}
      <Nib id={`${ID}-nib`} x={nibX} y={nibY} s={30} o={v.nibO} rot={nibRot} glow={0.8 + 0.2 * Math.sin(v.breathe) + 0.8 * bump(v.sweep, 0, 1)} />
    </g>
  );
}

export const vizScene = () => scene;
