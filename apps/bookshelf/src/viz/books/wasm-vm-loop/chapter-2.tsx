// The wasm-vm Proof Loop, chapter 2: the task card rides a rail of four gates that grow heavier left to right; a
// warning at clippy snaps it back to the start; the worker's free runs pop and evaporate; the final run, under
// recording, turns the rail into tape, which freezes into four digests in the evidence folder beside the claim page.
import { Camera, CAMERA_HOME, Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import recording from './chapter-2.voice.json';
import {
  BAD, CLAIM, CRITIC, Check, ClaimBubble, CodeLines, Cross, DIM, Defs, ExampleTag, FONT, GOOD, Glow, HALO, INK, MONO,
  Pill, Stamp, TEAL, TEAL_HI, Tape, TaskCard, Token, Txt, WORKER, bump, clamp, hash01, lerp, mix, smooth, stag, typed,
} from './cast';

const voice = voiceTrack(recording);
const ID = 'wasm-vm-loop-2';

// ---------------------------------------------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------------------------------------------
const RAIL_LOW = 372;
const RAIL_HIGH = 262;
const RAIL_X0 = 110;
const RAIL_X1 = 1170;
const GATES = [
  { x: 380, w: 24, h: 190, name: 'fmt' },
  { x: 600, w: 44, h: 228, name: 'clippy' },
  { x: 820, w: 70, h: 266, name: 'tests' },
  { x: 1060, w: 104, h: 304, name: 'browser build' },
];
const CARD_W = 220;
const CARD_H = 130;
const START = 200;
const FRONT_OF_CLIPPY = GATES[1].x - GATES[1].w / 2 - CARD_W / 2 - 6;
const RUN_END = 1080;

// the scribble space
const SPACE = { x0: 120, y0: 328, x1: 830, y1: 512 };
const SPACE_CARD = { x: 300, y: 412, k: 0.8 };
const SLOTS = [
  { x: 520, y: 374 },
  { x: 720, y: 430 },
  { x: 520, y: 486 },
  { x: 720, y: 374 },
  { x: 520, y: 430 },
  { x: 720, y: 486 },
];
const W_SPACE = { x: 172, y: 412 };
const TOP_CARD = { x: 262, y: 100, k: 0.86 };
const BIG_CARD = { x: 660, y: 290, k: 2.1 };
const W_TOP = { x: 92, y: 100 };

// the tape
const TAPE = { x: 110, w: 1000, h: 80, cell: 38 };
const TAPE_DOWN = 100;

// diff hunks
const HUNKS = [370, 580, 790, 1000];
const HUNK_Y = 262;
const HUNK_W = 180;
const HUNK_H = 106;
const DARK_HUNK = 2;

// documents
const PAGE = { x0: 90, y0: 190, x1: 590, y1: 480 };
const FOLDER = { x0: 640, y0: 190, x1: 1170, y1: 480 };
const ROWS = [
  'trace fnv64=2055fdb40425bcb7',
  'trace retired=4125455605 (finished)',
  'state sha256=5818d71379d6…932610c',
  'outcome=Exited(0)',
];
const PAGE_LINES = ['commit', 'exact commands', 'evidence paths', 'what the recording shows'];

// the worker's free runs: what pops in the scribble space (an example, not taken from a log)
const SNIPPETS = [
  '$ cargo run',
  'println!("{x}")',
  'scratch.rs',
  '$ ./probe',
  'dbg!(regs)',
  '$ cargo run -q',
  'eprintln!("hi")',
  'scratch2.rs',
  '$ hexdump a.bin',
  'dbg!(addr)',
  '$ ./probe -v',
  'println!("{pc}")',
  'try.rs',
  '$ cargo run',
  'dbg!(len)',
  '$ ./scratch',
  'eprintln!("{v}")',
  'scratch3.rs',
  '$ cargo run',
  'dbg!(sp)',
];

// ---------------------------------------------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------------------------------------------
function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const life = tl.channel('life', 0);
  tl.tween(life, voice.duration, { at: 0, dur: voice.duration, ease: ease.linear });
  const ch = (name: string, v = 0) => tl.channel(name, v);
  const fin = (c: ChannelRef<number>, at: number, dur = 0.5, e = ease.enter) => tl.tween(c, 1, { at, dur, ease: e });
  const fout = (c: ChannelRef<number>, at: number, dur = 0.5) => tl.tween(c, 0, { at, dur, ease: ease.move });

  // line 0: one task, a rail of gates
  const card = ch('card');
  const owns = ch('owns');
  const settle = ch('settle');
  tl.tween(settle, 1, { at: voice.on(0, 'clear a rail') - 0.5, dur: 1.2, ease: ease.move });
  const rail = ch('rail');
  const railUp = ch('railUp');
  const cost = ch('cost');
  const gate = ch('gate'); // 0..1 the four gates rising
  const named = ch('named'); // 0..4 gates named
  const clippyNote = ch('clippyNote');
  fin(card, 0, 0.45, ease.pop);
  tl.tween(rail, 1, { at: voice.on(0, 'clear a rail') - 0.2, dur: 1.2, ease: ease.draw });
  fin(owns, voice.on(0, 'owns') - 0.1, 0.5);
  tl.tween(gate, 1, { at: voice.on(0, 'rail of gates'), dur: 1.4, ease: ease.linear });
  fin(cost, voice.on(0, 'ordered by cost') - 0.05, 0.6);
  tl.tween(named, 1, { at: voice.on(0, 'formatting') - 0.1, dur: 0.4, ease: ease.enter });
  tl.tween(named, 2, { at: voice.on(0, 'strictest') - 0.1, dur: 0.4, ease: ease.enter });
  fin(clippyNote, voice.on(0, 'linter') - 0.05, 0.5);
  tl.tween(named, 3, { at: voice.on(0, 'then tests') + 0.3, dur: 0.4, ease: ease.enter });
  tl.tween(named, 4, { at: voice.on(0, 'browser') - 0.1, dur: 0.4, ease: ease.enter });

  // line 1: any failure, straight back
  const cardX = tl.channel('cardX', START);
  const fail = ch('fail');
  const warnTri = ch('warnTri');
  const warnLbl = ch('warnLbl');
  const later = ch('later');
  const laterX = ch('laterX');
  const topLbl = ch('topLbl');
  const topGlow = ch('topGlow');
  tl.tween(cardX, FRONT_OF_CLIPPY, { at: voice.at(1) - 0.3, dur: 0.95, ease: ease.move });
  tl.tween(fail, 1, { at: voice.on(1, 'failure') + 0.1, dur: 0.15, ease: ease.linear });
  tl.tween(fail, 0, { at: voice.on(1, 'failure') + 0.9, dur: 0.6, ease: ease.linear });
  tl.tween(cardX, START, { at: voice.on(1, 'straight back'), dur: 0.55, ease: ease.move });
  tl.tween(cardX, FRONT_OF_CLIPPY, { at: voice.on(1, 'A warning') - 0.6, dur: 0.75, ease: ease.move });
  tl.tween(fail, 1, { at: voice.on(1, 'A warning') + 0.1, dur: 0.15, ease: ease.linear });
  fin(warnTri, voice.on(1, 'A warning') + 0.1, 0.4, ease.pop);
  fin(warnLbl, voice.on(1, 'warning') , 0.45);
  fin(later, voice.on(1, 'note for later') - 0.1, 0.4, ease.pop);
  tl.tween(laterX, 1, { at: voice.on(1, 'later') + 0.1, dur: 0.35, ease: ease.pop });
  fout(later, voice.on(1, 'trip') - 0.2, 0.4);
  tl.tween(fail, 0, { at: voice.on(1, 'trip'), dur: 0.5, ease: ease.linear });
  tl.tween(cardX, START, { at: voice.on(1, 'trip'), dur: 0.55, ease: ease.move });
  fin(topLbl, voice.on(1, 'back to the top') - 0.05, 0.45);
  tl.tween(topGlow, 1, { at: voice.on(1, 'top') - 0.05, dur: 0.3, ease: ease.enter });
  tl.tween(topGlow, 0, { at: voice.end(1) + 0.2, dur: 0.6, ease: ease.move });
  fout(warnTri, voice.end(1) + 0.2, 0.5);
  fout(warnLbl, voice.end(1) + 0.2, 0.5);
  fout(topLbl, voice.end(1) + 0.2, 0.5);
  fout(clippyNote, voice.on(1, 'A warning'), 0.3);
  fout(cost, voice.on(1, 'A warning'), 0.3);

  // line 2: the inner loop
  const hop = ch('hop');
  const space = ch('space');
  const snip = ch('snip'); // seconds of snippet time
  const loopLbl = ch('loopLbl');
  const tint = ch('tint');
  tl.tween(railUp, 1, { at: voice.at(2) - 0.4, dur: 0.9, ease: ease.move });
  tl.tween(hop, 1, { at: voice.at(2), dur: 0.8, ease: ease.move });
  fin(space, voice.at(2) - 0.2, 0.7);
  const snipAt = voice.on(2, 'Ad hoc') - 0.1;
  const crumbleAt = voice.on(3, 'They evaporate');
  tl.set(snip, 0, snipAt);
  tl.tween(snip, crumbleAt - snipAt, { at: snipAt, dur: crumbleAt - snipAt, ease: ease.linear });
  fin(loopLbl, voice.on(2, 'no limit') - 0.1, 0.5);
  tl.tween(tint, 1, { at: voice.on(2, 'belongs') - 0.6, dur: 1.0, ease: ease.move });

  // line 3: they evaporate
  const crumble = ch('crumble');
  const notEv = ch('notEv');
  const slots = ch('slots');
  const critic = ch('critic');
  const sight = ch('sight');
  tl.tween(crumble, 1, { at: crumbleAt, dur: 1.8, ease: ease.linear });
  tl.tween(notEv, 1, { at: voice.on(3, 'Nothing') - 0.05, dur: 0.45, ease: ease.enter });
  tl.tween(slots, 1, { at: voice.on(3, 'evidence') - 0.2, dur: 1.0, ease: ease.linear });
  fin(critic, voice.on(3, 'the verifier') - 0.15, 0.5, ease.pop);
  tl.tween(sight, 1, { at: voice.on(3, 'never') - 0.2, dur: 0.5, ease: ease.draw });
  const clear3 = voice.end(3) + 0.25;
  fout(space, clear3, 0.5);
  fout(notEv, clear3, 0.5);
  fout(slots, clear3, 0.5);
  fout(critic, clear3, 0.5);
  fout(sight, clear3, 0.5);
  fout(loopLbl, clear3, 0.5);

  // line 4: the same validation, under recording
  const run = ch('run');
  const rec = ch('rec');
  const tapeOn = ch('tapeOn');
  const gatesOut = ch('gatesOut');
  const guest = ch('guest');
  const rr = ch('rr');
  const rrSlide = ch('rrSlide');
  tl.tween(hop, 0, { at: voice.at(4) - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(run, 1, { at: voice.on(4, 'runs'), dur: voice.on(4, 'The tape') - voice.on(4, 'runs'), ease: ease.linear });
  fin(rec, voice.on(4, 'under recording') - 0.05, 0.35, ease.pop);
  fin(tapeOn, voice.on(4, 'under recording'), 0.5);
  fin(gatesOut, voice.on(4, 'The tape') + 0.1, 0.7);
  fin(guest, voice.on(4, 'emulated') - 0.1, 0.5);
  fin(rr, voice.on(4, 'old rr') - 0.15, 0.5);
  tl.tween(rrSlide, 1, { at: voice.on(4, 'waived') + 0.1, dur: 1.2, ease: ease.move });
  fout(guest, voice.end(4) + 0.3, 0.5);

  // line 5: the run has to count
  const toTop = ch('toTop');
  const down = ch('down');
  tl.tween(down, 1, { at: voice.at(5) - 0.4, dur: 1.0, ease: ease.move });
  const hunks = ch('hunks');
  const scan = ch('scan');
  const must = ch('must');
  const critic2 = ch('critic2');
  const hold = ch('hold');
  tl.tween(toTop, 1, { at: voice.at(5) - 0.3, dur: 0.9, ease: ease.move });
  tl.tween(hunks, 1, { at: voice.on(5, 'diff') - 0.4, dur: 1.0, ease: ease.linear });
  tl.tween(scan, 1, { at: voice.on(5, 'should actually'), dur: 1.8, ease: ease.linear });
  fin(must, voice.on(5, 'execute') + 0.6, 0.5);
  fin(critic2, voice.on(5, 'critic') - 0.15, 0.5, ease.pop);
  tl.tween(hold, 1, { at: voice.on(5, 'hold'), dur: voice.end(5) - voice.on(5, 'hold') + 0.1, ease: ease.linear });
  const clear5 = voice.end(5) + 0.2;
  fout(hunks, clear5, 0.5);
  fout(must, clear5, 0.5);
  fout(critic2, clear5, 0.5);

  // line 6: freeze into digests
  const freeze = ch('freeze');
  const fold = ch('fold');
  const folder = ch('folder');
  const rows = ch('rows'); // 0..4
  const toLeft = ch('toLeft');
  tl.tween(freeze, 1, { at: voice.on(6, 'freezes') - 0.1, dur: 0.4, ease: ease.move });
  fin(folder, voice.on(6, 'freezes'), 0.5);
  tl.tween(fold, 1, { at: voice.on(6, 'into the task') , dur: 1.3, ease: ease.move });
  tl.tween(rows, 1, { at: voice.on(6, 'A fingerprint'), dur: 1.0, ease: ease.linear });
  tl.tween(rows, 2, { at: voice.on(6, 'the count'), dur: 1.0, ease: ease.linear });
  tl.tween(rows, 3, { at: voice.on(6, 'a hash'), dur: 1.0, ease: ease.linear });
  tl.tween(rows, 4, { at: voice.on(6, 'and a clean'), dur: 0.6, ease: ease.linear });
  tl.tween(toLeft, 1, { at: voice.on(7, 'write its claim') - 0.4, dur: 0.9, ease: ease.move });

  // line 7: the claim page
  const page = ch('page');
  const lines = ch('lines'); // 0..4
  fin(page, voice.on(7, 'write its claim') - 0.1, 0.6);
  tl.tween(lines, 1, { at: voice.on(7, 'the commit'), dur: 0.7, ease: ease.linear });
  tl.tween(lines, 2, { at: voice.on(7, 'exact commands') - 0.1, dur: 0.7, ease: ease.linear });
  tl.tween(lines, 3, { at: voice.on(7, 'evidence paths') - 0.1, dur: 0.7, ease: ease.linear });
  tl.tween(lines, 4, { at: voice.on(7, 'one paragraph') - 0.1, dur: 1.4, ease: ease.linear });

  // line 8: implemented, not done
  const flip = ch('flip');
  const done = ch('done');
  const doneX = ch('doneX');
  const bubble = ch('bubble');
  const critic3 = ch('critic3');
  const reach = ch('reach');
  fin(done, voice.at(8) - 0.1, 0.4);
  tl.tween(flip, 1, { at: voice.on(8, 'flips') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(doneX, 1, { at: voice.on(8, 'not to done') - 0.05, dur: 0.6, ease: ease.move });
  tl.tween(bubble, 1, { at: voice.on(8, 'being satisfied') - 0.1, dur: 0.8, ease: ease.enter });
  fin(critic3, voice.on(8, 'Someone') - 0.1, 0.6, ease.pop);
  tl.tween(reach, 1, { at: voice.on(8, 'gets the tape') - 0.1, dur: 0.8, ease: ease.move });

  return {
    tl, life, card, owns, settle, rail, railUp, named, down, cost, gate, clippyNote, cardX, fail, warnTri, warnLbl, later, laterX, topLbl, topGlow, hop,
    space, snip, loopLbl, tint, crumble, notEv, slots, critic, sight, run, rec, tapeOn, gatesOut, guest, rr, rrSlide, toTop,
    hunks, scan, must, critic2, hold, freeze, fold, folder, rows, toLeft, page, lines, flip, done, doneX, bubble, critic3,
    reach, snipAt,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------------------------------------------
function Gate({ x, w, h, rise, tone, name, labelOp, railY }: { x: number; w: number; h: number; rise: number; tone: number; name: string; labelOp: number; railY: number }) {
  if (rise <= 0.01) return null;
  const hh = h * rise;
  const c = tone > 0 ? mix('#8492aa', GOOD, tone) : mix('#8492aa', BAD, -tone);
  const top = railY + 26 - hh;
  return (
    <g>
      {Math.abs(tone) > 0.05 && <rect x={x - w / 2 - 26} y={top - 20} width={w + 52} height={hh + 40} rx={20} fill={c} opacity={0.22 * Math.abs(tone)} />}
      <rect x={x - w / 2} y={top} width={w} height={hh} rx={Math.min(10, w / 3)} fill={c} fillOpacity={0.22} stroke={c} strokeWidth={3} />
      <rect x={x - w / 2 + 4} y={top + 4} width={Math.max(3, w * 0.22)} height={Math.max(0, hh - 8)} rx={2} fill="#fff" opacity={0.18} />
      <Txt x={x} y={top - 16} size={name.length > 8 ? 30 : 32} color={Math.abs(tone) > 0.3 ? c : INK} opacity={labelOp * clamp(rise * 2)}>
        {name}
      </Txt>
    </g>
  );
}

function Snippet({ x, y, text, op, k }: { x: number; y: number; text: string; op: number; k: number }) {
  if (op <= 0.01) return null;
  const file = text.endsWith('.rs');
  const w = (file ? 0 : text.length * 24 * 0.602) + (file ? 150 : 26);
  return (
    <g transform={`translate(${x},${y}) scale(${k})`} opacity={op}>
      <rect x={-w / 2} y={-22} width={w} height={44} rx={9} fill="#0e1a2e" stroke={WORKER} strokeOpacity={0.7} strokeWidth={2} />
      {file ? (
        <g>
          <path d={`M${-w / 2 + 14},-14h16l6,6v22h-22z`} fill="none" stroke={INK} strokeWidth={2.5} />
          <text x={-w / 2 + 46} y={8} fontFamily={MONO} fontSize={24} fill={INK}>
            {text}
          </text>
        </g>
      ) : (
        <text y={8} fontFamily={MONO} fontSize={24} fill={INK} textAnchor="middle">
          {text}
        </text>
      )}
    </g>
  );
}

function Hunk({ x, y, seed, lit, dark, op, pulse }: { x: number; y: number; seed: number; lit: number; dark: boolean; op: number; pulse: number }) {
  if (op <= 0.01) return null;
  let add = '';
  let del = '';
  for (let i = 0; i < 4; i++) {
    const len = (0.4 + 0.5 * hash01(seed * 13 + i)) * (HUNK_W - 50);
    const yy = y - HUNK_H / 2 + 24 + i * 20;
    if (hash01(seed * 7 + i) < 0.3) del += `M${x - HUNK_W / 2 + 34},${yy}h${len.toFixed(0)}`;
    else add += `M${x - HUNK_W / 2 + 34},${yy}h${len.toFixed(0)}`;
  }
  const stroke = dark ? mix('#6b7890', BAD, pulse) : mix('#6b7890', GOOD, lit);
  return (
    <g opacity={op}>
      {lit > 0.01 && <rect x={x - HUNK_W / 2 - 10} y={y - HUNK_H / 2 - 10} width={HUNK_W + 20} height={HUNK_H + 20} rx={18} fill={GOOD} opacity={0.18 * lit} />}
      <rect x={x - HUNK_W / 2} y={y - HUNK_H / 2} width={HUNK_W} height={HUNK_H} rx={12} fill="#141d2b" stroke={stroke} strokeWidth={3} strokeDasharray={dark ? '9 6' : undefined} />
      <path d={`M${x - HUNK_W / 2 + 12},${y - HUNK_H / 2 + 24}h14M${x - HUNK_W / 2 + 19},${y - HUNK_H / 2 + 17}v14`} stroke={GOOD} strokeWidth={3.5} strokeLinecap="round" />
      <path d={add} stroke={mix('#5d8c74', GOOD, lit)} strokeWidth={8} strokeLinecap="round" />
      <path d={del} stroke="#a86468" strokeWidth={8} strokeLinecap="round" />
    </g>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const life = g(scene.life);

  const card = g(scene.card);
  const owns = g(scene.owns);
  const rail = g(scene.rail);
  const cost = g(scene.cost);
  const gate = g(scene.gate);
  const clippyNote = g(scene.clippyNote);
  const fail = g(scene.fail);
  const warnTri = g(scene.warnTri);
  const warnLbl = g(scene.warnLbl);
  const later = g(scene.later);
  const laterX = g(scene.laterX);
  const topLbl = g(scene.topLbl);
  const topGlow = g(scene.topGlow);
  const hop = g(scene.hop);
  const space = g(scene.space);
  const snip = g(scene.snip);
  const loopLbl = g(scene.loopLbl);
  const tint = g(scene.tint);
  const crumble = g(scene.crumble);
  const notEv = g(scene.notEv);
  const slots = g(scene.slots);
  const critic = g(scene.critic);
  const sight = g(scene.sight);
  const run = g(scene.run);
  const rec = g(scene.rec);
  const tapeOn = g(scene.tapeOn);
  const gatesOut = g(scene.gatesOut);
  const guest = g(scene.guest);
  const rr = g(scene.rr);
  const rrSlide = g(scene.rrSlide);
  const toTop = g(scene.toTop);
  const hunks = g(scene.hunks);
  const scan = g(scene.scan);
  const must = g(scene.must);
  const critic2 = g(scene.critic2);
  const hold = g(scene.hold);
  const freeze = g(scene.freeze);
  const fold = g(scene.fold);
  const folder = g(scene.folder);
  const rows = g(scene.rows);
  const page = g(scene.page);
  const fdx = lerp(-265, 0, smooth(g(scene.toLeft)));
  const lines = g(scene.lines);
  const flip = g(scene.flip);
  const done = g(scene.done);
  const doneX = g(scene.doneX);
  const bubble = g(scene.bubble);
  const critic3 = g(scene.critic3);
  const reach = g(scene.reach);
  const railUp = g(scene.railUp);
  const named = g(scene.named);
  const down = g(scene.down);
  const RAIL_Y = lerp(RAIL_LOW, RAIL_HIGH, smooth(railUp));
  const gk = lerp(1, 0.72, smooth(railUp));
  const CARD_Y = RAIL_Y - CARD_H / 2 - 10;
  const W_RAIL = { x: START, y: RAIL_Y + 84 };
  const TAPE_Y = RAIL_Y + 38 + TAPE_DOWN * smooth(down);

  // ---- where the card is ----
  const runX = lerp(START, RUN_END, run);
  const railX = run > 0 ? runX : s.get(scene.cardX);
  const settle = g(scene.settle);
  let cx = lerp(lerp(BIG_CARD.x, railX, smooth(settle)), SPACE_CARD.x, smooth(hop));
  let cy = lerp(lerp(BIG_CARD.y, CARD_Y, smooth(settle)), SPACE_CARD.y, smooth(hop)) - 26 * bump(hop);
  let ck = lerp(lerp(BIG_CARD.k, 1, smooth(settle)), SPACE_CARD.k, smooth(hop));
  if (toTop > 0) {
    cx = lerp(cx, TOP_CARD.x, smooth(toTop));
    cy = lerp(cy, TOP_CARD.y, smooth(toTop));
    ck = lerp(ck, TOP_CARD.k, smooth(toTop));
  }
  const bob = Math.sin(life * 2) * 2.5;

  // worker
  let wx = lerp(lerp(BIG_CARD.x - 330, W_RAIL.x, smooth(settle)), W_SPACE.x, smooth(hop));
  let wy = lerp(lerp(BIG_CARD.y + 90, W_RAIL.y, smooth(settle)), W_SPACE.y, smooth(hop));
  if (toTop > 0) {
    wx = lerp(wx, W_TOP.x, smooth(toTop));
    wy = lerp(wy, W_TOP.y, smooth(toTop));
  }

  // gate tones: green while the card passes on a good run, red when it fails
  const front = railX + CARD_W / 2;
  const tones = GATES.map((gt, i) => {
    let t = 0;
    const d = front - gt.x;
    if (hop < 0.5 && toTop < 0.5 && d > -20 && d < CARD_W + 60) t = Math.max(t, clamp(1 - Math.abs(d - CARD_W / 2) / (CARD_W / 2 + 60)));
    if (i === 1 && fail > 0) t = -fail;
    if (i === 1 && fail > 0 && run > 0) t = 0;
    if (i === 0) t = Math.max(t, topGlow);
    return t;
  });
  const gateOp = 1 - gatesOut;

  // the tape that forms under the run
  const tapeReveal = tapeOn > 0 ? clamp((runX + CARD_W / 2 - TAPE.x) / TAPE.w) : 0;
  const scroll = life * 2.2 * (1 - freeze) + 0;
  const foldU = smooth(fold);

  // the documents
  const blockX = lerp(TAPE.x + TAPE.w / 2, FOLDER.x1 - 90 + fdx, foldU);
  const blockY = lerp(TAPE_Y, FOLDER.y0 + 30, foldU);

  // snippets alive now
  const snippetEls = [];
  const dust: string[] = [];
  if (space > 0.01 && snip > 0) {
    for (let k = 0; k < SNIPPETS.length; k++) {
      const born = k < 3 ? [0, 1.25, 2.4][k] : 3.0 + (k - 3) * 0.5;
      const age = snip - born;
      if (age < 0) continue;
      const life0 = 1.5;
      const ended = crumble > 0;
      if (!ended && age > life0) continue;
      if (ended && snip - born > life0) continue;
      const px = SLOTS[k % 6].x;
      const py = SLOTS[k % 6].y;
      const inU = clamp(age / 0.25);
      if (!ended) {
        const outU = clamp((age - (life0 - 0.3)) / 0.3);
        snippetEls.push(<Snippet key={k} x={px} y={py} text={SNIPPETS[k]} op={inU * (1 - outU) * space} k={0.8 + 0.2 * inU} />);
      } else {
        snippetEls.push(<Snippet key={k} x={px} y={py} text={SNIPPETS[k]} op={clamp(1 - crumble * 2.5) * space} k={1} />);
        for (let p = 0; p < 16; p++) {
          const a = hash01(k * 31 + p) * Math.PI * 2;
          const sp = 40 + 160 * hash01(k * 17 + p * 3);
          const dx = px + (hash01(k * 3 + p) - 0.5) * 120 + Math.cos(a) * sp * crumble + 120 * crumble;
          const dy = py + (hash01(k * 7 + p) - 0.5) * 30 + Math.sin(a) * sp * crumble - 90 * crumble;
          dust.push(`M${dx.toFixed(1)},${dy.toFixed(1)}h0.1`);
        }
      }
    }
  }

  const chipStatus = flip > 0.5 ? 'implemented' : 'in progress';

  return (
    <Camera {...CAMERA_HOME}>
      <Defs id={ID} />
      <Glow id={ID} x={640} y={320} r={640} tone="stage" />

      {/* the rail */}
      {rail > 0.01 && (
        <g opacity={1 - clamp(tapeReveal * 3) * 0.6 - gatesOut * 0.4}>
          <line x1={RAIL_X0} y1={RAIL_Y} x2={lerp(RAIL_X0, RAIL_X1, rail)} y2={RAIL_Y} stroke={TEAL} strokeOpacity={0.16} strokeWidth={30} strokeLinecap="round" />
          <line x1={RAIL_X0} y1={RAIL_Y} x2={lerp(RAIL_X0, RAIL_X1, rail)} y2={RAIL_Y} stroke="#7d8ba3" strokeWidth={10} strokeLinecap="round" />
        </g>
      )}
      {cost > 0.01 && gateOp > 0.01 && (
        <g opacity={cost * gateOp * (1 - space)}>
          <path d={`M${GATES[0].x},${RAIL_Y + 42}L${GATES[3].x + 60},${RAIL_Y + 32}L${GATES[3].x + 60},${RAIL_Y + 58}Z`} fill={INK} opacity={0.18} />
          <Txt x={GATES[3].x + 60} y={RAIL_Y + 96} size={26} anchor="end" color={DIM}>
            cost →
          </Txt>
        </g>
      )}
      {gateOp > 0.01 && (
        <g opacity={gateOp}>
          {GATES.map((gt, i) => (
            <Gate key={i} x={gt.x} w={gt.w} h={gt.h * gk} rise={stag(gate, i, 4, 1.2)} tone={tones[i]} name={gt.name} labelOp={clamp(named - i)} railY={RAIL_Y} />
          ))}
          <Txt x={GATES[1].x} y={RAIL_Y + 96} size={26} color={DIM} opacity={clippyNote}>
            clippy = a mistake checker
          </Txt>
          {warnTri > 0.01 && (
            <g transform={`translate(${GATES[1].x},${RAIL_Y - GATES[1].h * gk * 0.55}) scale(${warnTri})`}>
              <path d="M0,-26L28,22H-28Z" fill={CRITIC} stroke={HALO} strokeWidth={3} strokeLinejoin="round" />
              <text y={16} fontFamily={FONT} fontSize={30} fontWeight={900} fill={HALO} textAnchor="middle">
                !
              </text>
            </g>
          )}
          <Txt x={GATES[1].x} y={RAIL_Y + 96} size={30} color={BAD} weight={700} opacity={warnLbl}>
            a warning = a failure
          </Txt>
          {later > 0.01 && (
            <g transform={`translate(${(GATES[1].x + GATES[2].x) / 2},${RAIL_Y - 190 + 40 * (1 - later)}) rotate(-6) scale(${later})`} opacity={later}>
              <rect x={-58} y={-30} width={116} height={60} rx={6} fill="#e9d98a" stroke={HALO} strokeWidth={2} />
              <text y={9} fontFamily={FONT} fontSize={26} fontWeight={700} fill="#3a3320" textAnchor="middle">
                later
              </text>
              <Cross x={0} y={0} s={30 * laterX} opacity={laterX} />
            </g>
          )}
          <Txt x={START} y={CARD_Y - CARD_H / 2 - 40} size={32} color={TEAL_HI} weight={700} opacity={topLbl}>
            back to the top
          </Txt>
        </g>
      )}
      {/* the rubber band that snaps the card back */}
      {hop < 0.01 && run <= 0 && railX > START + 4 && (
        <path d={`M${RAIL_X0},${CARD_Y}Q${(RAIL_X0 + railX) / 2},${CARD_Y + 30} ${railX - CARD_W / 2},${CARD_Y}`} fill="none" stroke={BAD} strokeOpacity={0.7} strokeWidth={3} />
      )}

      {/* the scribble space */}
      {space > 0.01 && (
        <g opacity={space}>
          <rect x={SPACE.x0} y={SPACE.y0} width={SPACE.x1 - SPACE.x0} height={SPACE.y1 - SPACE.y0} rx={24} fill={WORKER} fillOpacity={0.04 + 0.12 * tint} stroke={WORKER} strokeOpacity={0.35 + 0.4 * tint} strokeWidth={2.5} strokeDasharray="10 8" strokeDashoffset={-life * 12} />
          <ExampleTag x={SPACE.x1} y={SPACE.y0 - 26} anchor="end" opacity={clamp(snip * 2) * (1 - crumble)} />
          {loopLbl > 0.01 && (
            <g opacity={loopLbl}>
              <text x={SPACE.x0 + 20} y={SPACE.y0 - 14} fontFamily={FONT} fontSize={44} fontWeight={700} fill={WORKER} stroke={HALO} strokeWidth={6} paintOrder="stroke">
                ∞
              </text>
              <Txt x={SPACE.x0 + 74} y={SPACE.y0 - 18} size={30} anchor="start" color={WORKER} weight={700}>
                the inner loop · no limit
              </Txt>
            </g>
          )}
          {snippetEls}
          {dust.length > 0 && <path d={dust.join('')} stroke="#9fc2ff" strokeWidth={5} strokeLinecap="round" opacity={clamp(1.2 - crumble)} />}
          {notEv > 0.01 && <Stamp x={560} y={418} kind="refuted" text="NOT EVIDENCE" land={notEv} size={0.9} />}
        </g>
      )}
      {/* what the worker hands in */}
      {slots > 0.01 && (
        <g>
          <Txt x={872} y={346} size={26} anchor="start" color={DIM} opacity={clamp(slots * 3)}>
            handed in:
          </Txt>
          {['diff', 'claim', 'recording'].map((name, i) => {
            const u = stag(slots, i, 3, 1);
            return (
              <g key={name} opacity={u}>
                <rect x={872} y={368 + i * 50} width={210} height={40} rx={10} fill="#121a28" stroke={INK} strokeOpacity={0.6} strokeWidth={2} />
                <text x={890} y={396 + i * 50} fontFamily={FONT} fontSize={26} fontWeight={700} fill={INK}>
                  {name}
                </text>
              </g>
            );
          })}
        </g>
      )}
      {critic > 0.01 && (
        <g>
          <Token id={ID} x={1170} y={340} kind="C" r={30} opacity={critic} />
          <Txt x={1170} y={404} size={26} color={CRITIC} weight={700} opacity={critic}>
            critic
          </Txt>
          {sight > 0.01 && (
            <g opacity={sight}>
              <line x1={1138} y1={350} x2={lerp(1138, 720, sight)} y2={lerp(350, 452, sight)} stroke={CRITIC} strokeWidth={3} strokeDasharray="8 7" />
              <Cross x={720} y={452} s={26 * sight} />
            </g>
          )}
        </g>
      )}

      {/* the recorded tape */}
      {tapeReveal > 0.001 && (
        <g>
          <Tape
            id={ID}
            x={TAPE.x + (blockX - (TAPE.x + TAPE.w / 2)) * 0}
            y={TAPE_Y}
            w={TAPE.w * (1 - foldU)}
            h={TAPE.h}
            cell={TAPE.cell}
            reveal={tapeReveal}
            ticks={1}
            scroll={scroll}
            chipsEvery={6}
            opacity={1 - foldU}
            glow={hold > 0 ? 0.6 : 0}
          />
        </g>
      )}
      {rec > 0.01 && toTop < 0.99 && (
        <g opacity={rec * (1 - toTop)}>
          <circle cx={cx - CARD_W / 2 - 92} cy={cy - 2} r={11} fill={BAD} opacity={0.6 + 0.4 * Math.abs(Math.sin(life * 4))} />
          <Txt x={cx - CARD_W / 2 - 74} y={cy + 8} size={28} anchor="start" color={BAD} weight={800}>
            REC
          </Txt>
        </g>
      )}
      <Txt x={640} y={TAPE_Y + 86} size={28} color={TEAL_HI} opacity={guest}>
        guest = the machine being emulated
      </Txt>
      {rr > 0.01 && (
        <g transform={`translate(${-rrSlide * 900},0)`} opacity={rr * (1 - rrSlide)}>
          <rect x={150} y={438} width={620} height={56} rx={6} fill="#2a3140" stroke="#7c8697" strokeWidth={2} strokeDasharray="8 6" />
          <Txt x={176} y={475} size={26} anchor="start" color="#b6bfcc">
            rr: recorder for the host program
          </Txt>
          <Pill x={790} y={466} text="waived since 2026-09-01" color={BAD} size={24} anchor="start" />
        </g>
      )}

      {/* line 5: the diff against the tape */}
      {hunks > 0.01 && (
        <g>
          <Txt x={HUNKS[0] - HUNK_W / 2 - 24} y={HUNK_Y + 10} size={34} anchor="end" color={INK} weight={700} opacity={clamp(hunks * 3)}>
            diff
          </Txt>
          {HUNKS.map((hx, i) => {
            const u = stag(hunks, i, 4, 1);
            const scanX = TAPE.x + scan * TAPE.w;
            const lit = i === DARK_HUNK ? 0 : clamp((scanX - hx) / 60);
            const pulse = i === DARK_HUNK ? must * (0.5 + 0.5 * Math.sin(life * 5)) : 0;
            return (
              <g key={i}>
                {lit > 0.01 && <line x1={hx} y1={HUNK_Y + HUNK_H / 2} x2={hx} y2={TAPE_Y - TAPE.h / 2} stroke={GOOD} strokeWidth={4} opacity={lit} />}
                <g transform={`translate(${hx},${HUNK_Y}) scale(${0.5 + 0.5 * smooth(u)}) translate(${-hx},${-HUNK_Y})`}>
                  <Hunk x={hx} y={HUNK_Y} seed={i + 1} lit={lit} dark={i === DARK_HUNK} op={clamp(u * 5) * clamp(hunks * 4)} pulse={pulse} />
                </g>
              </g>
            );
          })}
          {scan > 0.01 && scan < 0.999 && <rect x={TAPE.x + scan * TAPE.w - 3} y={TAPE_Y - 54} width={6} height={108} rx={3} fill={INK} opacity={hunks} />}
          {must > 0.01 && (
            <g opacity={must * hunks}>
              <text x={HUNKS[DARK_HUNK]} y={HUNK_Y + 18} fontFamily={FONT} fontSize={54} fontWeight={900} fill={BAD} textAnchor="middle" stroke={HALO} strokeWidth={6} paintOrder="stroke">
                ?
              </text>
              <Txt x={640} y={TAPE_Y + 92} size={30} color={INK}>
                every changed line should run in the recording
              </Txt>
            </g>
          )}
          {hold > 0.01 && (
            <g opacity={hunks}>
              <rect x={lerp(HUNKS[0] - HUNK_W / 2, HUNKS[3] + HUNK_W / 2, hold) - 3} y={HUNK_Y - HUNK_H / 2 - 12} width={6} height={TAPE_Y + TAPE.h / 2 - HUNK_Y + HUNK_H / 2 + 24} rx={3} fill={CRITIC} />
            </g>
          )}
        </g>
      )}
      {critic2 > 0.01 && (
        <g opacity={critic2}>
          <line x1={TAPE.x + TAPE.w} y1={TAPE_Y} x2={1150} y2={TAPE_Y} stroke={CRITIC} strokeWidth={3} strokeDasharray="8 7" />
          <Token id={ID} x={1180} y={TAPE_Y} kind="C" r={30} />
          <Txt x={1180} y={TAPE_Y + 66} size={26} color={CRITIC} weight={700}>
            critic
          </Txt>
        </g>
      )}

      {/* line 6: the evidence folder */}
      {folder > 0.01 && (
        <g opacity={folder} transform={`translate(${fdx},0)`}>
          <path
            d={`M${FOLDER.x0},${FOLDER.y0}h190l18,-26h${FOLDER.x1 - FOLDER.x0 - 208}v${FOLDER.y1 - FOLDER.y0 + 26}h${-(FOLDER.x1 - FOLDER.x0)}z`}
            fill="#13262c"
            stroke={TEAL}
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <text x={FOLDER.x0 + 18} y={FOLDER.y0 + 40} fontFamily={MONO} fontSize={26} fontWeight={700} fill={TEAL_HI}>
            evidence/e3-t15
          </text>
          {ROWS.map((r, i) => {
            const u = clamp(rows - i);
            if (u <= 0) return null;
            const y = FOLDER.y0 + 112 + i * 52;
            return (
              <g key={i}>
                <text x={FOLDER.x0 + 24} y={y} fontFamily={MONO} fontSize={23} fontWeight={600} fill={i === 3 ? GOOD : INK}>
                  {typed(r, u)}
                </text>
                {i === 3 && u > 0.9 && <Check x={FOLDER.x0 + 290} y={y - 8} s={14} u={clamp((u - 0.9) * 10)} width={5} />}
              </g>
            );
          })}
        </g>
      )}

      {tapeReveal > 0.001 && foldU > 0.01 && (
        <g transform={`translate(${blockX},${blockY})`} opacity={foldU}>
          {[0, 1, 2, 3].map((k) => (
            <rect key={k} x={-56} y={-30 + k * 13} width={112} height={11} rx={3} fill="#15524f" stroke={TEAL} strokeWidth={2} />
          ))}
        </g>
      )}

      {/* line 7: the claim page */}
      {page > 0.01 && (
        <g opacity={page} transform={`translate(${(1 - page) * -30},0)`}>
          <rect x={PAGE.x0} y={PAGE.y0} width={PAGE.x1 - PAGE.x0} height={PAGE.y1 - PAGE.y0} rx={14} fill={`url(#${ID}-page)`} stroke={CLAIM} strokeWidth={2.5} />
          <text x={PAGE.x0 + 22} y={PAGE.y0 + 40} fontFamily={FONT} fontSize={26} fontWeight={700} fill={DIM}>
            task file
          </text>
          {PAGE_LINES.map((name, i) => {
            const u = clamp(lines - i);
            if (u <= 0) return null;
            const y = PAGE.y0 + 96 + i * 52;
            return (
              <g key={i} opacity={clamp(u * 3)}>
                <text x={PAGE.x0 + 24} y={y} fontFamily={FONT} fontSize={28} fontWeight={700} fill={INK}>
                  {name}
                </text>
                {i < 3 && <CodeLines x={PAGE.x0 + 270} y={y - 9} w={190} lines={1} seed={i + 4} thick={9} u={clamp(u * 1.4 - 0.4)} color="#5c6b80" />}
                {i === 3 && <CodeLines x={PAGE.x0 + 24} y={y + 26} w={430} lines={2} gap={20} seed={9} thick={8} u={clamp(u * 1.4 - 0.4)} color="#5c6b80" />}
              </g>
            );
          })}
        </g>
      )}

      {/* the worker */}
      {card > 0.01 && (
        <g opacity={card * owns}>
          <line x1={wx} y1={wy} x2={cx} y2={cy + 30} stroke={WORKER} strokeOpacity={0.5} strokeWidth={2.5} strokeDasharray="6 6" />
          <Token id={ID} x={wx} y={wy + bob} kind="W" r={28} />
          <Txt x={toTop > 0.5 || hop > 0.5 ? wx : wx + 40} y={toTop > 0.5 || hop > 0.5 ? wy + 62 : wy + 9} size={26} anchor={toTop > 0.5 || hop > 0.5 ? 'middle' : 'start'} color={WORKER} weight={700}>
            worker
          </Txt>
        </g>
      )}

      {/* the card */}
      <TaskCard id={ID} x={cx} y={cy + bob * 0.5} w={CARD_W} h={CARD_H} scale={ck * (0.6 + 0.4 * card)} opacity={card} title="E3-T15" status={chipStatus} statusU={1 - bump(flip) * 0.6}>
        <CodeLines x={-62} y={10} w={124} lines={2} gap={18} seed={2} thick={6} color="#5f7f8c" />
      </TaskCard>
      {done > 0.01 && (
        <g opacity={done}>
          <Txt x={TOP_CARD.x + 112} y={TOP_CARD.y + 10} size={28} anchor="start" color={DIM} opacity={(1 - doneX) * 0.8}>
            done?
          </Txt>
          <Txt x={TOP_CARD.x + 112} y={TOP_CARD.y + 10} size={30} anchor="start" color={BAD} weight={700} opacity={doneX}>
            ≠ done
          </Txt>
        </g>
      )}
      <ClaimBubble x={660} y={lerp(112, 88, bubble)} text="“It works.”" size={34} opacity={bubble} />

      {/* line 8: someone hostile gets the tape */}
      {critic3 > 0.01 && (
        <g opacity={critic3}>
          <path d={`M1196,${FOLDER.y0 + 130}Q${lerp(1196, 1150, reach)},${lerp(FOLDER.y0 + 110, FOLDER.y0 + 40, reach)} ${lerp(1196, FOLDER.x1 - 40, reach)},${lerp(FOLDER.y0 + 110, FOLDER.y0 + 30, reach)}`} fill="none" stroke={CRITIC} strokeWidth={9} strokeLinecap="round" />
          <circle cx={lerp(1196, FOLDER.x1 - 40, reach)} cy={lerp(FOLDER.y0 + 110, FOLDER.y0 + 30, reach)} r={11} fill={CRITIC} stroke={HALO} strokeWidth={2} />
          <Token id={ID} x={1200} y={FOLDER.y0 + 150} kind="C" r={30} />
          <Txt x={1200} y={FOLDER.y0 + 214} size={26} color={CRITIC} weight={700}>
            critic
          </Txt>
        </g>
      )}
    </Camera>
  );
}

export const vizScene = () => scene;
