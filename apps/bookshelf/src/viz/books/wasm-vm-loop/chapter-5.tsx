// The wasm-vm Proof Loop, chapter 5: one diff page splits in two, a reviewer on the left and the critic on the right.
// The reviewer can only read the page; the run sits behind it, out of sight. The critic turns its page over and holds
// the tape, replays it, runs chaos lanes, reruns clean and sabotages. Then the loop in miniature and 559 of 760.
import { Camera, CAMERA_HOME, Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import recording from './chapter-5.voice.json';
import {
  BAD, CRITIC, Check, ClaimBubble, CodeLines, Cross, DIM, Defs, FONT, GOOD, Glow, HALO, INK, MONO, Peg, Pill,
  QUEUE_RANK, QUEUE_VERIFIED, Stamp, TEAL, TEAL_HI, Tape, Token, Txt, clamp,
  gridPaths, hash01, lerp, mix, smooth, stag, typed,
} from './cast';
import type { GridGeom, Pt } from './cast';

const voice = voiceTrack(recording);
const ID = 'wasm-vm-loop-5';

// ---------------------------------------------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------------------------------------------
type Box = { cx: number; cy: number; w: number; h: number };
const PAGE_C: Box = { cx: 640, cy: 300, w: 330, h: 400 };
const PAGE_L: Box = { cx: 330, cy: 310, w: 290, h: 380 };
const PAGE_L2: Box = { cx: 250, cy: 310, w: 220, h: 340 };
const PAGE_L6: Box = { cx: 330, cy: 240, w: 250, h: 230 };
const PAGE_R: Box = { cx: 950, cy: 310, w: 290, h: 380 };
const mixBox = (a: Box, b: Box, u: number): Box => ({ cx: lerp(a.cx, b.cx, u), cy: lerp(a.cy, b.cy, u), w: lerp(a.w, b.w, u), h: lerp(a.h, b.h, u) });

const REV = { x: 92, y: 300 };
const CRIT = { x: 1190, y: 300 };
const WIN = { x0: 330, y0: 128, x1: 612, y1: 492 };

const TAPE_R = { x: 680, w: 466, h: 96, cell: 52 };

// the small ring of line 7
const RING7 = { x: 640, y: 290, r: 175 };
const RING8 = { x: 360, y: 280, r: 118 };
const ST = [
  { a: -90, name: 'queue' },
  { a: 0, name: 'gates' },
  { a: 90, name: 'record' },
  { a: 160, name: 'attack' },
];
const rad = (d: number) => (d * Math.PI) / 180;

const G: GridGeom = { x0: 712, y0: 210, pitch: 11, size: 9 };

// chaos lanes: each a run with its threads in a different order (a sketch, not data)
const LANES = 7;
const HANG = 4;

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

  // line 0: the cheaper design, side by side
  const oldRing = ch('oldRing', 1);
  const shrink = ch('shrink');
  const page = ch('page');
  const reviewer = ch('reviewer');
  const second = ch('second');
  const codeWord = ch('codeWord');
  const split = ch('split');
  const titles = ch('titles');
  tl.tween(shrink, 1, { at: 0, dur: 1.4, ease: ease.move });
  fout(oldRing, 1.8, 0.6);
  fin(page, 0.5, 0.7);
  fin(reviewer, voice.on(0, 'just ask') - 0.1, 0.5, ease.pop);
  fin(second, voice.on(0, 'second model') - 0.1, 0.5);
  fin(codeWord, voice.on(0, 'the code') - 0.1, 0.4);
  tl.tween(split, 1, { at: voice.on(0, 'So put'), dur: 1.1, ease: ease.move });
  fin(titles, voice.on(0, 'side by side') - 0.1, 0.5);
  fout(second, voice.end(0) + 0.2, 0.4);

  // line 1: the reviewer reads the story
  const gaze = ch('gaze');
  const story = ch('story');
  const buttons = ch('buttons');
  tl.tween(gaze, 1, { at: voice.on(1, 'reads') - 0.1, dur: 2.0, ease: ease.linear });
  fin(story, voice.on(1, 'a story') - 0.1, 0.5);
  fin(buttons, voice.on(1, 'agree') - 0.2, 0.5, ease.pop);
  tl.tween(gaze, 2, { at: voice.on(1, 'reading a story'), dur: 2.4, ease: ease.linear });

  // line 2: the run, behind the page
  const win = ch('win');
  const reg = ch('reg');
  const buf = ch('buf');
  const branch = ch('branch');
  const none = ch('none');
  fin(win, voice.at(2) - 0.1, 0.8, ease.move);
  fin(reg, voice.on(2, 'register') - 0.1, 0.5);
  fin(buf, voice.on(2, 'buffer') - 0.1, 0.5);
  fin(branch, voice.on(2, 'branch') - 0.1, 0.5);
  fin(none, voice.on(2, 'None') - 0.05, 0.5);
  const clear2 = voice.end(2) + 0.3;
  for (const c of [win, reg, buf, branch, none, buttons]) fout(c, clear2, 0.5);

  // line 3: the critic holds the run
  const flipR = ch('flipR');
  const tapeUp = ch('tapeUp');
  const pin = ch('pin');
  const anyLine = ch('anyLine');
  tl.tween(flipR, 1, { at: voice.at(3) - 0.1, dur: 0.8, ease: ease.move });
  tl.tween(tapeUp, 1, { at: voice.on(3, 'holds') - 0.3, dur: 0.9, ease: ease.move });
  fin(pin, voice.on(3, 'replays') - 0.1, 0.5, ease.pop);
  fin(anyLine, voice.on(3, 'any moment') - 0.1, 0.5);

  // line 4: beyond the tape: chaos lanes
  const tapeHigh = ch('tapeHigh');
  const lanes = ch('lanes');
  const hang = ch('hang');
  const rr = ch('rr');
  const rrSlide = ch('rrSlide');
  fout(pin, voice.at(4) - 0.2, 0.4);
  fout(anyLine, voice.at(4) - 0.2, 0.4);
  tl.tween(tapeHigh, 1, { at: voice.at(4) - 0.2, dur: 0.8, ease: ease.move });
  tl.tween(lanes, 1, { at: voice.on(4, 'beyond') - 0.1, dur: 1.4, ease: ease.move });
  fin(hang, voice.on(4, 'hunting') - 0.05, 0.4, ease.pop);
  fin(rr, voice.on(4, 'They replace') - 0.3, 0.4);
  tl.tween(rrSlide, 1, { at: voice.end(4) + 0.3, dur: 0.9, ease: ease.move });
  fout(lanes, voice.end(4) + 0.3, 0.5);
  fout(hang, voice.end(4) + 0.3, 0.5);

  // line 5: high risk: clean clone, sabotage
  const high = ch('high');
  const clone = ch('clone');
  const sabotage = ch('sabotage');
  const red = ch('red');
  const ok = ch('ok');
  const wom = ch('wom');
  const low = ch('low');
  fin(high, voice.on(5, 'high-risk') - 0.1, 0.45, ease.pop);
  tl.tween(clone, 1, { at: voice.on(5, 'reruns') - 0.1, dur: 1.0, ease: ease.move });
  fin(sabotage, voice.on(5, 'breaks') - 0.1, 0.5);
  tl.tween(red, 1, { at: voice.on(5, 'tests') - 0.1, dur: 0.6, ease: ease.linear });
  fin(ok, voice.on(5, 'go red') + 0.2, 0.4, ease.pop);
  fin(wom, voice.on(5, 'Works') - 0.1, 0.5, ease.enter);
  fin(low, voice.on(5, 'refutation') + 0.2, 0.5);
  const clear5 = voice.end(5) + 0.3;
  for (const c of [high, clone, sabotage, red, ok, wom, low]) fout(c, clear5, 0.5);
  tl.tween(tapeHigh, 0, { at: clear5, dur: 0.8, ease: ease.move });

  // line 6: the whole argument
  const settle6 = ch('settle6');
  const grades = ch('grades');
  const reexec = ch('reexec');
  const edge = ch('edge');
  const caught = ch('caught');
  tl.tween(settle6, 1, { at: clear5, dur: 0.8, ease: ease.move });
  fout(story, voice.on(6, 'grades') - 0.3, 0.3);
  fin(grades, voice.on(6, 'grades') - 0.1, 0.5);
  fin(reexec, voice.on(6, 're-executes') - 0.1, 0.5);
  fin(edge, voice.on(6, 'only one') - 0.2, 0.5);
  tl.tween(caught, 1, { at: voice.on(6, 'catches') - 0.35, dur: 0.8, ease: ease.move });

  // line 7: re-trace the loop
  const fold = ch('fold');
  const ring = ch('ring');
  const stations = ch('stations'); // 0..5
  fin(fold, voice.at(7) - 0.1, 0.9, ease.move);
  fin(ring, voice.on(7, 're-trace'), 0.8, ease.draw);
  tl.tween(stations, 1, { at: voice.on(7, 'queue') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(stations, 2, { at: voice.on(7, 'clears') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(stations, 3, { at: voice.on(7, 'records') - 0.05, dur: 0.4, ease: ease.enter });
  tl.tween(stations, 4, { at: voice.on(7, 'attacks') - 0.2, dur: 0.4, ease: ease.enter });
  tl.tween(stations, 5, { at: voice.on(7, 'sends') - 0.4, dur: 1.0, ease: ease.draw });

  // line 8: pegs, 559 of 760, the caption
  const slide = ch('slide');
  const pegs = ch('pegs');
  const grid = ch('grid');
  const ver = ch('ver');
  const of760 = ch('of760');
  const verWord = ch('verWord');
  const tape8 = ch('tape8');
  const caption = ch('caption');
  tl.tween(slide, 1, { at: voice.at(8) - 0.2, dur: 1.0, ease: ease.move });
  tl.tween(pegs, 1, { at: voice.on(8, 'adds') - 0.1, dur: 1.0, ease: ease.linear });
  fin(grid, voice.on(8, '559') - 0.4, 0.5);
  tl.tween(ver, 1, { at: voice.on(8, '559') - 0.1, dur: 1.4, ease: ease.move });
  fin(of760, voice.on(8, '760') - 0.05, 0.4);
  fin(verWord, voice.on(8, 'verified') - 0.05, 0.4);
  fin(tape8, voice.on(8, '559') + 0.4, 0.8);
  tl.tween(caption, 1, { at: voice.on(8, 'an emulator') - 0.1, dur: 1.4, ease: ease.linear });

  return {
    tl, life, oldRing, shrink, page, reviewer, second, codeWord, split, titles, gaze, story, buttons, win, reg, buf, branch, none, flipR,
    tapeUp, pin, anyLine, tapeHigh, lanes, hang, rr, rrSlide, high, clone, sabotage, red, ok, wom, low, settle6, grades,
    reexec, edge, caught, fold, ring, stations, slide, pegs, grid, ver, of760, verWord, tape8, caption,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------------------------------------------
function DiffPage({ b, op, back = 0, hi = -1, check = 0 }: { b: Box; op: number; back?: number; hi?: number; check?: number }) {
  if (op <= 0.01) return null;
  const sx = Math.abs(Math.cos(back * Math.PI));
  const showBack = back > 0.5;
  const x0 = b.cx - b.w / 2;
  const y0 = b.cy - b.h / 2;
  const n = Math.floor((b.h - 70) / 26);
  let add = '';
  let del = '';
  let ctx = '';
  for (let i = 0; i < n; i++) {
    const y = y0 + 58 + i * 26;
    const len = (0.35 + 0.55 * hash01(i * 7.3 + 1)) * (b.w - 70);
    const r = hash01(i * 3.1 + 5);
    const d = `M${x0 + 36},${y}h${len.toFixed(0)}`;
    if (r < 0.22) del += d;
    else if (r < 0.55) add += d;
    else ctx += d;
  }
  return (
    <g opacity={op} transform={`translate(${b.cx},${b.cy}) scale(${Math.max(0.02, sx)},1) translate(${-b.cx},${-b.cy})`}>
      <rect x={x0 + 6} y={y0 + 10} width={b.w} height={b.h} rx={14} fill="#000" opacity={0.35} />
      <rect x={x0} y={y0} width={b.w} height={b.h} rx={14} fill={showBack ? '#1a2230' : `url(#${ID}-page)`} stroke={showBack ? '#4b5870' : INK} strokeOpacity={0.75} strokeWidth={2.5} />
      {!showBack && (
        <g>
          <text x={x0 + 18} y={y0 + 34} fontFamily={MONO} fontSize={22} fontWeight={700} fill={DIM}>
            diff
          </text>
          {hi >= 0 && <rect x={x0 + 10} y={y0 + 58 + hi * 26 - 12} width={b.w - 20} height={24} rx={6} fill={INK} opacity={0.12} />}
          <path d={ctx} stroke="#5c6b80" strokeWidth={9} strokeLinecap="round" />
          <path d={add} stroke="#4f9c76" strokeWidth={9} strokeLinecap="round" />
          <path d={del} stroke="#b0646a" strokeWidth={9} strokeLinecap="round" />
          {check > 0.01 && <Check x={b.cx + b.w / 2 - 40} y={y0 + 30} s={20} u={check} width={7} />}
        </g>
      )}
      {showBack && (
        <path d={`M${x0 + 30},${y0 + 30}L${x0 + b.w - 30},${y0 + b.h - 30}M${x0 + b.w - 30},${y0 + 30}L${x0 + 30},${y0 + b.h - 30}`} stroke="#4b5870" strokeWidth={2} opacity={0.5} />
      )}
    </g>
  );
}

function Lane({ x, y, w, seed, u, frozen, life }: { x: number; y: number; w: number; seed: number; u: number; frozen: number; life: number }) {
  if (u <= 0.01) return null;
  const segs = 14;
  const sw = w / segs;
  const run = frozen > 0.5 ? 0.55 : 1;
  const shift = (life * 1.4 + seed * 0.37) % 1;
  const els = [];
  for (let i = 0; i < segs; i++) {
    const fx = (i + (frozen > 0.5 ? 0 : shift)) * sw;
    if (fx > w * u * run) break;
    const t = hash01(seed * 31 + i) < 0.5 ? 0 : 1;
    els.push(<rect key={i} x={x + fx} y={y - 7} width={sw - 4} height={14} rx={3} fill={frozen > 0.5 ? BAD : t ? '#7aa7ff' : '#b48cec'} opacity={0.9} />);
  }
  return <g>{els}</g>;
}

// ---------------------------------------------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------------------------------------------
export function Render({ s }: { s: SceneState }) {
  const g = (c: ChannelRef<number>) => s.get(c);
  const life = g(scene.life);

  const oldRing = g(scene.oldRing);
  const shrink = g(scene.shrink);
  const page = g(scene.page);
  const reviewer = g(scene.reviewer);
  const second = g(scene.second);
  const codeWord = g(scene.codeWord);
  const split = g(scene.split);
  const titles = g(scene.titles);
  const gaze = g(scene.gaze);
  const story = g(scene.story);
  const buttons = g(scene.buttons);
  const win = g(scene.win);
  const reg = g(scene.reg);
  const buf = g(scene.buf);
  const branch = g(scene.branch);
  const none = g(scene.none);
  const flipR = g(scene.flipR);
  const tapeUp = g(scene.tapeUp);
  const pin = g(scene.pin);
  const anyLine = g(scene.anyLine);
  const tapeHigh = g(scene.tapeHigh);
  const lanes = g(scene.lanes);
  const hang = g(scene.hang);
  const rr = g(scene.rr);
  const rrSlide = g(scene.rrSlide);
  const high = g(scene.high);
  const clone = g(scene.clone);
  const sabotage = g(scene.sabotage);
  const red = g(scene.red);
  const ok = g(scene.ok);
  const wom = g(scene.wom);
  const low = g(scene.low);
  const settle6 = g(scene.settle6);
  const grades = g(scene.grades);
  const reexec = g(scene.reexec);
  const edge = g(scene.edge);
  const caught = g(scene.caught);
  const fold = g(scene.fold);
  const ring = g(scene.ring);
  const stations = g(scene.stations);
  const slide = g(scene.slide);
  const pegs = g(scene.pegs);
  const grid = g(scene.grid);
  const ver = g(scene.ver);
  const of760 = g(scene.of760);
  const verWord = g(scene.verWord);
  const tape8 = g(scene.tape8);
  const caption = g(scene.caption);

  const fU = smooth(fold);
  const bobR = Math.sin(life * 1.7) * 4;
  const bobC = Math.sin(life * 1.5 + 1) * 4;
  const sideOp = 1 - fU;
  const sU = smooth(split);

  // the left page: centre → left → (line 2) narrower → (line 6) shorter
  let lb = mixBox(PAGE_C, PAGE_L, sU);
  lb = mixBox(lb, PAGE_L2, smooth(win));
  lb = mixBox(lb, PAGE_L6, smooth(settle6));
  const rb = mixBox(PAGE_C, PAGE_R, sU);
  const lineHi = gaze > 0 && gaze < 2 ? Math.floor((gaze % 1) * 11) : -1;

  // the tape on the right
  const tapeY = lerp(300, 214, smooth(tapeHigh));
  const tapeOp = tapeUp * sideOp;
  const scroll = life * 1.6;
  const pinX = TAPE_R.x + TAPE_R.w * 0.62;

  // the small ring
  const rU = smooth(slide);
  const RG = { x: lerp(RING7.x, RING8.x, rU), y: lerp(RING7.y, RING8.y, rU), r: lerp(RING7.r, RING8.r, rU) };
  const stPos = (a: number, extra = 0): Pt => ({ x: RG.x + Math.cos(rad(a)) * (RG.r + extra), y: RG.y + Math.sin(rad(a)) * (RG.r + extra) });
  const verN = Math.round(ver * QUEUE_VERIFIED);

  // the old ring, shrinking into the corner
  const or = { x: lerp(430, 100, smooth(shrink)), y: lerp(312, 92, smooth(shrink)), r: lerp(176, 40, smooth(shrink)) };

  return (
    <Camera {...CAMERA_HOME}>
      <Defs id={ID} />
      <Glow id={ID} x={640} y={320} r={640} tone="stage" />

      {oldRing > 0.01 && (
        <g opacity={oldRing}>
          <circle cx={or.x} cy={or.y} r={or.r} fill="none" stroke="#24384a" strokeWidth={or.r * 0.17} />
          <path
            d={`M${or.x + Math.cos(rad(-88)) * or.r},${or.y + Math.sin(rad(-88)) * or.r}A${or.r},${or.r} 0 0 1 ${or.x + Math.cos(rad(-2)) * or.r},${or.y + Math.sin(rad(-2)) * or.r}`}
            fill="none"
            stroke={GOOD}
            strokeOpacity={0.7}
            strokeWidth={or.r * 0.22}
          />
        </g>
      )}

      {/* the divider and the titles */}
      {sU > 0.01 && sideOp > 0.01 && (
        <g opacity={sideOp}>
          <line x1={640} y1={lerp(310, 104, sU)} x2={640} y2={lerp(310, 520, sU)} stroke={INK} strokeOpacity={0.18} strokeWidth={2} strokeDasharray="6 8" />
          <Txt x={330} y={62} size={36} color="#c3cad5" weight={800} opacity={titles}>
            Reviewer
          </Txt>
          <Txt x={950} y={62} size={36} color={CRITIC} weight={800} opacity={titles}>
            Critic
          </Txt>
        </g>
      )}

      {/* line 2: the run, behind the page */}
      {win > 0.01 && (
        <g opacity={win * sideOp}>
          <rect x={WIN.x0} y={WIN.y0} width={(WIN.x1 - WIN.x0) * smooth(win)} height={WIN.y1 - WIN.y0} rx={16} fill="#050810" stroke={TEAL} strokeOpacity={0.5} strokeWidth={2.5} />
          <Txt x={WIN.x1 - 14} y={WIN.y0 + 36} size={26} anchor="end" color={none > 0.5 ? BAD : TEAL_HI} weight={700}>
            {none > 0.5 ? 'not in the text' : 'the run'}
          </Txt>
          {/* a register whose top half stays zero */}
          <g opacity={reg}>
            <rect x={WIN.x1 - 196} y={WIN.y0 + 70} width={86} height={34} rx={6} fill="#3a1519" stroke={BAD} strokeWidth={2.5} />
            <rect x={WIN.x1 - 104} y={WIN.y0 + 70} width={86} height={34} rx={6} fill="#1a2433" stroke={INK} strokeOpacity={0.6} strokeWidth={2} />
            <text x={WIN.x1 - 153} y={WIN.y0 + 94} fontFamily={MONO} fontSize={22} fontWeight={700} fill={BAD} textAnchor="middle">
              0000
            </text>
            <text x={WIN.x1 - 61} y={WIN.y0 + 94} fontFamily={MONO} fontSize={22} fontWeight={700} fill={INK} textAnchor="middle">
              ff00
            </text>
            <Txt x={WIN.x1 - 107} y={WIN.y0 + 136} size={24} color={INK}>
              a register
            </Txt>
          </g>
          {/* a buffer that keeps growing past its box */}
          <g opacity={buf}>
            <rect x={WIN.x1 - 196} y={WIN.y0 + 172} width={120} height={30} rx={5} fill="none" stroke={INK} strokeOpacity={0.6} strokeWidth={2} strokeDasharray="5 4" />
            <rect x={WIN.x1 - 194} y={WIN.y0 + 175} width={Math.min(176, 40 + ((life * 40) % 150) + 30 * buf)} height={24} rx={4} fill={CRITIC} opacity={0.85} />
            <Txt x={WIN.x1 - 107} y={WIN.y0 + 238} size={24} color={INK}>
              a buffer
            </Txt>
          </g>
          {/* a branch that never ran */}
          <g opacity={branch}>
            <path d={`M${WIN.x1 - 190},${WIN.y0 + 286}H${WIN.x1 - 140}`} stroke={GOOD} strokeWidth={5} />
            <path d={`M${WIN.x1 - 140},${WIN.y0 + 286}L${WIN.x1 - 60},${WIN.y0 + 266}`} stroke={GOOD} strokeWidth={5} />
            <path d={`M${WIN.x1 - 140},${WIN.y0 + 286}L${WIN.x1 - 60},${WIN.y0 + 306}`} stroke="#3a4458" strokeWidth={5} strokeDasharray="6 5" />
            <Txt x={WIN.x1 - 107} y={WIN.y0 + 342} size={24} color={INK}>
              a branch
            </Txt>
          </g>
        </g>
      )}

      {/* the pages */}
      <DiffPage b={lb} op={page * sideOp} hi={lineHi} check={grades} />
      {sU > 0.01 && <DiffPage b={rb} op={page * sideOp * (1 - tapeUp)} back={flipR} />}
      {sU <= 0.01 && page > 0.01 && (
        <Txt x={PAGE_C.cx} y={PAGE_C.cy - PAGE_C.h / 2 - 18} size={28} color={DIM} opacity={page * codeWord}>
          the code
        </Txt>
      )}

      {/* the reviewer */}
      {reviewer > 0.01 && (
        <g opacity={reviewer * sideOp}>
          <Token id={ID} x={lerp(PAGE_C.cx - PAGE_C.w / 2 - 80, REV.x, sU)} y={REV.y + bobR} kind="R" r={32} />
          {gaze > 0 && gaze < 2 && lineHi >= 0 && (
            <line x1={REV.x + 26} y1={REV.y - 8} x2={lb.cx - lb.w / 2 + 20} y2={lb.cy - lb.h / 2 + 58 + lineHi * 26} stroke="#c3cad5" strokeOpacity={0.6} strokeWidth={2} strokeDasharray="4 5" />
          )}
          {win > 0.5 && (
            <g>
              {[0, 1, 2].map((k) => (
                <Cross key={k} x={lb.cx + lb.w / 2 + 2} y={WIN.y0 + 90 + k * 102} s={13} width={5} opacity={[reg, buf, branch][k]} />
              ))}
            </g>
          )}
        </g>
      )}
      <ClaimBubble x={PAGE_C.cx - PAGE_C.w / 2 - 70} y={190} text="a second model" size={26} opacity={second * (1 - sU)} tail="left" />
      <Txt x={lb.cx} y={lb.cy - lb.h / 2 - 16} size={26} color={DIM} opacity={story * sideOp * (1 - win)}>
        a diff = the author’s story
      </Txt>
      {buttons > 0.01 && (
        <g opacity={buttons * sideOp}>
          <Pill x={REV.x} y={REV.y + 74} text="agree" color={GOOD} size={22} />
          <Pill x={REV.x} y={REV.y + 124} text="disagree" color={BAD} size={22} />
        </g>
      )}

      {/* the critic */}
      {sU > 0.01 && (
        <g opacity={sU * sideOp}>
          <Token id={ID} x={CRIT.x} y={(tapeOp > 0.5 ? tapeY : CRIT.y) + bobC} kind="C" r={32} />
        </g>
      )}

      {/* the critic's tape */}
      {tapeOp > 0.01 && (
        <g opacity={tapeOp}>
          <line x1={TAPE_R.x + TAPE_R.w} y1={tapeY} x2={CRIT.x - 30} y2={tapeY} stroke={CRITIC} strokeWidth={6} strokeLinecap="round" />
          <Tape id={ID} x={TAPE_R.x} y={lerp(rb.cy + 60, tapeY, tapeUp)} w={TAPE_R.w} h={TAPE_R.h} cell={TAPE_R.cell} scroll={scroll} chipsEvery={5} reveal={tapeUp} glow={0.5} />
          {pin > 0.01 && (
            <g opacity={pin}>
              <rect x={pinX - 4} y={tapeY - 64} width={8} height={128} rx={4} fill={INK} />
              <path d={`M${pinX},${tapeY - 52}c-5,-12 -15,-18 -15,-30a15,15 0 1 1 30,0c0,12 -10,18 -15,30z`} fill={BAD} stroke={HALO} strokeWidth={3} />
              <Txt x={pinX} y={tapeY - 104} size={26} mono color={BAD} weight={700}>
                file + line number + digest
              </Txt>
            </g>
          )}
          <Txt x={TAPE_R.x + TAPE_R.w / 2} y={tapeY + 92} size={28} color={TEAL_HI} weight={700} opacity={anyLine}>
            checkable at any line
          </Txt>
          <Txt x={TAPE_R.x + TAPE_R.w / 2} y={tapeY + 92} size={28} color={TEAL_HI} weight={700} opacity={reexec}>
            re-executes it, tries to break it
          </Txt>
        </g>
      )}

      {/* line 4: chaos lanes */}
      {lanes > 0.01 && (
        <g opacity={sideOp}>
          {Array.from({ length: LANES }, (_, k) => {
            const u = stag(lanes, k, LANES, 2);
            const y = 320 + k * 20;
            const x0 = TAPE_R.x + 20;
            return (
              <g key={k}>
                <path d={`M${TAPE_R.x + TAPE_R.w - 20},${tapeY + 50}Q${TAPE_R.x + TAPE_R.w - 20},${y} ${x0 + 380},${y}`} fill="none" stroke={TEAL} strokeOpacity={0.25 * u} strokeWidth={2} />
                <Lane x={x0} y={y} w={380} seed={k + 1} u={u} frozen={k === HANG ? hang : 0} life={life} />
              </g>
            );
          })}
          <Txt x={TAPE_R.x + 20} y={312} size={26} anchor="start" color={INK} weight={700} opacity={lanes}>
            chaos + stress runs · varied schedules
          </Txt>
          {hang > 0.01 && (
            <g opacity={hang}>
              <Pill x={TAPE_R.x + 410} y={320 + HANG * 20} text="HANG" color={BAD} filled size={20} anchor="start" />
              <Txt x={TAPE_R.x + 20} y={480} size={24} anchor="start" color={BAD} weight={700}>
                one order hangs
              </Txt>
            </g>
          )}
        </g>
      )}
      {rr > 0.01 && (
        <g opacity={rr * (1 - rrSlide) * sideOp} transform={`translate(${rrSlide * 300},0)`}>
          <rect x={TAPE_R.x + 8} y={498} width={460} height={38} rx={8} fill="#2a3140" stroke="#7c8697" strokeWidth={2} strokeDasharray="6 5" />
          <Txt x={TAPE_R.x + 238} y={524} size={22} color="#b6bfcc">
            rr chaos recordings: waived 2026-09-01
          </Txt>
        </g>
      )}

      {/* line 5: high risk */}
      {high > 0.01 && (
        <g opacity={sideOp}>
          <Pill x={TAPE_R.x} y={150} text="HIGH RISK" color={BAD} filled size={24} anchor="start" opacity={high} />
          {clone > 0.01 && (
            <g opacity={clamp(clone * 3)}>
              <rect x={672} y={292} width={238} height={176} rx={12} fill="#0b111c" stroke={INK} strokeOpacity={0.7} strokeWidth={2.5} strokeDasharray="9 6" />
              <Txt x={790} y={326} size={24} color={INK} weight={700}>
                clean clone
              </Txt>
              <Txt x={790} y={354} size={22} color={DIM}>
                environment stripped
              </Txt>
              {/* the task copied in */}
              <g opacity={1 - 0.7 * wom} transform={`translate(${lerp(940, 790, smooth(clone))},${lerp(tapeY, 414, smooth(clone))}) scale(${lerp(0.4, 1, smooth(clone))})`}>
                <rect x={-50} y={-36} width={100} height={72} rx={8} fill="#17303a" stroke={TEAL} strokeWidth={2.5} />
                <CodeLines x={-34} y={-14} w={68} lines={3} gap={14} seed={6} thick={5} color="#5f7f8c" />
              </g>
            </g>
          )}
          {sabotage > 0.01 && (
            <g opacity={sabotage}>
              <rect x={924} y={292} width={256} height={176} rx={12} fill="#0b111c" stroke={INK} strokeOpacity={0.5} strokeWidth={2} />
              <path d={`M944,330h120`} stroke="#5c6b80" strokeWidth={8} strokeLinecap="round" />
              <path d={`M944,352h${lerp(150, 70, sabotage)}`} stroke={BAD} strokeWidth={8} strokeLinecap="round" />
              <path d={`M${944 + 82 + 10 * sabotage},344l8,6l-6,6l8,6`} stroke={BAD} strokeWidth={3} fill="none" opacity={sabotage} />
              <path d={`M944,374h100`} stroke="#5c6b80" strokeWidth={8} strokeLinecap="round" />
              {[0, 1, 2, 3].map((k) => (
                <circle key={k} cx={958 + k * 30} cy={418} r={10} fill={mix(GOOD, BAD, stag(red, k, 4, 1))} stroke={HALO} strokeWidth={2} />
              ))}
              <Check x={1110} y={418} s={16} u={ok} width={6} />
              <Txt x={1052} y={458} size={22} color={INK}>
                sabotage: tests must go red
              </Txt>
            </g>
          )}
          {wom > 0.01 && (
            <g>
              <Stamp x={790} y={420} kind="plain" text="works on my machine" land={wom} size={0.6} />
              <path d={`M${652},${440}L${lerp(652, 928, clamp(wom * 2 - 0.9))},${lerp(440, 398, clamp(wom * 2 - 0.9))}`} stroke={BAD} strokeWidth={5} strokeLinecap="round" opacity={wom > 0.45 ? 1 : 0} />
            </g>
          )}
          <Txt x={930} y={512} size={22} color={DIM} opacity={low}>
            low risk: no automatic clean clone or sabotage
          </Txt>
        </g>
      )}

      {/* line 6: grades the story / the edge case nobody wrote down */}
      <Txt x={330} y={400} size={30} color={GOOD} weight={700} opacity={grades * sideOp}>
        grades the story
      </Txt>
      {edge > 0.01 &&
        (() => {
          const ex = lerp(330, 950, caught);
          const lit = caught > 0.6;
          return (
            <g opacity={edge * sideOp}>
              {lit && <rect x={ex - 210} y={430} width={420} height={76} rx={18} fill={BAD} opacity={0.2 * clamp((caught - 0.6) * 2.5)} />}
              <rect x={ex - 200} y={440} width={400} height={56} rx={12} fill={lit ? '#3a1519' : '#141a24'} stroke={lit ? BAD : '#6b7588'} strokeWidth={lit ? 3 : 2} strokeDasharray={lit ? undefined : '7 6'} />
              <text x={ex} y={476} fontFamily={FONT} fontSize={23} fontWeight={700} fill={lit ? '#ffd0d2' : '#8a93a3'} textAnchor="middle">
                the edge case nobody wrote down
              </text>
            </g>
          );
        })()}

      {/* line 7-8: the loop in miniature */}
      {ring > 0.01 && (
        <g>
          <circle cx={RG.x} cy={RG.y} r={RG.r} fill="none" stroke={TEAL} strokeOpacity={0.14} strokeWidth={46} />
          <circle cx={RG.x} cy={RG.y} r={RG.r} fill="none" stroke="#24384a" strokeWidth={24} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - ring} transform={`rotate(-90 ${RG.x} ${RG.y})`} />
          <circle cx={RG.x} cy={RG.y} r={RG.r} fill="none" stroke={TEAL} strokeOpacity={0.6} strokeWidth={2} strokeDasharray="5 12" strokeDashoffset={-life * 20} opacity={ring} />
          {ST.map((st, i) => {
            const p0 = stPos(st.a);
            return <circle key={`f${i}`} cx={p0.x} cy={p0.y} r={30} fill={HALO} stroke="#3c4a60" strokeWidth={3} opacity={ring * (1 - clamp(stations - i))} />;
          })}
          <Txt x={RG.x} y={RG.y + 12} size={34} color={TEAL_HI} weight={800} opacity={ring * (1 - rU)}>
            the loop
          </Txt>
          {ST.map((st, i) => {
            const u = clamp(stations - i);
            if (u <= 0.01) return null;
            const p = stPos(st.a);
            const lp = i === 2 ? { x: p.x + 42, y: p.y } : stPos(st.a, i === 3 ? 54 : 44);
            const anchor = i === 0 ? 'middle' : i === 3 ? 'end' : 'start';
            return (
              <g key={i} opacity={u}>
                <circle cx={p.x} cy={p.y} r={30} fill={HALO} stroke={i === 3 ? CRITIC : i === 2 ? BAD : TEAL} strokeWidth={3} />
                {i === 0 && (
                  <g>
                    {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => (
                      <rect key={k} x={p.x - 16 + (k % 3) * 11} y={p.y - 16 + Math.floor(k / 3) * 11} width={9} height={9} fill={TEAL} rx={1.5} />
                    ))}
                    <rect x={p.x + 10 + 6 * u} y={p.y + 2 - 8 * u} width={9} height={9} fill={TEAL_HI} rx={1.5} />
                  </g>
                )}
                {i === 1 && <path d={`M${p.x - 10},${p.y - 16}v32M${p.x + 2},${p.y - 18}v36M${p.x + 14},${p.y - 20}v40`} stroke={INK} strokeWidth={5} strokeLinecap="round" />}
                {i === 2 && <circle cx={p.x} cy={p.y} r={11} fill={BAD} opacity={0.6 + 0.4 * Math.abs(Math.sin(life * 4))} />}
                {i === 3 && <Token id={ID} x={p.x} y={p.y} kind="C" r={20} lens={false} />}
                {i === 3 ? (
                  <g>
                    <Txt x={lp.x} y={lp.y - 4} size={28} anchor="end" color={CRITIC} weight={700}>
                      attack
                    </Txt>
                    <Txt x={lp.x} y={lp.y + 28} size={26} anchor="end" color={BAD} weight={700} opacity={clamp(stations - 4)}>
                      → back around
                    </Txt>
                  </g>
                ) : (
                  <Txt x={lp.x} y={lp.y + 10} size={28} anchor={anchor} color={INK} weight={700}>
                    {st.name}
                  </Txt>
                )}
              </g>
            );
          })}
          {stations > 4.01 && (
            <path
              d={`M${stPos(160, 40).x},${stPos(160, 40).y}A${RG.r + 40},${RG.r + 40} 0 0 1 ${stPos(-115, 40).x},${stPos(-115, 40).y}`}
              fill="none"
              stroke={BAD}
              strokeWidth={5}
              pathLength={1}
              strokeDasharray="1 1"
              strokeDashoffset={1 - clamp(stations - 4)}
            />
          )}
          {stations > 4.95 && <path d={`M${stPos(-115, 40).x - 4},${stPos(-115, 40).y - 12}l14,12l-14,12`} fill="none" stroke={BAD} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />}
          {(() => {
            const legs = [-90, 0, 90, 160, 270];
            const sv = clamp(stations - 1, 0, 3.999);
            const k = Math.floor(sv);
            const a = lerp(legs[k], legs[k + 1], smooth(sv - k));
            const p = stPos(a, -50);
            const redU = clamp(stations - 4);
            return (
              <g opacity={ring} transform={`translate(${p.x},${p.y})`}>
                <rect x={-24} y={-17} width={48} height={34} rx={6} fill={mix('#17303a', '#3a1519', redU)} stroke={mix(TEAL, BAD, redU)} strokeWidth={2.5} />
                <path d="M-14,-6h24M-14,2h18M-14,10h22" stroke={mix('#5f7f8c', '#a0585c', redU)} strokeWidth={3.5} strokeLinecap="round" />
              </g>
            );
          })()}
          {/* pegs on the gates */}
          {pegs > 0.01 &&
            [0, 1, 2, 3, 4, 5].map((k) => {
              const a = -26 + k * 9;
              const p = stPos(a, -18);
              const u = stag(pegs, k, 6, 1.5);
              return <Peg key={k} x={p.x} y={p.y - (1 - smooth(u)) * 40} h={22 * smooth(u)} angle={a - 90 + 180} opacity={clamp(u * 3)} />;
            })}
        </g>
      )}

      {/* line 8: the grid of 760, 559 lit */}
      {grid > 0.01 && (
        <g opacity={grid}>
          {(() => {
            const [dark, teal] = gridPaths(G, (i) => (QUEUE_RANK[i] < verN ? 1 : 0), 2);
            return (
              <g>
                <path d={dark} fill="#141c2a" stroke="#33415c" strokeWidth={0.8} />
                <path d={teal} fill={TEAL} />
              </g>
            );
          })()}
          <Txt x={G.x0} y={186} size={84} anchor="start" color={TEAL_HI} weight={800}>
            559
          </Txt>
          <Txt x={G.x0 + 166} y={186} size={36} anchor="start" color={INK} weight={700} opacity={of760}>
            / 760
          </Txt>
          <Txt x={G.x0 + 270} y={186} size={36} anchor="start" color={TEAL_HI} weight={700} opacity={verWord}>
            verified
          </Txt>
        </g>
      )}
      {tape8 > 0.01 && <Tape id={ID} x={120} y={486} w={1040} h={46} cell={30} scroll={life * 1.2} chipsEvery={6} reveal={tape8} opacity={0.9} />}
      {caption > 0.01 && (
        <Txt x={640} y={90} size={40} color={INK} weight={800}>
          {typed('Check the recording, not the story', caption)}
        </Txt>
      )}
    </Camera>
  );
}

export const vizScene = () => scene;
