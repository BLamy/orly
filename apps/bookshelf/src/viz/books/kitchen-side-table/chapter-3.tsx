// The Side Table, chapter 3: three kinds of joint become the three sectors of one setting dial. Twelve cuts in the
// order they occur cost eleven resets; sorted, the same twelve cost two. Then the divider is clamped before it is
// mortised, and the button slots are cut while the machine is out.
import { Timeline, ease, voiceTrack } from '../../core';
import type { ChannelRef, SceneState } from '../../core';
import {
  BAD_LIT,
  Cross,
  DIAL_MID,
  DIM,
  Defs,
  Dial,
  FONT,
  GOOD_LIT,
  GRAIN,
  INK,
  Label,
  MARK_LIT,
  RIM,
  SET_COLOR,
  SET_NAME,
  Spot,
  Tenon,
  Tick,
  clamp,
  hash,
  lerp,
  smooth,
  stag,
} from './cast';
import recording from './chapter-3.voice.json';

const voice = voiceTrack(recording);
const ID = 'kitchen-side-table-3';

// ---------------------------------------------------------------------------------------------------------------
// The example: twelve cuts in the order the parts occur. 0 = A, 1 = B, 2 = C.
// ---------------------------------------------------------------------------------------------------------------
const ORDER = [0, 1, 0, 2, 1, 0, 2, 1, 0, 2, 1, 0];
const RESETS_IN_ORDER = ORDER.reduce((n, s, i) => n + (i > 0 && s !== ORDER[i - 1] ? 1 : 0), 0); // 11
const SORTED = ORDER.map((_, i) => i).sort((a, b) => ORDER[a] - ORDER[b] || a - b); // sorted index -> original
const SORT_POS = ORDER.map((_, i) => SORTED.indexOf(i)); // original -> sorted index
const SORTED_SETS = SORTED.map((i) => ORDER[i]);
const NAMES = ['leg to apron', 'butt joint', 'mid-board'];

const TW = 76;
const TH = 76;
const TY = 384;
const slotX = (i: number) => 129 + i * 86; // left edge, in the order they occur
const sortX = (j: number) => 109 + j * 86 + (j >= 5 ? 30 : 0) + (j >= 9 ? 30 : 0);

const DIAL1 = { x: 400, y: 300, r: 190 };
const DIAL2 = { x: 250, y: 222, r: 118 };

// sliders of line 1
const TRACK_X0 = 730;
const TRACK_X1 = 1170;
const TRACKS = [
  { name: 'fence height', y: 200, a: 0.25 },
  { name: 'width', y: 315, a: 0.4 },
  { name: 'depth', y: 430, a: 0.6 },
];
const STOPS = [0.25, 0.45, 0.7, 0.88];

/** shortest turn from a to b, in degrees */
const turnTo = (a: number, b: number, u: number) => {
  let d = b - a;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return a + d * u;
};

function buildScene() {
  const tl = new Timeline();
  voice.captions(tl);
  const c = (name: string, v = 0) => tl.channel(name, v);
  const life = c('life');
  tl.tween(life, 1, { at: 0, dur: voice.duration, ease: ease.linear });

  // line 0: a loose tenon, a Domino, three kinds of joint
  const jointA = c('jointA');
  tl.tween(jointA, 1, { at: 0, dur: 0.6, ease: ease.enter });
  const tenon = c('tenon');
  tl.tween(tenon, 1, { at: voice.on(0, 'loose') - 0.1, dur: 0.5, ease: ease.pop });
  const tool = c('tool');
  tl.tween(tool, 1, { at: voice.on(0, 'cut') - 0.2, dur: 0.5, ease: ease.enter });
  const plunge = c('plunge');
  tl.tween(plunge, 1, { at: voice.on(0, 'with'), dur: 0.5, ease: ease.move });
  tl.tween(plunge, 0, { at: voice.on(0, 'Domino') + 0.1, dur: 0.4, ease: ease.move });
  const slots = c('slots');
  tl.tween(slots, 1, { at: voice.on(0, 'with') + 0.15, dur: 0.6, ease: ease.enter });
  const toolOut = c('toolOut');
  tl.tween(toolOut, 1, { at: voice.on(0, 'the') - 0.2, dur: 0.5, ease: ease.move });
  const join = c('join');
  tl.tween(join, 1, { at: voice.on(0, 'the') - 0.1, dur: 0.8, ease: ease.move });
  const aLbl = c('aLbl');
  tl.tween(aLbl, 1, { at: voice.on(0, 'legs'), dur: 0.4, ease: ease.enter });
  const shrinkA = c('shrinkA');
  tl.tween(shrinkA, 1, { at: voice.on(0, 'aprons'), dur: 0.9, ease: ease.move });
  const jointB = c('jointB');
  tl.tween(jointB, 1, { at: voice.on(0, 'butt') - 0.1, dur: 0.7, ease: ease.enter });
  const jointC = c('jointC');
  tl.tween(jointC, 1, { at: voice.on(0, 'middle') - 0.1, dur: 0.7, ease: ease.enter });

  // line 1: the dial and its three settings
  const dial = c('dial');
  tl.tween(dial, 1, { at: voice.on(1, 'machine') - 0.1, dur: 1.0, ease: ease.move });
  const oneSet = c('oneSet');
  tl.tween(oneSet, 1, { at: voice.on(1, 'one'), dur: 0.6, ease: ease.move });
  const tracks = TRACKS.map((t, i) => {
    const ch = c(`track${i}`);
    tl.tween(ch, 1, { at: voice.on(1, ['fence', 'width', 'depth'][i]) - 0.1, dur: 0.5, ease: ease.enter });
    return ch;
  });
  const hMove = c('hMove');
  tl.tween(hMove, 1, { at: voice.on(1, 'Changing'), dur: 0.5, ease: ease.move });
  const stops = c('stops');
  tl.tween(stops, 1, { at: voice.on(1, 'height#3') - 0.05, dur: 0.6, ease: ease.enter });
  tl.tween(hMove, 0, { at: voice.on(1, 'brings'), dur: 1.0, ease: ease.move });
  const click = c('click');
  tl.tween(click, 1, { at: voice.on(1, 'brings') + 1.0, dur: 0.6, ease: ease.enter });
  const tracksOut = c('tracksOut');
  tl.tween(tracksOut, 1, { at: voice.at(2), dur: 0.6, ease: ease.move });

  // line 2: twelve cuts in the order they occur
  const dialMove = c('dialMove');
  tl.tween(dialMove, 1, { at: voice.at(2), dur: 1.2, ease: ease.move });
  const names = c('names');
  tl.tween(names, 1, { at: voice.on(2, 'order') - 0.6, dur: 0.6, ease: ease.enter });
  const cuts = c('cuts');
  const per1 = (voice.on(2, 'eleven') - voice.on(2, 'order')) / 11;
  tl.tween(cuts, 11.6, { at: voice.on(2, 'order'), dur: per1 * 11.6, ease: ease.linear });
  const example = c('example');
  tl.tween(example, 1, { at: voice.on(2, 'Twelve'), dur: 0.5, ease: ease.enter });
  const wobble = c('wobble');
  tl.tween(wobble, 1, { at: voice.on(2, 'slightly'), dur: 1.2, ease: ease.linear });

  // line 3: one setting, then change; a sort
  const rule = c('rule');
  tl.tween(rule, 1, { at: voice.on(3, 'finish') - 0.1, dur: 0.5, ease: ease.enter });
  tl.tween(rule, 0, { at: voice.on(3, 'sort') - 0.3, dur: 0.3, ease: ease.move });
  const sortLbl = c('sortLbl');
  tl.tween(sortLbl, 1, { at: voice.on(3, 'sort'), dur: 0.4, ease: ease.enter });
  const sort = c('sort');
  tl.tween(sort, 1, { at: voice.on(3, 'group') - 0.1, dur: 1.5, ease: ease.move });
  const ready = c('ready');
  tl.tween(ready, 1, { at: voice.on(3, 'run'), dur: 0.5, ease: ease.enter });

  // line 4: run the groups
  tl.tween(sortLbl, 0, { at: voice.at(4), dur: 0.4, ease: ease.move });
  const run = c('run');
  const per2 = 0.31;
  const runAt = voice.on(4, 'Two') - 9 * per2;
  tl.tween(run, 11.6, { at: runAt, dur: per2 * 11.6, ease: ease.linear });
  const was = c('was');
  tl.tween(was, 1, { at: voice.on(4, 'Two') - 0.1, dur: 0.6, ease: ease.move });
  const match = c('match');
  tl.tween(match, 1, { at: voice.on(4, 'all match') - 0.1, dur: 0.5, ease: ease.pop });
  const fenceLbl = c('fenceLbl');
  tl.tween(fenceLbl, 1, { at: voice.on(4, 'fence') - 0.1, dur: 0.5, ease: ease.enter });

  // line 5: the divider and the bottom panel; loose parts miss
  const tapeOut = c('tapeOut');
  tl.tween(tapeOut, 1, { at: voice.on(5, 'lower') - 0.7, dur: 0.9, ease: ease.move });
  const panel = c('panel');
  tl.tween(panel, 1, { at: voice.on(5, 'lower') - 0.2, dur: 0.9, ease: ease.move });
  const divider = c('divider');
  tl.tween(divider, 1, { at: voice.on(5, 'divider') - 0.1, dur: 0.9, ease: ease.move });
  const panelLbl = c('panelLbl');
  tl.tween(panelLbl, 1, { at: voice.on(5, 'bottom'), dur: 0.4, ease: ease.enter });
  const loose = c('loose');
  tl.tween(loose, 1, { at: voice.on(5, 'mortises') - 0.1, dur: 0.9, ease: ease.enter });
  const miss = c('miss');
  tl.tween(miss, 1, { at: voice.on(5, 'never') - 0.1, dur: 0.5, ease: ease.pop });

  // line 6: clamp first, cut both from one reference
  const lower = c('lower');
  tl.tween(lower, 1, { at: voice.on(6, 'divider') - 0.1, dur: 0.9, ease: ease.move });
  const looseOut = c('looseOut');
  tl.tween(looseOut, 1, { at: voice.at(6), dur: 0.5, ease: ease.move });
  const clamps = c('clamps');
  tl.tween(clamps, 1, { at: voice.on(6, 'clamped') - 0.1, dur: 0.7, ease: ease.move });
  const cutD = c('cutD');
  tl.tween(cutD, 3, { at: voice.on(6, 'mortises') - 0.1, dur: 1.8, ease: ease.linear });
  const held = c('held');
  tl.tween(held, 1, { at: voice.on(6, 'held'), dur: 0.5, ease: ease.enter });
  const cutP = c('cutP');
  tl.tween(cutP, 1, { at: voice.on(6, 'matching') - 0.1, dur: 1.2, ease: ease.move });
  const ref = c('ref');
  tl.tween(ref, 1, { at: voice.on(6, 'same') - 0.2, dur: 0.6, ease: ease.draw });
  const matchTick = c('matchTick');
  tl.tween(matchTick, 1, { at: voice.on(6, 'reference'), dur: 0.5, ease: ease.pop });

  // line 7: ten millimetre slots for the top
  const partsOut = c('partsOut');
  tl.tween(partsOut, 1, { at: voice.at(7), dur: 0.8, ease: ease.move });
  const apron = c('apron');
  tl.tween(apron, 1, { at: voice.at(7) + 0.3, dur: 0.8, ease: ease.move });
  const bslots = c('bslots');
  tl.tween(bslots, 4, { at: voice.on(7, 'ten') - 0.1, dur: 2.0, ease: ease.linear });
  const mmLbl = c('mmLbl');
  tl.tween(mmLbl, 1, { at: voice.on(7, 'ten'), dur: 0.4, ease: ease.enter });
  const notJoint = c('notJoint');
  tl.tween(notJoint, 1, { at: voice.on(7, 'not'), dur: 0.5, ease: ease.pop });
  const top = c('top');
  tl.tween(top, 1, { at: voice.on(7, 'top') - 0.2, dur: 0.9, ease: ease.move });

  // line 8: back to the dial, one setting, grouped cuts
  const apronOut = c('apronOut');
  tl.tween(apronOut, 1, { at: voice.at(8), dur: 0.7, ease: ease.move });
  const back = c('back');
  tl.tween(back, 1, { at: voice.at(8), dur: 1.2, ease: ease.move });
  const recap = [0, 1, 2].map((i) => {
    const ch = c(`recap${i}`);
    tl.tween(ch, 1, { at: voice.on(8, ['Cuts', 'mortises', 'slots'][i]), dur: 0.4, ease: ease.enter });
    return ch;
  });
  const next = c('next');
  tl.tween(next, 1, { at: voice.on(8, 'order') - 0.1, dur: 0.6, ease: ease.enter });

  return {
    tl,
    ch: {
      life, jointA, tenon, tool, plunge, slots, toolOut, join, aLbl, shrinkA, jointB, jointC, dial, oneSet, hMove, stops, click,
      tracksOut, dialMove, names, cuts, example, wobble, rule, sortLbl, sort, ready, run, was, match, fenceLbl, tapeOut, panel,
      divider, panelLbl, loose, miss, lower, looseOut, clamps, cutD, held, cutP, ref, matchTick, partsOut, apron, bslots, mmLbl,
      notJoint, top, apronOut, back, next,
    },
    tracks,
    recap,
  };
}
const scene = buildScene();

// ---------------------------------------------------------------------------------------------------------------
// Drawing parts.
// ---------------------------------------------------------------------------------------------------------------
function Wood({ x, y, w, h, seed = 1, vertical = false, opacity = 1 }: { x: number; y: number; w: number; h: number; seed?: number; vertical?: boolean; opacity?: number }) {
  if (opacity <= 0.01) return null;
  const lines = [0.2, 0.42, 0.63, 0.83].map((f, i) => {
    const wob = (hash(seed * 7 + i) - 0.5) * 8;
    if (vertical) {
      const xx = x + w * f;
      return `M${xx},${y + 3} Q${xx + wob},${y + h / 2} ${xx},${y + h - 3}`;
    }
    const yy = y + h * f;
    return `M${x + 3},${yy} Q${x + w / 2},${yy + wob} ${x + w - 3},${yy}`;
  });
  return (
    <g opacity={opacity}>
      <rect x={x} y={y} width={w} height={h} rx={3} fill={`url(#${ID}-${vertical ? 'woodV' : 'woodH'})`} stroke={RIM} strokeWidth={2.2} />
      {lines.map((d, i) => (
        <path key={i} d={d} fill="none" stroke={GRAIN} strokeWidth={i === 1 ? 2 : 1.3} opacity={0.55} />
      ))}
    </g>
  );
}
function Slot({ x, y, w, h, opacity = 1 }: { x: number; y: number; w: number; h: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return <rect x={x} y={y} width={w} height={h} rx={Math.min(w, h) / 2} fill="#2b1a0b" stroke="#5a3a1c" strokeWidth={2} opacity={opacity} />;
}

/** One kind of joint, drawn round (0,0). Tenon tinted by its setting once `tint` > 0. */
function Joint({ kind, x, y, s, o, tint = 1, tenonO = 1 }: { kind: number; x: number; y: number; s: number; o: number; tint?: number; tenonO?: number }) {
  if (o <= 0.01) return null;
  const col = SET_COLOR[kind];
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
      {kind === 0 && (
        <g>
          <Wood x={-150} y={-150} w={52} h={300} vertical seed={3} />
          <Wood x={-98} y={-112} w={268} h={66} seed={4} />
          <rect x={-128} y={-92} width={60} height={26} rx={13} fill={col} opacity={tenonO * (0.35 + 0.65 * tint)} stroke={INK} strokeWidth={2} strokeDasharray="6 4" />
        </g>
      )}
      {kind === 1 && (
        <g>
          <Wood x={-150} y={-150} w={54} h={212} vertical seed={5} />
          <Wood x={-150} y={62} w={320} h={52} seed={6} />
          <rect x={-136} y={30} width={26} height={60} rx={13} fill={col} opacity={tenonO * (0.35 + 0.65 * tint)} stroke={INK} strokeWidth={2} strokeDasharray="6 4" />
        </g>
      )}
      {kind === 2 && (
        <g>
          <Wood x={-27} y={-150} w={54} h={212} vertical seed={7} />
          <Wood x={-170} y={62} w={340} h={52} seed={8} />
          <rect x={-13} y={30} width={26} height={60} rx={13} fill={col} opacity={tenonO * (0.35 + 0.65 * tint)} stroke={INK} strokeWidth={2} strokeDasharray="6 4" />
        </g>
      )}
    </g>
  );
}

function DominoTool({ x, y, plunge, o, flip = false, s = 1 }: { x: number; y: number; plunge: number; o: number; flip?: boolean; s?: number }) {
  if (o <= 0.01) return null;
  // front plate at local x = 0, body to the right; the cutter pokes out to the left by `plunge`
  return (
    <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`} opacity={o}>
      <rect x={-6 - 34 * plunge} y={-9} width={40} height={18} rx={9} fill="#cfd5da" stroke="#5f676d" strokeWidth={1.5} />
      <rect x={0} y={-44} width={20} height={88} rx={5} fill="#58646d" stroke="#2b3237" strokeWidth={2} />
      <rect x={20 + 20 * plunge} y={-38} width={150} height={76} rx={16} fill="#3b444b" stroke="#1d2226" strokeWidth={2} />
      <rect x={60 + 20 * plunge} y={-70} width={80} height={36} rx={14} fill="#2c3338" stroke="#1d2226" strokeWidth={2} />
      <rect x={34 + 20 * plunge} y={-26} width={8} height={52} rx={3} fill="#e0a030" />
      <circle cx={150 + 20 * plunge} cy={0} r={10} fill="#58646d" />
    </g>
  );
}

function VClamp({ x, top, bottom, o }: { x: number; top: number; bottom: number; o: number }) {
  if (o <= 0.01) return null;
  return (
    <g opacity={o}>
      <rect x={x - 6} y={top - 26} width={12} height={bottom - top + 70} fill={`url(#${ID}-steelV)`} stroke="#3b4146" strokeWidth={1.5} />
      <rect x={x - 26} y={top - 20} width={52} height={20} rx={4} fill={`url(#${ID}-steel)`} stroke="#3b4146" strokeWidth={1.5} />
      <rect x={x - 26} y={bottom} width={52} height={18} rx={4} fill={`url(#${ID}-steel)`} stroke="#3b4146" strokeWidth={1.5} />
      <rect x={x - 12} y={bottom + 30} width={24} height={44} rx={8} fill={`url(#${ID}-handle)`} stroke="#6e1f1a" strokeWidth={1.5} />
    </g>
  );
}

// divider and bottom panel (lines 5 and 6)
const PANEL = { x: 170, y: 418, w: 940, h: 40 };
const DIV = { x: 380, y: 166, w: 500, h: 252 }; // where it lives, standing on the panel
const DIV_SLOTS = [100, 250, 400]; // along the divider, from its left end
const PANEL_SLOTS_LOOSE = [524, 672, 812]; // marked on the panel separately
const SW = 40;
const SD = 34;

export function Render({ s }: { s: SceneState }) {
  const ch = scene.ch;
  const v = <T,>(c: ChannelRef<T>): T => s.get(c);
  const life = v(ch.life);
  const sway = Math.sin(life * Math.PI * 2 * 6);

  // ---------------- line 0
  const join = v(ch.join);
  const shrinkA = v(ch.shrinkA);
  const dial = v(ch.dial);
  const intoDial = smooth(dial * 1.3);
  const jA = { x: lerp(lerp(600, 250, shrinkA), DIAL1.x + Math.cos((DIAL_MID[0] * Math.PI) / 180) * 130, intoDial), y: lerp(lerp(300, 280, shrinkA), DIAL1.y + Math.sin((DIAL_MID[0] * Math.PI) / 180) * 130, intoDial), s: lerp(lerp(1.3, 0.85, shrinkA), 0.15, intoDial) };
  const jB = { x: lerp(640, DIAL1.x + Math.cos((DIAL_MID[1] * Math.PI) / 180) * 130, intoDial), y: lerp(280, DIAL1.y + Math.sin((DIAL_MID[1] * Math.PI) / 180) * 130, intoDial), s: lerp(0.85, 0.15, intoDial) };
  const jC = { x: lerp(1030, DIAL1.x + Math.cos((DIAL_MID[2] * Math.PI) / 180) * 130, intoDial), y: lerp(280, DIAL1.y + Math.sin((DIAL_MID[2] * Math.PI) / 180) * 130, intoDial), s: lerp(0.85, 0.15, intoDial) };
  const jointsO = 1 - smooth((dial - 0.4) / 0.6);

  // ---------------- dial position and pointer
  const dm = v(ch.dialMove);
  const back = v(ch.back);
  const tapeOut = v(ch.tapeOut);
  const D = {
    x: lerp(lerp(DIAL1.x, DIAL2.x, dm), 300, back),
    y: lerp(lerp(DIAL1.y, DIAL2.y, dm), 222, back),
    r: lerp(lerp(DIAL1.r, DIAL2.r, dm), 130, back),
  };
  const cuts = v(ch.cuts);
  const run = v(ch.run);
  const sort = v(ch.sort);
  let pointer = DIAL_MID[0];
  let lit = [1, 1, 1];
  const oneSet = v(ch.oneSet);
  lit = [1, lerp(1, 0.25, oneSet), lerp(1, 0.25, oneSet)];
  if (cuts > 0 && run <= 0) {
    const k = Math.min(11, Math.floor(cuts));
    const f = cuts - Math.floor(cuts);
    const prev = ORDER[Math.max(0, k - 1)];
    const cur = ORDER[k];
    pointer = cuts >= 11 ? DIAL_MID[ORDER[11]] : turnTo(DIAL_MID[prev], DIAL_MID[cur], smooth(f / 0.35));
    lit = [0.25, 0.25, 0.25];
    lit[pointer === DIAL_MID[cur] || f > 0.2 || cuts >= 11 ? cur : prev] = 1;
    if (v(ch.ready) > 0) {
      pointer = turnTo(pointer, DIAL_MID[0], v(ch.ready));
      lit = [1, 0.25, 0.25];
    }
  }
  if (run > 0) {
    const j = Math.min(11, Math.floor(run));
    const f = run - Math.floor(run);
    const cur = SORTED_SETS[j];
    const prev = SORTED_SETS[Math.max(0, j - 1)];
    pointer = turnTo(DIAL_MID[prev], DIAL_MID[cur], run >= 11 ? 1 : smooth(f / 0.35));
    lit = [0.25, 0.25, 0.25];
    lit[cur] = 1;
  }
  if (back > 0) {
    pointer = turnTo(pointer, DIAL_MID[0], back);
    lit = [1, 0.25, 0.25];
  }
  const dialO = smooth(dial) * (1 - tapeOut * (1 - back));

  // ---------------- tiles
  const wob = v(ch.wobble);
  const tiles = ORDER.map((set, i) => {
    const appear = clamp((cuts - i) / 0.5);
    const j = SORT_POS[i];
    const recut = clamp((run - j) / 0.4);
    const jit = (i === 0 ? 0 : 1) * (0.55 + 0.45 * Math.min(1, wob * 2)) * (1 - recut);
    const wig = wob > 0 && wob < 1 ? Math.sin(wob * Math.PI * 8 + i) * 3 * (1 - wob) : 0;
    const dy = (hash(i + 11) - 0.5) * 16 * jit + wig;
    const rot = (hash(i + 37) - 0.5) * 7 * jit;
    const x0 = slotX(i);
    const x1 = sortX(j);
    const x = lerp(x0, x1, sort);
    const arc = Math.sin(Math.PI * sort) * (x1 > x0 ? -70 : 70) * Math.min(1, Math.abs(x1 - x0) / 300);
    return { set, i, j, appear, x, y: TY + dy + arc, rot, recut };
  });
  const tilesO = 1 - tapeOut * (1 - back);
  const count1 = ORDER.reduce((n, s2, i) => n + (i > 0 && s2 !== ORDER[i - 1] && cuts >= i ? 1 : 0), 0);
  const count2 = (run >= 5 ? 1 : 0) + (run >= 9 ? 1 : 0);
  const was = v(ch.was);

  // ---------------- divider and panel
  const panelIn = v(ch.panel) * (1 - v(ch.partsOut));
  const divIn = v(ch.divider) * (1 - v(ch.partsOut));
  const lower = v(ch.lower);
  const partsShift = -v(ch.partsOut) * 900;
  const divX = DIV.x + lerp(70, 0, lower);
  const divY = DIV.y + lerp(-46, 0, lower) - (1 - v(ch.divider)) * 120;
  const looseO = v(ch.loose) * (1 - v(ch.looseOut));
  const cutD = v(ch.cutD);
  const cutP = v(ch.cutP);
  const toolX = DIV.x + DIV_SLOTS[Math.min(2, Math.floor(cutD))] + SW / 2;
  const toolO = cutD > 0 && cutD < 3 ? 1 : cutP > 0 && cutP < 1 ? 1 : 0;

  // ---------------- apron and slots
  const apronIn = v(ch.apron) * (1 - v(ch.apronOut));
  const bslots = v(ch.bslots);
  const AP = { x: 150, y: 290, w: 780, h: 150 };
  const BS = [0, 1, 2, 3].map((i) => AP.x + 100 + i * 193);
  const slotH = 16; // 10 mm on an apron drawn 140 px tall (about 89 mm)
  const topIn = v(ch.top) * (1 - v(ch.apronOut));

  return (
    <g>
      <Defs id={ID} />
      <defs>
        <linearGradient id={`${ID}-woodH`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ead0a2" />
          <stop offset="0.4" stopColor="#d9b27c" />
          <stop offset="1" stopColor="#b88c55" />
        </linearGradient>
        <linearGradient id={`${ID}-woodV`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ead0a2" />
          <stop offset="0.4" stopColor="#d9b27c" />
          <stop offset="1" stopColor="#b88c55" />
        </linearGradient>
      </defs>
      <Spot id={ID} cx={640 + sway * 50} cy={320} />

      {/* ---------------- line 0: joints ---------------- */}
      {jointsO > 0.01 && (
        <g opacity={jointsO}>
          {/* joint A, built in front of us */}
          {(() => {
            const o = v(ch.jointA);
            if (shrinkA > 0 || dial > 0) return <Joint kind={0} x={jA.x} y={jA.y} s={jA.s} o={o} />;
            const apronDx = (1 - join) * 130;
            const tenonX = lerp(-40 + 30, -98, join);
            return (
              <g transform={`translate(600,300) scale(1.3)`} opacity={o}>
                <Wood x={-150} y={-150} w={52} h={300} vertical seed={3} />
                <Slot x={-128} y={-92} w={30} h={26} opacity={v(ch.slots)} />
                <g transform={`translate(${apronDx},0)`}>
                  <Wood x={-98} y={-112} w={268} h={66} seed={4} />
                  <Slot x={-98} y={-92} w={30} h={26} opacity={smooth((v(ch.slots) - 0.4) / 0.6)} />
                </g>
                <Tenon x={join > 0 ? tenonX : 10} y={join > 0 ? -79 : -150 + 20 * (1 - v(ch.tenon))} w={60} h={26} opacity={v(ch.tenon) * (join > 0.95 ? 0 : 1)} />
                {join > 0.95 && <rect x={-128} y={-92} width={60} height={26} rx={13} fill={SET_COLOR[0]} opacity={(join - 0.95) * 20 * v(ch.aLbl)} stroke={INK} strokeWidth={2} strokeDasharray="6 4" />}
                <DominoTool x={-98} y={-79} plunge={v(ch.plunge)} o={v(ch.tool) * (1 - v(ch.toolOut))} s={0.75} />
              </g>
            );
          })()}
          <Joint kind={1} x={jB.x} y={jB.y} s={jB.s} o={v(ch.jointB)} />
          <Joint kind={2} x={jC.x} y={jC.y} s={jC.s} o={v(ch.jointC)} />
        </g>
      )}
      {/* names of line 0 */}
      {(() => {
        const o0 = 1 - smooth(dial * 2);
        if (o0 <= 0.01) return null;
        const tenonO = v(ch.tenon) * (1 - v(ch.join));
        return (
          <g opacity={o0}>
            <Label x={640} y={78} size={32} opacity={tenonO}>
              loose tenon = separate tongue
            </Label>
            <Label x={330} y={240} size={30} anchor="middle" opacity={v(ch.slots) * (1 - v(ch.join))}>
              slots
            </Label>
            <Label x={900} y={430} size={34} opacity={v(ch.tool) * (1 - v(ch.toolOut))}>
              Domino: cuts the slots
            </Label>
            {[0, 1, 2].map((k) => {
              const o = k === 0 ? v(ch.aLbl) : k === 1 ? v(ch.jointB) : v(ch.jointC);
              const x = k === 0 ? lerp(600, 250, shrinkA) : k === 1 ? 640 : 1030;
              const y = k === 0 ? lerp(540, 470, shrinkA) : 470;
              return (
                <g key={k} opacity={o}>
                  <text x={x} y={y} textAnchor="middle" fontFamily={FONT} fontSize={32} fontWeight={700} fill={INK} stroke="#0b0907" strokeOpacity={0.55} strokeWidth={5} paintOrder="stroke">
                    <tspan fill={SET_COLOR[k]} fontWeight={800} fontSize={38}>{SET_NAME[k]} </tspan>
                    {NAMES[k]}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })()}

      {/* ---------------- the dial ---------------- */}
      <Dial cx={D.x} cy={D.y} r={D.r} pointer={pointer} lit={lit} opacity={dialO} />
      <Label x={D.x} y={D.y + D.r + 62} size={28} opacity={smooth(dial * 2 - 1) * (1 - smooth(dm * 3)) * (1 - tapeOut)}>
        one setting for each kind of joint
      </Label>
      {/* sector names beside the dial (lines 2 to 4, and 8) */}
      {(() => {
        const o = v(ch.names) * (1 - tapeOut) ;
        if (o <= 0.01) return null;
        const x = D.x + D.r + 44;
        return (
          <g opacity={o}>
            {[0, 1, 2].map((k) => (
              <text key={k} x={x} y={D.y - 50 + k * 50} fontFamily={FONT} fontSize={30} fontWeight={700} fill={INK} stroke="#0b0907" strokeOpacity={0.55} strokeWidth={5} paintOrder="stroke">
                <tspan fill={SET_COLOR[k]} fontWeight={800}>{SET_NAME[k]} </tspan>
                {NAMES[k]}
              </text>
            ))}
          </g>
        );
      })()}

      {/* ---------------- line 1: three settings ---------------- */}
      {TRACKS.map((t, i) => {
        const o = s.get(scene.tracks[i]) * (1 - v(ch.tracksOut));
        if (o <= 0.01) return null;
        let a = t.a;
        if (i === 0) a = lerp(t.a, 0.7, v(ch.hMove));
        const kx = lerp(TRACK_X0, TRACK_X1, a);
        const click = v(ch.click);
        return (
          <g key={i} opacity={o}>
            <Label x={TRACK_X0} y={t.y - 30} size={30} anchor="start">
              {t.name}
            </Label>
            <line x1={TRACK_X0} y1={t.y} x2={TRACK_X1} y2={t.y} stroke="#5d5247" strokeWidth={10} strokeLinecap="round" />
            {i === 0 &&
              STOPS.map((st, j) => (
                <path key={j} d={`M${lerp(TRACK_X0, TRACK_X1, st) - 10},${t.y + 12} L${lerp(TRACK_X0, TRACK_X1, st)},${t.y + 26} L${lerp(TRACK_X0, TRACK_X1, st) + 10},${t.y + 12} Z`} fill={MARK_LIT} opacity={v(ch.stops)} />
              ))}
            {i === 0 && click > 0 && click < 1 && <circle cx={kx} cy={t.y} r={18 + 30 * click} fill="none" stroke={MARK_LIT} strokeWidth={4} opacity={1 - click} />}
            <circle cx={kx} cy={t.y} r={17} fill={INK} stroke="#0b0907" strokeWidth={3} />
          </g>
        );
      })}
      <Label x={TRACK_X1} y={TRACKS[0].y - 30} size={28} anchor="end" color={MARK_LIT} opacity={v(ch.stops) * (1 - v(ch.tracksOut))}>
        height stop
      </Label>

      {/* ---------------- the tape of twelve cuts ---------------- */}
      {tilesO > 0.01 && cuts > 0 && (
        <g opacity={tilesO}>
          {/* red reset ticks between neighbours, in the order they occur */}
          {sort < 1 &&
            ORDER.map((set, i) => {
              if (i === 0 || set === ORDER[i - 1]) return null;
              const o = clamp((cuts - i) / 0.3) * (1 - smooth(sort * 3));
              if (o <= 0) return null;
              const x = slotX(i) - 5;
              const w = wob > 0 && wob < 1 ? Math.sin(wob * Math.PI * 10 + i * 1.7) * 6 * (1 - wob) : 0;
              return <rect key={i} x={x - 3} y={TY - 34} width={6} height={26} rx={3} fill={BAD_LIT} opacity={o} transform={`rotate(${w} ${x} ${TY - 20})`} />;
            })}
          {/* the two resets after sorting */}
          {[5, 9].map((j) => {
            const o = clamp((run - j) / 0.3);
            if (o <= 0) return null;
            const x = sortX(j) - 20;
            return <rect key={j} x={x - 3} y={TY - 34} width={6} height={26} rx={3} fill={BAD_LIT} opacity={o} />;
          })}
          {tiles.map((t) => {
            if (t.appear <= 0) return null;
            const col = SET_COLOR[t.set];
            return (
              <g key={t.i} transform={`translate(${t.x + TW / 2},${t.y + TH / 2}) rotate(${t.rot}) scale(${0.6 + 0.4 * smooth(t.appear)})`} opacity={smooth(t.appear)}>
                <rect x={-TW / 2} y={-TH / 2} width={TW} height={TH} rx={10} fill={col} stroke={t.recut > 0.5 ? GOOD_LIT : '#0b0907'} strokeWidth={t.recut > 0.5 ? 4 : 2} />
                <rect x={-10} y={-20} width={20} height={40} rx={10} fill="#1c120a" opacity={0.75} />
              </g>
            );
          })}
          {/* cursor under the cut being made */}
          {(() => {
            let x = -100;
            if (cuts > 0 && cuts < 11.6 && run <= 0 && sort <= 0) x = slotX(Math.min(11, Math.floor(cuts))) + TW / 2;
            if (run > 0 && run < 11.6) x = sortX(Math.min(11, Math.floor(run))) + TW / 2;
            if (x < 0) return null;
            return <path d={`M${x},${TY + TH + 8} l-12,18 l24,0 Z`} fill={INK} />;
          })()}
          {/* green ticks over the blocks: they all match */}
          {v(ch.match) > 0.01 &&
            [
              [0, 4],
              [5, 8],
              [9, 11],
            ].map(([a, b], k) => (
              <Tick key={k} x={(sortX(a) + sortX(b) + TW) / 2} y={TY - 30} s={1} opacity={v(ch.match) * (1 - back)} />
            ))}
        </g>
      )}
      <Label x={1150} y={TY + TH + 46} size={26} anchor="end" color={DIM} weight={600} opacity={v(ch.example) * tilesO * (1 - back)}>
        an example: 12 cuts
      </Label>
      {/* counters */}
      {cuts >= 1 && tilesO > 0.01 && back < 1 && (
        <g opacity={tilesO * (1 - back)}>
          <g transform={`translate(${lerp(1020, 1110, was)},${lerp(250, 200, was)}) scale(${lerp(1, 0.5, was)})`} opacity={1 - was}>
            <text textAnchor="middle" fontFamily={FONT} fontSize={130} fontWeight={800} fill={BAD_LIT} stroke="#0b0907" strokeOpacity={0.5} strokeWidth={6} paintOrder="stroke">
              {count1}
            </text>
          </g>
          <Label x={lerp(1020, 1130, was)} y={lerp(300, 196, was)} size={lerp(34, 26, was)} color={BAD_LIT} opacity={1 - was}>
            resets
          </Label>
          <Label x={1110} y={250} size={40} color={BAD_LIT} opacity={was}>
            was {RESETS_IN_ORDER}
          </Label>
        </g>
      )}
      {run >= 5 && back < 1 && (
        <g opacity={tilesO * (1 - back)}>
          <text x={900} y={250} textAnchor="middle" fontFamily={FONT} fontSize={130} fontWeight={800} fill={GOOD_LIT} stroke="#0b0907" strokeOpacity={0.5} strokeWidth={6} paintOrder="stroke">
            {count2}
          </text>
          <Label x={900} y={300} size={34} color={GOOD_LIT}>
            resets
          </Label>
        </g>
      )}
      <Label x={640} y={338} size={36} opacity={v(ch.rule)}>
        one setting, then change
      </Label>
      <Label x={640} y={338} size={36} color={MARK_LIT} opacity={v(ch.sortLbl)}>
        a sort: group, then run
      </Label>
      <Label x={600} y={318} size={30} color={GOOD_LIT} opacity={v(ch.fenceLbl) * (1 - tapeOut)}>
        same setting, same cut
      </Label>

      {/* ---------------- lines 5 and 6: divider and bottom panel ---------------- */}
      {(panelIn > 0.01 || divIn > 0.01) && (
        <g transform={`translate(${partsShift},0)`}>
          <g opacity={smooth(panelIn * 1.5)} transform={`translate(0,${(1 - v(ch.panel)) * 80})`}>
            <Wood x={PANEL.x} y={PANEL.y} w={PANEL.w} h={PANEL.h} seed={21} />
            {/* the slots marked on the panel on its own */}
            {PANEL_SLOTS_LOOSE.map((x, i) => (
              <Slot key={i} x={x} y={PANEL.y} w={SW} h={SD} opacity={looseO} />
            ))}
            {/* the slots cut from the same reference */}
            {DIV_SLOTS.map((dx, i) => (
              <Slot key={i} x={DIV.x + dx} y={PANEL.y} w={SW} h={SD} opacity={smooth(stag(cutP, i, 3, 1.5))} />
            ))}
          </g>
          {divIn > 0.01 && (
            <g opacity={smooth(divIn * 1.5)}>
              <Wood x={divX} y={divY} w={DIV.w} h={DIV.h} seed={22} />
              {DIV_SLOTS.map((dx, i) => (
                <Slot key={i} x={divX + dx + (i - 1) * -12} y={divY + DIV.h - SD} w={SW} h={SD} opacity={looseO} />
              ))}
              {DIV_SLOTS.map((dx, i) => (
                <Slot key={`c${i}`} x={divX + dx} y={divY + DIV.h - SD} w={SW} h={SD} opacity={clamp((cutD - i) / 0.35)} />
              ))}
              {v(ch.held) > 0.01 && <rect x={divX - 6} y={divY - 6} width={DIV.w + 12} height={DIV.h + 12} rx={8} fill="none" stroke={GOOD_LIT} strokeWidth={4} opacity={v(ch.held) * (1 - v(ch.partsOut)) * (1 - v(ch.ref))} />}
            </g>
          )}
          <VClamp x={DIV.x + 40 - 60} top={DIV.y} bottom={PANEL.y + PANEL.h} o={v(ch.clamps) * (1 - v(ch.partsOut))} />
          <VClamp x={DIV.x + DIV.w + 20} top={DIV.y} bottom={PANEL.y + PANEL.h} o={v(ch.clamps) * (1 - v(ch.partsOut))} />
          {/* misses */}
          {v(ch.miss) > 0.01 &&
            [0, 1, 2].map((i) => {
              const a = divX + DIV_SLOTS[i] + (i - 1) * -12 + SW / 2;
              const b = PANEL_SLOTS_LOOSE[i] + SW / 2;
              return (
                <g key={i} opacity={v(ch.miss) * (1 - v(ch.looseOut))}>
                  <line x1={a} y1={divY + DIV.h + 4} x2={b} y2={PANEL.y - 4} stroke={BAD_LIT} strokeWidth={4} />
                </g>
              );
            })}
          {/* one reference: the same lines through both */}
          {v(ch.ref) > 0.01 && (
            <g opacity={v(ch.ref) * (1 - v(ch.partsOut))}>
              <line x1={DIV.x} y1={DIV.y - 30} x2={DIV.x} y2={PANEL.y + PANEL.h + 24} stroke={MARK_LIT} strokeWidth={5} />
              {DIV_SLOTS.map((dx, i) => (
                <line key={i} x1={DIV.x + dx + SW / 2} y1={DIV.y + DIV.h - SD - 30} x2={DIV.x + dx + SW / 2} y2={PANEL.y + SD + 16} stroke={MARK_LIT} strokeWidth={3} strokeDasharray="8 6" />
              ))}
            </g>
          )}
          <DominoTool x={toolX} y={divY + DIV.h + (cutP > 0 ? 50 : -20)} plunge={0.6} o={toolO * (1 - v(ch.partsOut))} s={0.6} />
        </g>
      )}
      <Label x={DIV.x + DIV.w / 2 + partsShift + lerp(70, 0, lower)} y={divY + 70} size={36} opacity={divIn}>
        divider
      </Label>
      <Label x={940 + partsShift} y={PANEL.y - 16} size={32} anchor="start" opacity={v(ch.panelLbl) * (1 - v(ch.partsOut))}>
        bottom panel
      </Label>
      <Label x={DIV.x + DIV.w / 2} y={110} size={34} color={BAD_LIT} opacity={v(ch.miss) * (1 - v(ch.looseOut))}>
        loose parts: slots miss
      </Label>
      <Cross x={DIV.x + DIV.w + 120} y={PANEL.y - 110} s={1.4} opacity={v(ch.miss) * (1 - v(ch.looseOut))} />
      <Label x={DIV.x + DIV.w / 2} y={110} size={34} opacity={v(ch.clamps) * (1 - smooth(v(ch.ref) * 3)) * (1 - v(ch.partsOut))}>
        clamp first, cut both
      </Label>
      <Label x={DIV.x + DIV.w / 2} y={110} size={34} color={MARK_LIT} opacity={smooth((v(ch.ref) - 0.3) / 0.7) * (1 - v(ch.partsOut))}>
        one reference
      </Label>
      <Tick x={DIV.x + DIV.w + 120} y={PANEL.y - 110} s={1.4} opacity={v(ch.matchTick) * (1 - v(ch.partsOut))} />
      <Label x={DIV.x + DIV.w + 120} y={PANEL.y - 152} size={30} color={GOOD_LIT} opacity={v(ch.matchTick) * (1 - v(ch.partsOut))}>
        match
      </Label>

      {/* ---------------- line 7: the apron and its slots ---------------- */}
      {apronIn > 0.01 && (
        <g opacity={smooth(apronIn * 1.5)} transform={`translate(${(1 - v(ch.apron)) * 700},0)`}>
          {/* the top, resting above */}
          {topIn > 0.01 && (
            <g opacity={smooth(topIn * 1.4)} transform={`translate(0,${(1 - topIn) * -80})`}>
              <Wood x={AP.x - 60} y={AP.y - 112} w={AP.w + 120} h={44} seed={31} />
            </g>
          )}
          <Wood x={AP.x} y={AP.y} w={AP.w} h={AP.h} seed={30} />
          {BS.map((x, i) => (
            <Slot key={i} x={x - 30} y={AP.y + 22} w={60} h={slotH} opacity={clamp(bslots - i)} />
          ))}
          {/* the 10 mm, measured on one slot */}
          {v(ch.mmLbl) > 0.01 && (
            <g opacity={v(ch.mmLbl)}>
              <line x1={BS[0] + 44} y1={AP.y + 22} x2={BS[0] + 74} y2={AP.y + 22} stroke={INK} strokeWidth={2.5} />
              <line x1={BS[0] + 44} y1={AP.y + 22 + slotH} x2={BS[0] + 74} y2={AP.y + 22 + slotH} stroke={INK} strokeWidth={2.5} />
            </g>
          )}
          {topIn > 0.01 &&
            BS.map((x, i) => (
              <g key={i} opacity={smooth(topIn)}>
                <line x1={x} y1={AP.y + 16} x2={x} y2={AP.y - 58} stroke={GOOD_LIT} strokeWidth={5} />
                <path d={`M${x},${AP.y - 66} l-10,14 l20,0 Z`} fill={GOOD_LIT} />
              </g>
            ))}
          <DominoTool x={BS[Math.min(3, Math.floor(bslots))] - 30} y={AP.y + 30} plunge={0.5} o={bslots > 0 && bslots < 4 ? 1 : 0} s={0.6} flip />
        </g>
      )}
      <Label x={AP.x + AP.w / 2} y={AP.y + AP.h + 50} size={34} opacity={apronIn}>
        upper apron, inside
      </Label>
      <Label x={AP.x + AP.w / 2} y={AP.y + 104} size={40} opacity={v(ch.mmLbl) * (1 - v(ch.apronOut))}>
        10 mm slots
      </Label>
      {v(ch.notJoint) > 0.01 && (
        <g opacity={v(ch.notJoint) * (1 - v(ch.apronOut))}>
          <Tenon x={1085} y={AP.y + 40} w={110} h={40} />
          <Cross x={1085} y={AP.y + 40} s={1.6} />
          <Label x={1085} y={AP.y + 120} size={32} color={BAD_LIT}>
            not a joint
          </Label>
        </g>
      )}
      <Label x={AP.x + AP.w / 2} y={AP.y - 136} size={34} color={GOOD_LIT} opacity={topIn}>
        they hold the top
      </Label>

      {/* ---------------- line 8: recap ---------------- */}
      {['cuts grouped', 'mortises matched', '10 mm slots ready'].map((w, i) => (
        <g key={w} opacity={s.get(scene.recap[i])}>
          <Tick x={800} y={150 + i * 64 - 10} s={0.9} />
          <Label x={832} y={150 + i * 64} size={32} anchor="start">
            {w}
          </Label>
        </g>
      ))}
      <Label x={1150} y={344} size={30} anchor="end" color={MARK_LIT} opacity={v(ch.next)}>
        next: assembly order
      </Label>
    </g>
  );
}

export const vizScene = () => scene;
